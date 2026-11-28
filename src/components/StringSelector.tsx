import { Volume2, Check } from 'lucide-react';
import { midiToFrequency, type InstrumentString } from '../audio/noteUtils';

interface StringSelectorProps {
  strings: InstrumentString[];
  a4: number;
  matchedStringId: string | null;
  lockedStringId: string | null;
  playingFreq: number | null;
  onToggleLock: (stringId: string) => void;
  onPlayReference: (freq: number) => void;
}

export function StringSelector({
  strings,
  a4,
  matchedStringId,
  lockedStringId,
  playingFreq,
  onToggleLock,
  onPlayReference,
}: StringSelectorProps) {
  if (strings.length === 0) return null;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3">
      <div className="flex items-center justify-between mb-2.5 px-1">
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          点击弦位选中调音 · 点喇叭听参考音
        </span>
        {lockedStringId && (
          <button
            type="button"
            onClick={() => onToggleLock(lockedStringId)}
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
          >
            恢复自动识别
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {strings.map((str) => {
          const freq = midiToFrequency(str.midi, a4);
          const isMatched = matchedStringId === str.id;
          const isLocked = lockedStringId === str.id;
          const isPlaying = playingFreq !== null && Math.abs(playingFreq - freq) < 0.2;

          return (
            <div
              key={str.id}
              className="flex items-center rounded-xl border transition-all overflow-hidden"
              style={{
                borderColor: isLocked
                  ? 'var(--accent-warm)'
                  : isMatched
                    ? 'var(--accent-primary)'
                    : 'var(--border-color)',
                backgroundColor: isLocked
                  ? 'var(--accent-warm-soft)'
                  : isMatched
                    ? 'var(--bg-elevated)'
                    : 'var(--bg-primary)',
              }}
            >
              {/* 点击弦位主体：选中 / 取消选中此弦进行调音 */}
              <button
                type="button"
                onClick={() => onToggleLock(str.id)}
                title={isLocked ? '点击取消选中，恢复自动识别' : '点击选中此弦进行调音'}
                className="flex-1 flex items-center gap-2 px-3 py-2.5 text-left active:scale-[0.98] transition-transform min-w-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="text-sm font-bold"
                      style={{
                        color: isLocked ? 'var(--accent-warm)' : 'var(--text-primary)',
                      }}
                    >
                      {str.noteName}
                    </span>
                    <span className="text-xs text-[var(--text-secondary)] truncate">
                      {str.label}
                    </span>
                    {isLocked && (
                      <Check size={13} className="text-[var(--accent-warm)] shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {freq.toFixed(1)} Hz
                  </div>
                </div>
              </button>

              {/* 独立喇叭按钮：仅点击此按钮时播放/停止参考标准音 */}
              <button
                type="button"
                onClick={() => onPlayReference(freq)}
                title={isPlaying ? '点击停止参考音' : '点击播放参考标准音'}
                aria-label={`${str.label} ${str.noteName} 播放参考音`}
                className="px-3 py-3 border-l border-[var(--border-color)]/60 transition-colors active:scale-95"
                style={{
                  backgroundColor: isPlaying ? 'var(--accent-primary-soft)' : 'transparent',
                  color: isPlaying ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}
              >
                <Volume2 size={17} className={isPlaying ? 'animate-pulse' : ''} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
