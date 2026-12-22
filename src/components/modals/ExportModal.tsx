import React, { useEffect, useRef, useState } from 'react';
import { Download, Film, Grid2x2, Image as ImageIcon, X } from 'lucide-react';
import { ASPECT_RATIOS } from '../../config/formats';
import { PRODUCT_CONFIG } from '../../config/product.config';
import {
  exportContactSheetPng,
  exportFramePng,
  exportReelVideo,
  isAudioMuxSupported,
  pickSupportedMime,
} from '../../engine/videoExporter';
import type { AudioTrackState, ExportOptions, ReelProject } from '../../types/reel';
import { SegmentedControl } from '../ui/SegmentedControl';
import { ToggleSwitch } from '../ui/ToggleSwitch';

interface ExportModalProps {
  open: boolean;
  project: ReelProject;
  audioState: AudioTrackState;
  currentTimeMs: number;
  selectedSceneIdx: number;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  project,
  audioState,
  currentTimeMs,
  selectedSceneIdx,
  onClose,
  onNotify,
}) => {
  const [resolution, setResolution] = useState<'full' | 'draft'>('full');
  const [fps, setFps] = useState<'24' | '30' | '60'>('30');
  const [includeAudio, setIncludeAudio] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [audioWarning, setAudioWarning] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;
    setAudioWarning(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !exporting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, exporting, onClose]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  if (!open) return null;

  const ratioCfg = ASPECT_RATIOS[project.ratio];
  const scale = resolution === 'full' ? 1 : 0.6667;
  const outW = Math.round((ratioCfg.width * scale) / 2) * 2;
  const outH = Math.round((ratioCfg.height * scale) / 2) * 2;
  const totalSec = project.scenes.reduce((sum, s) => sum + s.duration, 0);
  const hasAudio = Boolean(audioState.src && !audioState.muted && audioState.volume > 0);
  const audioMuxOk = isAudioMuxSupported();
  const supported = pickSupportedMime(hasAudio && includeAudio && audioMuxOk);

  const handleExportPng = () => {
    try {
      const name = exportFramePng(project, currentTimeMs, selectedSceneIdx);
      onNotify(`Saved frame as ${name}`);
    } catch {
      onNotify('Could not export PNG frame in this browser.');
    }
  };

  const handleExportSheet = () => {
    try {
      const name = exportContactSheetPng(project);
      onNotify(`Saved contact sheet as ${name}`);
    } catch {
      onNotify('Could not export storyboard sheet.');
    }
  };

  const handleExportVideo = async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    setExporting(true);
    setProgress(0);
    setAudioWarning(null);

    const options: ExportOptions = {
      resolutionScale: resolution === 'full' ? 1 : 0.6667,
      fps: Number(fps) as 24 | 30 | 60,
      includeAudio: hasAudio && includeAudio,
    };

    try {
      const result = await exportReelVideo(
        project,
        options,
        audioState,
        (ratio) => setProgress(ratio),
        controller.signal
      );
      if (result.audioNotice) {
        setAudioWarning(result.audioNotice);
        onNotify(result.audioNotice);
      } else {
        onNotify(
          `Exported ${result.filename} (${result.format.toUpperCase()}${
            result.audioIncluded ? ' with audio' : ''
          }).`
        );
      }
      setExporting(false);
      setProgress(0);
    } catch (err) {
      setExporting(false);
      setProgress(0);
      if (err instanceof Error && err.message === 'Export cancelled.') {
        onNotify('Video export cancelled.');
      } else {
        onNotify('Video export failed in this browser. Try Chrome or Edge desktop.');
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exportModalTitle"
      onClick={() => {
        if (!exporting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-[#151518] border border-[#2c2c35] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#222228] flex items-center justify-between gap-3">
          <div>
            <h2 id="exportModalTitle" className="text-lg font-semibold text-[#f4f4f5]">
              Export Reel
            </h2>
            <p className="text-xs font-mono tabular-nums text-[#a1a1aa] mt-0.5">
              {project.ratio} · {totalSec.toFixed(1)}s · {project.scenes.length} scenes
            </p>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 rounded-lg text-[#b0b0ba] hover:text-white hover:bg-[#222228] disabled:opacity-40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportPng}
              className="flex items-start gap-3 p-4 rounded-xl border border-[#2a2a32] hover:border-[#454552] bg-[#111114] text-left transition cursor-pointer disabled:opacity-45"
            >
              <ImageIcon className="w-4 h-4 text-[#e4e4e7] mt-0.5 shrink-0" />
              <span>
                <span className="block text-sm font-semibold text-[#f4f4f5]">
                  Current Frame PNG
                </span>
                <span className="block text-xs font-mono tabular-nums text-[#a1a1aa] mt-0.5">
                  {ratioCfg.width}×{ratioCfg.height}
                </span>
              </span>
            </button>

            <button
              type="button"
              disabled={exporting}
              onClick={handleExportSheet}
              className="flex items-start gap-3 p-4 rounded-xl border border-[#2a2a32] hover:border-[#454552] bg-[#111114] text-left transition cursor-pointer disabled:opacity-45"
            >
              <Grid2x2 className="w-4 h-4 text-[#e4e4e7] mt-0.5 shrink-0" />
              <span>
                <span className="block text-sm font-semibold text-[#f4f4f5]">
                  Contact Sheet PNG
                </span>
                <span className="block text-xs text-[#a1a1aa] mt-0.5">
                  All {project.scenes.length} scenes together
                </span>
              </span>
            </button>
          </div>

          <div className="space-y-4 pt-5 border-t border-[#222228]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#f4f4f5]">
                <Film className="w-4 h-4 text-[#e4e4e7]" />
                Video Render
              </div>
              <span className="font-mono text-xs text-[#a1a1aa] uppercase">
                {supported.ext} · {outW}×{outH}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SegmentedControl
                label="Resolution"
                value={resolution}
                onChange={setResolution}
                columns={2}
                options={[
                  { id: 'full', label: 'Full HD', sublabel: `${ratioCfg.width}×${ratioCfg.height}` },
                  { id: 'draft', label: 'Draft', sublabel: 'Faster' },
                ]}
              />

              <SegmentedControl
                label="Frame Rate"
                value={fps}
                onChange={setFps}
                columns={3}
                options={[
                  { id: '24', label: '24' },
                  { id: '30', label: '30' },
                  { id: '60', label: '60' },
                ]}
              />
            </div>

            {hasAudio && (
              <div className="pt-1 border-t border-[#222228]">
                <ToggleSwitch
                  id="exportIncludeAudio"
                  label="Mix background audio track"
                  description={
                    audioMuxOk
                      ? `${audioState.fileName} (with fade-in/out)`
                      : 'Audio muxing is unavailable in this browser; video-only fallback applies'
                  }
                  checked={includeAudio && audioMuxOk}
                  onChange={(v) => setIncludeAudio(v)}
                />
              </div>
            )}

            {audioWarning && (
              <div className="rounded-lg border border-[#544021] bg-[#211a10] px-4 py-3 text-[13px] text-[#f3d49b]">
                {audioWarning}
              </div>
            )}

            {exporting ? (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#e4e4e7]">Rendering video in real time…</span>
                  <span className="font-mono tabular-nums text-[#f4f4f5]">
                    {Math.round(progress * 100)}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#24242b] overflow-hidden">
                  <div
                    className="h-full bg-[#f4f4f5] transition-[width] duration-100"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="w-full py-2.5 rounded-lg border border-[#3a3a45] text-sm font-medium text-[#e4e4e7] hover:text-white transition cursor-pointer"
                >
                  Cancel Export
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleExportVideo}
                className="w-full py-3 px-4 rounded-lg bg-[#f4f4f5] hover:bg-white text-[#0e0e10] text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export {supported.ext.toUpperCase()} Video
              </button>
            )}

            <div className="space-y-1 text-xs leading-relaxed text-[#a1a1aa]">
              <p>Safe-zone guides and social UI previews are automatically excluded from all exports.</p>
              {PRODUCT_CONFIG.license.mode === 'freemium' && (
                <p className="text-[#e4e4e7]">
                  Demo watermark mode is enabled ({PRODUCT_CONFIG.license.watermarkText}). Change{' '}
                  <span className="font-mono">license.mode</span> in{' '}
                  <span className="font-mono">src/config/product.config.ts</span> for clean white-label output.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
