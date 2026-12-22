import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { CORNER_OPTIONS, TONE_OPTIONS } from '../../config/formats';
import { PRODUCT_CONFIG } from '../../config/product.config';
import { preloadImage } from '../../engine/backdrops';
import type { BrandKit, BriefTone, CornerPosition, LogoOverlay } from '../../types/reel';
import { RangeSlider } from '../ui/RangeSlider';
import { SegmentedControl } from '../ui/SegmentedControl';
import { ToggleSwitch } from '../ui/ToggleSwitch';

interface BrandTabProps {
  projectTitle: string;
  brand: BrandKit;
  logo: LogoOverlay;
  onUpdateTitle: (title: string) => void;
  onUpdateBrand: (patch: Partial<BrandKit>) => void;
  onUpdateLogo: (patch: Partial<LogoOverlay>) => void;
  onGenerateBrief: (topic: string, tone: BriefTone) => void;
  onNotify: (msg: string) => void;
}

const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg bg-[#111114] border border-[#2c2c34] focus:border-[#f4f4f5]/60 focus:outline-none text-[15px] text-[#f4f4f5] placeholder-[#82828e] transition';

export const BrandTab: React.FC<BrandTabProps> = ({
  projectTitle,
  brand,
  logo,
  onUpdateTitle,
  onUpdateBrand,
  onUpdateLogo,
  onGenerateBrief,
  onNotify,
}) => {
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState<BriefTone>('editorial');
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const handleGenerate = () => {
    onGenerateBrief(topic.trim() || projectTitle, tone);
  };

  const handleLogoFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please upload a PNG, SVG, WebP, or JPG logo image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      try {
        await preloadImage(dataUrl);
        onUpdateLogo({ src: dataUrl, fileName: file.name, enabled: true });
        onNotify(`Loaded logo "${file.name}".`);
      } catch {
        onNotify('Could not decode that logo file.');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* Offline Quick Storyboard Builder */}
      <div className="space-y-3.5 pb-5 border-b border-[#222228]">
        <div>
          <h3 className="text-sm font-semibold text-[#f4f4f5]">
            Quick Offline Brief
          </h3>
          <p className="text-[13px] text-[#a1a1aa] mt-1 leading-relaxed">
            Enter a topic and tone to populate scenes offline using the brand fields below.
          </p>
        </div>

        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleGenerate();
          }}
          placeholder="e.g. Spring Collection, Q2 Product Update, Open House..."
          className={inputClass}
        />

        <SegmentedControl<BriefTone>
          label="Tone"
          value={tone}
          onChange={setTone}
          options={TONE_OPTIONS}
          columns={3}
        />

        <button
          type="button"
          onClick={handleGenerate}
          className="w-full py-2.5 px-4 rounded-lg bg-[#f4f4f5] hover:bg-white text-[#0e0e10] text-sm font-semibold transition cursor-pointer"
        >
          Apply Brief to Scenes &amp; Captions
        </button>
      </div>

      {/* Custom Logo / Watermark Upload */}
      <div className="space-y-4 pb-5 border-b border-[#222228]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#f4f4f5]">
              Logo / Watermark Overlay
            </h3>
            <p className="text-[13px] text-[#a1a1aa] mt-0.5">
              Displayed across all scenes and included in exports.
            </p>
          </div>
          <span className="font-mono text-xs text-[#a1a1aa]">
            License: {PRODUCT_CONFIG.license.mode}
          </span>
        </div>

        <input
          ref={logoInputRef}
          type="file"
          accept="image/png,image/webp,image/svg+xml,image/jpeg"
          className="hidden"
          onChange={(e) => {
            handleLogoFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {logo.src ? (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-[#111114] border border-[#26262b]">
            <img
              src={logo.src}
              alt={logo.fileName || 'Custom logo'}
              referrerPolicy="no-referrer"
              className="w-12 h-12 object-contain rounded bg-black/40 p-1 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#f4f4f5] truncate">
                {logo.fileName || 'Uploaded logo'}
              </p>
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="text-xs text-[#c8c8d0] hover:text-white underline-offset-2 hover:underline cursor-pointer"
              >
                Replace file
              </button>
            </div>
            <button
              type="button"
              onClick={() => onUpdateLogo({ src: null, fileName: '' })}
              aria-label="Remove logo"
              className="p-2 rounded-lg bg-[#2a1819] hover:bg-[#382022] border border-[#542c2e] text-[#f5b4b4] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="w-full py-3.5 px-4 rounded-xl border border-dashed border-[#32323a] hover:border-[#52525e] bg-[#111114] text-sm font-medium text-[#e4e4e7] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 text-[#b4b4bc]" />
            Upload PNG, SVG, or WebP Logo
          </button>
        )}

        {logo.src && (
          <div className="space-y-3.5">
            <ToggleSwitch
              id="logoEnabled"
              label="Show Logo Overlay"
              checked={logo.enabled}
              onChange={(enabled) => onUpdateLogo({ enabled })}
            />

            <SegmentedControl<CornerPosition>
              label="Position"
              value={logo.position}
              onChange={(position) => onUpdateLogo({ position })}
              columns={3}
              options={CORNER_OPTIONS}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <RangeSlider
                id="logoScale"
                label="Size"
                min={0.06}
                max={0.35}
                step={0.01}
                value={logo.scale}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(scale) => onUpdateLogo({ scale })}
              />
              <RangeSlider
                id="logoOpacity"
                label="Opacity"
                min={0.1}
                max={1}
                step={0.05}
                value={logo.opacity}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(opacity) => onUpdateLogo({ opacity })}
              />
            </div>

            <RangeSlider
              id="logoMargin"
              label="Edge Padding"
              min={24}
              max={120}
              step={4}
              value={logo.margin}
              formatValue={(v) => `${v}px`}
              onChange={(margin) => onUpdateLogo({ margin })}
            />
          </div>
        )}
      </div>

      {/* Reusable Project / Brand Details */}
      <div className="space-y-3.5">
        <h3 className="text-sm font-semibold text-[#f4f4f5]">
          Reusable Project Details
        </h3>

        <div>
          <label htmlFor="projTitle" className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5">
            Project Title
          </label>
          <input
            id="projTitle"
            type="text"
            value={projectTitle}
            onChange={(e) => onUpdateTitle(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="brandName" className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5">
              Organization / Name
            </label>
            <input
              id="brandName"
              type="text"
              value={brand.brandName}
              onChange={(e) => onUpdateBrand({ brandName: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="brandHandle" className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5">
              Social Handle
            </label>
            <input
              id="brandHandle"
              type="text"
              value={brand.handle}
              onChange={(e) => onUpdateBrand({ handle: e.target.value })}
              placeholder="@handle"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="brandTagline" className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5">
            Tagline
          </label>
          <input
            id="brandTagline"
            type="text"
            value={brand.tagline}
            onChange={(e) => onUpdateBrand({ tagline: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="brandLocation" className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5">
              Location
            </label>
            <input
              id="brandLocation"
              type="text"
              value={brand.location}
              onChange={(e) => onUpdateBrand({ location: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="brandWeb" className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5">
              Website
            </label>
            <input
              id="brandWeb"
              type="text"
              value={brand.website}
              onChange={(e) => onUpdateBrand({ website: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="brandHours" className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5">
            Schedule / Hours / Date
          </label>
          <input
            id="brandHours"
            type="text"
            value={brand.hours}
            onChange={(e) => onUpdateBrand({ hours: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="brandCta" className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5">
            Default Call to Action
          </label>
          <input
            id="brandCta"
            type="text"
            value={brand.defaultCta}
            onChange={(e) => onUpdateBrand({ defaultCta: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>
    </div>
  );
};
