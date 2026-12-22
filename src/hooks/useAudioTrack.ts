import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioPreferences, AudioTrackState } from '../types/reel';

export function useAudioTrack(
  audioPrefs: AudioPreferences,
  isPlaying: boolean,
  currentTimeMs: number,
  totalMs: number,
  onUpdatePrefs: (patch: Partial<AudioPreferences>) => void
) {
  const [fileSrc, setFileSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [durationSec, setDurationSec] = useState<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const lastSeekRef = useRef<number>(0);

  // Clean up object URL on replace or unmount
  useEffect(() => {
    return () => {
      if (fileSrc) URL.revokeObjectURL(fileSrc);
    };
  }, [fileSrc]);

  const loadAudioFile = useCallback((file: File): Promise<void> => {
    return new Promise((resolve, reject) => {
      const nextUrl = URL.createObjectURL(file);
      const probe = new Audio();
      probe.preload = 'metadata';
      probe.src = nextUrl;

      probe.onloadedmetadata = () => {
        setFileSrc((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
        setFileName(file.name);
        setDurationSec(Number.isFinite(probe.duration) ? probe.duration : null);
        resolve();
      };
      probe.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        reject(new Error('Could not decode audio file.'));
      };
    });
  }, []);

  const clearAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    setFileSrc((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFileName('');
    setDurationSec(null);
  }, []);

  // Create/update audio element
  useEffect(() => {
    if (!fileSrc) {
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      return;
    }
    const el = new Audio(fileSrc);
    el.preload = 'auto';
    el.loop = audioPrefs.loop;
    audioElRef.current = el;
    return () => {
      el.pause();
      el.src = '';
    };
  }, [fileSrc]);

  // Keep loop setting synced
  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.loop = audioPrefs.loop;
    }
  }, [audioPrefs.loop]);

  // Play / Pause sync with reel preview
  useEffect(() => {
    const el = audioElRef.current;
    if (!el || !fileSrc) return;
    if (isPlaying) {
      el.play().catch(() => {
        // Browser autoplay policy may block until user interacts
      });
    } else {
      el.pause();
    }
  }, [isPlaying, fileSrc]);

  // Sync timeline position (only seek on notable drift/jumps) & fade envelope
  useEffect(() => {
    const el = audioElRef.current;
    if (!el || !fileSrc) return;

    const totalSec = Math.max(0.5, totalMs / 1000);
    const curSec = currentTimeMs / 1000;
    const trackLen = durationSec && durationSec > 0 ? durationSec : totalSec;
    const targetAudioSec = audioPrefs.loop ? curSec % trackLen : Math.min(curSec, trackLen);

    const drift = Math.abs(el.currentTime - targetAudioSec);
    const now = performance.now();
    if (drift > 0.35 && now - lastSeekRef.current > 180) {
      try {
        el.currentTime = targetAudioSec;
        lastSeekRef.current = now;
      } catch {
        // ignore if metadata not ready
      }
    }

    // Apply volume + fade-in/fade-out envelope
    let envelope = 1;
    if (audioPrefs.fadeInSec > 0 && curSec < audioPrefs.fadeInSec) {
      envelope = Math.min(envelope, Math.max(0, curSec / audioPrefs.fadeInSec));
    }
    const remainingSec = totalSec - curSec;
    if (audioPrefs.fadeOutSec > 0 && remainingSec < audioPrefs.fadeOutSec) {
      envelope = Math.min(envelope, Math.max(0, remainingSec / audioPrefs.fadeOutSec));
    }

    el.muted = audioPrefs.muted;
    el.volume = Math.max(0, Math.min(1, audioPrefs.volume * envelope));
  }, [currentTimeMs, totalMs, durationSec, audioPrefs, fileSrc]);

  const audioState: AudioTrackState = {
    src: fileSrc,
    fileName,
    durationSec,
    ...audioPrefs,
  };

  return {
    audioState,
    loadAudioFile,
    clearAudio,
    updateAudioPrefs: onUpdatePrefs,
  };
}
