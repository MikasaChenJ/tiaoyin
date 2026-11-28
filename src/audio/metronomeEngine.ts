/** 基于 Web Audio API AudioContext.currentTime 前瞻调度的高精度节拍器引擎 */

export type SoundPreset = 'bangu' | 'muyu' | 'mechanical' | 'electronic' | 'soft';
export type BeatLevel = 'accent' | 'subAccent' | 'normal' | 'mute';
export type Subdivision = 'quarter' | 'eighth' | 'sixteenth' | 'triplet' | 'dotted';

export interface TimeSignatureOption {
  id: string;
  label: string;
  beats: number;
  beatUnit: number;
  defaultLevels: BeatLevel[];
}

export const TIME_SIGNATURES: TimeSignatureOption[] = [
  { id: '1/4', label: '1/4', beats: 1, beatUnit: 4, defaultLevels: ['accent'] },
  { id: '2/4', label: '2/4', beats: 2, beatUnit: 4, defaultLevels: ['accent', 'normal'] },
  { id: '3/4', label: '3/4', beats: 3, beatUnit: 4, defaultLevels: ['accent', 'normal', 'normal'] },
  { id: '4/4', label: '4/4', beats: 4, beatUnit: 4, defaultLevels: ['accent', 'normal', 'subAccent', 'normal'] },
  { id: '3/8', label: '3/8', beats: 3, beatUnit: 8, defaultLevels: ['accent', 'normal', 'normal'] },
  {
    id: '6/8',
    label: '6/8',
    beats: 6,
    beatUnit: 8,
    defaultLevels: ['accent', 'normal', 'normal', 'subAccent', 'normal', 'normal'],
  },
  {
    id: '9/8',
    label: '9/8',
    beats: 9,
    beatUnit: 8,
    defaultLevels: ['accent', 'normal', 'normal', 'subAccent', 'normal', 'normal', 'subAccent', 'normal', 'normal'],
  },
  {
    id: '12/8',
    label: '12/8',
    beats: 12,
    beatUnit: 8,
    defaultLevels: [
      'accent', 'normal', 'normal',
      'subAccent', 'normal', 'normal',
      'subAccent', 'normal', 'normal',
      'subAccent', 'normal', 'normal',
    ],
  },
];

export const SOUND_PRESET_LABELS: ReadonlyArray<{ id: SoundPreset; name: string; desc: string }> = [
  { id: 'bangu', name: '板鼓檀板', desc: '国乐穿透' },
  { id: 'muyu', name: '清脆木鱼', desc: '圆润木音' },
  { id: 'mechanical', name: '机械节拍', desc: '经典摆锤' },
  { id: 'electronic', name: '电子滴答', desc: '干脆利落' },
  { id: 'soft', name: '柔和鼓点', desc: '温和护耳' },
];

export const SUBDIVISION_LABELS: ReadonlyArray<{ id: Subdivision; name: string; symbol: string }> = [
  { id: 'quarter', name: '一拍一音', symbol: '♩' },
  { id: 'eighth', name: '八分双音', symbol: '♫' },
  { id: 'sixteenth', name: '十六分四音', symbol: '♬' },
  { id: 'triplet', name: '三连音', symbol: '³♫' },
  { id: 'dotted', name: '附点切分', symbol: '♩.♪' },
];

/**
 * 计算单拍内各细分触发点相对拍头的偏移时间（单位：秒）。
 * @param bpm 速度（以四分音符为基准）
 * @param subdivision 细分类型
 * @param beatUnit 拍号分母（4 或 8）
 */
export function computeSubdivisionOffsets(
  bpm: number,
  subdivision: Subdivision,
  beatUnit = 4
): number[] {
  const safeBpm = Math.max(30, Math.min(260, bpm));
  // 常见 3/8、6/8 按八分音符为一拍（四分音符的一半时长）
  const beatDuration = (60 / safeBpm) * (4 / beatUnit);

  switch (subdivision) {
    case 'quarter':
      return [0];
    case 'eighth':
      return [0, beatDuration * 0.5];
    case 'sixteenth':
      return [0, beatDuration * 0.25, beatDuration * 0.5, beatDuration * 0.75];
    case 'triplet':
      return [0, beatDuration / 3, (beatDuration * 2) / 3];
    case 'dotted':
      return [0, beatDuration * 0.75];
  }
}

export interface MetronomeBeatEvent {
  beatIndex: number;
  level: BeatLevel;
  subIndex: number;
  scheduledTime: number;
}

export interface MetronomeConfig {
  bpm: number;
  beatUnit: number;
  beatLevels: BeatLevel[];
  sound: SoundPreset;
  subdivision: Subdivision;
}

export class MetronomeEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timerId: number | null = null;
  private uiTimers: number[] = [];
  private isRunning = false;

  private nextBeatTime = 0;
  private currentBeatIndex = 0;

  private config: MetronomeConfig = {
    bpm: 90,
    beatUnit: 4,
    beatLevels: ['accent', 'normal', 'subAccent', 'normal'],
    sound: 'bangu',
    subdivision: 'quarter',
  };

  private onBeatCallback?: (event: MetronomeBeatEvent) => void;

  private readonly lookaheadMs = 25;
  private readonly scheduleAheadTimeSec = 0.1;

  setConfig(partial: Partial<MetronomeConfig>): void {
    this.config = { ...this.config, ...partial };
    if (this.currentBeatIndex >= this.config.beatLevels.length) {
      this.currentBeatIndex = 0;
    }
  }

  setOnBeat(cb?: (event: MetronomeBeatEvent) => void): void {
    this.onBeatCallback = cb;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.noiseBuffer) {
      const length = Math.floor(this.ctx.sampleRate * 0.08);
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  start(): void {
    if (this.isRunning) return;
    const ctx = this.ensureContext();
    this.isRunning = true;
    this.currentBeatIndex = 0;
    this.nextBeatTime = ctx.currentTime + 0.04;

    this.scheduler();
    this.timerId = window.setInterval(() => this.scheduler(), this.lookaheadMs);
  }

  stop(): void {
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    for (const id of this.uiTimers) {
      window.clearTimeout(id);
    }
    this.uiTimers = [];
  }

  private scheduler(): void {
    if (!this.ctx || !this.isRunning) return;

    while (this.nextBeatTime < this.ctx.currentTime + this.scheduleAheadTimeSec) {
      const beatIndex = this.currentBeatIndex;
      const levels = this.config.beatLevels;
      const level = levels[beatIndex] ?? 'normal';
      const beatDuration = (60 / Math.max(30, Math.min(260, this.config.bpm))) * (4 / this.config.beatUnit);
      const offsets = computeSubdivisionOffsets(this.config.bpm, this.config.subdivision, this.config.beatUnit);

      offsets.forEach((offset, subIndex) => {
        const triggerTime = this.nextBeatTime + offset;
        if (level !== 'mute') {
          this.triggerSound(triggerTime, level, subIndex > 0);
        }
        this.scheduleUiCallback(triggerTime, {
          beatIndex,
          level,
          subIndex,
          scheduledTime: triggerTime,
        });
      });

      this.nextBeatTime += beatDuration;
      this.currentBeatIndex = (this.currentBeatIndex + 1) % Math.max(1, levels.length);
    }
  }

  private scheduleUiCallback(triggerTime: number, event: MetronomeBeatEvent): void {
    if (!this.ctx || !this.onBeatCallback) return;
    const delayMs = Math.max(0, (triggerTime - this.ctx.currentTime) * 1000);
    const id = window.setTimeout(() => {
      if (this.isRunning) {
        this.onBeatCallback?.(event);
      }
    }, delayMs);
    this.uiTimers.push(id);
    if (this.uiTimers.length > 64) {
      this.uiTimers.shift();
    }
  }

  private triggerSound(time: number, level: BeatLevel, isSubdivision: boolean): void {
    if (!this.ctx) return;

    const gainFactor = isSubdivision
      ? 0.35
      : level === 'accent'
        ? 1.0
        : level === 'subAccent'
          ? 0.72
          : 0.48;

    const pitchBoost = !isSubdivision && level === 'accent' ? 1.28 : !isSubdivision && level === 'subAccent' ? 1.12 : 1.0;

    switch (this.config.sound) {
      case 'bangu':
        this.playBangu(time, gainFactor, pitchBoost);
        break;
      case 'muyu':
        this.playMuyu(time, gainFactor, pitchBoost);
        break;
      case 'mechanical':
        this.playMechanical(time, gainFactor, pitchBoost);
        break;
      case 'electronic':
        this.playElectronic(time, gainFactor, pitchBoost);
        break;
      case 'soft':
        this.playSoft(time, gainFactor, pitchBoost);
        break;
    }
  }

  /** 板鼓/檀板：高穿透干脆木击声 + 瞬态噪脉冲 */
  private playBangu(time: number, gainFactor: number, pitchBoost: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650 * pitchBoost, time);
    osc.frequency.exponentialRampToValueAtTime(760 * pitchBoost, time + 0.025);

    oscGain.gain.setValueAtTime(0.65 * gainFactor, time);
    oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.05);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(2600 * pitchBoost, time);
      bandpass.Q.setValueAtTime(3.2, time);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.42 * gainFactor, time);
      nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.022);

      noise.connect(bandpass);
      bandpass.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(time);
      noise.stop(time + 0.028);
    }
  }

  /** 木鱼：圆润空腔双正弦衰减 */
  private playMuyu(time: number, gainFactor: number, pitchBoost: number): void {
    const ctx = this.ctx!;
    const baseFreq = 680 * pitchBoost;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq * 1.15, time);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.025);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(baseFreq * 2.02, time);

    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0.6 * gainFactor, time);
    gain1.gain.exponentialRampToValueAtTime(0.001, time + 0.09);

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.22 * gainFactor, time);
    gain2.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    osc1.connect(gain1);
    osc2.connect(gain2);
    gain1.connect(ctx.destination);
    gain2.connect(ctx.destination);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.095);
    osc2.stop(time + 0.05);
  }

  /** 机械节拍器：短促高频摆锤咔哒声 */
  private playMechanical(time: number, gainFactor: number, pitchBoost: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(1250 * pitchBoost, time);
    osc.frequency.exponentialRampToValueAtTime(420, time + 0.018);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400 * pitchBoost, time);
    filter.Q.setValueAtTime(2.0, time);

    gain.gain.setValueAtTime(0.5 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.028);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(time);
    osc.stop(time + 0.032);
  }

  /** 电子滴答：清脆高辨识度正弦脉冲 */
  private playElectronic(time: number, gainFactor: number, pitchBoost: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(920 * pitchBoost, time);

    gain.gain.setValueAtTime(0.55 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  /** 柔和鼓点：低频温暖敲击声 */
  private playSoft(time: number, gainFactor: number, pitchBoost: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(240 * pitchBoost, time);
    osc.frequency.exponentialRampToValueAtTime(85, time + 0.065);

    gain.gain.setValueAtTime(0.7 * gainFactor, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.09);
  }

  dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

/** Tap Tempo 点按测速辅助类 */
export class TapTempo {
  private timestamps: number[] = [];
  private readonly maxHistory = 6;
  private readonly resetTimeoutMs = 2400;

  /** 记录一次点击时间（默认取当前毫秒时间戳），达到 2 次后返回计算的 BPM */
  tap(nowMs = Date.now()): number | null {
    if (
      this.timestamps.length > 0 &&
      nowMs - this.timestamps[this.timestamps.length - 1] > this.resetTimeoutMs
    ) {
      this.timestamps = [];
    }

    this.timestamps.push(nowMs);
    if (this.timestamps.length > this.maxHistory) {
      this.timestamps.shift();
    }

    if (this.timestamps.length < 2) {
      return null;
    }

    let totalInterval = 0;
    for (let i = 1; i < this.timestamps.length; i++) {
      totalInterval += this.timestamps[i] - this.timestamps[i - 1];
    }
    const avgMs = totalInterval / (this.timestamps.length - 1);
    if (avgMs <= 0) return null;

    const bpm = Math.round(60000 / avgMs);
    return Math.max(30, Math.min(260, bpm));
  }

  reset(): void {
    this.timestamps = [];
  }
}
