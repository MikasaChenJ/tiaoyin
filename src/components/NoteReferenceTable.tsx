interface NoteReferenceTableProps {
  /** 当前检测到的基础音名（如 C、C#、A），用于高亮对应音级 */
  activeNoteName?: string | null;
}

const NOTE_MAPPING = [
  { letter: 'C', number: '1' },
  { letter: 'D', number: '2' },
  { letter: 'E', number: '3' },
  { letter: 'F', number: '4' },
  { letter: 'G', number: '5' },
  { letter: 'A', number: '6' },
  { letter: 'B', number: '7' },
] as const;

/** 音名对照表（C D E F G A B ↔ 1 2 3 4 5 6 7） */
export function NoteReferenceTable({ activeNoteName }: NoteReferenceTableProps) {
  const baseLetter = activeNoteName ? activeNoteName.charAt(0).toUpperCase() : null;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3.5">
      <div className="text-center text-xs font-bold tracking-wider text-[var(--text-secondary)] mb-2.5">
        音名对照表
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {NOTE_MAPPING.map((item) => {
          const isActive = baseLetter === item.letter;
          return (
            <div
              key={item.letter}
              className="flex flex-col items-center py-1.5 rounded-xl transition-colors"
              style={{
                backgroundColor: isActive ? 'var(--accent-primary-soft)' : 'transparent',
              }}
            >
              <span
                className="text-lg font-extrabold leading-tight font-serif"
                style={{ color: isActive ? 'var(--accent-primary)' : 'var(--text-primary)' }}
              >
                {item.letter}
              </span>
              <span
                className="text-base font-bold leading-tight mt-1 font-serif"
                style={{ color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)' }}
              >
                {item.number}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
