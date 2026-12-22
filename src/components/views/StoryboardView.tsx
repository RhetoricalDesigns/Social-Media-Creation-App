import React, { useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { ASPECT_RATIOS } from '../../config/formats';
import { getSceneStartMs, renderReelFrame } from '../../engine/reelRenderer';
import type { ReelProject } from '../../types/reel';

interface MiniSceneCanvasProps {
  project: ReelProject;
  sceneIndex: number;
}

const MiniSceneCanvas: React.FC<MiniSceneCanvasProps> = ({ project, sceneIndex }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const ratioCfg = ASPECT_RATIOS[project.ratio];

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = ratioCfg.width;
    canvas.height = ratioCfg.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const startMs = getSceneStartMs(project.scenes, sceneIndex);
    const durMs = project.scenes[sceneIndex].duration * 1000;
    renderReelFrame(ctx, project, startMs + Math.min(durMs * 0.55, durMs - 100), {
      includeGuides: false,
    });
  }, [project, sceneIndex, ratioCfg.width, ratioCfg.height]);

  return (
    <canvas
      ref={ref}
      style={{ aspectRatio: ratioCfg.aspectCss }}
      className="w-full block rounded-lg bg-[#08080a] border border-[#2a2a32]"
    />
  );
};

interface StoryboardViewProps {
  project: ReelProject;
  selectedIdx: number;
  onEditScene: (idx: number) => void;
  onAddScene: () => void;
  onDuplicateScene: (idx: number) => void;
  onDeleteScene: (idx: number) => void;
  onMoveScene: (fromIdx: number, toIdx: number) => void;
  onExportContactSheet: () => void;
}

export const StoryboardView: React.FC<StoryboardViewProps> = ({
  project,
  selectedIdx,
  onEditScene,
  onAddScene,
  onDuplicateScene,
  onDeleteScene,
  onMoveScene,
  onExportContactSheet,
}) => {
  const totalSec = project.scenes.reduce((s, sc) => s + sc.duration, 0);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#222228]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f4f4f5]">
            Storyboard
          </h1>
          <p className="text-[13px] text-[#b0b0ba] mt-1 font-mono tabular-nums">
            {project.scenes.length} scenes · {totalSec.toFixed(1)}s · {project.ratio} · {project.transition}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportContactSheet}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2c2c35] bg-[#16161a] hover:bg-[#222228] text-[13px] font-medium text-[#e4e4e7] transition cursor-pointer"
          >
            <ImageIcon className="w-4 h-4" />
            Export Contact Sheet
          </button>
          <button
            type="button"
            onClick={onAddScene}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f4f4f5] hover:bg-white text-[#0e0e10] text-[13px] font-semibold transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Scene
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {project.scenes.map((scene, idx) => {
          const isCurrent = idx === selectedIdx;
          return (
            <article
              key={scene.id}
              className={`bg-[#151518] border rounded-xl p-3.5 space-y-3 transition ${
                isCurrent ? 'border-[#f4f4f5]/50' : 'border-[#24242b] hover:border-[#3c3c45]'
              }`}
            >
              <button
                type="button"
                onClick={() => onEditScene(idx)}
                className="w-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f59e0b] rounded-lg"
              >
                <MiniSceneCanvas project={project} sceneIndex={idx} />
              </button>

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#f4f4f5] truncate">
                    {idx + 1}. {scene.name || 'Untitled'}
                  </p>
                  <p className="text-xs text-[#a1a1aa] font-mono tabular-nums mt-0.5">
                    {scene.duration.toFixed(1)}s · {scene.position}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEditScene(idx)}
                  className="text-[13px] font-medium text-[#e4e4e7] hover:text-white underline-offset-2 hover:underline cursor-pointer shrink-0"
                >
                  Edit
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#222228]">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveScene(idx, idx - 1)}
                    aria-label="Move scene earlier"
                    className="p-1.5 rounded hover:bg-[#222228] text-[#a1a1aa] hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === project.scenes.length - 1}
                    onClick={() => onMoveScene(idx, idx + 1)}
                    aria-label="Move scene later"
                    className="p-1.5 rounded hover:bg-[#222228] text-[#a1a1aa] hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDuplicateScene(idx)}
                    aria-label="Duplicate scene"
                    className="p-1.5 rounded hover:bg-[#222228] text-[#a1a1aa] hover:text-white cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={project.scenes.length <= 1}
                    onClick={() => onDeleteScene(idx)}
                    aria-label="Delete scene"
                    className="p-1.5 rounded hover:bg-[#2c1a1c] text-[#a1a1aa] hover:text-[#f08080] disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
