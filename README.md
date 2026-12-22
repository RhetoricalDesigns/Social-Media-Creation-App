# Reel Studio

A modular, brand-agnostic, client-side studio for designing, previewing, and exporting multi-scene social reels, storyboards, and video frames. Built with **React 19**, **TypeScript**, **Tailwind CSS v4**, and the **HTML5 Canvas + Web Audio APIs**—zero backend servers, zero required API keys, and ready to deploy to Vercel in under a minute.

## Highlights

- **Multi-Aspect-Ratio Engine**: Switch live between `9:16` (Reels/Stories/Shorts), `4:5` (Social Feed), `1:1` (Square), and `16:9` (Landscape/Web) with automatic safe-zone clamping.
- **Dynamic Scene Editor**: Add, duplicate, reorder, and delete scenes with per-scene durations, batch pacing presets (`2.5s`, `4.0s`, `6.0s`), and apply-to-all controls.
- **7 Deterministic Transitions**: `Crossfade`, `Fade Black`, `Slide Left`, `Slide Up`, `Zoom Fade`, `Wipe`, and `Hard Cut`, with adjustable transition timing (`0.15s – 1.20s`).
- **Media, Procedural Backdrops & Motion**: Upload JPG/PNG/WebP images with zoom, pan, and 5 Ken Burns camera motions, or choose from 7 procedural canvas backdrops (`Linear Horizon`, `Studio Glow`, `Editorial Grid`, `Layered Arcs`, `Ambient Orbs`, `Textured Strokes`, `Solid Minimal`).
- **Background Audio Mixing**: Upload MP3/WAV/M4A audio tracks (session memory only) with volume, mute, loop, and fade-in/out envelopes—synced in preview and mixed into video exports via Web Audio where supported (with a clear video-only fallback notice).
- **Custom Logo / Watermark & License Toggle**: Upload a PNG/SVG/WebP logo with 6-corner placement, size, opacity, and edge padding. Ship either a clean white-label build or a watermarked freemium/demo build from a single config switch.
- **White-Label Config**: All branding, defaults, palettes, fonts, starter templates, and license/watermark settings live in `src/config/product.config.ts`.
- **Reusable Persistence & JSON Validation**: Auto-saves to `localStorage`, supports named snapshots, ships one-click Demo Starter Packs + a sample preset file (`public/demo-packs/sample-launch.reelstudio.json`), and validates imported JSON with strict schema checks and friendly error notices.
- **Exports**: High-resolution PNG frame, full storyboard contact sheet PNG, and cancellable WebM/MP4 video rendering (`24 / 30 / 60 fps`, Full HD or Draft) with live progress bar. Safe-zone and social chrome guides are excluded from all exports.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite dev server on port 3000 |
| `npm run build` | Builds the production bundle to `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run typecheck` | Runs `tsc --noEmit` to verify TypeScript types |
| `npm run lint` | Alias for TypeScript check (`tsc --noEmit`) |

## White-Label Customization (5 Minutes)

Open **`src/config/product.config.ts`** to customize:

1. **Product identity**: `name`, `shortName`, `tagline`, `storagePrefix`, `supportEmail`, `docsUrl`, `storeUrl`.
2. **License / Watermark mode**:
   - `'white-label'` *(default)* — clean exports with no product watermark.
   - `'freemium'` — displays a subtle watermark pill (`license.watermarkText`) on previews and exports.
3. **Default palettes, font pairings, and starter templates**: Modify `PALETTE_PRESETS`, `FONT_PRESETS`, `STARTER_TEMPLATES`, and `DEMO_PACK_MANIFEST` in the same file.
4. **Optional env overrides**: Copy `.env.example` to `.env.local` to override `VITE_PRODUCT_NAME`, `VITE_SUPPORT_EMAIL`, `VITE_STORE_URL`, or `VITE_LICENSE_MODE` at build time without editing code.

Don't forget to update `<title>` and meta tags in `index.html` to match your brand.

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket (or import the zip directly via the Vercel CLI).
2. In Vercel, create a new project and import the repository. The included **`vercel.json`** configures Vite, `dist/` output, SPA rewrites, and baseline security headers automatically.
3. *(Optional)* Add any `VITE_*` variables from `.env.example` in **Project Settings → Environment Variables**.
4. Click **Deploy**. No server runtime or database is required.

## Project Structure

```text
public/demo-packs/          Sample downloadable JSON preset
src/
  config/
    product.config.ts       Single source of truth (branding, license, palettes, fonts, templates)
    formats.ts              Aspect ratios, transitions, backdrops, motion, caption platforms
    presets.ts              Factory helpers & brief/caption generators
  engine/
    canvasUtils.ts          Pure geometry, wrapping, color, and timecode helpers
    backdrops.ts            Procedural backdrops, image cache, Ken Burns motion
    reelRenderer.ts         Deterministic frame, transition, logo & contact-sheet renderer
    videoExporter.ts        PNG, contact sheet, and Web Audio-mixed MediaRecorder exporter
  hooks/
    useReelProject.ts       Project CRUD, snapshots, demo packs, JSON validation, localStorage
    usePlayback.ts          RequestAnimationFrame playback loop & timeline seek
    useAudioTrack.ts        Session audio loader, loop, mute, volume & fade envelopes
  utils/
    validateProject.ts      Strict zero-dependency JSON schema validator & URL sanitizer
  components/
    ui/                     Reusable RangeSlider, SegmentedControl, ToggleSwitch, ColorField, Toast
    studio/                 HeaderBar, ReelPreview, PlaybackBar, SceneTimeline, InspectorPanel & tabs
    views/                  StoryboardView, TemplatesView, ProjectsView
    modals/                 ExportModal
```

## Browser Compatibility Notes

- **Video Export**: Uses `canvas.captureStream()` and `MediaRecorder`. Best results on desktop **Chrome**, **Edge**, and modern **Safari**. Browsers that do not support MP4 encoding gracefully save `.webm`.
- **Audio Mixing**: Uses `AudioContext.createMediaStreamDestination()`. When a browser lacks audio muxing support (or cannot decode an uploaded track), exports fall back cleanly to video-only with an in-app notice.
- **Uploaded Audio Storage**: Audio files are kept in session memory via `ObjectURL` so large binaries never exceed browser `localStorage` limits. Image uploads automatically degrade to metadata-only auto-save if `localStorage` fills up.

## Commercial Usage Notes

If you purchased this template under a commercial or white-label license, please review your storefront receipt for the exact scope (personal vs. agency/client builds vs. resale restrictions). Keep `SELLING.md` out of client-facing distributions if you customize and redeploy this app for your own customers.
