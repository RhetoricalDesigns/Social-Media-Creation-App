import React from 'react';
import { PRODUCT_CONFIG } from '../../config/product.config';
import type { WorkspaceView } from '../../types/reel';

interface HeaderBarProps {
  activeView: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
  onOpenExport: () => void;
}

const NAV_ITEMS: { id: WorkspaceView; label: string }[] = [
  { id: 'editor', label: 'Editor' },
  { id: 'storyboard', label: 'Storyboard' },
  { id: 'templates', label: 'Templates' },
  { id: 'projects', label: 'Projects' },
];

export const HeaderBar: React.FC<HeaderBarProps> = ({
  activeView,
  onChangeView,
  onOpenExport,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#0e0e10]/95 backdrop-blur-md border-b border-[#222228]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single wordmark driven by product.config.ts */}
        <button
          type="button"
          onClick={() => onChangeView('editor')}
          className="text-lg font-bold tracking-tight text-[#f4f4f5] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f59e0b] focus-visible:outline-offset-4 rounded"
        >
          {PRODUCT_CONFIG.shortName}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Workspace navigation"
          className="flex items-center gap-4 sm:gap-7 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative py-1 text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f59e0b] focus-visible:outline-offset-4 rounded ${
                  active ? 'text-[#f4f4f5]' : 'text-[#b0b0ba] hover:text-[#f4f4f5]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#f4f4f5]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: One primary action */}
        <button
          type="button"
          onClick={onOpenExport}
          className="px-4 py-2 rounded-lg bg-[#f4f4f5] hover:bg-white text-[#0e0e10] text-[13px] font-semibold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f59e0b] focus-visible:outline-offset-2"
        >
          Export Reel
        </button>
      </div>
    </header>
  );
};
