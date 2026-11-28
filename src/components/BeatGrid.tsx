import type { BeatLevel } from '../audio/metronomeEngine';

interface BeatGridProps {
  beatLevels: BeatLevel[];
  activeBeatIndex: number;
  isPlaying: boolean;
  onCycleBeat: (index: number) => void;
}

const LEVEL_LABEL: Record<BeatLevel, string> = {
  accent: '强',
  subAccent: '次',
  normal: '弱',
  mute: '休',
};

export function BeatGrid({
  beatLevels,
  activeBeatIndex,
  isPlaying,
  onCycleBeat,
}: BeatGridProps) {
  const colsClass =
    beatLevels.length <= 4
      ? 'grid-cols-4'
      : beatLevels.length <= 6
        ? 'grid-cols-6'
        : 'grid-cols-6';

  return (
    <div className="w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3">
      <div className="flex items-center justify-between mb-2.5 px-1">
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          节拍重音格子（点击切换：强 / 次强 / 弱 / 静音）
        </span>
      </div>

      <div className={`grid ${colsClass} gap-2`}>
        {beatLevels.map((level, index) => {
          const isCurrent = isPlaying && activeBeatIndex === index;
          const barCount = level === 'accent' ? 3 : level === 'subAccent' ? 2 : level === 'normal' ? 1 : 0;

          return (
            <button
              key={index}
              type="button"
              onClick={() => onCycleBeat(index)}
              className="flex flex-col items-center justify-between h-16 rounded-xl border p-2 transition-all active:scale-95"
              style={{
                borderColor: isCurrent
                  ? level === 'accent'
                    ? 'var(--accent-warm)'
                    : 'var(--accent-primary)'
                  : 'var(--border-color)',
                backgroundColor: isCurrent
                  ? level === 'accent'
                    ? 'var(--accent-warm-soft)'
                    : 'var(--accent-primary-soft)'
                  : level === 'mute'
                    ? 'var(--bg-primary)'
                    : 'var(--bg-elevated)',
                transform: isCurrent ? 'scale(1.04)' : 'scale(1)',
                opacity: level === 'mute' ? 0.5 : 1,
              }}
            >
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                {index + 1} · {LEVEL_LABEL[level]}
              </span>

              {/* 强弱柱状指示 */}
              <div className="flex items-end justify-center gap-1 h-5">
                {barCount === 0 ? (
                  <span className="text-xs text-[var(--text-muted)]">—</span>
                ) : (
                  [1, 2, 3].map((bar) => (
                    <span
                      key={bar}
                      className="w-2 rounded-full transition-colors"
                      style={{
                        height: `${bar * 5 + 3}px`,
                        backgroundColor:
                          bar <= barCount
                            ? level === 'accent'
                              ? 'var(--accent-warm)'
                              : 'var(--accent-primary)'
                            : 'var(--border-color)',
                      }}
                    />
                  ))
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
