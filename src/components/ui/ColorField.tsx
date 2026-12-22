import React from 'react';

interface ColorFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

export const ColorField: React.FC<ColorFieldProps> = ({
  id,
  label,
  value,
  onChange,
}) => {
  return (
    <label
      htmlFor={id}
      className="flex items-center justify-between gap-2 bg-[#121215] border border-[#26262b] hover:border-[#3c3c45] rounded-lg px-3 py-2 cursor-pointer transition"
    >
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-[#c8c8d0] truncate">
          {label}
        </span>
        <span className="block font-mono text-xs text-[#a1a1aa] uppercase">
          {value}
        </span>
      </span>
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent shrink-0"
      />
    </label>
  );
};
