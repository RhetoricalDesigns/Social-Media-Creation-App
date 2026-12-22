import { ASPECT_RATIOS } from '../config/formats';
import type { AudioTrackState, ExportOptions, ReelProject } from '../types/reel';
import { getTotalDurationMs, renderContactSheet, renderReelFrame } from './reelRenderer';

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'reel-project'
  );
}

function triggerDownload(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function exportFramePng(
  project: ReelProject,
  timeMs: number,
  sceneIndex: number
): string {
  const ratioCfg = ASPECT_RATIOS[project.ratio];
  const offscreen = document.createElement('canvas');
  offscreen.width = ratioCfg.width;
  offscreen.height = ratioCfg.height;
  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas context.');
  }
  renderReelFrame(ctx, project, timeMs, { includeGuides: false });
  const filename = `${slugify(project.title)}-${project.ratio.replace(':', 'x')}-scene-${sceneIndex + 1}.png`;
  triggerDownload(offscreen.toDataURL('image/png'), filename);
  return filename;
}

export function exportContactSheetPng(project: ReelProject): string {
  const sheet = renderContactSheet(project);
  const filename = `${slugify(project.title)}-${project.ratio.replace(':', 'x')}-storyboard.png`;
  triggerDownload(sheet.toDataURL('image/png'), filename);
  return filename;
}

export interface VideoExportResult {
  filename: string;
  format: 'mp4' | 'webm';
  audioIncluded: boolean;
  audioNotice?: string;
}

export function pickSupportedMime(withAudio = false): { mime: string; ext: 'mp4' | 'webm' } {
  const audioCandidates: { mime: string; ext: 'mp4' | 'webm' }[] = [
    { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  const videoCandidates: { mime: string; ext: 'mp4' | 'webm' }[] = [
    { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];

  if (typeof MediaRecorder === 'undefined') {
    return { mime: '', ext: 'webm' };
  }

  const list = withAudio ? [...audioCandidates, ...videoCandidates] : videoCandidates;
  return list.find((c) => MediaRecorder.isTypeSupported(c.mime)) ?? { mime: '', ext: 'webm' };
}

export function isAudioMuxSupported(): boolean {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return false;
  }
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return false;
  const proto = AudioCtx.prototype as AudioContext;
  return typeof proto.createMediaStreamDestination === 'function';
}

interface PreparedAudio {
  stream: MediaStream;
  start: () => void;
  stop: () => void;
  close: () => void;
}

async function prepareAudioStream(
  audio: AudioTrackState,
  totalDurationSec: number
): Promise<PreparedAudio> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is unavailable in this browser.');
  }

  const ctx = new AudioCtx();
  const res = await fetch(audio.src as string);
  const arrayBuf = await res.arrayBuffer();
  const buffer = await ctx.decodeAudioData(arrayBuf.slice(0));

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = audio.loop;

  const gain = ctx.createGain();
  const dest = ctx.createMediaStreamDestination();
  source.connect(gain);
  gain.connect(dest);

  const targetVol = audio.muted ? 0 : Math.max(0, Math.min(1, audio.volume));
  const fadeIn = Math.min(audio.fadeInSec, totalDurationSec * 0.45);
  const fadeOut = Math.min(audio.fadeOutSec, totalDurationSec * 0.45);

  const start = () => {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    if (fadeIn > 0.02) {
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0001, targetVol), now + fadeIn);
    } else {
      gain.gain.setValueAtTime(targetVol, now);
    }

    if (fadeOut > 0.02 && totalDurationSec > fadeOut + 0.1) {
      const fadeStart = now + totalDurationSec - fadeOut;
      gain.gain.setValueAtTime(Math.max(0.0001, targetVol), Math.max(now + fadeIn, fadeStart));
      gain.gain.linearRampToValueAtTime(0.0001, now + totalDurationSec);
    }

    source.start(now, 0, totalDurationSec + 0.25);
  };

  const stop = () => {
    try {
      source.stop();
    } catch {
      // already stopped
    }
  };

  const close = () => {
    dest.stream.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
  };

  return { stream: dest.stream, start, stop, close };
}

export async function exportReelVideo(
  project: ReelProject,
  options: ExportOptions,
  audioTrack: AudioTrackState | null,
  onProgress: (ratio: number) => void,
  signal: AbortSignal
): Promise<VideoExportResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const ratioCfg = ASPECT_RATIOS[project.ratio];
  const renderCanvas = document.createElement('canvas');
  renderCanvas.width = ratioCfg.width;
  renderCanvas.height = ratioCfg.height;
  const renderCtx = renderCanvas.getContext('2d');

  const outCanvas = document.createElement('canvas');
  outCanvas.width = Math.round((ratioCfg.width * options.resolutionScale) / 2) * 2;
  outCanvas.height = Math.round((ratioCfg.height * options.resolutionScale) / 2) * 2;
  const outCtx = outCanvas.getContext('2d');

  if (!renderCtx || !outCtx || typeof outCanvas.captureStream !== 'function') {
    throw new Error('Canvas video capture is unavailable in this browser.');
  }

  const totalMs = getTotalDurationMs(project.scenes);
  const totalSec = totalMs / 1000;
  const wantsAudio = Boolean(
    options.includeAudio && audioTrack?.src && !audioTrack.muted && audioTrack.volume > 0
  );

  let preparedAudio: PreparedAudio | null = null;
  let audioNotice: string | undefined;

  if (wantsAudio && audioTrack) {
    if (!isAudioMuxSupported()) {
      audioNotice = 'Browser does not support audio mixing; exported video without audio.';
    } else {
      try {
        preparedAudio = await prepareAudioStream(audioTrack, totalSec);
      } catch {
        audioNotice = 'Audio track could not be decoded for mixing; exported video without audio.';
      }
    }
  }

  const chosen = pickSupportedMime(Boolean(preparedAudio));
  const canvasStream = outCanvas.captureStream(options.fps);
  const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
  if (preparedAudio) {
    combinedTracks.push(...preparedAudio.stream.getAudioTracks());
  }
  const combinedStream = new MediaStream(combinedTracks);

  return new Promise((resolve, reject) => {
    const recorder = chosen.mime
      ? new MediaRecorder(combinedStream, {
          mimeType: chosen.mime,
          videoBitsPerSecond: options.resolutionScale === 1 ? 6_000_000 : 3_500_000,
        })
      : new MediaRecorder(combinedStream);

    const chunks: Blob[] = [];
    let rafId = 0;
    let settled = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      canvasStream.getTracks().forEach((t) => t.stop());
      if (preparedAudio) {
        preparedAudio.stop();
        preparedAudio.close();
      }
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (recorder.state === 'recording') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      reject(new Error('Export cancelled.'));
    };

    signal.addEventListener('abort', onAbort, { once: true });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      signal.removeEventListener('abort', onAbort);
      reject(new Error('Video encoder encountered an error.'));
    };

    recorder.onstop = () => {
      if (settled) return;
      settled = true;
      cleanup();
      signal.removeEventListener('abort', onAbort);
      const blob = new Blob(chunks, {
        type: chosen.ext === 'mp4' ? 'video/mp4' : 'video/webm',
      });
      const url = URL.createObjectURL(blob);
      const filename = `${slugify(project.title)}-${project.ratio.replace(':', 'x')}.${chosen.ext}`;
      triggerDownload(url, filename);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      resolve({
        filename,
        format: chosen.ext,
        audioIncluded: Boolean(preparedAudio),
        audioNotice,
      });
    };

    renderReelFrame(renderCtx, project, 0, { includeGuides: false });
    outCtx.drawImage(renderCanvas, 0, 0, outCanvas.width, outCanvas.height);

    const startWall = performance.now();
    preparedAudio?.start();
    recorder.start();

    const step = (now: number) => {
      if (settled) return;
      const elapsed = now - startWall;
      const progress = Math.min(1, elapsed / totalMs);

      renderReelFrame(renderCtx, project, Math.min(elapsed, totalMs), {
        includeGuides: false,
      });
      outCtx.drawImage(renderCanvas, 0, 0, outCanvas.width, outCanvas.height);
      onProgress(progress);

      if (elapsed < totalMs) {
        rafId = requestAnimationFrame(step);
      } else {
        setTimeout(() => {
          if (!settled && recorder.state === 'recording') {
            recorder.stop();
          }
        }, 140);
      }
    };

    rafId = requestAnimationFrame(step);
  });
}
