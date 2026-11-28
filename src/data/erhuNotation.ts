/** 二胡常用调门与音名 ↔ 简谱映射表 */

export type ErhuKey = 'D' | 'G' | 'F' | 'C' | 'Bb' | 'A';

export interface ErhuKeyInfo {
  id: ErhuKey;
  label: string;
  stringHint: string;
  /** 1=do 在中音区对应的标准 MIDI 音高（以标准 D4–A4 定弦的传统把位为基准） */
  rootMidi: number;
}

export interface JianpuNote {
  /** 主音级数字 1 ~ 7 */
  degree: string;
  /** 升降记号（# / b / 空） */
  accidental: '#' | 'b' | '';
  /** 八度偏移：0 为中音，+1/+2 为高音点，-1/-2 为低音点 */
  octaveOffset: number;
}

export const ERHU_KEYS: ErhuKeyInfo[] = [
  { id: 'D', label: 'D 调', stringHint: '1 5 弦', rootMidi: 62 },
  { id: 'G', label: 'G 调', stringHint: '5 2 弦', rootMidi: 67 },
  { id: 'F', label: 'F 调', stringHint: '6 3 弦', rootMidi: 65 },
  { id: 'C', label: 'C 调', stringHint: '2 6 弦', rootMidi: 60 },
  { id: 'Bb', label: '♭B 调', stringHint: '3 7 弦', rootMidi: 58 },
  { id: 'A', label: 'A 调', stringHint: '4 1 弦', rootMidi: 57 },
];

const SEMITONE_TO_JIANPU: ReadonlyArray<{ degree: string; accidental: '#' | 'b' | '' }> = [
  { degree: '1', accidental: '' },   // 0
  { degree: '1', accidental: '#' },  // 1
  { degree: '2', accidental: '' },   // 2
  { degree: '3', accidental: 'b' },  // 3
  { degree: '3', accidental: '' },   // 4
  { degree: '4', accidental: '' },   // 5
  { degree: '4', accidental: '#' },  // 6
  { degree: '5', accidental: '' },   // 7
  { degree: '5', accidental: '#' },  // 8
  { degree: '6', accidental: '' },   // 9
  { degree: '7', accidental: 'b' },  // 10
  { degree: '7', accidental: '' },   // 11
];

/** 将 MIDI 音高按指定二胡调门转换为简谱音符信息 */
export function midiToJianpu(midi: number, key: ErhuKey): JianpuNote {
  const keyInfo = ERHU_KEYS.find((k) => k.id === key) ?? ERHU_KEYS[0];
  const diff = midi - keyInfo.rootMidi;
  const octaveOffset = Math.floor(diff / 12);
  const semitone = ((diff % 12) + 12) % 12;
  const mapped = SEMITONE_TO_JIANPU[semitone];

  return {
    degree: mapped.degree,
    accidental: mapped.accidental,
    octaveOffset,
  };
}
