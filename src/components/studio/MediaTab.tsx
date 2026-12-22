import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { BACKDROP_OPTIONS, MOTION_OPTIONS } from '../../config/formats';
import { preloadImage } from '../../engine/backdrops';
import type { ReelScene } from '../../types/reel';
import { RangeSlider } from '../ui/RangeSlider';
import { SegmentedControl } from '../ui/SegmentedControl';

interface MediaTabProps {
  scene: ReelScene;
  onChangeScene: (patch: Partial<ReelScene>) => void;
  onChangeMedia: (patch: Partial<ReelScene['media']>) => void;
  onNotify: (msg: string) => void;
}

export const MediaTab: React.FC<MediaTabProps> = ({
  scene,
  onChangeScene,
  onChangeMedia,
  onNotify,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const loadFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please choose a JPG, PNG, or WebP image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      try {
        await preloadImage(dataUrl);
        onChangeMedia({
          src: dataUrl,
          fileName: file.name,
        });
        onNotify(`Loaded "${file.name}" onto this scene.`);
      } catch {
        onNotify('Could not decode that image file.');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      {/* Photo upload dropzone */}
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
          loadFile(e.dataTransfer.files[0]);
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
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            loadFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {scene.media.src ? (
          <div className="flex items-center gap-4">
            <img
              src={scene.media.src}
              alt={scene.media.fileName || 'Scene background'}
              referrerPolicy="no-referrer"
              className="w-16 h-20 object-cover rounded-lg border border-[#2d2d35] shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-semibold text-[#f4f4f5] truncate">
                {scene.media.fileName || 'Uploaded image'}
              </p>
              <p className="text-xs text-[#a1a1aa]">
                Click or drop to replace image
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeMedia({ src: null, fileName: '', zoom: 1, panX: 0, panY: 0 });
                }}
                className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-1.5 rounded-md bg-[#2a1819] hover:bg-[#382022] border border-[#542c2e] text-xs text-[#f5b4b4] transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-1.5 py-2">
            <ImagePlus className="w-5 h-5 mx-auto text-[#b4b4bc]" />
            <p className="text-sm font-medium text-[#f4f4f5]">
              Upload a background image
            </p>
            <p className="text-xs text-[#a1a1aa]">
              Drag and drop JPG, PNG, or WebP, or click to browse
            </p>
          </div>
        )}
      </div>

      {/* Framing controls (only emphasized when image is active) */}
      <div className="space-y-4 pt-3 border-t border-[#222228]">
        <SegmentedControl
          label="Camera Motion"
          options={MOTION_OPTIONS}
          value={scene.media.motion}
          onChange={(motion) => onChangeMedia({ motion })}
          columns={3}
        />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#c8c8d0]">Image Framing</span>
            <button
              type="button"
              onClick={() => onChangeMedia({ zoom: 1, panX: 0, panY: 0 })}
              className="text-[13px] text-[#e4e4e7] hover:text-white underline-offset-2 hover:underline cursor-pointer"
            >
              Reset
            </button>
          </div>

          <RangeSlider
            id="mediaZoom"
            label="Zoom"
            min={1}
            max={2.4}
            step={0.02}
            value={scene.media.zoom}
            formatValue={(v) => `${v.toFixed(2)}×`}
            onChange={(zoom) => onChangeMedia({ zoom })}
          />
          <RangeSlider
            id="mediaPanX"
            label="Horizontal Pan"
            min={-50}
            max={50}
            step={1}
            value={scene.media.panX}
            formatValue={(v) => `${v}%`}
            onChange={(panX) => onChangeMedia({ panX })}
          />
          <RangeSlider
            id="mediaPanY"
            label="Vertical Pan"
            min={-50}
            max={50}
            step={1}
            value={scene.media.panY}
            formatValue={(v) => `${v}%`}
            onChange={(panY) => onChangeMedia({ panY })}
          />
        </div>
      </div>

      {/* Procedural backdrop fallback/generator */}
      <div className="space-y-3 pt-3 border-t border-[#222228]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-[#c8c8d0]">
            Procedural Backdrop
          </span>
          <span className="text-xs text-[#a1a1aa]">
            Used when no image is set
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {BACKDROP_OPTIONS.map((opt) => {
            const active = scene.backdropStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeScene({ backdropStyle: opt.id })}
                className={`px-3 py-2.5 rounded-lg border text-[13px] transition cursor-pointer text-left truncate ${
                  active
                    ? 'bg-[#26262c] border-[#f4f4f5]/50 text-white font-semibold'
                    : 'bg-[#121215] border-[#26262b] text-[#b4b4bc] hover:text-[#f4f4f5] hover:border-[#3c3c45]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
