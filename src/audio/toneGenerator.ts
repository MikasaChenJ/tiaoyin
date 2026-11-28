/** 乐器标准参考音发声器（零外部音频文件，软包络防爆音） */

export class ToneGenerator {
  private ctx: AudioContext | null = null;
  private primaryOsc: OscillatorNode | null = null;
  private harmonicOsc: OscillatorNode | null = null;
  private masterGain: GainNode | null = null;
  private currentFreq: number | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /** 播放指定频率的标准音（带有柔和二次谐波，听感接近拉弦与风琴） */
  play(freq: number): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    if (this.primaryOsc && this.harmonicOsc && this.masterGain) {
      this.primaryOsc.frequency.setTargetAtTime(freq, now, 0.015);
      this.harmonicOsc.frequency.setTargetAtTime(freq * 2, now, 0.015);
      this.currentFreq = freq;
      return;
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.24, now + 0.03);

    // 主基频正弦波
    const primaryOsc = ctx.createOscillator();
    primaryOsc.type = 'sine';
    primaryOsc.frequency.setValueAtTime(freq, now);

    // 轻微二次谐波，提升手机小扬声器对低音弦（如贝斯/吉他低音弦）的听辨度
    const harmonicOsc = ctx.createOscillator();
    harmonicOsc.type = 'triangle';
    harmonicOsc.frequency.setValueAtTime(freq * 2, now);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.14, now);

    primaryOsc.connect(masterGain);
    harmonicOsc.connect(harmonicGain);
    harmonicGain.connect(masterGain);
    masterGain.connect(ctx.destination);

    primaryOsc.start(now);
    harmonicOsc.start(now);

    this.primaryOsc = primaryOsc;
    this.harmonicOsc = harmonicOsc;
    this.masterGain = masterGain;
    this.currentFreq = freq;
  }

  /** 柔和淡出停止参考音 */
  stop(): void {
    if (!this.ctx || !this.masterGain || !this.primaryOsc || !this.harmonicOsc) {
      this.currentFreq = null;
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const gain = this.masterGain;
    const osc1 = this.primaryOsc;
    const osc2 = this.harmonicOsc;

    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    osc1.stop(now + 0.035);
    osc2.stop(now + 0.035);

    this.primaryOsc = null;
    this.harmonicOsc = null;
    this.masterGain = null;
    this.currentFreq = null;
  }

  /** 点击同一频率时切换停止，点击新频率时无缝切换 */
  toggle(freq: number): boolean {
    if (this.currentFreq !== null && Math.abs(this.currentFreq - freq) < 0.05) {
      this.stop();
      return false;
    }
    this.play(freq);
    return true;
  }

  getCurrentFreq(): number | null {
    return this.currentFreq;
  }

  dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
