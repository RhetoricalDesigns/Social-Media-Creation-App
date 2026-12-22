import React from 'react';

export interface SegmentOption<T extends string> {
  id: T;
  label: string;
  sublabel?: string;
}

interface SegmentedControlProps<T extends string> {
  label?: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  columns?: 2 | 3 | 4 | 5;
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  columns,
}: SegmentedControlProps<T>): React.ReactElement {
  const gridClass =
    columns === 5
      ? 'grid grid-cols-3 sm:grid-cols-5 gap-1.5'
      : columns === 4
      ? 'grid grid-cols-2 sm:grid-cols-4 gap-1.5'
      : columns === 3
      ? 'grid grid-cols-3 gap-1.5'
      : columns === 2
      ? 'grid grid-cols-2 gap-1.5'
      : 'flex flex-wrap gap-1.5';

  return (
    <div className="space-y-2">
      {label && (
        <span className="block text-sm font-medium text-[#c8c8d0]">{label}</span>
      )}
      <div className={gridClass} role="radiogroup" aria-label={label}>
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(opt.id)}
              className={`px-3 py-2.5 rounded-lg border text-[13px] transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f59e0b] focus-visible:outline-offset-1 ${
                active
                  ? 'bg-[#26262c] border-[#f4f4f5]/50 text-[#ffffff] font-semibold'
                  : 'bg-[#121215] border-[#26262b] text-[#b4b4bc] hover:text-[#f4f4f5] hover:border-[#3c3c45]'
              }`}
            >
              <span className="block whitespace-nowrap">{opt.label}</span>
              {opt.sublabel && (
                <span className="block font-mono text-xs font-normal text-[#a1a1aa] mt-0.5 tabular-nums whitespace-nowrap">
                  {opt.sublabel}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
