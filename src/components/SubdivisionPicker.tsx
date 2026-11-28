import { SUBDIVISION_LABELS, type Subdivision } from '../audio/metronomeEngine';

interface SubdivisionPickerProps {
  value: Subdivision;
  onChange: (sub: Subdivision) => void;
}

export function SubdivisionPicker({ value, onChange }: SubdivisionPickerProps) {
  return (
    <div className="w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3">
      <div className="text-xs font-medium text-[var(--text-secondary)] mb-2 px-1">
        节奏细分
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {SUBDIVISION_LABELS.map((item) => {
          const active = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className="flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all active:scale-95"
              style={{
                borderColor: active ? 'var(--accent-primary)' : 'var(--border-color)',
                backgroundColor: active ? 'var(--accent-primary-soft)' : 'var(--bg-elevated)',
                color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
              }}
            >
              <span className="text-base leading-none font-semibold">{item.symbol}</span>
              <span className="text-[10px] mt-1 font-medium whitespace-nowrap">{item.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
