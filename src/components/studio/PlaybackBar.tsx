import React from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { ASPECT_RATIOS } from '../../config/formats';
import { getSceneAtTime } from '../../engine/reelRenderer';
import type { ReelProject } from '../../types/reel';

interface PlaybackBarProps {
  project: ReelProject;
  currentTimeMs: number;
  totalMs: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (timeMs: number) => void;
  onJumpScene: (idx: number) => void;
}

export const PlaybackBar: React.FC<PlaybackBarProps> = ({
  project,
  currentTimeMs,
  totalMs,
  isPlaying,
  onTogglePlay,
  onRestart,
  onSeek,
  onJumpScene,
}) => {
  const ratioCfg = ASPECT_RATIOS[project.ratio];
  const timing = getSceneAtTime(project.scenes, currentTimeMs);

  return (
    <div className="w-full max-w-[520px] space-y-3 pt-1">
      <div className="space-y-1">
        <input
          type="range"
          min={0}
          max={totalMs}
          step={20}
          value={Math.round(currentTimeMs)}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Timeline scrubber"
          className="studio-slider"
        />
        <div className="flex items-center justify-between text-[13px] font-mono tabular-nums text-[#b0b0ba]">
          <span>{(currentTimeMs / 1000).toFixed(1)}s</span>
          <span className="font-sans text-[#e4e4e7]">
            Scene {timing.index + 1} of {project.scenes.length}
            <span className="mx-1.5 text-[#a1a1aa]" aria-hidden="true">·</span>
            {ratioCfg.width}×{ratioCfg.height}
          </span>
          <span>{(totalMs / 1000).toFixed(1)}s</span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={onRestart}
          title="Restart (R)"
          aria-label="Restart playback"
          className="p-2.5 rounded-lg bg-[#16161a] hover:bg-[#222228] border border-[#26262d] text-[#d4d4d8] transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onJumpScene(Math.max(0, timing.index - 1))}
          title="Previous scene (Left Arrow)"
          aria-label="Previous scene"
          className="p-2.5 rounded-lg bg-[#16161a] hover:bg-[#222228] border border-[#26262d] text-[#d4d4d8] transition cursor-pointer"
        >
          <SkipBack className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          className="px-5 py-2.5 rounded-lg bg-[#f4f4f5] hover:bg-white text-[#0e0e10] text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
        >
          {isPlaying ? (
            <>
              <Pause className="w-4 h-4 fill-current" />
              Pause
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              Play
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onJumpScene(Math.min(project.scenes.length - 1, timing.index + 1))}
          title="Next scene (Right Arrow)"
          aria-label="Next scene"
          className="p-2.5 rounded-lg bg-[#16161a] hover:bg-[#222228] border border-[#26262d] text-[#d4d4d8] transition cursor-pointer"
        >
          <SkipForward className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
