import type {
  BrandKit,
  BriefTone,
  CaptionPlatform,
  PalettePreset,
  ReelProject,
  ReelScene,
  ReelTemplate,
} from '../types/reel';
import {
  DEMO_PACK_MANIFEST,
  PALETTE_PRESETS,
  PRODUCT_CONFIG,
  STARTER_TEMPLATES,
} from './product.config';

export { DEMO_PACK_MANIFEST, PALETTE_PRESETS, STARTER_TEMPLATES };

export const DEFAULT_BRAND: BrandKit = PRODUCT_CONFIG.defaults.brand;

export function createSceneId(): string {
  return `scene_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

function makeEmptyMedia(
  motion: ReelScene['media']['motion'] = 'zoom-in'
): ReelScene['media'] {
  return {
    src: null,
    fileName: '',
    zoom: 1,
    panX: 0,
    panY: 0,
    motion,
  };
}

function slugTag(input: string): string {
  const cleaned = input.replace(/[^a-zA-Z0-9]+/g, '');
  return cleaned ? `#${cleaned}` : '';
}

export function generateCaptionsFromBrand(
  brand: BrandKit,
  topic: string,
  tone: BriefTone
): Record<CaptionPlatform, string> {
  const cleanBrand = brand.brandName.trim() || 'Our Studio';
  const cleanTopic = topic.trim() || 'Latest Update';
  const locationLine = brand.location.trim()
    ? `Location: ${brand.location.trim()}\n`
    : '';
  const hoursLine = brand.hours.trim() ? `Hours: ${brand.hours.trim()}\n` : '';
  const webLine = brand.website.trim()
    ? `More info: ${brand.website.trim()}\n`
    : '';
  const handleLine = brand.handle.trim() ? `${brand.handle.trim()}` : '';

  const tags = [
    slugTag(cleanBrand),
    slugTag(cleanTopic),
    tone === 'event'
      ? '#UpcomingEvent'
      : tone === 'launch'
      ? '#NewRelease'
      : '#Featured',
    '#CreativeStudio',
  ]
    .filter(Boolean)
    .join(' ');

  const openers: Record<BriefTone, string> = {
    editorial: `${cleanTopic} — a closer look inside ${cleanBrand}.`,
    launch: `Introducing ${cleanTopic} from ${cleanBrand}. Built with clarity and ready to share.`,
    minimal: `${cleanTopic}. Simply presented by ${cleanBrand}.`,
    event: `Mark your calendar for ${cleanTopic} hosted by ${cleanBrand}.`,
    spotlight: `Putting the focus on ${cleanTopic} at ${cleanBrand}.`,
  };

  const detailLine = brand.tagline.trim() ? `\n\n${brand.tagline.trim()}` : '';
  const metaBlock = `${locationLine}${hoursLine}${webLine}`.trim();
  const formattedMeta = metaBlock ? `\n\n${metaBlock}` : '';

  return {
    instagram: `${openers[tone]}${detailLine}${formattedMeta}\n\n${tags}${
      handleLine ? `\n${handleLine}` : ''
    }`,
    linkedin: `${openers[tone]}${detailLine}\n\nWe focused on clear pacing, balanced typography, and reusable design standards so every update feels consistent across channels.${formattedMeta}\n\n${tags}`,
    facebook: `${openers[tone]}${detailLine}${formattedMeta}\n\nSend us a message or visit ${
      brand.website.trim() || 'our page'
    } for full details.\n\n${tags}`,
    tiktok: `${cleanTopic} at ${cleanBrand}. ${
      brand.defaultCta.trim() || 'Link in bio for details.'
    } ${tags}`,
  };
}

export function generateScenesFromBrief(
  brand: BrandKit,
  topic: string,
  tone: BriefTone,
  existingScenes: ReelScene[]
): ReelScene[] {
  const cleanBrand = brand.brandName.trim() || 'Studio Name';
  const cleanTopic = topic.trim() || 'New Release';
  const cleanLocation =
    brand.location.trim() || brand.tagline.trim() || 'Updated for this campaign';
  const cleanHours = brand.hours.trim() || 'Learn more online';
  const cleanCta =
    brand.defaultCta.trim() ||
    (brand.website.trim() ? `Visit ${brand.website.trim()}` : 'Get in touch');

  const base = existingScenes[0] ?? STARTER_TEMPLATES[0].scenes[0];
  const colorA = base.backdropColorA;
  const colorB = base.backdropColorB;
  const textColor = base.textColor;
  const accentColor = base.accentColor;

  const ribbonPrefix =
    tone === 'event'
      ? 'Upcoming Event'
      : tone === 'launch'
      ? 'New Release'
      : tone === 'minimal'
      ? 'Note'
      : tone === 'spotlight'
      ? 'Spotlight'
      : 'Featured';

  const makeCopy = (
    idx: number
  ): Pick<
    ReelScene,
    | 'name'
    | 'ribbonText'
    | 'badge'
    | 'headline'
    | 'subtitle'
    | 'cta'
    | 'position'
    | 'scrim'
    | 'showFrameBorder'
    | 'backdropStyle'
  > => {
    if (idx === 0) {
      return {
        name: 'Opening Hook',
        ribbonText: ribbonPrefix,
        badge: cleanBrand,
        headline: cleanTopic,
        subtitle: brand.tagline.trim() || cleanLocation,
        cta: cleanCta,
        position: 'center',
        scrim: 'none',
        showFrameBorder: false,
        backdropStyle: 'gradient-dusk',
      };
    }
    if (idx === 1) {
      return {
        name: 'Context & Details',
        ribbonText: 'Overview',
        badge: cleanHours,
        headline: tone === 'event' ? 'What to Expect' : 'Built With Intention',
        subtitle: `Explore ${cleanTopic} and discover the details behind ${cleanBrand}.`,
        cta: cleanLocation,
        position: 'bottom',
        scrim: 'card',
        showFrameBorder: false,
        backdropStyle: 'geometric-grid',
      };
    }
    if (idx === 2) {
      return {
        name: 'Feature Spotlight',
        ribbonText: 'Highlight',
        badge: 'Spotlight',
        headline: cleanTopic,
        subtitle:
          tone === 'launch'
            ? 'Thoughtful craft, clear hierarchy, and effortless reuse.'
            : 'Close-up focus designed to stand out in crowded feeds.',
        cta: cleanCta,
        position: 'bottom',
        scrim: 'gradient',
        showFrameBorder: false,
        backdropStyle: 'brushstrokes',
      };
    }
    return {
      name: 'Closing Call to Action',
      ribbonText: 'Connect',
      badge: cleanBrand,
      headline: tone === 'event' ? 'Reserve Your Spot' : 'Ready to Learn More?',
      subtitle: `${cleanLocation}${brand.handle.trim() ? ` · ${brand.handle.trim()}` : ''}`,
      cta: cleanCta,
      position: 'center',
      scrim: 'none',
      showFrameBorder: true,
      backdropStyle: 'radial-studio',
    };
  };

  return [0, 1, 2, 3].map((idx) => {
    const existing = existingScenes[idx];
    const copy = makeCopy(idx);
    return {
      id: existing?.id ?? createSceneId(),
      name: copy.name,
      ribbonText: copy.ribbonText,
      badge: copy.badge,
      headline: copy.headline,
      subtitle: copy.subtitle,
      cta: copy.cta,
      duration: existing?.duration ?? 4.0,
      backdropStyle: existing?.backdropStyle ?? copy.backdropStyle,
      backdropColorA: existing?.backdropColorA ?? colorA,
      backdropColorB: existing?.backdropColorB ?? colorB,
      textColor: existing?.textColor ?? textColor,
      accentColor: existing?.accentColor ?? accentColor,
      overlayOpacity: existing?.overlayOpacity ?? 0.3,
      fontScale: existing?.fontScale ?? (idx === 0 ? 1.02 : 0.96),
      position: copy.position,
      align: existing?.align ?? 'center',
      scrim: copy.scrim,
      showFrameBorder: copy.showFrameBorder,
      media: existing?.media ?? makeEmptyMedia('zoom-in'),
    };
  });
}

export function createProjectFromTemplate(template: ReelTemplate): ReelProject {
  const brand: BrandKit = { ...PRODUCT_CONFIG.defaults.brand };
  return {
    id: `proj_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`,
    schemaVersion: PRODUCT_CONFIG.schemaVersion,
    title: template.name,
    updatedAt: new Date().toISOString(),
    ratio: template.ratio,
    fontPreset: template.fontPreset,
    transition: template.transition,
    transitionMs: PRODUCT_CONFIG.defaults.transitionMs,
    brand,
    logo: { ...PRODUCT_CONFIG.defaults.logo },
    audioPrefs: { ...PRODUCT_CONFIG.defaults.audioPrefs },
    overlays: {
      showRibbon: true,
      showTimer: true,
      showProgressBar: true,
      showParticles: true,
      showVignette: true,
      showSafeZones: false,
      showSocialGuide: false,
    },
    scenes: template.scenes.map((scene) => ({
      ...scene,
      id: createSceneId(),
      media: { ...scene.media },
    })),
    captions: generateCaptionsFromBrand(
      brand,
      template.scenes[0]?.headline || template.name,
      template.defaultTone
    ),
  };
}

export function createDefaultScene(
  palette: PalettePreset = PALETTE_PRESETS[0],
  index = 1
): ReelScene {
  return {
    id: createSceneId(),
    name: `Scene ${index}`,
    ribbonText: `Part ${index}`,
    badge: 'Section',
    headline: 'Your Headline Here',
    subtitle: 'Add a short supporting line for this scene.',
    cta: 'Call to action',
    duration: 4.0,
    backdropStyle: 'gradient-dusk',
    backdropColorA: palette.colorA,
    backdropColorB: palette.colorB,
    textColor: palette.text,
    accentColor: palette.accent,
    overlayOpacity: 0.28,
    fontScale: 0.98,
    position: 'center',
    align: 'center',
    scrim: 'none',
    showFrameBorder: false,
    media: makeEmptyMedia('zoom-in'),
  };
}

export function buildDemoPackProjects(packId: string): ReelProject[] {
  const pack = DEMO_PACK_MANIFEST.find((p) => p.id === packId);
  if (!pack) return [];
  return pack.templateIds
    .map((tid) => STARTER_TEMPLATES.find((t) => t.id === tid))
    .filter((t): t is ReelTemplate => Boolean(t))
    .map((tpl) => createProjectFromTemplate(tpl));
}
