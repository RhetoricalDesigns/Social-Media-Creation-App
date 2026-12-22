import React from 'react';

interface ToggleSwitchProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  description?: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  id,
  label,
  checked,
  onChange,
  description,
}) => {
  return (
    <label
      htmlFor={id}
      className="flex items-center justify-between gap-3 py-1.5 cursor-pointer select-none"
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium text-[#e4e4e7]">{label}</span>
        {description && (
          <span className="block text-xs text-[#a1a1aa] mt-0.5">{description}</span>
        )}
      </span>
      <span className="relative inline-flex items-center shrink-0">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <span className="w-9 h-5 rounded-full bg-[#27272e] border border-[#36363f] peer-checked:bg-[#f4f4f5] peer-checked:border-[#f4f4f5] peer-focus-visible:outline-2 peer-focus-visible:outline-[#f59e0b] peer-focus-visible:outline-offset-2 transition-colors" />
        <span className="w-3.5 h-3.5 rounded-full bg-[#a1a1aa] peer-checked:bg-[#0e0e10] absolute left-0.5 peer-checked:translate-x-4 transition-transform duration-150" />
      </span>
    </label>
  );
};
