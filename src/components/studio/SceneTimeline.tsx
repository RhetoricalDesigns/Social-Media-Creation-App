import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  Trash2,
} from 'lucide-react';
import type { ReelScene } from '../../types/reel';

interface SceneTimelineProps {
  scenes: ReelScene[];
  selectedIdx: number;
  onSelect: (idx: number) => void;
  onAdd: () => void;
  onDuplicate: (idx: number) => void;
  onDelete: (idx: number) => void;
  onMove: (fromIdx: number, toIdx: number) => void;
}

export const SceneTimeline: React.FC<SceneTimelineProps> = ({
  scenes,
  selectedIdx,
  onSelect,
  onAdd,
  onDuplicate,
  onDelete,
  onMove,
}) => {
  const totalSec = scenes.reduce((acc, s) => acc + s.duration, 0);

  return (
    <div className="w-full space-y-2.5 pt-3 border-t border-[#222228]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[13px] text-[#b0b0ba]">
          <span className="font-semibold text-[#f4f4f5]">Scenes</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {scenes.length} total
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{totalSec.toFixed(1)}s</span>
        </div>

        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181c] hover:bg-[#232329] border border-[#2a2a32] text-[13px] font-medium text-[#e4e4e7] transition cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Scene
        </button>
      </div>

      <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
        {scenes.map((scene, idx) => {
          const active = idx === selectedIdx;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => onSelect(idx)}
              className={`min-w-[136px] max-w-[172px] flex-1 text-left px-3 py-2.5 rounded-lg border transition cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#f59e0b] ${
                active
                  ? 'bg-[#202026] border-[#f4f4f5]/60 text-[#ffffff]'
                  : 'bg-[#141417] border-[#24242b] text-[#b4b4bc] hover:border-[#3a3a44] hover:text-[#f4f4f5]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="flex items-center gap-1.5 text-xs font-mono tabular-nums">
                  <span
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: scene.accentColor }}
                    aria-hidden="true"
                  />
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-xs font-mono tabular-nums text-[#a1a1aa]">
                  {scene.duration.toFixed(1)}s
                </span>
              </div>
              <div className="text-[13px] font-medium truncate">
                {scene.name || scene.headline || `Scene ${idx + 1}`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected scene quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={selectedIdx <= 0}
            onClick={() => onMove(selectedIdx, selectedIdx - 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#26262d] bg-[#141417] text-[#e4e4e7] hover:bg-[#202026] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Earlier
          </button>
          <button
            type="button"
            disabled={selectedIdx >= scenes.length - 1}
            onClick={() => onMove(selectedIdx, selectedIdx + 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#26262d] bg-[#141417] text-[#e4e4e7] hover:bg-[#202026] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
          >
            Later
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onDuplicate(selectedIdx)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#26262d] bg-[#141417] text-[#e4e4e7] hover:bg-[#202026] transition cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Duplicate
          </button>
          <button
            type="button"
            disabled={scenes.length <= 1}
            onClick={() => onDelete(selectedIdx)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#26262d] bg-[#141417] text-[#f59d9d] hover:bg-[#2b191a] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};
