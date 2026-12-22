import type { ReelScene } from '../types/reel';
import { hexToRgba, isLightColor, roundRect } from './canvasUtils';

const imageCache = new Map<string, HTMLImageElement>();

export function getCachedImage(src: string | null): HTMLImageElement | null {
  if (!src) return null;
  const existing = imageCache.get(src);
  if (existing) {
    return existing.complete && existing.naturalWidth > 0 ? existing : null;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  imageCache.set(src, img);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const existing = imageCache.get(src);
    if (existing && existing.complete && existing.naturalWidth > 0) {
      resolve(existing);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

const PARTICLES = Array.from({ length: 30 }, (_, i) => ({
  nx: (i * 0.173) % 1,
  ny: (i * 0.293) % 1,
  r: 3.5 + (i % 5) * 4,
  speed: 0.014 + (i % 4) * 0.007,
  alpha: 0.07 + (i % 4) * 0.038,
  phase: i * 0.72,
}));

export function drawUploadedBackdrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  scene: ReelScene,
  progress: number,
  w: number,
  h: number
): void {
  const imgAspect = img.naturalWidth / img.naturalHeight;
  const canvasAspect = w / h;
  let baseW: number;
  let baseH: number;

  if (imgAspect > canvasAspect) {
    baseH = h;
    baseW = h * imgAspect;
  } else {
    baseW = w;
    baseH = w / imgAspect;
  }

  let motionZoom = 1.0;
  let motionShiftX = 0;

  switch (scene.media.motion) {
    case 'zoom-in':
      motionZoom = 1.0 + progress * 0.09;
      break;
    case 'zoom-out':
      motionZoom = 1.09 - progress * 0.09;
      break;
    case 'pan-left':
      motionZoom = 1.08;
      motionShiftX = (0.5 - progress) * (w * 0.045);
      break;
    case 'pan-right':
      motionZoom = 1.08;
      motionShiftX = (progress - 0.5) * (w * 0.045);
      break;
    case 'static':
    default:
      motionZoom = 1.0;
      motionShiftX = 0;
  }

  const totalZoom = scene.media.zoom * motionZoom;
  const drawW = baseW * totalZoom;
  const drawH = baseH * totalZoom;
  const maxOffsetX = (drawW - w) / 2;
  const maxOffsetY = (drawH - h) / 2;

  const cx =
    (w - drawW) / 2 -
    (scene.media.panX / 50) * Math.max(maxOffsetX, w * 0.14) +
    motionShiftX;
  const cy =
    (h - drawH) / 2 -
    (scene.media.panY / 50) * Math.max(maxOffsetY, h * 0.14);

  ctx.drawImage(img, cx, cy, drawW, drawH);
}

export function drawProceduralBackdrop(
  ctx: CanvasRenderingContext2D,
  scene: ReelScene,
  progress: number,
  totalSec: number,
  w: number,
  h: number
): void {
  const { backdropStyle, backdropColorA: colA, backdropColorB: colB, accentColor } = scene;
  const light = isLightColor(colA);

  switch (backdropStyle) {
    case 'solid-minimal': {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, colA);
      grad.addColorStop(1, colB);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'radial-studio': {
      ctx.fillStyle = colA;
      ctx.fillRect(0, 0, w, h);

      const pulseX = w * (0.5 + Math.sin(totalSec * 0.35) * 0.05);
      const pulseY = h * (0.42 + Math.cos(totalSec * 0.25) * 0.04);
      const glow = ctx.createRadialGradient(
        pulseX,
        pulseY,
        Math.min(w, h) * 0.05,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      glow.addColorStop(0, colB);
      glow.addColorStop(0.55, hexToRgba(colB, 0.35));
      glow.addColorStop(1, colA);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const halo = ctx.createRadialGradient(
        pulseX,
        pulseY,
        10,
        pulseX,
        pulseY,
        Math.min(w, h) * 0.5
      );
      halo.addColorStop(0, hexToRgba(accentColor, light ? 0.16 : 0.22));
      halo.addColorStop(1, hexToRgba(accentColor, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'geometric-grid': {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, colA);
      bg.addColorStop(1, colB);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      const step = Math.round(Math.min(w, h) / 10);
      const shift = (progress * step * 0.5) % step;
      ctx.strokeStyle = hexToRgba(accentColor, light ? 0.18 : 0.12);
      ctx.lineWidth = 2;

      for (let x = -step; x <= w + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + shift, 0);
        ctx.lineTo(x + shift, h);
        ctx.stroke();
      }
      for (let y = -step; y <= h + step; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y + shift * 0.4);
        ctx.lineTo(w, y + shift * 0.4);
        ctx.stroke();
      }

      // Subtle architectural crosshairs
      ctx.strokeStyle = hexToRgba(accentColor, 0.26);
      ctx.lineWidth = 2.5;
      const cx = w * 0.72;
      const cy = h * 0.3;
      const arm = 26;
      ctx.beginPath();
      ctx.moveTo(cx - arm, cy);
      ctx.lineTo(cx + arm, cy);
      ctx.moveTo(cx, cy - arm);
      ctx.lineTo(cx, cy + arm);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'layered-waves': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, colA);
      bg.addColorStop(1, colB);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      const layers = [
        { y: 0.56, amp: 55, alpha: 0.24, speed: 0.4 },
        { y: 0.68, amp: 45, alpha: 0.34, speed: -0.3 },
        { y: 0.8, amp: 35, alpha: 0.55, speed: 0.25 },
      ];
      layers.forEach((layer, idx) => {
        ctx.fillStyle = idx === 2 ? hexToRgba(colA, 0.82) : hexToRgba(accentColor, layer.alpha * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, h);
        const steps = 16;
        for (let i = 0; i <= steps; i++) {
          const tx = (i / steps) * w;
          const wave = Math.sin((i / steps) * Math.PI * 2 + totalSec * layer.speed + idx) * layer.amp;
          ctx.lineTo(tx, h * layer.y + wave);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
      break;
    }

    case 'soft-bokeh': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, colA);
      bg.addColorStop(1, colB);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      const orbs = [
        { x: 0.2, y: 0.25, r: 0.32, c: accentColor, a: 0.16, sp: 0.28 },
        { x: 0.78, y: 0.38, r: 0.38, c: colB, a: 0.45, sp: -0.22 },
        { x: 0.38, y: 0.76, r: 0.36, c: accentColor, a: 0.14, sp: 0.19 },
        { x: 0.82, y: 0.78, r: 0.26, c: accentColor, a: 0.12, sp: 0.32 },
      ];
      orbs.forEach((orb, i) => {
        const ox = orb.x * w + Math.sin(totalSec * orb.sp + i * 1.4) * 48;
        const oy = orb.y * h + Math.cos(totalSec * orb.sp * 0.8 + i) * 36;
        const rad = orb.r * Math.min(w, h);
        const g = ctx.createRadialGradient(ox, oy, 10, ox, oy, rad);
        g.addColorStop(0, hexToRgba(orb.c, orb.a));
        g.addColorStop(1, hexToRgba(orb.c, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, oy, rad, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      break;
    }

    case 'brushstrokes': {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, colA);
      bg.addColorStop(0.55, colB);
      bg.addColorStop(1, colA);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      const drift = progress * 44;
      const palette = [accentColor, colB, colA];
      for (let i = 0; i < 30; i++) {
        const baseColor = palette[i % palette.length];
        ctx.fillStyle = hexToRgba(baseColor, i % 3 === 0 ? 0.18 : 0.24);
        const bx = ((i * 193) % (w + 220)) - 110 + Math.sin(totalSec * 0.45 + i) * 18;
        const by = ((i * 227) % (h + 220)) - 110 + drift * ((i % 3) - 1) * 0.4;
        const bw = 190 + (i % 5) * 65;
        const bh = 28 + (i % 4) * 14;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(((i % 7) - 3) * 0.13);
        roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 14);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    case 'gradient-dusk':
    default: {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, colA);
      grad.addColorStop(0.52, colB);
      grad.addColorStop(1, colA);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(
        w * 0.65,
        h * 0.56,
        24,
        w * 0.65,
        h * 0.56,
        Math.max(w, h) * 0.56
      );
      glow.addColorStop(0, hexToRgba(accentColor, light ? 0.18 : 0.26));
      glow.addColorStop(1, hexToRgba(accentColor, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Subtle horizon silhouette curve
      ctx.fillStyle = hexToRgba(colA, light ? 0.14 : 0.72);
      ctx.beginPath();
      ctx.moveTo(0, h * 0.85);
      ctx.quadraticCurveTo(w * 0.26, h * 0.77, w * 0.54, h * 0.82);
      ctx.quadraticCurveTo(w * 0.8, h * 0.78, w, h * 0.84);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
}

export function drawAmbientParticles(
  ctx: CanvasRenderingContext2D,
  accentColor: string,
  totalSec: number,
  w: number,
  h: number
): void {
  ctx.save();
  for (const pt of PARTICLES) {
    const yNorm = (pt.ny - totalSec * pt.speed) % 1;
    const py = (yNorm < 0 ? yNorm + 1 : yNorm) * h;
    const px = pt.nx * w + Math.sin(totalSec * 0.7 + pt.phase) * 20;
    ctx.beginPath();
    ctx.arc(px, py, pt.r, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(accentColor, pt.alpha);
    ctx.fill();
  }
  ctx.restore();
}
