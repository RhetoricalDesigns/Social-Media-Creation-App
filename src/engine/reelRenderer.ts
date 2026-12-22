import { ASPECT_RATIOS, FONT_PRESETS } from '../config/formats';
import { PRODUCT_CONFIG } from '../config/product.config';
import type { ReelProject, ReelScene } from '../types/reel';
import {
  drawAmbientParticles,
  drawProceduralBackdrop,
  drawUploadedBackdrop,
  getCachedImage,
} from './backdrops';
import {
  easeOutCubic,
  formatTimecode,
  hexToRgba,
  isLightColor,
  roundRect,
  wrapText,
} from './canvasUtils';

export interface SceneTiming {
  index: number;
  startMs: number;
  durationMs: number;
  localMs: number;
  progress: number;
}

export function getTotalDurationMs(scenes: ReelScene[]): number {
  return Math.max(
    1000,
    scenes.reduce((sum, s) => sum + Math.max(1, s.duration) * 1000, 0)
  );
}

export function getSceneStartMs(scenes: ReelScene[], index: number): number {
  let elapsed = 0;
  for (let i = 0; i < Math.min(index, scenes.length); i++) {
    elapsed += Math.max(1, scenes[i].duration) * 1000;
  }
  return elapsed;
}

export function getSceneAtTime(scenes: ReelScene[], timeMs: number): SceneTiming {
  if (!scenes.length) {
    return { index: 0, startMs: 0, durationMs: 4000, localMs: 0, progress: 0 };
  }
  let elapsed = 0;
  for (let i = 0; i < scenes.length; i++) {
    const dur = Math.max(1, scenes[i].duration) * 1000;
    if (timeMs < elapsed + dur || i === scenes.length - 1) {
      const localMs = Math.max(0, Math.min(dur, timeMs - elapsed));
      return {
        index: i,
        startMs: elapsed,
        durationMs: dur,
        localMs,
        progress: dur > 0 ? localMs / dur : 0,
      };
    }
    elapsed += dur;
  }
  return { index: 0, startMs: 0, durationMs: 4000, localMs: 0, progress: 0 };
}

interface LayerTransform {
  alpha?: number;
  offsetX?: number;
  offsetY?: number;
  scale?: number;
  clipWipeProgress?: number; // 0..1 left-to-right clip reveal
}

function drawSceneLayer(
  ctx: CanvasRenderingContext2D,
  project: ReelProject,
  scene: ReelScene,
  progress: number,
  totalSec: number,
  width: number,
  height: number,
  transform: LayerTransform = {}
): void {
  const {
    alpha = 1.0,
    offsetX = 0,
    offsetY = 0,
    scale: layerScale = 1.0,
    clipWipeProgress,
  } = transform;

  const ratioCfg = ASPECT_RATIOS[project.ratio];
  const fontCfg = FONT_PRESETS[project.fontPreset];
  const safeLeft = ratioCfg.safeX;
  const safeRight = ratioCfg.safeX;
  const safeTop = ratioCfg.safeTop;
  const safeBottom = ratioCfg.safeBottom;
  const maxTextWidth = width - safeLeft - safeRight;

  const isLightBg = !scene.media.src && isLightColor(scene.backdropColorA);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Clip to canvas bounds (or wipe mask for wipe transitions)
  ctx.beginPath();
  if (typeof clipWipeProgress === 'number') {
    const clipW = Math.max(0, Math.min(1, clipWipeProgress)) * width;
    ctx.rect(0, 0, clipW, height);
  } else {
    ctx.rect(0, 0, width, height);
  }
  ctx.clip();

  // Apply deterministic layer transform
  ctx.translate(offsetX, offsetY);
  if (layerScale !== 1.0) {
    ctx.translate(width / 2, height / 2);
    ctx.scale(layerScale, layerScale);
    ctx.translate(-width / 2, -height / 2);
  }

  // Backdrop (uploaded photo or procedural style)
  const img = getCachedImage(scene.media.src);
  if (img) {
    drawUploadedBackdrop(ctx, img, scene, progress, width, height);
  } else {
    drawProceduralBackdrop(ctx, scene, progress, totalSec, width, height);
  }

  // Optional ambient motes
  if (project.overlays.showParticles) {
    drawAmbientParticles(ctx, scene.accentColor, totalSec, width, height);
  }

  // Contrast scrim overlay
  if (scene.overlayOpacity > 0) {
    const shadeColor = isLightBg ? '255, 255, 255' : '10, 10, 12';
    ctx.fillStyle = `rgba(${shadeColor}, ${scene.overlayOpacity})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle vignette
  if (project.overlays.showVignette && !isLightBg) {
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  const enter = easeOutCubic(progress * 2.2);

  // Decorative inset border
  if (scene.showFrameBorder) {
    ctx.save();
    ctx.strokeStyle = hexToRgba(scene.accentColor, 0.45 * enter);
    ctx.lineWidth = 3;
    roundRect(ctx, 52, 126, width - 104, height - 208, 28);
    ctx.stroke();
    ctx.restore();
  }

  // Text measurement
  const scale = scene.fontScale * ratioCfg.baseFontScale;
  const badgeSize = Math.round(30 * scale);
  const headSize = Math.round(104 * scale);
  const subSize = Math.round(46 * scale);
  const ctaSize = Math.round(30 * scale);
  const innerPad = scene.scrim === 'card' ? 46 : 16;
  const wrapWidth = maxTextWidth - innerPad * 2;

  ctx.font = `600 ${badgeSize}px ${fontCfg.bodyFamily}`;
  const badgeLines = scene.badge.trim() ? wrapText(ctx, scene.badge, wrapWidth) : [];

  ctx.font = `${fontCfg.headlineWeight} ${headSize}px ${fontCfg.headlineFamily}`;
  const headLines = scene.headline.trim() ? wrapText(ctx, scene.headline, wrapWidth) : [];

  ctx.font = `${fontCfg.subtitleStyle} 400 ${subSize}px ${fontCfg.subtitleFamily}`;
  const subLines = scene.subtitle.trim() ? wrapText(ctx, scene.subtitle, wrapWidth) : [];

  ctx.font = `500 ${ctaSize}px ${fontCfg.bodyFamily}`;
  const ctaLines = scene.cta.trim() ? wrapText(ctx, scene.cta, wrapWidth) : [];

  const badgeH = badgeLines.length * (badgeSize * 1.35);
  const dividerGap = badgeLines.length ? 34 * scale : 0;
  const headH = headLines.length * (headSize * 1.07);
  const subGap = subLines.length ? 22 * scale : 0;
  const subH = subLines.length * (subSize * 1.24);
  const ctaGap = ctaLines.length ? 28 * scale : 0;
  const ctaH = ctaLines.length * (ctaSize * 1.4);

  const blockH = badgeH + dividerGap + headH + subGap + subH + ctaGap + ctaH;

  let desiredTop = (height - blockH) / 2;
  if (scene.position === 'top') desiredTop = safeTop + 34;
  else if (scene.position === 'bottom') desiredTop = height - safeBottom - blockH - 28;

  const clampedTop = Math.max(safeTop, Math.min(desiredTop, height - safeBottom - blockH));
  const slideY = (1 - enter) * 32;

  // Scrim mode behind typography
  if (scene.scrim === 'card') {
    const padX = 44;
    const padY = 40;
    const cardW = maxTextWidth + padX * 0.5;
    const cardH = blockH + padY * 2;
    ctx.save();
    ctx.globalAlpha = alpha * enter;
    ctx.fillStyle = isLightBg ? 'rgba(255, 255, 255, 0.78)' : 'rgba(10, 10, 12, 0.62)';
    ctx.strokeStyle = hexToRgba(scene.accentColor, 0.25);
    ctx.lineWidth = 2;
    roundRect(ctx, (width - cardW) / 2, clampedTop - padY + slideY, cardW, cardH, 28);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (scene.scrim === 'gradient') {
    ctx.save();
    const gradTop = Math.max(0, clampedTop - 160);
    const grad = ctx.createLinearGradient(0, gradTop, 0, height);
    const col = isLightBg ? '255, 255, 255' : '8, 8, 10';
    grad.addColorStop(0, `rgba(${col}, 0)`);
    grad.addColorStop(0.55, `rgba(${col}, 0.62)`);
    grad.addColorStop(1, `rgba(${col}, 0.86)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, gradTop, width, height - gradTop);
    ctx.restore();
  }

  // Horizontal anchor
  const textX =
    scene.align === 'left'
      ? safeLeft + innerPad
      : scene.align === 'right'
      ? width - safeRight - innerPad
      : width / 2;

  ctx.save();
  ctx.globalAlpha = alpha * enter;
  ctx.textAlign = scene.align;
  ctx.textBaseline = 'top';

  let curY = clampedTop + slideY;

  if (badgeLines.length) {
    ctx.fillStyle = scene.accentColor;
    ctx.font = `600 ${badgeSize}px ${fontCfg.bodyFamily}`;
    for (const line of badgeLines) {
      ctx.fillText(line, textX, curY);
      curY += badgeSize * 1.35;
    }

    const ruleW = Math.min(180, maxTextWidth * 0.22) * enter;
    const ruleY = curY + 12 * scale;
    let ruleStartX = width / 2 - ruleW / 2;
    if (scene.align === 'left') ruleStartX = textX;
    else if (scene.align === 'right') ruleStartX = textX - ruleW;

    ctx.strokeStyle = scene.accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ruleStartX, ruleY);
    ctx.lineTo(ruleStartX + ruleW, ruleY);
    ctx.stroke();
    curY += dividerGap;
  }

  if (headLines.length) {
    ctx.fillStyle = scene.textColor;
    ctx.font = `${fontCfg.headlineWeight} ${headSize}px ${fontCfg.headlineFamily}`;
    for (const line of headLines) {
      ctx.fillText(line, textX, curY);
      curY += headSize * 1.07;
    }
    curY += subGap;
  }

  if (subLines.length) {
    ctx.save();
    ctx.fillStyle = scene.textColor;
    ctx.globalAlpha = alpha * enter * 0.88;
    ctx.font = `${fontCfg.subtitleStyle} 400 ${subSize}px ${fontCfg.subtitleFamily}`;
    for (const line of subLines) {
      ctx.fillText(line, textX, curY);
      curY += subSize * 1.24;
    }
    ctx.restore();
    curY += ctaGap;
  }

  if (ctaLines.length) {
    const ctaEnter = easeOutCubic((progress - 0.08) * 2.2);
    ctx.save();
    ctx.globalAlpha = alpha * ctaEnter;
    ctx.fillStyle = scene.accentColor;
    ctx.font = `500 ${ctaSize}px ${fontCfg.bodyFamily}`;
    for (const line of ctaLines) {
      ctx.fillText(line, textX, curY);
      curY += ctaSize * 1.4;
    }
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

function drawCustomLogo(
  ctx: CanvasRenderingContext2D,
  project: ReelProject,
  width: number,
  height: number
): void {
  const logo = project.logo;
  if (!logo?.enabled || !logo.src) return;
  const img = getCachedImage(logo.src);
  if (!img) return;

  const drawW = Math.max(48, Math.round(width * logo.scale));
  const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
  const drawH = Math.round(drawW * aspect);
  const margin = Math.max(24, logo.margin);
  const topOffset = project.overlays.showRibbon || project.overlays.showTimer ? 118 : margin;
  const bottomOffset = project.overlays.showProgressBar ? 62 : margin;

  let x = margin;
  let y = topOffset;

  switch (logo.position) {
    case 'top-left':
      x = margin;
      y = topOffset;
      break;
    case 'top-center':
      x = (width - drawW) / 2;
      y = topOffset;
      break;
    case 'top-right':
      x = width - drawW - margin;
      y = topOffset;
      break;
    case 'bottom-left':
      x = margin;
      y = height - drawH - bottomOffset;
      break;
    case 'bottom-center':
      x = (width - drawW) / 2;
      y = height - drawH - bottomOffset;
      break;
    case 'bottom-right':
    default:
      x = width - drawW - margin;
      y = height - drawH - bottomOffset;
      break;
  }

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, logo.opacity));
  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

function drawLicenseWatermark(
  ctx: CanvasRenderingContext2D,
  scene: ReelScene,
  width: number,
  height: number
): void {
  if (PRODUCT_CONFIG.license.mode !== 'freemium') return;
  const text = PRODUCT_CONFIG.license.watermarkText.trim();
  if (!text) return;

  const isLightBg = !scene.media.src && isLightColor(scene.backdropColorA);
  ctx.save();
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  const tw = ctx.measureText(text).width;
  const boxW = tw + 38;
  const boxH = 44;
  const x = (width - boxW) / 2;
  const y = height - 96;

  ctx.fillStyle = isLightBg ? 'rgba(28, 25, 23, 0.78)' : 'rgba(10, 10, 12, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, boxW, boxH, 999);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f4f4f5';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + boxW / 2, y + boxH / 2 + 1);
  ctx.restore();
}

function drawGlobalOverlays(
  ctx: CanvasRenderingContext2D,
  project: ReelProject,
  scene: ReelScene,
  sceneIdx: number,
  timeMs: number,
  totalMs: number,
  width: number,
  height: number,
  includeGuides = true
): void {
  const ratioCfg = ASPECT_RATIOS[project.ratio];
  const isLightBg = !scene.media.src && isLightColor(scene.backdropColorA);
  const pillBg = isLightBg ? 'rgba(28, 25, 23, 0.08)' : 'rgba(12, 12, 14, 0.62)';
  const pillStroke = isLightBg
    ? hexToRgba(scene.accentColor, 0.45)
    : hexToRgba(scene.accentColor, 0.42);
  const pillText = isLightBg ? '#1c1917' : '#f4f4f5';

  const topY = 48;
  const pillH = 56;

  ctx.save();
  ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';

  if (project.overlays.showRibbon) {
    const label = scene.ribbonText.trim() || `Scene ${sceneIdx + 1}`;
    const maxW = width - 340;
    const textW = ctx.measureText(label).width;
    const boxW = Math.min(maxW, textW + 48);
    const x = 52;

    ctx.fillStyle = pillBg;
    ctx.strokeStyle = pillStroke;
    ctx.lineWidth = 2;
    roundRect(ctx, x, topY, boxW, pillH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    roundRect(ctx, x + 18, topY, boxW - 36, pillH, 999);
    ctx.clip();
    ctx.fillStyle = pillText;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 24, topY + pillH / 2 + 1);
    ctx.restore();
  }

  if (project.overlays.showTimer) {
    const timerStr = `${formatTimecode(timeMs)} / ${formatTimecode(totalMs)}`;
    ctx.font = '500 24px "JetBrains Mono", monospace';
    const boxW = ctx.measureText(timerStr).width + 48;
    const x = width - 52 - boxW;

    ctx.fillStyle = pillBg;
    ctx.strokeStyle = isLightBg ? 'rgba(28,25,23,0.18)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, topY, boxW, pillH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pillText;
    ctx.textAlign = 'center';
    ctx.fillText(timerStr, x + boxW / 2, topY + pillH / 2 + 1);
  }

  // Custom brand logo overlay (included in exports)
  drawCustomLogo(ctx, project, width, height);

  // Config-driven license/demo watermark (visible only in 'freemium' mode)
  drawLicenseWatermark(ctx, scene, width, height);

  if (project.overlays.showProgressBar) {
    const barX = 52;
    const barW = width - 104;
    const barY = height - 38;
    const barH = 8;
    ctx.fillStyle = isLightBg ? 'rgba(28,25,23,0.14)' : 'rgba(255,255,255,0.2)';
    roundRect(ctx, barX, barY, barW, barH, 999);
    ctx.fill();
    ctx.fillStyle = scene.accentColor;
    roundRect(ctx, barX, barY, Math.max(barH, barW * (timeMs / totalMs)), barH, 999);
    ctx.fill();
  }

  // Editor-only safe-zone and social UI guides
  if (includeGuides && project.overlays.showSafeZones) {
    ctx.strokeStyle = hexToRgba(scene.accentColor, 0.85);
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(
      ratioCfg.safeX,
      ratioCfg.safeTop,
      width - ratioCfg.safeX * 2,
      height - ratioCfg.safeTop - ratioCfg.safeBottom
    );
    ctx.setLineDash([]);
    ctx.fillStyle = scene.accentColor;
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`SAFE ZONE ${project.ratio}`, ratioCfg.safeX + 8, ratioCfg.safeTop - 24);
  }

  if (includeGuides && project.overlays.showSocialGuide && project.ratio === '9:16') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(width - 70, height - 560 + i * 105, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    roundRect(ctx, 56, height - 240, width - 220, 32, 8);
    ctx.fill();
    roundRect(ctx, 56, height - 190, width - 340, 24, 8);
    ctx.fill();
  }

  ctx.restore();
}

export interface RenderOptions {
  includeGuides?: boolean;
}

export function renderReelFrame(
  ctx: CanvasRenderingContext2D,
  project: ReelProject,
  timeMs: number,
  options: RenderOptions = {}
): SceneTiming {
  const { includeGuides = true } = options;
  const ratioCfg = ASPECT_RATIOS[project.ratio];
  const width = ratioCfg.width;
  const height = ratioCfg.height;
  const totalMs = getTotalDurationMs(project.scenes);
  const clampedTime = Math.max(0, Math.min(timeMs, totalMs));
  const timing = getSceneAtTime(project.scenes, clampedTime);
  const totalSec = clampedTime / 1000;

  ctx.clearRect(0, 0, width, height);

  if (!project.scenes.length) {
    ctx.fillStyle = '#0e0e10';
    ctx.fillRect(0, 0, width, height);
    return timing;
  }

  const currentScene = project.scenes[timing.index];
  const transMs =
    project.transition === 'cut'
      ? 0
      : Math.min(Math.max(150, project.transitionMs), timing.durationMs * 0.45);
  const remaining = timing.durationMs - timing.localMs;

  if (project.scenes.length > 1 && transMs > 0 && remaining < transMs) {
    const nextIdx = (timing.index + 1) % project.scenes.length;
    const nextScene = project.scenes[nextIdx];
    const t = Math.max(0, Math.min(1, 1 - remaining / transMs));
    const eased = easeOutCubic(t);

    switch (project.transition) {
      case 'crossfade':
        drawSceneLayer(ctx, project, currentScene, timing.progress, totalSec, width, height, {
          alpha: 1,
        });
        drawSceneLayer(ctx, project, nextScene, t * 0.14, totalSec, width, height, {
          alpha: t,
        });
        break;

      case 'fade-black':
        if (t < 0.5) {
          drawSceneLayer(ctx, project, currentScene, timing.progress, totalSec, width, height, {
            alpha: 1,
          });
          ctx.fillStyle = `rgba(0, 0, 0, ${t * 2})`;
          ctx.fillRect(0, 0, width, height);
        } else {
          drawSceneLayer(ctx, project, nextScene, (t - 0.5) * 0.2, totalSec, width, height, {
            alpha: 1,
          });
          ctx.fillStyle = `rgba(0, 0, 0, ${(1 - t) * 2})`;
          ctx.fillRect(0, 0, width, height);
        }
        break;

      case 'slide-left':
        drawSceneLayer(ctx, project, currentScene, timing.progress, totalSec, width, height, {
          offsetX: -eased * width,
        });
        drawSceneLayer(ctx, project, nextScene, eased * 0.12, totalSec, width, height, {
          offsetX: (1 - eased) * width,
        });
        break;

      case 'slide-up':
        drawSceneLayer(ctx, project, currentScene, timing.progress, totalSec, width, height, {
          offsetY: -eased * height,
        });
        drawSceneLayer(ctx, project, nextScene, eased * 0.12, totalSec, width, height, {
          offsetY: (1 - eased) * height,
        });
        break;

      case 'zoom-fade':
        drawSceneLayer(ctx, project, currentScene, timing.progress, totalSec, width, height, {
          alpha: 1 - eased * 0.4,
          scale: 1 + eased * 0.12,
        });
        drawSceneLayer(ctx, project, nextScene, eased * 0.16, totalSec, width, height, {
          alpha: eased,
          scale: 0.92 + eased * 0.08,
        });
        break;

      case 'wipe-right':
        drawSceneLayer(ctx, project, currentScene, timing.progress, totalSec, width, height, {
          alpha: 1,
        });
        drawSceneLayer(ctx, project, nextScene, eased * 0.14, totalSec, width, height, {
          clipWipeProgress: eased,
        });
        break;

      default:
        drawSceneLayer(ctx, project, currentScene, timing.progress, totalSec, width, height);
    }
  } else {
    drawSceneLayer(ctx, project, currentScene, timing.progress, totalSec, width, height);
  }

  drawGlobalOverlays(
    ctx,
    project,
    currentScene,
    timing.index,
    clampedTime,
    totalMs,
    width,
    height,
    includeGuides
  );

  return timing;
}

export function renderContactSheet(project: ReelProject): HTMLCanvasElement {
  const ratioCfg = ASPECT_RATIOS[project.ratio];
  const count = project.scenes.length;
  const cols = count <= 2 ? count : count <= 4 ? Math.min(count, 4) : 3;
  const rows = Math.ceil(count / cols);

  const thumbW = 480;
  const thumbH = Math.round((ratioCfg.height / ratioCfg.width) * thumbW);
  const gap = 36;
  const pad = 56;
  const headerH = 96;

  const sheet = document.createElement('canvas');
  sheet.width = pad * 2 + cols * thumbW + (cols - 1) * gap;
  sheet.height = pad * 2 + headerH + rows * thumbH + (rows - 1) * (gap + 40);

  const ctx = sheet.getContext('2d');
  if (!ctx) return sheet;

  ctx.fillStyle = '#0e0e10';
  ctx.fillRect(0, 0, sheet.width, sheet.height);

  ctx.fillStyle = '#f4f4f5';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(project.title || 'Reel Storyboard', pad, pad + 32);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  const totalSec = (getTotalDurationMs(project.scenes) / 1000).toFixed(1);
  ctx.fillText(
    `${project.ratio} · ${ratioCfg.width}×${ratioCfg.height} · ${count} scenes · ${totalSec}s`,
    pad,
    pad + 66
  );

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = ratioCfg.width;
  tempCanvas.height = ratioCfg.height;
  const tempCtx = tempCanvas.getContext('2d');

  if (tempCtx) {
    let elapsed = 0;
    project.scenes.forEach((scene, idx) => {
      const midTime = elapsed + Math.min(scene.duration * 550, scene.duration * 1000 - 100);
      elapsed += scene.duration * 1000;

      renderReelFrame(tempCtx, project, midTime, { includeGuides: false });

      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = pad + col * (thumbW + gap);
      const y = pad + headerH + row * (thumbH + gap + 40);

      ctx.save();
      roundRect(ctx, x, y, thumbW, thumbH, 14);
      ctx.clip();
      ctx.drawImage(tempCanvas, x, y, thumbW, thumbH);
      ctx.restore();

      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      roundRect(ctx, x, y, thumbW, thumbH, 14);
      ctx.stroke();

      ctx.fillStyle = '#e4e4e7';
      ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${idx + 1}. ${scene.name}`, x, y + thumbH + 26);

      ctx.fillStyle = '#a1a1aa';
      ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${scene.duration.toFixed(1)}s`, x + thumbW, y + thumbH + 26);
      ctx.textAlign = 'left';
    });
  }

  return sheet;
}
