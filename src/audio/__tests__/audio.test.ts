import { describe, it, expect } from 'vitest';
import {
  frequencyToMidi,
  midiToFrequency,
  frequencyToNoteInfo,
  findNearestString,
} from '../noteUtils';
import { detectPitchYIN, PitchSmoother } from '../pitchDetector';
import { computeSubdivisionOffsets, TapTempo } from '../metronomeEngine';
import { midiToJianpu } from '../../data/erhuNotation';
import { INSTRUMENT_PRESETS } from '../../data/instruments';

/** 生成指定频率的合成正弦波采样缓冲 */
function createSineBuffer(freq: number, sampleRate: number, length: number, amplitude = 0.5): Float32Array {
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    buf[i] = amplitude * Math.sin((2 * Math.PI * freq * i) / sampleRate);
  }
  return buf;
}

describe('音高与十二平均律换算 (noteUtils)', () => {
  it('能够准确识别标准音 A4 = 440Hz 与 D4', () => {
    const a4 = frequencyToNoteInfo(440, 440);
    expect(a4.fullName).toBe('A4');
    expect(a4.midi).toBe(69);
    expect(Math.abs(a4.cents)).toBeLessThan(0.01);

    const d4Freq = midiToFrequency(62, 440);
    const d4 = frequencyToNoteInfo(d4Freq, 440);
    expect(d4.fullName).toBe('D4');
    expect(Math.abs(d4.cents)).toBeLessThan(0.01);
  });

  it('支持自定义 A4 基准音（如 442Hz）', () => {
    expect(frequencyToMidi(442, 442)).toBeCloseTo(69, 6);
    const info = frequencyToNoteInfo(442, 442);
    expect(info.fullName).toBe('A4');
    expect(info.cents).toBeCloseTo(0, 4);
  });

  it('能够匹配二胡最接近的空弦', () => {
    const erhu = INSTRUMENT_PRESETS.find((p) => p.id === 'erhu-standard')!;
    const match = findNearestString(295, erhu.strings, 440);
    expect(match).not.toBeNull();
    expect(match!.string.noteName).toBe('D4');
    expect(match!.cents).toBeGreaterThan(0);
  });
});

describe('YIN 音高识别与平滑 (pitchDetector)', () => {
  const sampleRate = 44100;
  const bufferSize = 4096;

  it.each([
    { name: '贝斯低音 E2', freq: 82.41 },
    { name: '二胡内弦 D4', freq: 293.66 },
    { name: '标准音 A4', freq: 440.0 },
    { name: '小提琴高音 E6', freq: 1318.51 },
  ])('高精度识别正弦波: $name ($freq Hz)', ({ freq }) => {
    const buffer = createSineBuffer(freq, sampleRate, bufferSize);
    const result = detectPitchYIN(buffer, sampleRate);
    expect(result).not.toBeNull();
    const centsDiff = Math.abs(1200 * Math.log2(result!.frequency / freq));
    expect(centsDiff).toBeLessThan(2);
    expect(result!.clarity).toBeGreaterThan(0.95);
  });

  it('静音或极弱底噪返回 null', () => {
    const silent = new Float32Array(bufferSize);
    expect(detectPitchYIN(silent, sampleRate)).toBeNull();

    const tinyNoise = createSineBuffer(440, sampleRate, bufferSize, 0.002);
    expect(detectPitchYIN(tinyNoise, sampleRate)).toBeNull();
  });

  it('PitchSmoother 能够抑制单帧倍频跳变毛刺', () => {
    const smoother = new PitchSmoother(5, 0.25, 4);
    expect(smoother.push(440)).toBeCloseTo(440, 1);
    expect(smoother.push(441)).toBeCloseTo(440.25, 1);
    // 突发 880Hz 泛音毛刺应被中值滤波抑制
    const afterSpike = smoother.push(880);
    expect(afterSpike).toBeLessThan(450);
  });
});

describe('二胡各调门简谱映射 (erhuNotation)', () => {
  it('D 调 (15弦): D4=1, A4=5', () => {
    expect(midiToJianpu(62, 'D')).toEqual({ degree: '1', accidental: '', octaveOffset: 0 });
    expect(midiToJianpu(69, 'D')).toEqual({ degree: '5', accidental: '', octaveOffset: 0 });
  });

  it('G 调 (52弦): D4=低音5, A4=2', () => {
    expect(midiToJianpu(62, 'G')).toEqual({ degree: '5', accidental: '', octaveOffset: -1 });
    expect(midiToJianpu(69, 'G')).toEqual({ degree: '2', accidental: '', octaveOffset: 0 });
  });

  it('F 调 (63弦): D4=低音6, A4=3', () => {
    expect(midiToJianpu(62, 'F')).toEqual({ degree: '6', accidental: '', octaveOffset: -1 });
    expect(midiToJianpu(69, 'F')).toEqual({ degree: '3', accidental: '', octaveOffset: 0 });
  });

  it('C 调 (26弦): D4=2, A4=6', () => {
    expect(midiToJianpu(62, 'C')).toEqual({ degree: '2', accidental: '', octaveOffset: 0 });
    expect(midiToJianpu(69, 'C')).toEqual({ degree: '6', accidental: '', octaveOffset: 0 });
  });

  it('Bb 调 (37弦) 与 A 调 (41弦)', () => {
    expect(midiToJianpu(62, 'Bb')).toEqual({ degree: '3', accidental: '', octaveOffset: 0 });
    expect(midiToJianpu(69, 'Bb')).toEqual({ degree: '7', accidental: '', octaveOffset: 0 });
    expect(midiToJianpu(62, 'A')).toEqual({ degree: '4', accidental: '', octaveOffset: 0 });
    expect(midiToJianpu(69, 'A')).toEqual({ degree: '1', accidental: '', octaveOffset: 1 });
  });
});

describe('节拍器时间细分与 TapTempo (metronomeEngine)', () => {
  it('120 BPM 四分拍下各细分点毫秒级准确', () => {
    expect(computeSubdivisionOffsets(120, 'quarter', 4)).toEqual([0]);
    expect(computeSubdivisionOffsets(120, 'eighth', 4)).toEqual([0, 0.25]);
    expect(computeSubdivisionOffsets(120, 'sixteenth', 4)).toEqual([0, 0.125, 0.25, 0.375]);
    expect(computeSubdivisionOffsets(120, 'dotted', 4)).toEqual([0, 0.375]);

    const triplet = computeSubdivisionOffsets(120, 'triplet', 4);
    expect(triplet).toHaveLength(3);
    expect(triplet[1]).toBeCloseTo(0.5 / 3, 6);
    expect(triplet[2]).toBeCloseTo(1.0 / 3, 6);
  });

  it('TapTempo 能够根据连续点按计算正确 BPM 并支持超时重置', () => {
    const tap = new TapTempo();
    expect(tap.tap(1000)).toBeNull();
    expect(tap.tap(1500)).toBe(120); // 间隔 500ms -> 120 BPM
    expect(tap.tap(2000)).toBe(120);
    // 超过 2.4s 后重置，重新从第一下开始
    expect(tap.tap(5000)).toBeNull();
    expect(tap.tap(5600)).toBe(100); // 间隔 600ms -> 100 BPM
  });
});
