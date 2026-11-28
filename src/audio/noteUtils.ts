/** 音高与十二平均律工具函数 */

export interface NoteInfo {
  /** MIDI 音高编号（A4 = 69） */
  midi: number;
  /** 不含八度的音名（如 C#、A） */
  noteName: string;
  /** 八度数字（如 4） */
  octave: number;
  /** 完整音名（如 A4） */
  fullName: string;
  /** 相对于标准十二平均律音高的音分偏差（-50 ~ +50） */
  cents: number;
  /** 当前 MIDI 音高对应的标准频率（Hz） */
  targetFreq: number;
}

export interface InstrumentString {
  /** 弦位唯一标识 */
  id: string;
  /** 弦位显示名称（如 内弦 / 1弦） */
  label: string;
  /** 目标 MIDI 音高 */
  midi: number;
  /** 音名（如 D4） */
  noteName: string;
}

export interface NearestStringMatch {
  string: InstrumentString;
  targetFreq: number;
  cents: number;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

/** 将频率转换为连续 MIDI 音高值 */
export function frequencyToMidi(freq: number, a4 = 440): number {
  if (freq <= 0 || a4 <= 0) {
    throw new Error('频率与基准音必须大于 0');
  }
  return 69 + 12 * Math.log2(freq / a4);
}

/** 将 MIDI 音高编号转换为对应频率（Hz） */
export function midiToFrequency(midi: number, a4 = 440): number {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

/** 根据实测频率与 A4 基准音计算最近的音名及音分偏差 */
export function frequencyToNoteInfo(freq: number, a4 = 440): NoteInfo {
  const exactMidi = frequencyToMidi(freq, a4);
  const midi = Math.round(exactMidi);
  const cents = (exactMidi - midi) * 100;
  const noteIndex = ((midi % 12) + 12) % 12;
  const noteName = NOTE_NAMES[noteIndex];
  const octave = Math.floor(midi / 12) - 1;
  const targetFreq = midiToFrequency(midi, a4);

  return {
    midi,
    noteName,
    octave,
    fullName: `${noteName}${octave}`,
    cents,
    targetFreq,
  };
}

/** 在指定乐器的弦位列表中查找最接近当前频率的目标弦 */
export function findNearestString(
  freq: number,
  strings: InstrumentString[],
  a4 = 440
): NearestStringMatch | null {
  if (strings.length === 0 || freq <= 0) return null;

  let bestMatch: NearestStringMatch | null = null;
  let bestAbsCents = Infinity;

  for (const str of strings) {
    const targetFreq = midiToFrequency(str.midi, a4);
    const cents = 1200 * Math.log2(freq / targetFreq);
    const absCents = Math.abs(cents);
    if (absCents < bestAbsCents) {
      bestAbsCents = absCents;
      bestMatch = { string: str, targetFreq, cents };
    }
  }

  return bestMatch;
}
