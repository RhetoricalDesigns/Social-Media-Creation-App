import React from 'react';
import { Save } from 'lucide-react';
import type {
  AudioPreferences,
  AudioTrackState,
  BrandKit,
  BriefTone,
  CaptionPlatform,
  GeneratedWebsiteResult,
  InspectorTab,
  LogoOverlay,
  OverlaySettings,
  PalettePreset,
  PostKit,
  ReelProject,
  ReelScene,
} from '../../types/reel';
import { AudioTab } from './AudioTab';
import { BrandTab } from './BrandTab';
import { CaptionsTab } from './CaptionsTab';
import { ContentTab } from './ContentTab';
import { MediaTab } from './MediaTab';
import { StyleTab } from './StyleTab';
import { WebsiteGeneratorPanel } from './WebsiteGeneratorPanel';

interface InspectorPanelProps {
  project: ReelProject;
  scene: ReelScene;
  sceneIndex: number;
  totalDurationSec: number;
  audioState: AudioTrackState;
  activeTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  onUpdateProject: (patch: Partial<ReelProject>) => void;
  onUpdateOverlays: (patch: Partial<OverlaySettings>) => void;
  onUpdateBrand: (patch: Partial<BrandKit>) => void;
  onUpdateLogo: (patch: Partial<LogoOverlay>) => void;
  onUpdateScene: (patch: Partial<ReelScene>) => void;
  onApplyDurationAll: (durationSec: number) => void;
  onUpdateSceneMedia: (patch: Partial<ReelScene['media']>) => void;
  onLoadAudioFile: (file: File) => Promise<void>;
  onClearAudio: () => void;
  onUpdateAudioPrefs: (patch: Partial<AudioPreferences>) => void;
  onApplyPaletteAll: (palette: PalettePreset) => void;
  onGenerateBrief: (topic: string, tone: BriefTone) => void;
  onApplyWebsiteContext: (result: GeneratedWebsiteResult) => void;
  onUpdateCaption: (platform: CaptionPlatform, text: string) => void;
  onUpdatePostKit: (patch: Partial<PostKit>) => void;
  onRegenerateCaptions: () => void;
  onSaveProject: () => void;
  onNotify: (msg: string) => void;
}

const TABS: { id: InspectorTab; label: string }[] = [
  { id: 'generate', label: 'Generate' },
  { id: 'content', label: 'Content' },
  { id: 'media', label: 'Media' },
  { id: 'audio', label: 'Audio' },
  { id: 'style', label: 'Style' },
  { id: 'brand', label: 'Brand' },
  { id: 'captions', label: 'Post' },
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  project,
  scene,
  sceneIndex,
  totalDurationSec,
  audioState,
  activeTab,
  onChangeTab,
  onUpdateProject,
  onUpdateOverlays,
  onUpdateBrand,
  onUpdateLogo,
  onUpdateScene,
  onApplyDurationAll,
  onUpdateSceneMedia,
  onLoadAudioFile,
  onClearAudio,
  onUpdateAudioPrefs,
  onApplyPaletteAll,
  onGenerateBrief,
  onApplyWebsiteContext,
  onUpdateCaption,
  onUpdatePostKit,
  onRegenerateCaptions,
  onSaveProject,
  onNotify,
}) => {
  return (
    <section className="bg-[#151518] border border-[#24242b] rounded-2xl overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-[#222228] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#f4f4f5] truncate">
            Scene {sceneIndex + 1}: {scene.name || 'Untitled Scene'}
          </h2>
          <p className="text-[13px] text-[#b0b0ba] truncate mt-0.5">
            {project.title}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {project.ratio}
            {audioState.src && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                {audioState.muted ? 'Audio muted' : 'Audio loaded'}
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onSaveProject}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2c2c35] bg-[#1c1c21] hover:bg-[#25252c] text-[13px] font-medium text-[#e4e4e7] transition cursor-pointer whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          Save Snapshot
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Inspector sections"
        className="px-5 pt-2 border-b border-[#222228] flex items-center gap-5 overflow-x-auto"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeTab(tab.id)}
              className={`relative py-2.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                active ? 'text-[#f4f4f5]' : 'text-[#a1a1aa] hover:text-[#e4e4e7]'
              }`}
            >
              {tab.label}
              {active && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#f4f4f5]" />
              )}
            </button>
          );
        })}
      </div>

      <div className="p-5 flex-1">
        {activeTab === 'generate' && (
          <WebsiteGeneratorPanel
            currentRatio={project.ratio}
            sceneCount={project.scenes.length}
            sourceContext={project.sourceContext}
            postKit={project.postKit}
            onApplyResult={onApplyWebsiteContext}
            onOpenContentTab={() => onChangeTab('content')}
            onOpenPostTab={() => onChangeTab('captions')}
            onNotify={onNotify}
          />
        )}
        {activeTab === 'content' && (
          <ContentTab
            scene={scene}
            onChange={onUpdateScene}
            onApplyDurationAll={onApplyDurationAll}
          />
        )}
        {activeTab === 'media' && (
          <MediaTab
            scene={scene}
            onChangeScene={onUpdateScene}
            onChangeMedia={onUpdateSceneMedia}
            onNotify={onNotify}
          />
        )}
        {activeTab === 'audio' && (
          <AudioTab
            audioState={audioState}
            totalDurationSec={totalDurationSec}
            onLoadFile={onLoadAudioFile}
            onClear={onClearAudio}
            onChangePrefs={onUpdateAudioPrefs}
            onNotify={onNotify}
          />
        )}
        {activeTab === 'style' && (
          <StyleTab
            project={project}
            scene={scene}
            onUpdateProject={onUpdateProject}
            onUpdateScene={onUpdateScene}
            onUpdateOverlays={onUpdateOverlays}
            onApplyPaletteAll={onApplyPaletteAll}
          />
        )}
        {activeTab === 'brand' && (
          <BrandTab
            projectTitle={project.title}
            brand={project.brand}
            logo={project.logo}
            onUpdateTitle={(title) => onUpdateProject({ title })}
            onUpdateBrand={onUpdateBrand}
            onUpdateLogo={onUpdateLogo}
            onGenerateBrief={onGenerateBrief}
            onNotify={onNotify}
          />
        )}
        {activeTab === 'captions' && (
          <CaptionsTab
            captions={project.captions}
            postKit={project.postKit}
            scenes={project.scenes}
            onChangeCaption={onUpdateCaption}
            onUpdatePostKit={onUpdatePostKit}
            onRegenerate={onRegenerateCaptions}
            onNotify={onNotify}
          />
        )}
      </div>
    </section>
  );
};
