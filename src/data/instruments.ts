import type { InstrumentString } from '../audio/noteUtils';

export interface InstrumentPreset {
  id: string;
  name: string;
  category: '通用' | '国乐' | '弹拨与弦乐';
  subtitle: string;
  /** 仅十二平均律为 true，其余按弦位调音 */
  isChromatic?: boolean;
  /** 是否支持二胡简谱调门显示 */
  supportsErhuNotation?: boolean;
  strings: InstrumentString[];
}

export const INSTRUMENT_PRESETS: InstrumentPreset[] = [
  {
    id: 'chromatic',
    name: '十二平均律',
    category: '通用',
    subtitle: '通用 · 钢琴/管弦/全乐器',
    isChromatic: true,
    strings: [],
  },
  {
    id: 'erhu-standard',
    name: '二胡 · 标准定弦',
    category: '国乐',
    subtitle: 'D4 – A4（最常用）',
    supportsErhuNotation: true,
    strings: [
      { id: 'inner', label: '内弦', midi: 62, noteName: 'D4' },
      { id: 'outer', label: '外弦', midi: 69, noteName: 'A4' },
    ],
  },
  {
    id: 'erhu-erquan',
    name: '二胡 · 二泉映月',
    category: '国乐',
    subtitle: 'G3 – D4（低音定弦）',
    supportsErhuNotation: true,
    strings: [
      { id: 'inner', label: '内弦', midi: 55, noteName: 'G3' },
      { id: 'outer', label: '外弦', midi: 62, noteName: 'D4' },
    ],
  },
  {
    id: 'erhu-cg',
    name: '二胡 · C–G 定弦',
    category: '国乐',
    subtitle: 'C4 – G4（低定弦）',
    supportsErhuNotation: true,
    strings: [
      { id: 'inner', label: '内弦', midi: 60, noteName: 'C4' },
      { id: 'outer', label: '外弦', midi: 67, noteName: 'G4' },
    ],
  },
  {
    id: 'erhu-fc',
    name: '二胡 · F–C 定弦',
    category: '国乐',
    subtitle: 'F4 – C5（高胡/高把）',
    supportsErhuNotation: true,
    strings: [
      { id: 'inner', label: '内弦', midi: 65, noteName: 'F4' },
      { id: 'outer', label: '外弦', midi: 72, noteName: 'C5' },
    ],
  },
  {
    id: 'guzheng-d',
    name: '古筝 · D 调中音',
    category: '国乐',
    subtitle: 'D4 E4 F#4 A4 B4 D5 五声音阶',
    strings: [
      { id: '1', label: '1 (do)', midi: 62, noteName: 'D4' },
      { id: '2', label: '2 (re)', midi: 64, noteName: 'E4' },
      { id: '3', label: '3 (mi)', midi: 66, noteName: 'F#4' },
      { id: '5', label: '5 (sol)', midi: 69, noteName: 'A4' },
      { id: '6', label: '6 (la)', midi: 71, noteName: 'B4' },
      { id: '1h', label: '1̇ (高)', midi: 74, noteName: 'D5' },
    ],
  },
  {
    id: 'guitar-standard',
    name: '吉他 · 标准六弦',
    category: '弹拨与弦乐',
    subtitle: 'E2 A2 D3 G3 B3 E4',
    strings: [
      { id: '6', label: '6弦', midi: 40, noteName: 'E2' },
      { id: '5', label: '5弦', midi: 45, noteName: 'A2' },
      { id: '4', label: '4弦', midi: 50, noteName: 'D3' },
      { id: '3', label: '3弦', midi: 55, noteName: 'G3' },
      { id: '2', label: '2弦', midi: 59, noteName: 'B3' },
      { id: '1', label: '1弦', midi: 64, noteName: 'E4' },
    ],
  },
  {
    id: 'guitar-drop-d',
    name: '吉他 · Drop D',
    category: '弹拨与弦乐',
    subtitle: 'D2 A2 D3 G3 B3 E4',
    strings: [
      { id: '6', label: '6弦', midi: 38, noteName: 'D2' },
      { id: '5', label: '5弦', midi: 45, noteName: 'A2' },
      { id: '4', label: '4弦', midi: 50, noteName: 'D3' },
      { id: '3', label: '3弦', midi: 55, noteName: 'G3' },
      { id: '2', label: '2弦', midi: 59, noteName: 'B3' },
      { id: '1', label: '1弦', midi: 64, noteName: 'E4' },
    ],
  },
  {
    id: 'guitar-d-standard',
    name: '吉他 · 降全音',
    category: '弹拨与弦乐',
    subtitle: 'D2 G2 C3 F3 A3 D4',
    strings: [
      { id: '6', label: '6弦', midi: 38, noteName: 'D2' },
      { id: '5', label: '5弦', midi: 43, noteName: 'G2' },
      { id: '4', label: '4弦', midi: 48, noteName: 'C3' },
      { id: '3', label: '3弦', midi: 53, noteName: 'F3' },
      { id: '2', label: '2弦', midi: 57, noteName: 'A3' },
      { id: '1', label: '1弦', midi: 62, noteName: 'D4' },
    ],
  },
  {
    id: 'ukulele',
    name: '尤克里里',
    category: '弹拨与弦乐',
    subtitle: 'G4 C4 E4 A4',
    strings: [
      { id: '4', label: '4弦', midi: 67, noteName: 'G4' },
      { id: '3', label: '3弦', midi: 60, noteName: 'C4' },
      { id: '2', label: '2弦', midi: 64, noteName: 'E4' },
      { id: '1', label: '1弦', midi: 69, noteName: 'A4' },
    ],
  },
  {
    id: 'violin',
    name: '小提琴',
    category: '弹拨与弦乐',
    subtitle: 'G3 D4 A4 E5',
    strings: [
      { id: '4', label: 'G弦', midi: 55, noteName: 'G3' },
      { id: '3', label: 'D弦', midi: 62, noteName: 'D4' },
      { id: '2', label: 'A弦', midi: 69, noteName: 'A4' },
      { id: '1', label: 'E弦', midi: 76, noteName: 'E5' },
    ],
  },
  {
    id: 'bass-4',
    name: '四弦贝斯',
    category: '弹拨与弦乐',
    subtitle: 'E1 A1 D2 G2',
    strings: [
      { id: '4', label: '4弦', midi: 28, noteName: 'E1' },
      { id: '3', label: '3弦', midi: 33, noteName: 'A1' },
      { id: '2', label: '2弦', midi: 38, noteName: 'D2' },
      { id: '1', label: '1弦', midi: 43, noteName: 'G2' },
    ],
  },
];
