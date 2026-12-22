export type AspectRatioKey = '9:16' | '4:5' | '1:1' | '16:9';

export type VerticalPosition = 'top' | 'center' | 'bottom';

export type TextAlignment = 'left' | 'center' | 'right';

export type ScrimMode = 'none' | 'card' | 'gradient';

export type CornerPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type FontPresetId =
  | 'editorial-serif'
  | 'modern-sans'
  | 'classic-serif'
  | 'bold-condensed'
  | 'expressive-serif';

export type BackdropStyle =
  | 'gradient-dusk'
  | 'radial-studio'
  | 'geometric-grid'
  | 'layered-waves'
  | 'soft-bokeh'
  | 'brushstrokes'
  | 'solid-minimal';

export type KenBurnsMode =
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'static';

export type TransitionType =
  | 'crossfade'
  | 'fade-black'
  | 'slide-left'
  | 'slide-up'
  | 'zoom-fade'
  | 'wipe-right'
  | 'cut';

export type CaptionPlatform = 'instagram' | 'linkedin' | 'facebook' | 'tiktok';

export type BriefTone =
  | 'editorial'
  | 'launch'
  | 'minimal'
  | 'event'
  | 'spotlight';

export type WorkspaceView = 'editor' | 'storyboard' | 'templates' | 'projects';

export type InspectorTab =
  | 'generate'
  | 'content'
  | 'media'
  | 'audio'
  | 'style'
  | 'brand'
  | 'captions';

export type LicenseMode = 'white-label' | 'freemium';

export interface SceneMedia {
  /** Base64 data URL or safe https URL */
  src: string | null;
  fileName: string;
  zoom: number;
  panX: number;
  panY: number;
  motion: KenBurnsMode;
}

export interface LogoOverlay {
  enabled: boolean;
  src: string | null;
  fileName: string;
  position: CornerPosition;
  /** Fraction of canvas width (0.06..0.38) */
  scale: number;
  opacity: number;
  margin: number;
}

export interface AudioTrackState {
  /** Session-only Object URL (never persisted to localStorage) */
  src: string | null;
  fileName: string;
  durationSec: number | null;
  volume: number;
  muted: boolean;
  fadeInSec: number;
  fadeOutSec: number;
  loop: boolean;
}

export interface AudioPreferences {
  volume: number;
  muted: boolean;
  fadeInSec: number;
  fadeOutSec: number;
  loop: boolean;
}

export interface ReelScene {
  id: string;
  name: string;
  ribbonText: string;
  badge: string;
  headline: string;
  subtitle: string;
  cta: string;
  duration: number;
  backdropStyle: BackdropStyle;
  backdropColorA: string;
  backdropColorB: string;
  textColor: string;
  accentColor: string;
  overlayOpacity: number;
  fontScale: number;
  position: VerticalPosition;
  align: TextAlignment;
  scrim: ScrimMode;
  showFrameBorder: boolean;
  visualDirection?: string;
  media: SceneMedia;
}

export interface BrandKit {
  brandName: string;
  tagline: string;
  location: string;
  website: string;
  handle: string;
  hours: string;
  defaultCta: string;
}

export interface OverlaySettings {
  showRibbon: boolean;
  showTimer: boolean;
  showProgressBar: boolean;
  showParticles: boolean;
  showVignette: boolean;
  showSafeZones: boolean;
  showSocialGuide: boolean;
}

export interface WebsiteSourceLink {
  url: string;
  title?: string;
}

export interface GeneratedTheme {
  name: string;
  backdropColorA: string;
  backdropColorB: string;
  textColor: string;
  accentColor: string;
}

export interface PostKit {
  hook: string;
  primaryCta: string;
  hashtags: string[];
  musicMood: string;
  postingNote: string;
}

export interface WebsiteContextMeta {
  websiteUrl: string;
  direction: string;
  summary: string;
  generatedAt: string;
  sources: WebsiteSourceLink[];
  theme?: GeneratedTheme;
}

export interface GeneratedWebsiteResult extends WebsiteContextMeta {
  projectTitle: string;
  ratio: AspectRatioKey;
  fontPreset: FontPresetId;
  transition: TransitionType;
  transitionMs: number;
  theme: GeneratedTheme;
  overlays: {
    showRibbon: boolean;
    showTimer: boolean;
    showProgressBar: boolean;
    showParticles: boolean;
    showVignette: boolean;
  };
  brand: BrandKit;
  scenes: Array<{
    name: string;
    ribbonText: string;
    badge: string;
    headline: string;
    subtitle: string;
    cta: string;
    duration: number;
    backdropStyle: BackdropStyle;
    position: VerticalPosition;
    align: TextAlignment;
    scrim: ScrimMode;
    showFrameBorder: boolean;
    motion: KenBurnsMode;
    visualDirection: string;
  }>;
  postKit: PostKit;
  captions: Record<CaptionPlatform, string>;
}

export interface ReelProject {
  id: string;
  schemaVersion?: number;
  title: string;
  updatedAt: string;
  ratio: AspectRatioKey;
  fontPreset: FontPresetId;
  transition: TransitionType;
  transitionMs: number;
  brand: BrandKit;
  logo: LogoOverlay;
  audioPrefs: AudioPreferences;
  overlays: OverlaySettings;
  scenes: ReelScene[];
  captions: Record<CaptionPlatform, string>;
  postKit?: PostKit;
  sourceContext?: WebsiteContextMeta;
}

export interface AspectRatioConfig {
  key: AspectRatioKey;
  label: string;
  platformHint: string;
  width: number;
  height: number;
  aspectCss: string;
  previewMaxWidth: string;
  safeX: number;
  safeTop: number;
  safeBottom: number;
  baseFontScale: number;
}

export interface FontPresetConfig {
  id: FontPresetId;
  label: string;
  sample: string;
  headlineFamily: string;
  headlineWeight: string;
  subtitleFamily: string;
  subtitleStyle: 'italic' | 'normal';
  bodyFamily: string;
}

export interface PalettePreset {
  id: string;
  name: string;
  colorA: string;
  colorB: string;
  accent: string;
  text: string;
}

export interface ReelTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  ratio: AspectRatioKey;
  fontPreset: FontPresetId;
  transition: TransitionType;
  palette: PalettePreset;
  scenes: Omit<ReelScene, 'id'>[];
  defaultTone: BriefTone;
}

export interface DemoPack {
  id: string;
  name: string;
  description: string;
  templateIds: string[];
}

export interface ExportOptions {
  resolutionScale: 1 | 0.6667;
  fps: 24 | 30 | 60;
  includeAudio: boolean;
}

export interface ProductConfig {
  name: string;
  shortName: string;
  tagline: string;
  version: string;
  storagePrefix: string;
  supportEmail: string;
  docsUrl: string;
  storeUrl: string;
  schemaVersion: number;
  defaults: {
    ratio: AspectRatioKey;
    fontPreset: FontPresetId;
    transition: TransitionType;
    transitionMs: number;
    brand: BrandKit;
    logo: LogoOverlay;
    audioPrefs: AudioPreferences;
  };
  license: {
    /**
     * 'white-label': clean exports with no product watermark (default for buyers).
     * 'freemium': displays the configured watermark badge on previews & exports.
     */
    mode: LicenseMode;
    watermarkText: string;
    upgradeLabel: string;
    upgradeUrl: string;
  };
}
