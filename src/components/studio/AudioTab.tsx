import React, { useRef, useState } from 'react';
import { Music, Trash2, Upload, Volume2, VolumeX } from 'lucide-react';
import { isAudioMuxSupported } from '../../engine/videoExporter';
import type { AudioPreferences, AudioTrackState } from '../../types/reel';
import { RangeSlider } from '../ui/RangeSlider';
import { ToggleSwitch } from '../ui/ToggleSwitch';

interface AudioTabProps {
  audioState: AudioTrackState;
  totalDurationSec: number;
  onLoadFile: (file: File) => Promise<void>;
  onClear: () => void;
  onChangePrefs: (patch: Partial<AudioPreferences>) => void;
  onNotify: (msg: string) => void;
}

export const AudioTab: React.FC<AudioTabProps> = ({
  audioState,
  totalDurationSec,
  onLoadFile,
  onClear,
  onChangePrefs,
  onNotify,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const muxSupported = isAudioMuxSupported();

  const handleFile = async (file?: File) => {
    if (!file) return;
    const valid =
      file.type.startsWith('audio/') ||
      /\.(mp3|wav|m4a|ogg|aac)$/i.test(file.name);
    if (!valid) {
      onNotify('Please select an MP3, WAV, or M4A audio file.');
      return;
    }
    try {
      await onLoadFile(file);
      onNotify(`Loaded audio track "${file.name}".`);
    } catch {
      onNotify('Could not read that audio file. Try MP3 or WAV.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Audio upload dropzone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFile(e.dataTransfer.files[0]);
        }}
        className={`rounded-xl border border-dashed p-5 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f59e0b] ${
          dragging
            ? 'border-[#f4f4f5] bg-[#1c1c21]'
            : 'border-[#32323a] hover:border-[#52525e] bg-[#111114]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="audio/mpeg,audio/wav,audio/mp4,audio/x-m4a,audio/ogg,.mp3,.wav,.m4a"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {audioState.src ? (
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#1d1d23] border border-[#2f2f38] flex items-center justify-center shrink-0">
              <Music className="w-5 h-5 text-[#e4e4e7]" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-semibold text-[#f4f4f5] truncate">
                {audioState.fileName}
              </p>
              <p className="text-xs font-mono tabular-nums text-[#a1a1aa]">
                Track {audioState.durationSec ? `${audioState.durationSec.toFixed(1)}s` : 'ready'} · Reel {totalDurationSec.toFixed(1)}s
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
                onNotify('Removed audio track.');
              }}
              aria-label="Remove audio track"
              className="p-2 rounded-lg bg-[#2a1819] hover:bg-[#382022] border border-[#542c2e] text-[#f5b4b4] transition cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="text-center space-y-1.5 py-2">
            <Upload className="w-5 h-5 mx-auto text-[#b4b4bc]" />
            <p className="text-sm font-medium text-[#f4f4f5]">
              Add a background audio track (optional)
            </p>
            <p className="text-xs text-[#a1a1aa]">
              Supports MP3, WAV, or M4A. Stays local in this browser session.
            </p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="space-y-4 pt-3 border-t border-[#222228]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-[#c8c8d0]">Playback Mix</span>
          <button
            type="button"
            onClick={() => onChangePrefs({ muted: !audioState.muted })}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-[13px] font-medium transition cursor-pointer ${
              audioState.muted
                ? 'bg-[#2a1819] border-[#542c2e] text-[#f5b4b4]'
                : 'bg-[#16161a] border-[#2a2a32] text-[#e4e4e7] hover:bg-[#222228]'
            }`}
          >
            {audioState.muted ? (
              <>
                <VolumeX className="w-4 h-4" />
                Muted
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                Active
              </>
            )}
          </button>
        </div>

        <RangeSlider
          id="audioVolume"
          label="Volume"
          min={0}
          max={1}
          step={0.02}
          value={audioState.volume}
          formatValue={(v) => `${Math.round(v * 100)}%`}
          onChange={(volume) => onChangePrefs({ volume })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <RangeSlider
            id="audioFadeIn"
            label="Fade In"
            min={0}
            max={4}
            step={0.1}
            value={audioState.fadeInSec}
            formatValue={(v) => `${v.toFixed(1)}s`}
            onChange={(fadeInSec) => onChangePrefs({ fadeInSec })}
          />
          <RangeSlider
            id="audioFadeOut"
            label="Fade Out"
            min={0}
            max={4}
            step={0.1}
            value={audioState.fadeOutSec}
            formatValue={(v) => `${v.toFixed(1)}s`}
            onChange={(fadeOutSec) => onChangePrefs({ fadeOutSec })}
          />
        </div>

        <div className="pt-2 border-t border-[#222228]">
          <ToggleSwitch
            id="audioLoop"
            label="Loop shorter tracks"
            description="Repeats automatically if the song is shorter than the reel"
            checked={audioState.loop}
            onChange={(loop) => onChangePrefs({ loop })}
          />
        </div>
      </div>

      {/* Browser compatibility notice */}
      <div className="rounded-lg border border-[#2c2c34] bg-[#111114] px-4 py-3 text-[13px] leading-relaxed text-[#b0b0ba]">
        {muxSupported
          ? 'Audio mixing during video export is supported in this browser via Web Audio. Uploaded audio files are not written to localStorage.'
          : 'This browser does not support direct audio muxing into recorded video. Preview playback works, and video exports will fall back to video-only.'}
      </div>
    </div>
  );
};
