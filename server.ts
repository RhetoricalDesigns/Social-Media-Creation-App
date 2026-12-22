import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const VALID_RATIOS = ['9:16', '4:5', '1:1', '16:9'] as const;
const VALID_FONTS = [
  'modern-sans',
  'editorial-serif',
  'classic-serif',
  'bold-condensed',
  'expressive-serif',
] as const;
const VALID_TRANSITIONS = [
  'crossfade',
  'fade-black',
  'slide-left',
  'slide-up',
  'zoom-fade',
  'wipe-right',
  'cut',
] as const;
const VALID_BACKDROPS = [
  'gradient-dusk',
  'radial-studio',
  'geometric-grid',
  'layered-waves',
  'soft-bokeh',
  'brushstrokes',
  'solid-minimal',
] as const;
const VALID_MOTIONS = ['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'static'] as const;
const VALID_POSITIONS = ['top', 'center', 'bottom'] as const;
const VALID_ALIGN = ['left', 'center', 'right'] as const;
const VALID_SCRIMS = ['none', 'card', 'gradient'] as const;
const VALID_TONES = ['editorial', 'launch', 'minimal', 'event', 'spotlight'] as const;

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function isPrivateOrBlockedIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe80:')) return true;
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice(7);
      if (net.isIPv4(mapped)) return isPrivateOrBlockedIp(mapped);
    }
    return false;
  }
  return false;
}

function validateAndNormalizeWebsiteUrl(
  raw: unknown
): { ok: true; url: string; hostname: string } | { ok: false; error: string } {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { ok: false, error: 'Please enter a website URL.' };
  }

  let candidate = raw.trim();
  if (candidate.length > 500) {
    return { ok: false, error: 'Website URL is too long (maximum 500 characters).' };
  }

  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: 'Please enter a valid website URL (for example, https://example.com).' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http:// and https:// website URLs are supported.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Website URLs cannot contain embedded credentials.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) {
    return { ok: false, error: 'Website URL must include a valid domain name.' };
  }

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return { ok: false, error: 'Local or internal addresses cannot be analyzed.' };
  }

  if (net.isIP(host) && isPrivateOrBlockedIp(host)) {
    return { ok: false, error: 'Private or reserved IP addresses cannot be analyzed.' };
  }

  if (!net.isIP(host) && !host.includes('.')) {
    return { ok: false, error: 'Please enter a full domain name (for example, yourcompany.com).' };
  }

  parsed.hash = '';
  return { ok: true, url: parsed.toString(), hostname: parsed.hostname.replace(/^www\./i, '') };
}

function asEnum<T extends readonly string[]>(
  value: unknown,
  allowed: T,
  fallback: T[number]
): T[number] {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T[number];
  }
  return fallback;
}

function asTrimmed(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function asNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function asHex(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (HEX_RE.test(trimmed)) return trimmed.toLowerCase();
  return fallback;
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function ensureReadableText(bgHex: string, textHex: string): string {
  if (contrastRatio(bgHex, textHex) >= 4.5) return textHex;
  const bgLum = relativeLuminance(bgHex);
  return bgLum > 0.45 ? '#18181b' : '#f4f4f5';
}

function safeSourceUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const u = new URL(value.trim());
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    return null;
  } catch {
    return null;
  }
}

function normalizeHashtags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = item
      .trim()
      .replace(/^#+/, '')
      .replace(/[^a-zA-Z0-9_]/g, '')
      .slice(0, 36);
    if (!cleaned) continue;
    const lower = cleaned.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push(`#${cleaned}`);
    if (out.length >= 12) break;
  }
  return out;
}

function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first !== -1 && last > first) {
      return JSON.parse(cleaned.slice(first, last + 1));
    }
    throw new Error('Model response did not contain valid JSON.');
  }
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    projectTitle: { type: 'string', description: 'Short 3-6 word campaign title.' },
    summary: {
      type: 'string',
      description: '1-2 concise sentences summarizing the generated post strategy based on the website and prompt.',
    },
    ratio: { type: 'string', enum: [...VALID_RATIOS] },
    fontPreset: { type: 'string', enum: [...VALID_FONTS] },
    transition: { type: 'string', enum: [...VALID_TRANSITIONS] },
    transitionMs: { type: 'number', description: 'Transition duration in ms between 250 and 900.' },
    theme: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Short palette name (2-3 words).' },
        backdropColorA: { type: 'string', description: '6-digit hex base background color.' },
        backdropColorB: { type: 'string', description: '6-digit hex secondary glow/gradient background color.' },
        textColor: { type: 'string', description: 'High-contrast 6-digit hex foreground text color.' },
        accentColor: { type: 'string', description: 'Brand-aligned 6-digit hex accent color.' },
      },
      required: ['name', 'backdropColorA', 'backdropColorB', 'textColor', 'accentColor'],
    },
    overlays: {
      type: 'object',
      properties: {
        showRibbon: { type: 'boolean' },
        showTimer: { type: 'boolean' },
        showProgressBar: { type: 'boolean' },
        showParticles: { type: 'boolean' },
        showVignette: { type: 'boolean' },
      },
      required: ['showRibbon', 'showTimer', 'showProgressBar', 'showParticles', 'showVignette'],
    },
    brand: {
      type: 'object',
      properties: {
        brandName: { type: 'string' },
        tagline: { type: 'string' },
        location: { type: 'string' },
        website: { type: 'string' },
        handle: { type: 'string' },
        hours: { type: 'string' },
        defaultCta: { type: 'string' },
      },
      required: ['brandName', 'tagline', 'location', 'website', 'handle', 'hours', 'defaultCta'],
    },
    scenes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          ribbonText: { type: 'string' },
          badge: { type: 'string' },
          headline: { type: 'string' },
          subtitle: { type: 'string' },
          cta: { type: 'string' },
          duration: { type: 'number' },
          backdropStyle: { type: 'string', enum: [...VALID_BACKDROPS] },
          position: { type: 'string', enum: [...VALID_POSITIONS] },
          align: { type: 'string', enum: [...VALID_ALIGN] },
          scrim: { type: 'string', enum: [...VALID_SCRIMS] },
          showFrameBorder: { type: 'boolean' },
          motion: { type: 'string', enum: [...VALID_MOTIONS] },
          visualDirection: {
            type: 'string',
            description: 'Brief 1-sentence suggestion for what photo or video clip works best on this scene.',
          },
        },
        required: [
          'name',
          'ribbonText',
          'badge',
          'headline',
          'subtitle',
          'cta',
          'duration',
          'backdropStyle',
          'position',
          'align',
          'scrim',
          'showFrameBorder',
          'motion',
          'visualDirection',
        ],
      },
    },
    postKit: {
      type: 'object',
      properties: {
        hook: { type: 'string', description: 'Scroll-stopping opening line for the social post.' },
        primaryCta: { type: 'string', description: 'Direct closing action matching the website and goal.' },
        hashtags: {
          type: 'array',
          items: { type: 'string' },
          description: '6-10 clean, relevant hashtags without spaces.',
        },
        musicMood: { type: 'string', description: 'Suggested background audio mood/tempo in 6-12 words.' },
        postingNote: { type: 'string', description: '1-2 concise sentences on best use/audience for this post.' },
      },
      required: ['hook', 'primaryCta', 'hashtags', 'musicMood', 'postingNote'],
    },
    captions: {
      type: 'object',
      properties: {
        instagram: { type: 'string' },
        linkedin: { type: 'string' },
        facebook: { type: 'string' },
        tiktok: { type: 'string' },
      },
      required: ['instagram', 'linkedin', 'facebook', 'tiktok'],
    },
  },
  required: [
    'projectTitle',
    'summary',
    'ratio',
    'fontPreset',
    'transition',
    'transitionMs',
    'theme',
    'overlays',
    'brand',
    'scenes',
    'postKit',
    'captions',
  ],
};

let cachedAiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAiClient;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.post('/api/generate-from-website', async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};

  const rawUrl = typeof body.websiteUrl === 'string' ? body.websiteUrl.trim() : '';
  const directionRaw = typeof body.direction === 'string' ? body.direction.trim() : '';

  if (!rawUrl && !directionRaw) {
    res.status(400).json({ error: 'Enter a website URL, a post prompt, or both to generate your post.' });
    return;
  }

  let validatedUrl: { url: string; hostname: string } | null = null;
  if (rawUrl) {
    const urlCheck = validateAndNormalizeWebsiteUrl(rawUrl);
    if (!urlCheck.ok) {
      res.status(400).json({ error: urlCheck.error });
      return;
    }
    validatedUrl = { url: urlCheck.url, hostname: urlCheck.hostname };
  }

  if (directionRaw.length > 1500) {
    res.status(400).json({ error: 'Prompt & company direction must be 1,500 characters or fewer.' });
    return;
  }

  const rawCount =
    typeof body.sceneCount === 'number' && Number.isFinite(body.sceneCount)
      ? Math.round(body.sceneCount)
      : 4;
  const sceneCount = Math.max(2, Math.min(6, rawCount));
  const tone = asEnum(body.tone, VALID_TONES, 'editorial');
  const ratioPref = typeof body.ratioPreference === 'string' ? body.ratioPreference : 'auto';
  const requestedRatio = (VALID_RATIOS as readonly string[]).includes(ratioPref)
    ? (ratioPref as (typeof VALID_RATIOS)[number])
    : null;

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini API key is not configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets to enable full-post generation.',
    });
    return;
  }

  const systemInstruction = [
    'You are an executive creative director, brand designer, and short-form social strategist.',
    'Generate a COMPLETE, cohesive, ready-to-publish social reel post driven directly by the user\'s prompt and website URL (when provided).',
    'Output strictly valid JSON matching the requested schema. Do not invent fake statistics, fake awards, fake prices, or fake testimonials.',
    'If a brand detail (location, social handle, hours) is not present on the site or prompt, leave it empty ("").',
    'Design decisions:',
    '- Pick a custom 6-digit hex color palette (backdropColorA, backdropColorB, textColor, accentColor) inspired by the brand website and prompt mood. Ensure strong readable contrast between backdropColorA and textColor.',
    '- Choose the best aspect ratio (9:16 for Reels/Stories/TikTok, 4:5 for Instagram/LinkedIn feed, 1:1 for square carousel/minimal note, 16:9 for YouTube/deck/web) unless a specific ratio is requested.',
    '- Choose fontPreset, transition, transitionMs (250–900), and overlay toggles that fit the visual identity.',
    'Scene copy guidelines:',
    '- ribbonText: 1–3 words',
    '- badge: 1–4 words',
    '- headline: 3–8 punchy words',
    '- subtitle: 1 concise sentence (under 14 words)',
    '- cta: 2–6 words',
    '- duration: 2.5–6.0 seconds (vary pacing naturally: punchy opener, clear middle, confident closing frame)',
    '- motion: choose a subtle Ken Burns movement per scene',
    '- visualDirection: 1 crisp sentence suggesting the ideal photo or video clip for that scene',
    '- Set showFrameBorder to true sparingly (e.g. closing scene or minimal editorial note).',
    'Post kit & captions:',
    '- Write ready-to-paste, platform-native captions for Instagram, LinkedIn, Facebook, and TikTok including the hook, key points, CTA, and relevant hashtags.',
    '- Provide postKit.hook, postKit.primaryCta, 6–10 clean hashtags, musicMood, and postingNote.',
  ].join('\n');

  const userPrompt = [
    validatedUrl ? `Website URL: ${validatedUrl.url}` : 'Website URL: (none provided — generate purely from the prompt below)',
    `Prompt & company direction: ${
      directionRaw ||
      'Create a sharp, engaging brand introduction highlighting what this company offers, who it serves, and a clear call to action to visit the website.'
    }`,
    `Requested scene count: ${sceneCount} scenes`,
    `Requested tone: ${tone}`,
    requestedRatio
      ? `Requested aspect ratio: ${requestedRatio} (use this exact ratio)`
      : 'Aspect ratio: choose the best fit based on the prompt and target audience.',
    '',
    validatedUrl
      ? 'Read the website using url_context, align everything with the prompt, and generate the entire reel post—theme colors, typography, layout, scenes, motion, pacing, visual plan, post kit, and all platform captions.'
      : 'Generate the entire reel post from the prompt—theme colors, typography, layout, scenes, motion, pacing, visual plan, post kit, and all platform captions.',
  ].join('\n');

  const interactionPayload = {
    model: 'gemini-helium',
    input: userPrompt,
    system_instruction: systemInstruction,
    ...(validatedUrl ? { tools: [{ type: 'url_context' as const }] } : {}),
    response_format: {
      type: 'text' as const,
      mime_type: 'application/json',
      schema: RESPONSE_SCHEMA,
    },
    store: false,
  };

  try {
    let interaction;
    try {
      interaction = await ai.interactions.create(interactionPayload);
    } catch (firstErr: unknown) {
      const status = (firstErr as { status?: number })?.status;
      if (status && status >= 500 && status < 600) {
        await new Promise((r) => setTimeout(r, 800));
        interaction = await ai.interactions.create(interactionPayload);
      } else {
        throw firstErr;
      }
    }

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({
        error: 'The post could not be generated right now. Try refining your prompt or checking that the URL is publicly accessible.',
      });
      return;
    }

    let rawData: Record<string, unknown>;
    try {
      const parsed = extractJsonObject(outputText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Root must be an object');
      }
      rawData = parsed as Record<string, unknown>;
    } catch {
      res.status(502).json({
        error: 'Received an unexpected format while generating the post. Please try again.',
      });
      return;
    }

    const themeRaw =
      rawData.theme && typeof rawData.theme === 'object'
        ? (rawData.theme as Record<string, unknown>)
        : {};
    const backdropColorA = asHex(themeRaw.backdropColorA, '#0b1220');
    const backdropColorB = asHex(themeRaw.backdropColorB, '#1d3566');
    const accentColor = asHex(themeRaw.accentColor, '#60a5fa');
    const textColor = ensureReadableText(backdropColorA, asHex(themeRaw.textColor, '#f4f4f5'));

    const overlaysRaw =
      rawData.overlays && typeof rawData.overlays === 'object'
        ? (rawData.overlays as Record<string, unknown>)
        : {};

    const brandRaw =
      rawData.brand && typeof rawData.brand === 'object'
        ? (rawData.brand as Record<string, unknown>)
        : {};

    const scenesRaw = Array.isArray(rawData.scenes) ? rawData.scenes : [];
    const scenes = scenesRaw
      .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object' && !Array.isArray(s))
      .slice(0, 6)
      .map((s, idx, arr) => ({
        name: asTrimmed(s.name, `Scene ${idx + 1}`, 80),
        ribbonText: asTrimmed(s.ribbonText, '', 60),
        badge: asTrimmed(s.badge, '', 80),
        headline: asTrimmed(s.headline, `Highlight ${idx + 1}`, 120),
        subtitle: asTrimmed(s.subtitle, '', 220),
        cta: asTrimmed(s.cta, '', 100),
        duration: Math.round(asNumber(s.duration, 2.0, 8.0, 4.0) * 10) / 10,
        backdropStyle: asEnum(
          s.backdropStyle,
          VALID_BACKDROPS,
          idx === arr.length - 1 ? 'radial-studio' : 'gradient-dusk'
        ),
        position: asEnum(s.position, VALID_POSITIONS, 'center'),
        align: asEnum(s.align, VALID_ALIGN, 'center'),
        scrim: asEnum(s.scrim, VALID_SCRIMS, 'none'),
        showFrameBorder: Boolean(s.showFrameBorder),
        motion: asEnum(s.motion, VALID_MOTIONS, idx % 2 === 0 ? 'zoom-in' : 'pan-right'),
        visualDirection: asTrimmed(s.visualDirection, '', 220),
      }));

    if (scenes.length === 0) {
      res.status(502).json({
        error: 'No scenes were generated. Please add more detail to your prompt and try again.',
      });
      return;
    }

    const postKitRaw =
      rawData.postKit && typeof rawData.postKit === 'object'
        ? (rawData.postKit as Record<string, unknown>)
        : {};
    const capRaw =
      rawData.captions && typeof rawData.captions === 'object'
        ? (rawData.captions as Record<string, unknown>)
        : {};

    const sourcesByUrl = new Map<string, { url: string; title?: string }>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation') {
                const validUrl = safeSourceUrl(ann.url);
                if (validUrl && !sourcesByUrl.has(validUrl)) {
                  sourcesByUrl.set(validUrl, {
                    url: validUrl,
                    title:
                      typeof ann.title === 'string' && ann.title.trim()
                        ? ann.title.trim().slice(0, 120)
                        : undefined,
                  });
                }
              }
            }
          }
        }
      }
    }
    if (validatedUrl && sourcesByUrl.size === 0) {
      sourcesByUrl.set(validatedUrl.url, { url: validatedUrl.url, title: validatedUrl.hostname });
    }

    const fallbackLabel = validatedUrl?.hostname || 'Generated Post';
    res.json({
      projectTitle: asTrimmed(rawData.projectTitle, fallbackLabel, 100),
      summary: asTrimmed(
        rawData.summary,
        `Generated a complete ${scenes.length}-scene post tailored to ${validatedUrl?.hostname || 'your prompt'}.`,
        500
      ),
      ratio: requestedRatio ?? asEnum(rawData.ratio, VALID_RATIOS, '9:16'),
      fontPreset: asEnum(rawData.fontPreset, VALID_FONTS, 'modern-sans'),
      transition: asEnum(rawData.transition, VALID_TRANSITIONS, 'crossfade'),
      transitionMs: Math.round(asNumber(rawData.transitionMs, 200, 1000, 450) / 50) * 50,
      theme: {
        name: asTrimmed(themeRaw.name, 'Brand Theme', 60),
        backdropColorA,
        backdropColorB,
        textColor,
        accentColor,
      },
      overlays: {
        showRibbon: typeof overlaysRaw.showRibbon === 'boolean' ? overlaysRaw.showRibbon : true,
        showTimer: typeof overlaysRaw.showTimer === 'boolean' ? overlaysRaw.showTimer : true,
        showProgressBar:
          typeof overlaysRaw.showProgressBar === 'boolean' ? overlaysRaw.showProgressBar : true,
        showParticles:
          typeof overlaysRaw.showParticles === 'boolean' ? overlaysRaw.showParticles : true,
        showVignette: typeof overlaysRaw.showVignette === 'boolean' ? overlaysRaw.showVignette : true,
      },
      brand: {
        brandName: asTrimmed(brandRaw.brandName, validatedUrl?.hostname || 'Your Brand', 100),
        tagline: asTrimmed(brandRaw.tagline, '', 180),
        location: asTrimmed(brandRaw.location, '', 120),
        website: asTrimmed(brandRaw.website, validatedUrl?.hostname || '', 160),
        handle: asTrimmed(brandRaw.handle, '', 80),
        hours: asTrimmed(brandRaw.hours, '', 120),
        defaultCta: asTrimmed(
          brandRaw.defaultCta,
          validatedUrl ? `Visit ${validatedUrl.hostname}` : 'Learn more',
          140
        ),
      },
      scenes,
      postKit: {
        hook: asTrimmed(postKitRaw.hook, scenes[0]?.headline || '', 220),
        primaryCta: asTrimmed(
          postKitRaw.primaryCta,
          validatedUrl ? `Visit ${validatedUrl.hostname}` : scenes[scenes.length - 1]?.cta || '',
          160
        ),
        hashtags: normalizeHashtags(postKitRaw.hashtags),
        musicMood: asTrimmed(postKitRaw.musicMood, '', 140),
        postingNote: asTrimmed(postKitRaw.postingNote, '', 320),
      },
      captions: {
        instagram: asTrimmed(capRaw.instagram, '', 2500),
        linkedin: asTrimmed(capRaw.linkedin, '', 3000),
        facebook: asTrimmed(capRaw.facebook, '', 2500),
        tiktok: asTrimmed(capRaw.tiktok, '', 2500),
      },
      websiteUrl: validatedUrl?.url || '',
      direction: directionRaw,
      sources: Array.from(sourcesByUrl.values()).slice(0, 5),
      generatedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    const msg = err instanceof Error ? err.message : '';

    if (status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
      res.status(403).json({
        error: 'The configured API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    if (status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
      res.status(429).json({
        error: 'Rate limit reached. Please wait a moment and try again, or check quota in Settings > Secrets.',
      });
      return;
    }
    res.status(502).json({
      error: 'Unable to generate the full post right now. Ensure any website URL is publicly reachable and try again.',
    });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reel Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
