import React from 'react';
import {
  ASPECT_RATIOS,
  ASPECT_RATIO_ORDER,
  FONT_PRESETS,
  FONT_PRESET_ORDER,
  TRANSITION_OPTIONS,
} from '../../config/formats';
import { PALETTE_PRESETS } from '../../config/presets';
import type {
  OverlaySettings,
  PalettePreset,
  ReelProject,
  ReelScene,
  ScrimMode,
  TextAlignment,
  VerticalPosition,
} from '../../types/reel';
import { ColorField } from '../ui/ColorField';
import { RangeSlider } from '../ui/RangeSlider';
import { SegmentedControl } from '../ui/SegmentedControl';
import { ToggleSwitch } from '../ui/ToggleSwitch';

interface StyleTabProps {
  project: ReelProject;
  scene: ReelScene;
  onUpdateProject: (patch: Partial<ReelProject>) => void;
  onUpdateScene: (patch: Partial<ReelScene>) => void;
  onUpdateOverlays: (patch: Partial<OverlaySettings>) => void;
  onApplyPaletteAll: (palette: PalettePreset) => void;
}

export const StyleTab: React.FC<StyleTabProps> = ({
  project,
  scene,
  onUpdateProject,
  onUpdateScene,
  onUpdateOverlays,
  onApplyPaletteAll,
}) => {
  return (
    <div className="space-y-5">
      <SegmentedControl
        label="Format & Aspect Ratio"
        value={project.ratio}
        onChange={(ratio) => onUpdateProject({ ratio })}
        columns={4}
        options={ASPECT_RATIO_ORDER.map((key) => {
          const cfg = ASPECT_RATIOS[key];
          return {
            id: key,
            label: cfg.label,
            sublabel: key,
          };
        })}
      />

      <div className="space-y-2.5 pt-3 border-t border-[#222228]">
        <span className="block text-sm font-medium text-[#c8c8d0]">
          Typography Pairing
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {FONT_PRESET_ORDER.map((id) => {
            const preset = FONT_PRESETS[id];
            const active = project.fontPreset === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onUpdateProject({ fontPreset: id })}
                className={`px-3.5 py-2.5 rounded-lg border text-left transition cursor-pointer ${
                  active
                    ? 'bg-[#26262c] border-[#f4f4f5]/50 text-white'
                    : 'bg-[#121215] border-[#26262b] text-[#b4b4bc] hover:text-[#f4f4f5] hover:border-[#3c3c45]'
                }`}
              >
                <span className="block text-[13px] font-semibold">{preset.label}</span>
                <span className="block text-xs text-[#a1a1aa] mt-0.5">{preset.sample}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5 pt-3 border-t border-[#222228]">
        <span className="block text-sm font-medium text-[#c8c8d0]">
          Universal Color Palettes (Apply to All Scenes)
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {PALETTE_PRESETS.map((pal) => (
            <button
              key={pal.id}
              type="button"
              onClick={() => onApplyPaletteAll(pal)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-[#26262b] hover:border-[#42424d] bg-[#121215] text-left transition cursor-pointer"
            >
              <span className="flex items-center shrink-0" aria-hidden="true">
                <span
                  className="w-3.5 h-3.5 rounded-l-sm border border-white/10"
                  style={{ backgroundColor: pal.colorA }}
                />
                <span
                  className="w-3.5 h-3.5 rounded-r-sm border border-white/10"
                  style={{ backgroundColor: pal.accent }}
                />
              </span>
              <span className="text-[13px] font-medium text-[#e4e4e7] truncate">
                {pal.name}
              </span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <ColorField
            id="sceneTextColor"
            label="Text Color"
            value={scene.textColor}
            onChange={(textColor) => onUpdateScene({ textColor })}
          />
          <ColorField
            id="sceneAccentColor"
            label="Accent Color"
            value={scene.accentColor}
            onChange={(accentColor) => onUpdateScene({ accentColor })}
          />
          <ColorField
            id="sceneBgA"
            label="Backdrop Base"
            value={scene.backdropColorA}
            onChange={(backdropColorA) => onUpdateScene({ backdropColorA })}
          />
          <ColorField
            id="sceneBgB"
            label="Backdrop Glow"
            value={scene.backdropColorB}
            onChange={(backdropColorB) => onUpdateScene({ backdropColorB })}
          />
        </div>
      </div>

      <div className="space-y-4 pt-3 border-t border-[#222228]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SegmentedControl<VerticalPosition>
            label="Vertical Position"
            value={scene.position}
            onChange={(position) => onUpdateScene({ position })}
            columns={3}
            options={[
              { id: 'top', label: 'Top' },
              { id: 'center', label: 'Center' },
              { id: 'bottom', label: 'Bottom' },
            ]}
          />

          <SegmentedControl<TextAlignment>
            label="Alignment"
            value={scene.align}
            onChange={(align) => onUpdateScene({ align })}
            columns={3}
            options={[
              { id: 'left', label: 'Left' },
              { id: 'center', label: 'Center' },
              { id: 'right', label: 'Right' },
            ]}
          />
        </div>

        <SegmentedControl<ScrimMode>
          label="Readability Scrim"
          value={scene.scrim}
          onChange={(scrim) => onUpdateScene({ scrim })}
          columns={3}
          options={[
            { id: 'none', label: 'None' },
            { id: 'card', label: 'Soft Card' },
            { id: 'gradient', label: 'Gradient' },
          ]}
        />

        <RangeSlider
          id="sceneFontScale"
          label="Text Scale"
          min={0.72}
          max={1.32}
          step={0.02}
          value={scene.fontScale}
          formatValue={(v) => `${v.toFixed(2)}×`}
          onChange={(fontScale) => onUpdateScene({ fontScale })}
        />

        <RangeSlider
          id="sceneOverlay"
          label="Contrast Tint"
          min={0}
          max={0.85}
          step={0.02}
          value={scene.overlayOpacity}
          formatValue={(v) => `${Math.round(v * 100)}%`}
          onChange={(overlayOpacity) => onUpdateScene({ overlayOpacity })}
        />
      </div>

      {/* Transition Effect + Timing Control */}
      <div className="space-y-3 pt-3 border-t border-[#222228]">
        <SegmentedControl
          label="Scene Transition"
          value={project.transition}
          onChange={(transition) => onUpdateProject({ transition })}
          options={TRANSITION_OPTIONS}
        />

        {project.transition !== 'cut' && (
          <RangeSlider
            id="transitionMs"
            label="Transition Duration"
            min={150}
            max={1200}
            step={50}
            value={project.transitionMs}
            formatValue={(v) => `${(v / 1000).toFixed(2)}s`}
            onChange={(transitionMs) => onUpdateProject({ transitionMs })}
          />
        )}
      </div>

      <div className="pt-3 border-t border-[#222228] divide-y divide-[#1e1e24]">
        <ToggleSwitch
          id="toggleRibbon"
          label="Top-Left Label"
          checked={project.overlays.showRibbon}
          onChange={(showRibbon) => onUpdateOverlays({ showRibbon })}
        />
        <ToggleSwitch
          id="toggleTimer"
          label="Timecode Readout"
          checked={project.overlays.showTimer}
          onChange={(showTimer) => onUpdateOverlays({ showTimer })}
        />
        <ToggleSwitch
          id="toggleProgress"
          label="Bottom Progress Bar"
          checked={project.overlays.showProgressBar}
          onChange={(showProgressBar) => onUpdateOverlays({ showProgressBar })}
        />
        <ToggleSwitch
          id="toggleFrameBorder"
          label="Scene Inset Frame Border"
          checked={scene.showFrameBorder}
          onChange={(showFrameBorder) => onUpdateScene({ showFrameBorder })}
        />
        <ToggleSwitch
          id="toggleParticles"
          label="Ambient Light Motes"
          checked={project.overlays.showParticles}
          onChange={(showParticles) => onUpdateOverlays({ showParticles })}
        />
        <ToggleSwitch
          id="toggleVignette"
          label="Edge Vignette"
          checked={project.overlays.showVignette}
          onChange={(showVignette) => onUpdateOverlays({ showVignette })}
        />
        <ToggleSwitch
          id="toggleSafeZones"
          label="Safe-Zone Guides"
          description="Editor only — hidden when exporting"
          checked={project.overlays.showSafeZones}
          onChange={(showSafeZones) => onUpdateOverlays({ showSafeZones })}
        />
        {project.ratio === '9:16' && (
          <ToggleSwitch
            id="toggleSocialGuide"
            label="Social Feed Chrome Preview"
            description="Shows where app buttons and captions overlap 9:16"
            checked={project.overlays.showSocialGuide}
            onChange={(showSocialGuide) => onUpdateOverlays({ showSocialGuide })}
          />
        )}
      </div>
    </div>
  );
};
