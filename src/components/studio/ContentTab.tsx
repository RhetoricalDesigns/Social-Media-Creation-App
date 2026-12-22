import React from 'react';
import type { ReelScene } from '../../types/reel';
import { RangeSlider } from '../ui/RangeSlider';

interface ContentTabProps {
  scene: ReelScene;
  onChange: (patch: Partial<ReelScene>) => void;
  onApplyDurationAll: (durationSec: number) => void;
}

const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg bg-[#111114] border border-[#2c2c34] focus:border-[#f4f4f5]/60 focus:outline-none text-[15px] text-[#f4f4f5] placeholder-[#82828e] transition';

export const ContentTab: React.FC<ContentTabProps> = ({
  scene,
  onChange,
  onApplyDurationAll,
}) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="sceneName"
            className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5"
          >
            Scene Label
          </label>
          <input
            id="sceneName"
            type="text"
            value={scene.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="Opening Hook"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="sceneRibbon"
            className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5"
          >
            Top-Left Label
          </label>
          <input
            id="sceneRibbon"
            type="text"
            value={scene.ribbonText}
            onChange={(e) => onChange({ ribbonText: e.target.value })}
            placeholder="New Release"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="sceneBadge"
          className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5"
        >
          Kicker / Eyebrow Line
        </label>
        <input
          id="sceneBadge"
          type="text"
          value={scene.badge}
          onChange={(e) => onChange({ badge: e.target.value })}
          placeholder="Optional short lead-in"
          className={inputClass}
        />
      </div>

      <div>
        <label
          htmlFor="sceneHeadline"
          className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5"
        >
          Main Headline
        </label>
        <input
          id="sceneHeadline"
          type="text"
          value={scene.headline}
          onChange={(e) => onChange({ headline: e.target.value })}
          placeholder="Primary message"
          className={`${inputClass} font-semibold`}
        />
      </div>

      <div>
        <label
          htmlFor="sceneSubtitle"
          className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5"
        >
          Supporting Subtitle
        </label>
        <textarea
          id="sceneSubtitle"
          rows={2}
          value={scene.subtitle}
          onChange={(e) => onChange({ subtitle: e.target.value })}
          placeholder="Concise supporting sentence"
          className={`${inputClass} resize-none`}
        />
      </div>

      <div>
        <label
          htmlFor="sceneCta"
          className="block text-[13px] font-medium text-[#c8c8d0] mb-1.5"
        >
          Call to Action
        </label>
        <input
          id="sceneCta"
          type="text"
          value={scene.cta}
          onChange={(e) => onChange({ cta: e.target.value })}
          placeholder="Visit example.com"
          className={inputClass}
        />
      </div>

      <div className="pt-3 border-t border-[#222228] space-y-2.5">
        <RangeSlider
          id="sceneDuration"
          label="Scene Duration"
          min={1.5}
          max={12}
          step={0.5}
          value={scene.duration}
          formatValue={(v) => `${v.toFixed(1)}s`}
          onChange={(v) => onChange({ duration: v })}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <div className="flex items-center gap-1.5">
            {[2.5, 4.0, 6.0].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onChange({ duration: sec })}
                className="px-2.5 py-1 rounded border border-[#2c2c34] bg-[#121215] hover:bg-[#1e1e24] font-mono tabular-nums text-[#c8c8d0] hover:text-white transition cursor-pointer"
              >
                {sec.toFixed(1)}s
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onApplyDurationAll(scene.duration)}
            className="text-[#e4e4e7] hover:text-white underline-offset-2 hover:underline cursor-pointer"
          >
            Apply {scene.duration.toFixed(1)}s to all scenes
          </button>
        </div>
      </div>

      {scene.visualDirection && (
        <div className="rounded-xl bg-[#111114] border border-[#26262d] px-3.5 py-3 text-[13px] leading-relaxed text-[#b0b0ba]">
          <span className="font-semibold text-[#e4e4e7]">Suggested visual:</span>{' '}
          {scene.visualDirection}
        </div>
      )}
    </div>
  );
};
