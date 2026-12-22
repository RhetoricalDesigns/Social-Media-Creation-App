import type {
  AspectRatioConfig,
  AspectRatioKey,
  BackdropStyle,
  BriefTone,
  CaptionPlatform,
  CornerPosition,
  KenBurnsMode,
  TransitionType,
} from '../types/reel';

export { FONT_PRESETS, FONT_PRESET_ORDER } from './product.config';

export const ASPECT_RATIOS: Record<AspectRatioKey, AspectRatioConfig> = {
  '9:16': {
    key: '9:16',
    label: 'Portrait',
    platformHint: 'Reels / Stories / Shorts',
    width: 1080,
    height: 1920,
    aspectCss: '9 / 16',
    previewMaxWidth: '330px',
    safeX: 90,
    safeTop: 180,
    safeBottom: 270,
    baseFontScale: 1.0,
  },
  '4:5': {
    key: '4:5',
    label: 'Social Feed',
    platformHint: 'Instagram / LinkedIn',
    width: 1080,
    height: 1350,
    aspectCss: '4 / 5',
    previewMaxWidth: '380px',
    safeX: 84,
    safeTop: 140,
    safeBottom: 150,
    baseFontScale: 0.9,
  },
  '1:1': {
    key: '1:1',
    label: 'Square',
    platformHint: 'Carousel / Feed',
    width: 1080,
    height: 1080,
    aspectCss: '1 / 1',
    previewMaxWidth: '420px',
    safeX: 76,
    safeTop: 120,
    safeBottom: 120,
    baseFontScale: 0.78,
  },
  '16:9': {
    key: '16:9',
    label: 'Landscape',
    platformHint: 'YouTube / Deck / Web',
    width: 1920,
    height: 1080,
    aspectCss: '16 / 9',
    previewMaxWidth: '640px',
    safeX: 120,
    safeTop: 120,
    safeBottom: 120,
    baseFontScale: 0.84,
  },
};

export const ASPECT_RATIO_ORDER: AspectRatioKey[] = ['9:16', '4:5', '1:1', '16:9'];

export const BACKDROP_OPTIONS: { id: BackdropStyle; label: string }[] = [
  { id: 'gradient-dusk', label: 'Linear Horizon' },
  { id: 'radial-studio', label: 'Studio Glow' },
  { id: 'geometric-grid', label: 'Editorial Grid' },
  { id: 'layered-waves', label: 'Layered Arcs' },
  { id: 'soft-bokeh', label: 'Ambient Orbs' },
  { id: 'brushstrokes', label: 'Textured Strokes' },
  { id: 'solid-minimal', label: 'Solid Minimal' },
];

export const MOTION_OPTIONS: { id: KenBurnsMode; label: string }[] = [
  { id: 'zoom-in', label: 'Zoom In' },
  { id: 'zoom-out', label: 'Zoom Out' },
  { id: 'pan-left', label: 'Pan Left' },
  { id: 'pan-right', label: 'Pan Right' },
  { id: 'static', label: 'Static' },
];

export const TRANSITION_OPTIONS: { id: TransitionType; label: string }[] = [
  { id: 'crossfade', label: 'Crossfade' },
  { id: 'fade-black', label: 'Fade Black' },
  { id: 'slide-left', label: 'Slide Left' },
  { id: 'slide-up', label: 'Slide Up' },
  { id: 'zoom-fade', label: 'Zoom Fade' },
  { id: 'wipe-right', label: 'Wipe' },
  { id: 'cut', label: 'Cut' },
];

export const CORNER_OPTIONS: { id: CornerPosition; label: string }[] = [
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-center', label: 'Top Center' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-center', label: 'Bottom Center' },
  { id: 'bottom-right', label: 'Bottom Right' },
];

export const CAPTION_PLATFORMS: { id: CaptionPlatform; label: string; maxChars: number }[] = [
  { id: 'instagram', label: 'Instagram', maxChars: 2200 },
  { id: 'linkedin', label: 'LinkedIn', maxChars: 3000 },
  { id: 'facebook', label: 'Facebook', maxChars: 2000 },
  { id: 'tiktok', label: 'TikTok / Shorts', maxChars: 2200 },
];

export const TONE_OPTIONS: { id: BriefTone; label: string }[] = [
  { id: 'editorial', label: 'Editorial' },
  { id: 'launch', label: 'Product Launch' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'event', label: 'Event Promo' },
  { id: 'spotlight', label: 'Spotlight' },
];
