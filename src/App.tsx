/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ExportModal } from './components/modals/ExportModal';
import { HeaderBar } from './components/studio/HeaderBar';
import { InspectorPanel } from './components/studio/InspectorPanel';
import { PlaybackBar } from './components/studio/PlaybackBar';
import { ReelPreview } from './components/studio/ReelPreview';
import { SceneTimeline } from './components/studio/SceneTimeline';
import { Toast } from './components/ui/Toast';
import { ProjectsView } from './components/views/ProjectsView';
import { StoryboardView } from './components/views/StoryboardView';
import { TemplatesView } from './components/views/TemplatesView';
import { exportContactSheetPng } from './engine/videoExporter';
import { useAudioTrack } from './hooks/useAudioTrack';
import { usePlayback } from './hooks/usePlayback';
import { useReelProject } from './hooks/useReelProject';
import type { InspectorTab, WorkspaceView } from './types/reel';

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('editor');
  const [activeTab, setActiveTab] = useState<InspectorTab>('generate');
  const [exportOpen, setExportOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 3400);
  }, []);

  const {
    project,
    savedProjects,
    selectedSceneIdx,
    activeScene,
    lastImportReport,
    clearImportReport,
    setSelectedSceneIdx,
    updateProject,
    updateOverlays,
    updateBrand,
    updateLogo,
    updateAudioPrefs,
    updateScene,
    applyDurationToAll,
    updateSceneMedia,
    applyPaletteToAll,
    addScene,
    duplicateScene,
    deleteScene,
    moveScene,
    updateCaption,
    updatePostKit,
    generateFromBrief,
    applyWebsiteContext,
    regenerateCaptions,
    applyTemplate,
    saveCurrentToLibrary,
    loadDemoPack,
    loadSavedProject,
    deleteSavedProject,
    exportProjectJson,
    importProjectJson,
    importProjectFromUrl,
  } = useReelProject(notify);

  const {
    isPlaying,
    togglePlay,
    restart,
    currentTimeMs,
    totalMs,
    seek,
    jumpToScene,
  } = usePlayback(project.scenes, setSelectedSceneIdx);

  const { audioState, loadAudioFile, clearAudio } = useAudioTrack(
    project.audioPrefs,
    isPlaying && activeView === 'editor' && !exportOpen,
    currentTimeMs,
    totalMs,
    updateAudioPrefs
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (exportOpen || activeView !== 'editor') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        restart();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        jumpToScene(Math.max(0, selectedSceneIdx - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        jumpToScene(Math.min(project.scenes.length - 1, selectedSceneIdx + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    exportOpen,
    activeView,
    togglePlay,
    restart,
    jumpToScene,
    selectedSceneIdx,
    project.scenes.length,
  ]);

  const handleSelectScene = (idx: number) => {
    jumpToScene(idx);
  };

  const handleEditFromStoryboard = (idx: number) => {
    jumpToScene(idx);
    setActiveView('editor');
  };

  const handleExportContactSheet = () => {
    try {
      const name = exportContactSheetPng(project);
      notify(`Saved contact sheet as ${name}`);
    } catch {
      notify('Could not export storyboard sheet.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0e0e10] text-[#f4f4f5]">
      <HeaderBar
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenExport={() => setExportOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'editor' && activeScene && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-5 flex flex-col items-center gap-5 w-full lg:sticky lg:top-24">
              <ReelPreview
                project={project}
                currentTimeMs={currentTimeMs}
                isPlaying={isPlaying}
                onTogglePlay={togglePlay}
              />

              <PlaybackBar
                project={project}
                currentTimeMs={currentTimeMs}
                totalMs={totalMs}
                isPlaying={isPlaying}
                onTogglePlay={togglePlay}
                onRestart={restart}
                onSeek={seek}
                onJumpScene={handleSelectScene}
              />

              <SceneTimeline
                scenes={project.scenes}
                selectedIdx={selectedSceneIdx}
                onSelect={handleSelectScene}
                onAdd={addScene}
                onDuplicate={duplicateScene}
                onDelete={deleteScene}
                onMove={moveScene}
              />
            </div>

            <div className="lg:col-span-7 w-full">
              <InspectorPanel
                project={project}
                scene={activeScene}
                sceneIndex={selectedSceneIdx}
                totalDurationSec={totalMs / 1000}
                audioState={audioState}
                activeTab={activeTab}
                onChangeTab={setActiveTab}
                onUpdateProject={updateProject}
                onUpdateOverlays={updateOverlays}
                onUpdateBrand={updateBrand}
                onUpdateLogo={updateLogo}
                onUpdateScene={(patch) => updateScene(selectedSceneIdx, patch)}
                onApplyDurationAll={applyDurationToAll}
                onUpdateSceneMedia={(patch) => updateSceneMedia(selectedSceneIdx, patch)}
                onLoadAudioFile={loadAudioFile}
                onClearAudio={clearAudio}
                onUpdateAudioPrefs={updateAudioPrefs}
                onApplyPaletteAll={applyPaletteToAll}
                onGenerateBrief={(topic, tone) => {
                  generateFromBrief(topic, tone);
                  jumpToScene(0);
                }}
                onApplyWebsiteContext={(result) => {
                  applyWebsiteContext(result);
                  jumpToScene(0);
                }}
                onUpdateCaption={updateCaption}
                onUpdatePostKit={updatePostKit}
                onRegenerateCaptions={() => regenerateCaptions()}
                onSaveProject={() => saveCurrentToLibrary()}
                onNotify={notify}
              />
            </div>
          </div>
        )}

        {activeView === 'storyboard' && (
          <StoryboardView
            project={project}
            selectedIdx={selectedSceneIdx}
            onEditScene={handleEditFromStoryboard}
            onAddScene={addScene}
            onDuplicateScene={duplicateScene}
            onDeleteScene={deleteScene}
            onMoveScene={moveScene}
            onExportContactSheet={handleExportContactSheet}
          />
        )}

        {activeView === 'templates' && (
          <TemplatesView
            onUseTemplate={(tpl) => {
              applyTemplate(tpl);
              setActiveView('editor');
              restart();
            }}
          />
        )}

        {activeView === 'projects' && (
          <ProjectsView
            currentProject={project}
            savedProjects={savedProjects}
            importReport={lastImportReport}
            onDismissReport={clearImportReport}
            onSaveSnapshot={saveCurrentToLibrary}
            onLoadProject={(proj) => {
              loadSavedProject(proj);
              setActiveView('editor');
              restart();
            }}
            onDeleteProject={deleteSavedProject}
            onLoadDemoPack={loadDemoPack}
            onLoadSampleJson={() =>
              importProjectFromUrl('/demo-packs/sample-launch.reelstudio.json', () => {
                setActiveView('editor');
                restart();
              })
            }
            onExportJson={exportProjectJson}
            onImportJson={(file) =>
              importProjectJson(file, () => {
                setActiveView('editor');
                restart();
              })
            }
          />
        )}
      </main>

      <ExportModal
        open={exportOpen}
        project={project}
        audioState={audioState}
        currentTimeMs={currentTimeMs}
        selectedSceneIdx={selectedSceneIdx}
        onClose={() => setExportOpen(false)}
        onNotify={notify}
      />

      <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
}
