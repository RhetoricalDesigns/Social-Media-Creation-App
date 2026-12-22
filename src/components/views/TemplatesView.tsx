import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ASPECT_RATIOS } from '../../config/formats';
import { STARTER_TEMPLATES, createProjectFromTemplate } from '../../config/presets';
import { renderReelFrame } from '../../engine/reelRenderer';
import type { ReelTemplate } from '../../types/reel';

const TemplateThumb: React.FC<{ template: ReelTemplate }> = ({ template }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const ratioCfg = ASPECT_RATIOS[template.ratio];

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = ratioCfg.width;
    canvas.height = ratioCfg.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sampleProj = createProjectFromTemplate(template);
    renderReelFrame(ctx, sampleProj, 1600, { includeGuides: false });
  }, [template, ratioCfg.width, ratioCfg.height]);

  return (
    <div className="w-full h-56 rounded-lg overflow-hidden bg-[#0a0a0c] border border-[#24242b] flex items-center justify-center p-3">
      <canvas
        ref={ref}
        style={{ aspectRatio: ratioCfg.aspectCss }}
        className="max-h-full max-w-full rounded shadow-md block"
      />
    </div>
  );
};

interface TemplatesViewProps {
  onUseTemplate: (template: ReelTemplate) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({ onUseTemplate }) => {
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(STARTER_TEMPLATES.map((t) => t.category)))],
    []
  );
  const [filter, setFilter] = useState('All');

  const filtered =
    filter === 'All'
      ? STARTER_TEMPLATES
      : STARTER_TEMPLATES.filter((t) => t.category === filter);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#222228]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f4f4f5]">
            Templates
          </h1>
          <p className="text-[15px] text-[#b0b0ba] mt-1">
            Brand-neutral starting layouts built for rapid reuse across campaigns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#151518] border border-[#24242b]">
          {categories.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#26262c] text-[#f4f4f5]'
                    : 'text-[#b0b0ba] hover:text-[#f4f4f5]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((tpl) => {
          const totalSec = tpl.scenes.reduce((s, sc) => s + sc.duration, 0);
          return (
            <article
              key={tpl.id}
              className="bg-[#151518] border border-[#24242b] hover:border-[#3c3c45] rounded-xl p-4 flex flex-col gap-4 transition"
            >
              <TemplateThumb template={tpl} />

              <div className="space-y-1.5 flex-1">
                <p className="text-xs font-mono tabular-nums text-[#a1a1aa]">
                  {tpl.category} · {tpl.ratio} · {tpl.scenes.length} scenes · {totalSec.toFixed(1)}s
                </p>
                <h2 className="text-base font-semibold text-[#f4f4f5]">
                  {tpl.name}
                </h2>
                <p className="text-sm leading-relaxed text-[#b4b4bc]">
                  {tpl.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onUseTemplate(tpl)}
                className="w-full py-2.5 px-4 rounded-lg bg-[#24242a] hover:bg-[#f4f4f5] text-[#f4f4f5] hover:text-[#0e0e10] text-sm font-semibold transition cursor-pointer"
              >
                Use Template
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
};
