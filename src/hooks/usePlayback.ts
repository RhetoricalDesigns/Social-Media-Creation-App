import { useCallback, useEffect, useRef, useState } from 'react';
import { getSceneStartMs, getTotalDurationMs } from '../engine/reelRenderer';
import type { ReelScene } from '../types/reel';

export function usePlayback(
  scenes: ReelScene[],
  onAutoSceneChange?: (idx: number) => void
) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const lastTsRef = useRef<number | null>(null);
  const totalMs = getTotalDurationMs(scenes);

  useEffect(() => {
    setCurrentTimeMs((prev) => (prev > totalMs ? 0 : prev));
  }, [totalMs]);

  useEffect(() => {
    if (!isPlaying) {
      lastTsRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min(100, ts - lastTsRef.current);
      lastTsRef.current = ts;

      setCurrentTimeMs((prev) => (prev + dt) % totalMs);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalMs]);

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const restart = useCallback(() => {
    setCurrentTimeMs(0);
    setIsPlaying(true);
    onAutoSceneChange?.(0);
  }, [onAutoSceneChange]);

  const seek = useCallback(
    (timeMs: number) => {
      const clamped = Math.max(0, Math.min(totalMs, timeMs));
      setCurrentTimeMs(clamped);
    },
    [totalMs]
  );

  const jumpToScene = useCallback(
    (index: number) => {
      const safeIdx = Math.max(0, Math.min(scenes.length - 1, index));
      const start = getSceneStartMs(scenes, safeIdx);
      setCurrentTimeMs(start + 80);
      onAutoSceneChange?.(safeIdx);
    },
    [scenes, onAutoSceneChange]
  );

  return {
    isPlaying,
    setIsPlaying,
    togglePlay,
    restart,
    currentTimeMs,
    totalMs,
    seek,
    jumpToScene,
  };
}
