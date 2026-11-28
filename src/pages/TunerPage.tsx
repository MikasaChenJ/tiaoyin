import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, VolumeX, AlertCircle } from 'lucide-react';
import { ToneGenerator } from '../audio/toneGenerator';
import { midiToJianpu, ERHU_KEYS, type ErhuKey } from '../data/erhuNotation';
import { INSTRUMENT_PRESETS } from '../data/instruments';
import { useTuner } from '../hooks/useTuner';
import { TunerDial } from '../components/TunerDial';
import { ChromaticWheelDial } from '../components/ChromaticWheelDial';
import { NoteReferenceTable } from '../components/NoteReferenceTable';
import { StringSelector } from '../components/StringSelector';
import { JianpuDisplay } from '../components/JianpuDisplay';

export type DialStyle = 'wheel' | 'needle';

interface TunerPageProps {
  a4: number;
  vibrateOnTune: boolean;
  instrumentId: string;
  erhuKey: ErhuKey;
  dialStyle: DialStyle;
  onInstrumentChange: (id: string) => void;
  onErhuKeyChange: (key: ErhuKey) => void;
  onDialStyleChange: (style: DialStyle) => void;
  isActiveTab: boolean;
}

export function TunerPage({
  a4,
  vibrateOnTune,
  instrumentId,
  erhuKey,
  dialStyle,
  onInstrumentChange,
  onErhuKeyChange,
  onDialStyleChange,
  isActiveTab,
}: TunerPageProps) {
  const preset = useMemo(
    () => INSTRUMENT_PRESETS.find((p) => p.id === instrumentId) ?? INSTRUMENT_PRESETS[1],
    [instrumentId]
  );

  const [lockedStringId, setLockedStringId] = useState<string | null>(null);
  const [playingFreq, setPlayingFreq] = useState<number | null>(null);
  const toneGenRef = useRef<ToneGenerator | null>(null);

  const { isListening, error, detection, stop, toggle } = useTuner({
    a4,
    preset,
    lockedStringId,
    vibrateOnTune,
  });

  // 切换乐器时重置锁定的弦位
  useEffect(() => {
    setLockedStringId(null);
  }, [instrumentId]);

  // 离开调音器页面时自动释放麦克风与参考音，省电且避免抢占音频焦点
  useEffect(() => {
    if (!isActiveTab) {
      stop();
      toneGenRef.current?.stop();
      setPlayingFreq(null);
    }
  }, [isActiveTab, stop]);

  useEffect(() => {
    return () => {
      toneGenRef.current?.dispose();
      toneGenRef.current = null;
    };
  }, []);

  const handlePlayReference = (freq: number) => {
    if (!toneGenRef.current) {
      toneGenRef.current = new ToneGenerator();
    }
    const started = toneGenRef.current.toggle(freq);
    setPlayingFreq(started ? freq : null);
  };

  const handleStopReference = () => {
    toneGenRef.current?.stop();
    setPlayingFreq(null);
  };

  const handleToggleLock = (stringId: string) => {
    setLockedStringId((prev) => (prev === stringId ? null : stringId));
  };

  const jianpuNote = detection ? midiToJianpu(detection.noteInfo.midi, erhuKey) : null;
  const erhuKeyInfo = ERHU_KEYS.find((k) => k.id === erhuKey) ?? ERHU_KEYS[0];

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* 乐器选择卡片 */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="instrument-select"
            className="text-xs font-medium text-[var(--text-secondary)] shrink-0"
          >
            当前乐器
          </label>
          <span className="text-xs text-[var(--text-muted)] truncate">
            基准 A4 = {a4} Hz
          </span>
        </div>

        <select
          id="instrument-select"
          value={preset.id}
          onChange={(e) => onInstrumentChange(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] px-3 py-2.5 text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
        >
          {(['国乐', '通用', '弹拨与弦乐'] as const).map((cat) => (
            <optgroup key={cat} label={cat}>
              {INSTRUMENT_PRESETS.filter((p) => p.category === cat).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}（{item.subtitle}）
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        {/* 二胡调门简谱选择（二胡模式与通用模式下快速切换） */}
        {(preset.supportsErhuNotation || preset.isChromatic) && (
          <div className="mt-2.5">
            <div className="text-[11px] text-[var(--text-muted)] mb-1.5">
              简谱调门映射（练把位音准用）：
            </div>
            <div className="grid grid-cols-6 gap-1">
              {ERHU_KEYS.map((item) => {
                const active = erhuKey === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onErhuKeyChange(item.id)}
                    className="flex flex-col items-center py-1.5 px-1 rounded-lg border text-center transition-colors"
                    style={{
                      borderColor: active ? 'var(--accent-warm)' : 'var(--border-color)',
                      backgroundColor: active ? 'var(--accent-warm-soft)' : 'var(--bg-elevated)',
                    }}
                  >
                    <span
                      className="text-xs font-bold leading-tight"
                      style={{ color: active ? 'var(--accent-warm)' : 'var(--text-primary)' }}
                    >
                      {item.label}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)] leading-tight mt-0.5">
                      {item.stringHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 主表盘与读数卡片 */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 pt-3 pb-3 flex flex-col items-center">
        {/* 表盘样式切换条 */}
        <div className="w-full flex items-center justify-between mb-2">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">
            表盘模式
          </span>
          <div className="inline-flex rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => onDialStyleChange('wheel')}
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors"
              style={{
                backgroundColor: dialStyle === 'wheel' ? 'var(--accent-primary)' : 'transparent',
                color: dialStyle === 'wheel' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              半音转盘
            </button>
            <button
              type="button"
              onClick={() => onDialStyleChange('needle')}
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors"
              style={{
                backgroundColor: dialStyle === 'needle' ? 'var(--accent-primary)' : 'transparent',
                color: dialStyle === 'needle' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              经典指针
            </button>
          </div>
        </div>

        {/* 音名 + 简谱 + 频率核心读数 */}
        <div className="w-full flex items-center justify-between gap-3 mb-2">
          <div className="flex flex-col">
            <div className="flex items-baseline gap-2">
              <span
                className="text-5xl font-black tracking-tight tabular-nums leading-none transition-colors"
                style={{
                  color: detection
                    ? detection.inTune
                      ? 'var(--accent-primary)'
                      : 'var(--text-primary)'
                    : 'var(--text-muted)',
                }}
              >
                {detection ? detection.noteInfo.fullName : '--'}
              </span>
              {detection?.matchedString && (
                <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--accent-warm)]">
                  {detection.matchedString.label} {detection.matchedString.noteName}
                </span>
              )}
            </div>

            <div className="mt-2 flex items-center gap-3 text-xs text-[var(--text-secondary)] tabular-nums">
              <span>
                频率：
                <strong className="text-[var(--text-primary)] font-semibold">
                  {detection ? `${detection.frequency.toFixed(1)} Hz` : '-- Hz'}
                </strong>
              </span>
              <span>
                偏差：
                <strong
                  className="font-semibold"
                  style={{
                    color: detection
                      ? detection.inTune
                        ? 'var(--accent-primary)'
                        : 'var(--text-primary)'
                      : 'var(--text-muted)',
                  }}
                >
                  {detection
                    ? `${detection.targetCents >= 0 ? '+' : ''}${detection.targetCents.toFixed(1)} 音分`
                    : '--'}
                </strong>
              </span>
            </div>
          </div>

          <JianpuDisplay
            note={jianpuNote}
            keyLabel={`${erhuKeyInfo.label}·${erhuKeyInfo.stringHint}`}
          />
        </div>

        {/* 表盘视图 */}
        {dialStyle === 'wheel' ? (
          <ChromaticWheelDial
            exactMidi={detection ? detection.exactMidi : null}
            cents={detection ? detection.targetCents : null}
            active={isListening}
            inTune={detection?.inTune ?? false}
          />
        ) : (
          <TunerDial
            cents={detection ? detection.targetCents : null}
            active={isListening}
            inTune={detection?.inTune ?? false}
          />
        )}

        {/* 错误提示 */}
        {error && (
          <div className="w-full mt-2 flex items-start gap-2 rounded-xl border border-[var(--accent-danger)]/40 bg-[var(--accent-danger-soft)] px-3 py-2 text-xs text-[var(--accent-danger)]">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* 主拾音开关按钮 */}
        <div className="w-full mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            className="flex-1 flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl text-base font-bold transition-all active:scale-[0.98] shadow-sm"
            style={{
              backgroundColor: isListening ? 'var(--accent-danger)' : 'var(--accent-primary)',
              color: '#ffffff',
            }}
          >
            {isListening ? <MicOff size={20} /> : <Mic size={20} />}
            <span>{isListening ? '停止调音拾音' : '开始麦克风调音'}</span>
          </button>

          {playingFreq !== null && (
            <button
              type="button"
              onClick={handleStopReference}
              title="停止参考音"
              className="flex items-center justify-center gap-1.5 py-3.5 px-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-elevated)] text-sm font-semibold text-[var(--text-primary)] active:scale-95"
            >
              <VolumeX size={18} />
              <span>静音</span>
            </button>
          )}
        </div>
      </div>

      {/* 乐器弦位与参考标准音 */}
      <StringSelector
        strings={preset.strings}
        a4={a4}
        matchedStringId={detection?.matchedString?.id ?? null}
        lockedStringId={lockedStringId}
        playingFreq={playingFreq}
        onToggleLock={handleToggleLock}
        onPlayReference={handlePlayReference}
      />

      {/* 音名对照表 */}
      <NoteReferenceTable activeNoteName={detection?.noteInfo.noteName ?? null} />
    </div>
  );
}
