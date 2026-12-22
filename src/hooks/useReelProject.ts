import { useCallback, useEffect, useState } from 'react';
import {
  STARTER_TEMPLATES,
  buildDemoPackProjects,
  createDefaultScene,
  createProjectFromTemplate,
  createSceneId,
  generateCaptionsFromBrand,
  generateScenesFromBrief,
} from '../config/presets';
import { PRODUCT_CONFIG } from '../config/product.config';
import { validateProjectJson } from '../utils/validateProject';
import type {
  AudioPreferences,
  BrandKit,
  BriefTone,
  CaptionPlatform,
  GeneratedWebsiteResult,
  LogoOverlay,
  OverlaySettings,
  PalettePreset,
  PostKit,
  ReelProject,
  ReelScene,
  ReelTemplate,
} from '../types/reel';

const STORAGE_ACTIVE_KEY = `${PRODUCT_CONFIG.storagePrefix}_active`;
const STORAGE_LIBRARY_KEY = `${PRODUCT_CONFIG.storagePrefix}_library`;

function normalizeProject(proj: ReelProject): ReelProject {
  return {
    ...proj,
    schemaVersion: PRODUCT_CONFIG.schemaVersion,
    transitionMs: proj.transitionMs ?? PRODUCT_CONFIG.defaults.transitionMs,
    logo: {
      ...PRODUCT_CONFIG.defaults.logo,
      ...(proj.logo ?? {}),
    },
    audioPrefs: {
      ...PRODUCT_CONFIG.defaults.audioPrefs,
      ...(proj.audioPrefs ?? {}),
    },
  };
}

function safeLoadActive(): ReelProject {
  try {
    const raw = localStorage.getItem(STORAGE_ACTIVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ReelProject;
      if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
        return normalizeProject(parsed);
      }
    }
  } catch {
    // ignore storage errors
  }
  return createProjectFromTemplate(STARTER_TEMPLATES[0]);
}

function safeLoadLibrary(): ReelProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_LIBRARY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ReelProject[];
      if (Array.isArray(parsed)) {
        return parsed
          .filter((p) => p && Array.isArray(p.scenes) && p.scenes.length > 0)
          .map(normalizeProject);
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function persistJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export interface ImportReport {
  ok: boolean;
  title: string;
  details: string[];
}

export function useReelProject(onNotify?: (msg: string) => void) {
  const [project, setProject] = useState<ReelProject>(safeLoadActive);
  const [savedProjects, setSavedProjects] = useState<ReelProject[]>(safeLoadLibrary);
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);
  const [lastImportReport, setLastImportReport] = useState<ImportReport | null>(null);

  const safeSelectedIdx = Math.min(selectedSceneIdx, Math.max(0, project.scenes.length - 1));
  const activeScene = project.scenes[safeSelectedIdx];

  useEffect(() => {
    const ok = persistJson(STORAGE_ACTIVE_KEY, project);
    if (!ok) {
      const slim: ReelProject = {
        ...project,
        logo: { ...project.logo, src: null, fileName: '' },
        scenes: project.scenes.map((s) => ({
          ...s,
          media: { ...s.media, src: null, fileName: '' },
        })),
      };
      persistJson(STORAGE_ACTIVE_KEY, slim);
    }
  }, [project]);

  const updateProject = useCallback((patch: Partial<ReelProject>) => {
    setProject((prev) => ({
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const updateOverlays = useCallback((patch: Partial<OverlaySettings>) => {
    setProject((prev) => ({
      ...prev,
      overlays: { ...prev.overlays, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const updateBrand = useCallback((patch: Partial<BrandKit>) => {
    setProject((prev) => ({
      ...prev,
      brand: { ...prev.brand, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const updateLogo = useCallback((patch: Partial<LogoOverlay>) => {
    setProject((prev) => ({
      ...prev,
      logo: { ...prev.logo, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const updateAudioPrefs = useCallback((patch: Partial<AudioPreferences>) => {
    setProject((prev) => ({
      ...prev,
      audioPrefs: { ...prev.audioPrefs, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const updateScene = useCallback((idx: number, patch: Partial<ReelScene>) => {
    setProject((prev) => {
      const next = prev.scenes.map((scene, i) =>
        i === idx ? { ...scene, ...patch } : scene
      );
      return { ...prev, scenes: next, updatedAt: new Date().toISOString() };
    });
  }, []);

  const applyDurationToAll = useCallback(
    (durationSec: number) => {
      const clamped = Math.max(1.5, Math.min(12, durationSec));
      setProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) => ({ ...s, duration: clamped })),
        updatedAt: new Date().toISOString(),
      }));
      onNotify?.(`Set all scenes to ${clamped.toFixed(1)}s.`);
    },
    [onNotify]
  );

  const updateSceneMedia = useCallback(
    (idx: number, patch: Partial<ReelScene['media']>) => {
      setProject((prev) => {
        const next = prev.scenes.map((scene, i) =>
          i === idx ? { ...scene, media: { ...scene.media, ...patch } } : scene
        );
        return { ...prev, scenes: next, updatedAt: new Date().toISOString() };
      });
    },
    []
  );

  const applyPaletteToAll = useCallback(
    (palette: PalettePreset) => {
      setProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) => ({
          ...s,
          backdropColorA: palette.colorA,
          backdropColorB: palette.colorB,
          accentColor: palette.accent,
          textColor: palette.text,
        })),
        updatedAt: new Date().toISOString(),
      }));
      onNotify?.(`Applied "${palette.name}" palette to all scenes.`);
    },
    [onNotify]
  );

  const addScene = useCallback(() => {
    setProject((prev) => {
      const ref = prev.scenes[prev.scenes.length - 1];
      const palette: PalettePreset = {
        id: 'custom',
        name: 'Current',
        colorA: ref?.backdropColorA ?? '#131214',
        colorB: ref?.backdropColorB ?? '#382a18',
        accent: ref?.accentColor ?? '#e2b265',
        text: ref?.textColor ?? '#f5f2eb',
      };
      const newScene = createDefaultScene(palette, prev.scenes.length + 1);
      const nextScenes = [...prev.scenes, newScene];
      setSelectedSceneIdx(nextScenes.length - 1);
      return {
        ...prev,
        scenes: nextScenes,
        updatedAt: new Date().toISOString(),
      };
    });
    onNotify?.('Added a new scene.');
  }, [onNotify]);

  const duplicateScene = useCallback(
    (idx: number) => {
      setProject((prev) => {
        const target = prev.scenes[idx];
        if (!target) return prev;
        const copy: ReelScene = {
          ...target,
          id: createSceneId(),
          name: `${target.name} Copy`,
          media: { ...target.media },
        };
        const nextScenes = [
          ...prev.scenes.slice(0, idx + 1),
          copy,
          ...prev.scenes.slice(idx + 1),
        ];
        setSelectedSceneIdx(idx + 1);
        return {
          ...prev,
          scenes: nextScenes,
          updatedAt: new Date().toISOString(),
        };
      });
      onNotify?.('Duplicated scene.');
    },
    [onNotify]
  );

  const deleteScene = useCallback(
    (idx: number) => {
      setProject((prev) => {
        if (prev.scenes.length <= 1) {
          onNotify?.('A reel needs at least one scene.');
          return prev;
        }
        const nextScenes = prev.scenes.filter((_, i) => i !== idx);
        setSelectedSceneIdx((cur) => Math.max(0, Math.min(cur, nextScenes.length - 1)));
        return {
          ...prev,
          scenes: nextScenes,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [onNotify]
  );

  const moveScene = useCallback((fromIdx: number, toIdx: number) => {
    setProject((prev) => {
      if (
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= prev.scenes.length ||
        toIdx >= prev.scenes.length ||
        fromIdx === toIdx
      ) {
        return prev;
      }
      const nextScenes = [...prev.scenes];
      const [moved] = nextScenes.splice(fromIdx, 1);
      nextScenes.splice(toIdx, 0, moved);
      setSelectedSceneIdx(toIdx);
      return {
        ...prev,
        scenes: nextScenes,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const updateCaption = useCallback((platform: CaptionPlatform, text: string) => {
    setProject((prev) => ({
      ...prev,
      captions: { ...prev.captions, [platform]: text },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const generateFromBrief = useCallback(
    (topic: string, tone: BriefTone) => {
      setProject((prev) => ({
        ...prev,
        title: topic.trim() ? topic.trim() : prev.title,
        scenes: generateScenesFromBrief(prev.brand, topic, tone, prev.scenes),
        captions: generateCaptionsFromBrand(prev.brand, topic, tone),
        updatedAt: new Date().toISOString(),
      }));
      setSelectedSceneIdx(0);
      onNotify?.(`Updated scenes and captions for "${topic.trim() || 'New Release'}".`);
    },
    [onNotify]
  );

  const applyWebsiteContext = useCallback(
    (result: GeneratedWebsiteResult) => {
      const theme = result.theme;
      const isLightBg = (() => {
        const clean = theme.backdropColorA.replace('#', '');
        if (clean.length !== 6) return false;
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return (r * 299 + g * 587 + b * 114) / 1000 > 150;
      })();

      setProject((prev) => {
        const nextScenes: ReelScene[] = result.scenes.map((sceneDraft, idx) => {
          const existingMedia = prev.scenes[idx]?.media;
          return {
            id: createSceneId(),
            name: sceneDraft.name,
            ribbonText: sceneDraft.ribbonText,
            badge: sceneDraft.badge,
            headline: sceneDraft.headline,
            subtitle: sceneDraft.subtitle,
            cta: sceneDraft.cta,
            duration: sceneDraft.duration,
            backdropStyle: sceneDraft.backdropStyle,
            backdropColorA: theme.backdropColorA,
            backdropColorB: theme.backdropColorB,
            textColor: theme.textColor,
            accentColor: theme.accentColor,
            overlayOpacity: isLightBg ? 0.0 : 0.28,
            fontScale: idx === 0 ? 1.02 : 0.96,
            position: sceneDraft.position,
            align: sceneDraft.align,
            scrim: sceneDraft.scrim,
            showFrameBorder: sceneDraft.showFrameBorder,
            visualDirection: sceneDraft.visualDirection,
            media: existingMedia
              ? { ...existingMedia, motion: sceneDraft.motion }
              : {
                  src: null,
                  fileName: '',
                  zoom: 1,
                  panX: 0,
                  panY: 0,
                  motion: sceneDraft.motion,
                },
          };
        });

        return {
          ...prev,
          title: result.projectTitle || prev.title,
          ratio: result.ratio,
          fontPreset: result.fontPreset,
          transition: result.transition,
          transitionMs: result.transitionMs,
          overlays: {
            ...prev.overlays,
            ...result.overlays,
          },
          brand: {
            brandName: result.brand.brandName || prev.brand.brandName,
            tagline: result.brand.tagline,
            location: result.brand.location,
            website: result.brand.website || prev.brand.website,
            handle: result.brand.handle,
            hours: result.brand.hours,
            defaultCta: result.brand.defaultCta || prev.brand.defaultCta,
          },
          scenes: nextScenes,
          captions: result.captions,
          postKit: result.postKit,
          sourceContext: {
            websiteUrl: result.websiteUrl,
            direction: result.direction,
            summary: result.summary,
            generatedAt: result.generatedAt,
            sources: result.sources,
            theme: result.theme,
          },
          updatedAt: new Date().toISOString(),
        };
      });
      setSelectedSceneIdx(0);
      const sourceLabel = result.brand.website || result.brand.brandName || 'your prompt';
      onNotify?.(`Generated full ${result.scenes.length}-scene post (${result.ratio}) for ${sourceLabel}.`);
    },
    [onNotify]
  );

  const updatePostKit = useCallback((patch: Partial<PostKit>) => {
    setProject((prev) => ({
      ...prev,
      postKit: {
        hook: prev.postKit?.hook ?? '',
        primaryCta: prev.postKit?.primaryCta ?? '',
        hashtags: prev.postKit?.hashtags ?? [],
        musicMood: prev.postKit?.musicMood ?? '',
        postingNote: prev.postKit?.postingNote ?? '',
        ...patch,
      },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const regenerateCaptions = useCallback(
    (tone: BriefTone = 'editorial') => {
      setProject((prev) => ({
        ...prev,
        captions: generateCaptionsFromBrand(
          prev.brand,
          prev.scenes[0]?.headline || prev.title,
          tone
        ),
        updatedAt: new Date().toISOString(),
      }));
      onNotify?.('Regenerated captions from your brand details.');
    },
    [onNotify]
  );

  const applyTemplate = useCallback(
    (template: ReelTemplate) => {
      const next = createProjectFromTemplate(template);
      setProject(next);
      setSelectedSceneIdx(0);
      onNotify?.(`Loaded "${template.name}" template.`);
    },
    [onNotify]
  );

  const saveCurrentToLibrary = useCallback(
    (customName?: string) => {
      const snapshot: ReelProject = {
        ...project,
        id: `saved_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`,
        title: (customName ?? project.title).trim() || 'Untitled Reel',
        updatedAt: new Date().toISOString(),
      };
      setSavedProjects((prev) => {
        const next = [snapshot, ...prev];
        const ok = persistJson(STORAGE_LIBRARY_KEY, next);
        if (!ok) {
          onNotify?.('Storage limit reached. Remove large images or delete older snapshots.');
          return prev;
        }
        onNotify?.(`Saved "${snapshot.title}" to local projects.`);
        return next;
      });
    },
    [project, onNotify]
  );

  const loadDemoPack = useCallback(
    (packId: string) => {
      const packProjects = buildDemoPackProjects(packId);
      if (!packProjects.length) return;
      setSavedProjects((prev) => {
        const next = [...packProjects, ...prev];
        persistJson(STORAGE_LIBRARY_KEY, next);
        return next;
      });
      onNotify?.(`Added ${packProjects.length} demo projects to your library.`);
    },
    [onNotify]
  );

  const loadSavedProject = useCallback(
    (proj: ReelProject) => {
      setProject({
        ...normalizeProject(proj),
        updatedAt: new Date().toISOString(),
      });
      setSelectedSceneIdx(0);
      onNotify?.(`Opened "${proj.title}".`);
    },
    [onNotify]
  );

  const deleteSavedProject = useCallback(
    (id: string) => {
      setSavedProjects((prev) => {
        const next = prev.filter((p) => p.id !== id);
        persistJson(STORAGE_LIBRARY_KEY, next);
        return next;
      });
      onNotify?.('Removed saved project.');
    },
    [onNotify]
  );

  const exportProjectJson = useCallback(() => {
    const dataStr = JSON.stringify(
      { ...project, schemaVersion: PRODUCT_CONFIG.schemaVersion },
      null,
      2
    );
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const slug =
      project.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'reel-project';
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.reelstudio.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    onNotify?.('Exported project JSON file.');
  }, [project, onNotify]);

  const importProjectJson = useCallback(
    (file: File, onSuccess?: () => void) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = validateProjectJson(String(reader.result ?? ''));
        if (!result.ok) {
          setLastImportReport({
            ok: false,
            title: result.error,
            details: result.details,
          });
          onNotify?.(result.error);
          return;
        }

        setProject(result.project);
        setSelectedSceneIdx(0);
        if (result.warnings.length > 0) {
          setLastImportReport({
            ok: true,
            title: `Imported "${result.project.title}" with ${result.warnings.length} adjustment(s).`,
            details: result.warnings,
          });
        } else {
          setLastImportReport(null);
        }
        onNotify?.(`Imported "${result.project.title}".`);
        onSuccess?.();
      };
      reader.onerror = () => {
        setLastImportReport({
          ok: false,
          title: 'Could not read the selected file.',
          details: ['Ensure the file is accessible and encoded as UTF-8 JSON.'],
        });
      };
      reader.readAsText(file);
    },
    [onNotify]
  );

  const importProjectFromUrl = useCallback(
    async (url: string, onSuccess?: () => void) => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        const result = validateProjectJson(text);
        if (!result.ok) {
          setLastImportReport({
            ok: false,
            title: result.error,
            details: result.details,
          });
          onNotify?.(result.error);
          return;
        }
        setProject(result.project);
        setSelectedSceneIdx(0);
        setLastImportReport(null);
        onNotify?.(`Loaded demo preset "${result.project.title}".`);
        onSuccess?.();
      } catch {
        setLastImportReport({
          ok: false,
          title: 'Unable to load sample JSON preset.',
          details: ['Check that the preset file exists in public/demo-packs/.'],
        });
        onNotify?.('Could not load sample preset.');
      }
    },
    [onNotify]
  );

  return {
    project,
    savedProjects,
    selectedSceneIdx: safeSelectedIdx,
    activeScene,
    lastImportReport,
    clearImportReport: () => setLastImportReport(null),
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
  };
}
