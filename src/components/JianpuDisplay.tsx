import type { JianpuNote } from '../data/erhuNotation';

interface JianpuDisplayProps {
  note: JianpuNote | null;
  keyLabel?: string;
}

/** 简谱音符渲染组件：用精确圆点呈现高音点与低音点，避免字符错位 */
export function JianpuDisplay({ note, keyLabel }: JianpuDisplayProps) {
  if (!note) {
    return (
      <div className="flex flex-col items-center justify-center min-w-[76px] px-3 py-2 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-elevated)]/60">
        <span className="text-[11px] text-[var(--text-muted)]">简谱</span>
        <span className="text-2xl font-bold text-[var(--text-muted)] leading-tight mt-0.5">--</span>
      </div>
    );
  }

  const highDots = Math.max(0, Math.min(2, note.octaveOffset));
  const lowDots = Math.max(0, Math.min(2, -note.octaveOffset));

  return (
    <div className="flex flex-col items-center justify-center min-w-[76px] px-3 py-1.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-elevated)]">
      {keyLabel && (
        <span className="text-[10px] tracking-wider text-[var(--text-muted)] mb-0.5">
          {keyLabel}
        </span>
      )}
      {/* 高音点 */}
      <div className="h-2.5 flex items-center justify-center gap-1">
        {Array.from({ length: highDots }).map((_, idx) => (
          <span
            key={idx}
            className="w-1.5 h-1.5 rounded-full bg-[var(--accent-warm)]"
          />
        ))}
      </div>

      {/* 升降号 + 主数字 */}
      <div className="relative flex items-start justify-center leading-none">
        {note.accidental && (
          <span className="text-xs font-bold text-[var(--accent-warm)] mr-0.5 mt-0.5">
            {note.accidental === '#' ? '♯' : '♭'}
          </span>
        )}
        <span className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          {note.degree}
        </span>
      </div>

      {/* 低音点 */}
      <div className="h-2.5 flex items-center justify-center gap-1 mt-0.5">
        {Array.from({ length: lowDots }).map((_, idx) => (
          <span
            key={idx}
            className="w-1.5 h-1.5 rounded-full bg-[var(--accent-warm)]"
          />
        ))}
      </div>
    </div>
  );
}
