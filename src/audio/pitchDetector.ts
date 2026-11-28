/** 基于 YIN 时域自相关算法的音高识别与防抖滤波器 */

export interface PitchDetectionOptions {
  /** 输入信号 RMS 能量门限，低于该值视为静音 */
  rmsThreshold?: number;
  /** YIN 累积均值归一化差分阈值 */
  yinThreshold?: number;
  /** 最低检测频率（Hz） */
  minFreq?: number;
  /** 最高检测频率（Hz） */
  maxFreq?: number;
}

export interface PitchResult {
  /** 识别到的基频（Hz） */
  frequency: number;
  /** 置信度（0 ~ 1，越高越纯净稳定） */
  clarity: number;
  /** 输入信号均方根能量 */
  rms: number;
}

/**
 * 使用 YIN 算法从单声道时域采样缓冲中检测基频。
 * 通过固定积分窗口长度与抛物线插值，兼顾低频贝斯与二胡等高泛音乐器。
 */
export function detectPitchYIN(
  buffer: Float32Array,
  sampleRate: number,
  options: PitchDetectionOptions = {}
): PitchResult | null {
  const {
    rmsThreshold = 0.01,
    yinThreshold = 0.15,
    minFreq = 38,
    maxFreq = 2100,
  } = options;

  const bufferSize = buffer.length;
  if (bufferSize < 64 || sampleRate <= 0) return null;

  // 1. 计算输入 RMS 能量，过滤环境底噪
  let sumSquares = 0;
  for (let i = 0; i < bufferSize; i++) {
    const sample = buffer[i];
    sumSquares += sample * sample;
  }
  const rms = Math.sqrt(sumSquares / bufferSize);
  if (rms < rmsThreshold) return null;

  const halfSize = Math.floor(bufferSize / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxTau = Math.min(halfSize - 1, Math.ceil(sampleRate / minFreq));
  if (maxTau <= minTau) return null;

  // 2. 计算差分函数 d(tau) 与累积均值归一化差分 d'(tau)
  const cmndf = new Float32Array(maxTau + 1);
  cmndf[0] = 1;
  let runningSum = 0;

  for (let tau = 1; tau <= maxTau; tau++) {
    let diff = 0;
    for (let j = 0; j < halfSize; j++) {
      const delta = buffer[j] - buffer[j + tau];
      diff += delta * delta;
    }
    runningSum += diff;
    cmndf[tau] = runningSum > 0 ? (diff * tau) / runningSum : 1;
  }

  // 3. 查找首个低于阈值的局部极小值
  let bestTau = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmndf[tau] < yinThreshold) {
      while (tau + 1 <= maxTau && cmndf[tau + 1] < cmndf[tau]) {
        tau++;
      }
      bestTau = tau;
      break;
    }
  }

  // 若未达到严格阈值，尝试在有效区间内找最清晰极小值（限制上限防止纯噪声误报）
  if (bestTau === -1) {
    let minVal = 0.35;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (cmndf[tau] < minVal) {
        minVal = cmndf[tau];
        bestTau = tau;
      }
    }
  }

  if (bestTau === -1) return null;

  // 4. 抛物线插值获得亚采样周期精度
  let refinedTau = bestTau;
  if (bestTau > minTau && bestTau < maxTau) {
    const s0 = cmndf[bestTau - 1];
    const s1 = cmndf[bestTau];
    const s2 = cmndf[bestTau + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-12) {
      const shift = (s2 - s0) / denom;
      if (Math.abs(shift) <= 1) {
        refinedTau = bestTau + shift;
      }
    }
  }

  const frequency = sampleRate / refinedTau;
  if (!Number.isFinite(frequency) || frequency < minFreq || frequency > maxFreq) {
    return null;
  }

  const clarity = Math.max(0, Math.min(1, 1 - cmndf[bestTau]));
  return { frequency, clarity, rms };
}

/**
 * 音高平滑器：结合中值滤波与指数移动平均（EMA），
 * 抑制弓弦乐器泛音跳变与轻微揉弦造成的表盘指针抖动。
 */
export class PitchSmoother {
  private readonly windowSize: number;
  private readonly alpha: number;
  private readonly maxSilentFrames: number;
  private history: number[] = [];
  private smoothedFreq: number | null = null;
  private silentFrames = 0;

  constructor(windowSize = 5, alpha = 0.28, maxSilentFrames = 10) {
    this.windowSize = windowSize;
    this.alpha = alpha;
    this.maxSilentFrames = maxSilentFrames;
  }

  /** 输入新的一帧频率（静音传 null），返回平滑后的频率 */
  push(freq: number | null): number | null {
    if (freq === null || !Number.isFinite(freq) || freq <= 0) {
      this.silentFrames++;
      if (this.silentFrames >= this.maxSilentFrames) {
        this.reset();
        return null;
      }
      return this.smoothedFreq;
    }

    this.silentFrames = 0;
    this.history.push(freq);
    if (this.history.length > this.windowSize) {
      this.history.shift();
    }

    const sorted = [...this.history].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];

    if (this.smoothedFreq === null) {
      this.smoothedFreq = median;
      return this.smoothedFreq;
    }

    // 当音高切换超过半音（50 音分）时加快收敛速度，保持换弦灵敏度
    const centsJump = Math.abs(1200 * Math.log2(median / this.smoothedFreq));
    const effectiveAlpha = centsJump > 50 ? 0.65 : this.alpha;
    this.smoothedFreq = this.smoothedFreq + effectiveAlpha * (median - this.smoothedFreq);
    return this.smoothedFreq;
  }

  reset(): void {
    this.history = [];
    this.smoothedFreq = null;
    this.silentFrames = 0;
  }
}
