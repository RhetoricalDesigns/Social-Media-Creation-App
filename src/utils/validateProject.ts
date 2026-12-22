import {
  ASPECT_RATIO_ORDER,
  BACKDROP_OPTIONS,
  CORNER_OPTIONS,
  FONT_PRESET_ORDER,
  MOTION_OPTIONS,
  TRANSITION_OPTIONS,
} from '../config/formats';
import { PRODUCT_CONFIG } from '../config/product.config';
import type {
  AspectRatioKey,
  BackdropStyle,
  CornerPosition,
  FontPresetId,
  KenBurnsMode,
  PostKit,
  ReelProject,
  ReelScene,
  ScrimMode,
  TextAlignment,
  TransitionType,
  VerticalPosition,
  WebsiteContextMeta,
  WebsiteSourceLink,
} from '../types/reel';

export type ValidationResult =
  | { ok: true; project: ReelProject; warnings: string[] }
  | { ok: false; error: string; details: string[] };

const VALID_RATIOS = new Set<string>(ASPECT_RATIO_ORDER);
const VALID_FONTS = new Set<string>(FONT_PRESET_ORDER);
const VALID_TRANSITIONS = new Set<string>(TRANSITION_OPTIONS.map((t) => t.id));
const VALID_BACKDROPS = new Set<string>(BACKDROP_OPTIONS.map((b) => b.id));
const VALID_MOTIONS = new Set<string>(MOTION_OPTIONS.map((m) => m.id));
const VALID_CORNERS = new Set<string>(CORNER_OPTIONS.map((c) => c.id));
const VALID_POSITIONS = new Set<string>(['top', 'center', 'bottom']);
const VALID_ALIGN = new Set<string>(['left', 'center', 'right']);
const VALID_SCRIMS = new Set<string>(['none', 'card', 'gradient']);
const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

function asStr(v: unknown, fallback = '', maxLen = 400): string {
  if (typeof v !== 'string') return fallback;
  return v.slice(0, maxLen);
}

function sanitizeImageUrl(v: unknown, warnings: string[], label: string): string | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v !== 'string') {
    warnings.push(`${label}: invalid image URL type ignored.`);
    return null;
  }
  const trimmed = v.trim();
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed;
  }
  warnings.push(`${label}: blocked unsupported URL scheme (only https, http, or data:image allowed).`);
  return null;
}

function sanitizeHex(v: unknown, fallback: string): string {
  if (typeof v === 'string' && HEX_COLOR_RE.test(v.trim())) {
    return v.trim();
  }
  return fallback;
}

function sanitizeHttpUrl(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function validateProjectJson(rawText: string): ValidationResult {
  const details: string[] = [];
  const warnings: string[] = [];

  if (!rawText || !rawText.trim()) {
    return {
      ok: false,
      error: 'The selected file is empty.',
      details: ['Choose a valid .json file exported from Reel Studio.'],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return {
      ok: false,
      error: 'Invalid JSON syntax.',
      details: [err instanceof Error ? err.message : 'Unable to parse file as JSON.'],
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error: 'Invalid project format.',
      details: ['The root JSON value must be an object containing project fields and a scenes array.'],
    };
  }

  if (!Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
    details.push('Missing or empty "scenes" array (at least 1 scene is required).');
  }

  if (parsed.scenes && Array.isArray(parsed.scenes) && parsed.scenes.length > 30) {
    details.push('Project exceeds the maximum limit of 30 scenes.');
  }

  if (details.length > 0) {
    return {
      ok: false,
      error: 'Project file is missing required fields.',
      details,
    };
  }

  const rawRatio = asStr(parsed.ratio, PRODUCT_CONFIG.defaults.ratio);
  const ratio: AspectRatioKey = VALID_RATIOS.has(rawRatio)
    ? (rawRatio as AspectRatioKey)
    : (() => {
        warnings.push(`Unknown ratio "${rawRatio}" defaulted to ${PRODUCT_CONFIG.defaults.ratio}.`);
        return PRODUCT_CONFIG.defaults.ratio;
      })();

  const rawFont = asStr(parsed.fontPreset, PRODUCT_CONFIG.defaults.fontPreset);
  const fontPreset: FontPresetId = VALID_FONTS.has(rawFont)
    ? (rawFont as FontPresetId)
    : (() => {
        warnings.push(`Unknown font preset "${rawFont}" defaulted to ${PRODUCT_CONFIG.defaults.fontPreset}.`);
        return PRODUCT_CONFIG.defaults.fontPreset;
      })();

  const rawTrans = asStr(parsed.transition, PRODUCT_CONFIG.defaults.transition);
  const transition: TransitionType = VALID_TRANSITIONS.has(rawTrans)
    ? (rawTrans as TransitionType)
    : ((): TransitionType => {
        warnings.push(`Unknown transition "${rawTrans}" defaulted to crossfade.`);
        return 'crossfade';
      })();

  const rawScenes = parsed.scenes as unknown[];
  const scenes: ReelScene[] = [];

  rawScenes.forEach((entry, idx) => {
    if (!isRecord(entry)) {
      details.push(`Scene #${idx + 1} must be an object.`);
      return;
    }

    const mediaObj = isRecord(entry.media) ? entry.media : {};
    const rawMotion = asStr(mediaObj.motion, 'zoom-in');
    const motion: KenBurnsMode = VALID_MOTIONS.has(rawMotion)
      ? (rawMotion as KenBurnsMode)
      : 'zoom-in';

    const rawBackdrop = asStr(entry.backdropStyle, 'gradient-dusk');
    const backdropStyle: BackdropStyle = VALID_BACKDROPS.has(rawBackdrop)
      ? (rawBackdrop as BackdropStyle)
      : 'gradient-dusk';

    const rawPos = asStr(entry.position, 'center');
    const position: VerticalPosition = VALID_POSITIONS.has(rawPos)
      ? (rawPos as VerticalPosition)
      : 'center';

    const rawAlign = asStr(entry.align, 'center');
    const align: TextAlignment = VALID_ALIGN.has(rawAlign)
      ? (rawAlign as TextAlignment)
      : 'center';

    const rawScrim = asStr(entry.scrim, 'none');
    const scrim: ScrimMode = VALID_SCRIMS.has(rawScrim)
      ? (rawScrim as ScrimMode)
      : 'none';

    scenes.push({
      id: asStr(entry.id, `scene_${idx}_${Date.now().toString(36)}`, 64),
      name: asStr(entry.name, `Scene ${idx + 1}`, 100),
      ribbonText: asStr(entry.ribbonText, '', 80),
      badge: asStr(entry.badge, '', 120),
      headline: asStr(entry.headline, 'Untitled Scene', 180),
      subtitle: asStr(entry.subtitle, '', 320),
      cta: asStr(entry.cta, '', 180),
      duration: clampNum(entry.duration, 1.5, 20, 4.0),
      backdropStyle,
      backdropColorA: sanitizeHex(entry.backdropColorA, '#131214'),
      backdropColorB: sanitizeHex(entry.backdropColorB, '#382a18'),
      textColor: sanitizeHex(entry.textColor, '#f5f2eb'),
      accentColor: sanitizeHex(entry.accentColor, '#e2b265'),
      overlayOpacity: clampNum(entry.overlayOpacity, 0, 0.9, 0.3),
      fontScale: clampNum(entry.fontScale, 0.6, 1.6, 1.0),
      position,
      align,
      scrim,
      showFrameBorder: Boolean(entry.showFrameBorder),
      visualDirection: asStr(entry.visualDirection, '', 260) || undefined,
      media: {
        src: sanitizeImageUrl(mediaObj.src, warnings, `Scene ${idx + 1} image`),
        fileName: asStr(mediaObj.fileName, '', 120),
        zoom: clampNum(mediaObj.zoom, 1, 3, 1),
        panX: clampNum(mediaObj.panX, -50, 50, 0),
        panY: clampNum(mediaObj.panY, -50, 50, 0),
        motion,
      },
    });
  });

  if (details.length > 0 || scenes.length === 0) {
    return {
      ok: false,
      error: 'One or more scenes in this JSON file are invalid.',
      details,
    };
  }

  const brandObj = isRecord(parsed.brand) ? parsed.brand : {};
  const defaults = PRODUCT_CONFIG.defaults;
  const logoObj = isRecord(parsed.logo) ? parsed.logo : {};
  const rawCorner = asStr(logoObj.position, defaults.logo.position);
  const logoPos: CornerPosition = VALID_CORNERS.has(rawCorner)
    ? (rawCorner as CornerPosition)
    : defaults.logo.position;

  const audioObj = isRecord(parsed.audioPrefs) ? parsed.audioPrefs : {};
  const ovObj = isRecord(parsed.overlays) ? parsed.overlays : {};
  const capObj = isRecord(parsed.captions) ? parsed.captions : {};

  const project: ReelProject = {
    id: `imp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    schemaVersion: PRODUCT_CONFIG.schemaVersion,
    title: asStr(parsed.title, 'Imported Reel', 120),
    updatedAt: new Date().toISOString(),
    ratio,
    fontPreset,
    transition,
    transitionMs: clampNum(parsed.transitionMs, 150, 1200, defaults.transitionMs),
    brand: {
      brandName: asStr(brandObj.brandName, defaults.brand.brandName, 120),
      tagline: asStr(brandObj.tagline, defaults.brand.tagline, 200),
      location: asStr(brandObj.location, defaults.brand.location, 120),
      website: asStr(brandObj.website, defaults.brand.website, 160),
      handle: asStr(brandObj.handle, defaults.brand.handle, 80),
      hours: asStr(brandObj.hours, defaults.brand.hours, 120),
      defaultCta: asStr(brandObj.defaultCta, defaults.brand.defaultCta, 180),
    },
    logo: {
      enabled: typeof logoObj.enabled === 'boolean' ? logoObj.enabled : defaults.logo.enabled,
      src: sanitizeImageUrl(logoObj.src, warnings, 'Logo image'),
      fileName: asStr(logoObj.fileName, '', 120),
      position: logoPos,
      scale: clampNum(logoObj.scale, 0.06, 0.38, defaults.logo.scale),
      opacity: clampNum(logoObj.opacity, 0.1, 1, defaults.logo.opacity),
      margin: clampNum(logoObj.margin, 24, 140, defaults.logo.margin),
    },
    audioPrefs: {
      volume: clampNum(audioObj.volume, 0, 1, defaults.audioPrefs.volume),
      muted: Boolean(audioObj.muted),
      fadeInSec: clampNum(audioObj.fadeInSec, 0, 4, defaults.audioPrefs.fadeInSec),
      fadeOutSec: clampNum(audioObj.fadeOutSec, 0, 4, defaults.audioPrefs.fadeOutSec),
      loop: typeof audioObj.loop === 'boolean' ? audioObj.loop : defaults.audioPrefs.loop,
    },
    overlays: {
      showRibbon: typeof ovObj.showRibbon === 'boolean' ? ovObj.showRibbon : true,
      showTimer: typeof ovObj.showTimer === 'boolean' ? ovObj.showTimer : true,
      showProgressBar: typeof ovObj.showProgressBar === 'boolean' ? ovObj.showProgressBar : true,
      showParticles: typeof ovObj.showParticles === 'boolean' ? ovObj.showParticles : true,
      showVignette: typeof ovObj.showVignette === 'boolean' ? ovObj.showVignette : true,
      showSafeZones: false,
      showSocialGuide: false,
    },
    scenes,
    captions: {
      instagram: asStr(capObj.instagram, '', 3000),
      linkedin: asStr(capObj.linkedin, '', 3500),
      facebook: asStr(capObj.facebook, '', 3000),
      tiktok: asStr(capObj.tiktok, '', 3000),
    },
  };

  if (isRecord(parsed.postKit)) {
    const rawTags = Array.isArray(parsed.postKit.hashtags) ? parsed.postKit.hashtags : [];
    const hashtags = rawTags
      .filter((t): t is string => typeof t === 'string')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 15);
    const postKit: PostKit = {
      hook: asStr(parsed.postKit.hook, '', 260),
      primaryCta: asStr(parsed.postKit.primaryCta, '', 180),
      hashtags,
      musicMood: asStr(parsed.postKit.musicMood, '', 160),
      postingNote: asStr(parsed.postKit.postingNote, '', 360),
    };
    project.postKit = postKit;
  }

  if (isRecord(parsed.sourceContext)) {
    const websiteUrl = sanitizeHttpUrl(parsed.sourceContext.websiteUrl) ?? '';
    const direction = asStr(parsed.sourceContext.direction, '', 1500);
    if (websiteUrl || direction) {
      const rawSources = Array.isArray(parsed.sourceContext.sources)
        ? parsed.sourceContext.sources
        : [];
      const sources: WebsiteSourceLink[] = [];
      rawSources.slice(0, 6).forEach((entry) => {
        if (!isRecord(entry)) return;
        const safeUrl = sanitizeHttpUrl(entry.url);
        if (!safeUrl) return;
        const title = asStr(entry.title, '', 120).trim();
        sources.push(title ? { url: safeUrl, title } : { url: safeUrl });
      });
      const sourceContext: WebsiteContextMeta = {
        websiteUrl,
        direction,
        summary: asStr(parsed.sourceContext.summary, '', 500),
        generatedAt: asStr(parsed.sourceContext.generatedAt, new Date().toISOString(), 60),
        sources,
      };
      if (isRecord(parsed.sourceContext.theme)) {
        const t = parsed.sourceContext.theme;
        sourceContext.theme = {
          name: asStr(t.name, 'Brand Theme', 60),
          backdropColorA: sanitizeHex(t.backdropColorA, '#0b1220'),
          backdropColorB: sanitizeHex(t.backdropColorB, '#1d3566'),
          textColor: sanitizeHex(t.textColor, '#f4f4f5'),
          accentColor: sanitizeHex(t.accentColor, '#60a5fa'),
        };
      }
      project.sourceContext = sourceContext;
    }
  }

  return { ok: true, project, warnings };
}
