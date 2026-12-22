# Selling Guide — Reel Studio Source-Code Kit

> Internal storefront playbook for listing **Reel Studio** on Gumroad or Lemon Squeezy. This file is **not** imported by the app and can be removed before delivering to client repos.

---

## 1. Storefront Listing Copy (Gumroad / Lemon Squeezy)

### Headline
**Reel Studio — White-Label Social Reel & Storyboard Builder (React + TypeScript + Canvas)**

### Subheadline
Ship your own browser-based social video studio in minutes. Zero backend, zero API costs, four aspect ratios, Web Audio mixing, JSON templates, and one-file rebranding.

### Product Description
Stop paying monthly SaaS fees—or spending weeks building a canvas timeline from scratch. **Reel Studio** is a production-ready, client-side web app source kit built with React 19, TypeScript, Tailwind CSS v4, HTML5 Canvas, and Web Audio.

Deploy it on Vercel for free as an internal agency content tool, customize it as a lead magnet for clients, or rebrand it via a single config file (`src/config/product.config.ts`) into your own product.

Everything runs directly in the browser: users edit multi-scene sequences, upload photos and logos, add background music with smooth fades, verify social safe zones, generate platform-specific captions, and export crisp PNG frames, contact sheets, or full video reels—with **zero server costs and zero required API keys**.

### Feature Checklist
- ✅ **4 Ready-to-Use Aspect Ratios**: `9:16`, `4:5`, `1:1`, and `16:9` with automatic safe-zone clamping & optional 9:16 social feed UI overlap guide
- ✅ **Full Scene Management**: Add, duplicate, reorder, delete scenes, batch pacing presets (`2.5s`, `4.0s`, `6.0s`), and apply-to-all duration controls
- ✅ **7 Deterministic Transitions**: Crossfade, Fade Black, Slide Left, Slide Up, Zoom Fade, Wipe, and Hard Cut with adjustable duration (`0.15s – 1.20s`)
- ✅ **7 Procedural Backdrops + Photo Uploads**: Drag-and-drop JPG/PNG/WebP with zoom, pan, and 5 Ken Burns camera motions
- ✅ **Background Audio Track Mixing**: Upload MP3/WAV/M4A with volume, mute, looping, fade-in/out envelopes, and automatic Web Audio mixing on export (with browser compatibility fallback notice)
- ✅ **Custom Logo / Watermark Upload**: 6-corner positioning, size, opacity, and edge padding—plus a single-switch `license.mode` (`white-label` vs. `freemium`) to control product watermarking
- ✅ **White-Label Config File**: Rebrand name, support email, store link, palettes, font pairings, and starter templates from `src/config/product.config.ts` (with optional `.env` overrides)
- ✅ **Reusable Templates, Snapshots & JSON Validation**: Auto-save to `localStorage`, save/load snapshots, one-click Demo Starter Packs, sample preset JSON, and strict schema validation with friendly error banners
- ✅ **Commercial Export Modal**: Full HD or Draft video (`24 / 30 / 60 fps`), progress bar, cancellation support, current-frame PNG, and full storyboard contact sheet PNG
- ✅ **Multi-Platform Captions Tab**: Editable captions with live character counts for Instagram, LinkedIn, Facebook, and TikTok/Shorts
- ✅ **Zero-Config Vercel Deploy**: Ships with `vercel.json`, clean SPA rewrites, security headers, `.env.example`, and complete `README.md`

### Who It's For
- **Freelancers & Agencies** who want a branded, repeatable reel generator for retainers and client approvals
- **Indie Makers & SaaS Teams** launching internal content tools or freemium creator utilities without server infrastructure
- **Designers & Developers** looking for a clean, modular React + Canvas + Web Audio codebase they can extend

### Tech Stack
- React 19 · TypeScript · Vite · Tailwind CSS v4 · Lucide Icons
- Pure HTML5 Canvas 2D renderer (`src/engine/reelRenderer.ts`)
- Web Audio API + `MediaRecorder` exporter (`src/engine/videoExporter.ts`)

---

## 2. Three Pricing Tier Ideas

| Tier | Suggested Price | Positioning | What's Included |
| :--- | :--- | :--- | :--- |
| **Personal / Maker** | **$39 – $49** | Solo creators, freelancers, internal team use | Full React + TypeScript source code, 6 built-in starter templates, `README.md`, Vercel deployment config, updates for v1.x. Single-brand use (no client white-labeling). |
| **Agency / White-Label** | **$99 – $149** | Agencies, studios, consultants, SaaS builders | Everything in Personal **plus** commercial white-label rights for unlimited client deployments, `freemium` watermark toggle guide, priority email support window, and Figma/marketing cover checklist. |
| **Bundle + JSON Packs** | **$179 – $229** | High-ticket buyers who want instant content depth | Everything in Agency **plus** 3–5 niche JSON template packs (SaaS Launch, E-commerce Drops, Real Estate Tours, Podcast Clips, Event Promos), royalty-free background loop pack, and future template drops. |

*Tip:* Launch with a 7-day early-bird discount (e.g., 25% off the first 50 buyers) to seed initial sales and testimonials.

---

## 3. 30-Second Screen-Record Demo Script

Keep cursor moves deliberate, 16:9 at 1080p60, dark desktop wallpaper hidden, browser bookmarks bar turned off.

- **0:00 – 0:04 | Hook & Live Canvas**
  Open straight to the Editor with a crisp 9:16 template playing. Hit Space to pause/resume briefly, then switch Aspect Ratio from `9:16` → `1:1` → `16:9` → back to `9:16`.
  *On-screen caption:* `"One project. Four formats. Runs 100% in the browser."`
- **0:04 – 0:10 | Instant Editing & Transitions**
  Change the headline text live in `Content`, tap the `4.0s` pacing preset, then open `Style`, switch palette to **Midnight & Cobalt**, toggle **Safe-Zone Guides** on, and pick **Slide Up** transition.
  *On-screen caption:* `"Live 60fps preview, palettes, fonts & safe zones."`
- **0:10 – 0:16 | Media, Audio & Logo**
  Open `Audio` showing a loaded track with fade-in/out sliders, then click `Brand` to toggle a clean logo in the bottom-right corner.
  *On-screen caption:* `"Mix background audio + custom logo overlays."`
- **0:16 – 0:22 | Storyboard & Templates**
  Click `Storyboard` to show all live scene frames side-by-side, then click `Templates` to show the brand-neutral gallery.
  *On-screen caption:* `"Dynamic storyboard, starter packs & strict JSON import."`
- **0:22 – 0:27 | Export Modal**
  Click **Export Reel**, briefly highlight Current Frame PNG, Contact Sheet PNG, and Video Render (`30 fps`, Full HD, audio mixing toggle). Start a quick render to show the live progress bar + Cancel button.
  *On-screen caption:* `"Export PNG, Contact Sheet, or MP4/WebM with audio."`
- **0:27 – 0:30 | White-Label Close**
  Flash `src/config/product.config.ts` in the editor for 1.5 seconds, then end on a clean card: **`Reel Studio — Deploy to Vercel in 1 Minute.`**

---

## 4. Launch Checklist

### Before Uploading the Zip
- [ ] Run `npm run typecheck && npm run build` and confirm zero errors
- [ ] Test in **Chrome** and **Safari/Edge** (verify PNG export, Contact Sheet, video export with & without audio)
- [ ] Test importing a valid JSON file, a broken JSON file (verify friendly error banner), and clicking **Load Sample JSON Preset**
- [ ] Confirm `license.mode: 'white-label'` is the default in `src/config/product.config.ts` (and briefly test `'freemium'` once to verify the watermark appears cleanly)
- [ ] Remove `node_modules/`, `dist/`, `.env.local`, and any personal files before zipping
- [ ] Remove any private/internal notes (keep or exclude `SELLING.md` intentionally)
- [ ] Confirm `public/` contains only clean, redistributable demo assets

### Storefront Setup (Gumroad / Lemon Squeezy)
- [ ] Upload a live Vercel demo link so buyers can try before purchasing
- [ ] Add 3–4 sharp screenshots (Editor dark mode, Storyboard grid, Templates view, Export Modal)
- [ ] Attach the 30-second MP4 demo loop as the cover video/GIF
- [ ] Clearly state browser compatibility (`Chrome/Edge/Safari` for video export; `localStorage` + session-memory audio)
- [ ] Add a crisp License FAQ (Personal vs. Agency/White-Label; no redistribution of raw source kit)
- [ ] Send a test purchase/download to yourself to verify the zip extracts cleanly and runs `npm install && npm run build`

### Post-Launch
- [ ] Share the 30-second demo video on X/LinkedIn/Indie Hackers showing a live 1-file rebrand
- [ ] Collect early buyer feedback and ship a quick v1.1 JSON template pack
- [ ] Keep a changelog in `README.md` or storefront updates to drive repeat upgrades
