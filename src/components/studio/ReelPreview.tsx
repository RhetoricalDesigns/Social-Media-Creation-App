import React, { useEffect, useRef } from 'react';
import { Play } from 'lucide-react';
import { ASPECT_RATIOS } from '../../config/formats';
import { renderReelFrame } from '../../engine/reelRenderer';
import type { ReelProject } from '../../types/reel';

interface ReelPreviewProps {
  project: ReelProject;
  currentTimeMs: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
}

export const ReelPreview: React.FC<ReelPreviewProps> = ({
  project,
  currentTimeMs,
  isPlaying,
  onTogglePlay,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ratioCfg = ASPECT_RATIOS[project.ratio];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== ratioCfg.width || canvas.height !== ratioCfg.height) {
      canvas.width = ratioCfg.width;
      canvas.height = ratioCfg.height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderReelFrame(ctx, project, currentTimeMs, { includeGuides: true });
  }, [project, currentTimeMs, ratioCfg.width, ratioCfg.height]);

  return (
    <div className="w-full flex flex-col items-center">
      <div
        style={{
          aspectRatio: ratioCfg.aspectCss,
          maxWidth: ratioCfg.previewMaxWidth,
        }}
        className="group relative w-full rounded-2xl overflow-hidden bg-[#08080a] border border-[#2a2a32] shadow-[0_24px_64px_rgba(0,0,0,0.65)] transition-[max-width,aspect-ratio] duration-200"
      >
        <canvas
          ref={canvasRef}
          width={ratioCfg.width}
          height={ratioCfg.height}
          className="w-full h-full block"
        />

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
          className="absolute inset-0 w-full h-full cursor-pointer flex items-center justify-center focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#f59e0b]"
        >
          {!isPlaying && (
            <span className="w-14 h-14 rounded-full bg-black/60 backdrop-blur-sm border border-white/30 text-white flex items-center justify-center transition-opacity">
              <Play className="w-6 h-6 ml-0.5 fill-current" />
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
