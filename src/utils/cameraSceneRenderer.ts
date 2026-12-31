import {
  formatOsdTimestamp,
  type ActiveBoundingBox,
  type CameraFeedSpec,
  type VisionMode,
} from './cameraFeedEngine';

export interface RenderFrameOptions {
  camera: CameraFeedSpec;
  boxes: ReadonlyArray<ActiveBoundingBox>;
  visionMode: VisionMode;
  showBoxes: boolean;
  showZone: boolean;
  elapsedSec: number;
  now: Date;
  compact?: boolean;
  videoEl?: HTMLVideoElement | null;
  sourceLabel: 'MOCK STREAM' | 'LIVE WEBRTC';
}

interface VisionPalette {
  skyTop: string;
  skyBottom: string;
  groundTop: string;
  groundBottom: string;
  wallA: string;
  wallB: string;
  accentLine: string;
  lampGlow: string;
  actorDark: string;
  actorMid: string;
  actorHi: string;
  vignette: string;
  osdText: string;
}

function getPalette(mode: VisionMode, isNight: boolean): VisionPalette {
  if (mode === 'ir') {
    return {
      skyTop: '#08100d',
      skyBottom: '#13211b',
      groundTop: '#16241d',
      groundBottom: '#0c1511',
      wallA: '#1d2d25',
      wallB: '#121d17',
      accentLine: 'rgba(134, 239, 172, 0.2)',
      lampGlow: 'rgba(209, 250, 229, 0.24)',
      actorDark: '#2f493b',
      actorMid: '#588269',
      actorHi: '#b7f0ca',
      vignette: 'rgba(0, 8, 5, 0.62)',
      osdText: '#d1fae5',
    };
  }
  if (mode === 'thermal') {
    return {
      skyTop: '#140c29',
      skyBottom: '#211442',
      groundTop: '#1c1238',
      groundBottom: '#0d091f',
      wallA: '#281850',
      wallB: '#190f35',
      accentLine: 'rgba(167, 139, 250, 0.22)',
      lampGlow: 'rgba(251, 146, 60, 0.34)',
      actorDark: '#c2410c',
      actorMid: '#f97316',
      actorHi: '#fef08a',
      vignette: 'rgba(8, 3, 20, 0.56)',
      osdText: '#ffedd5',
    };
  }
  if (isNight) {
    return {
      skyTop: '#070d18',
      skyBottom: '#142033',
      groundTop: '#18212f',
      groundBottom: '#0d131d',
      wallA: '#1f293b',
      wallB: '#151d2b',
      accentLine: 'rgba(148, 163, 184, 0.16)',
      lampGlow: 'rgba(253, 224, 71, 0.2)',
      actorDark: '#0b1018',
      actorMid: '#243044',
      actorHi: '#64748b',
      vignette: 'rgba(2, 6, 16, 0.58)',
      osdText: '#f1f5f9',
    };
  }
  return {
    skyTop: '#182230',
    skyBottom: '#243042',
    groundTop: '#26303d',
    groundBottom: '#161e28',
    wallA: '#313e4f',
    wallB: '#222c3a',
    accentLine: 'rgba(226, 232, 240, 0.18)',
    lampGlow: 'rgba(224, 242, 254, 0.2)',
    actorDark: '#0f172a',
    actorMid: '#334155',
    actorHi: '#94a3b8',
    vignette: 'rgba(4, 9, 18, 0.4)',
    osdText: '#f8fafc',
  };
}

function drawPersonSilhouette(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  p: VisionPalette,
  walkPhase: number
) {
  const cx = bx + bw * 0.5;
  const headR = Math.min(bw * 0.26, bh * 0.11);
  const headY = by + headR * 1.15;
  const stride = Math.sin(walkPhase) * bw * 0.18;

  ctx.save();
  // Ground contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(cx, by + bh * 0.98, bw * 0.42, bh * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = p.actorDark;
  ctx.lineWidth = Math.max(3, bw * 0.17);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - bw * 0.11, by + bh * 0.58);
  ctx.lineTo(cx - bw * 0.12 + stride, by + bh * 0.95);
  ctx.moveTo(cx + bw * 0.11, by + bh * 0.58);
  ctx.lineTo(cx + bw * 0.12 - stride, by + bh * 0.95);
  ctx.stroke();

  // Torso jacket
  ctx.fillStyle = p.actorMid;
  ctx.beginPath();
  ctx.roundRect(cx - bw * 0.28, by + bh * 0.22, bw * 0.56, bh * 0.4, Math.min(8, bw * 0.16));
  ctx.fill();

  // Rim highlight for depth
  ctx.fillStyle = p.actorHi;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.roundRect(cx - bw * 0.24, by + bh * 0.24, bw * 0.14, bh * 0.34, 4);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Arms
  ctx.strokeStyle = p.actorMid;
  ctx.lineWidth = Math.max(2.5, bw * 0.13);
  ctx.beginPath();
  ctx.moveTo(cx - bw * 0.26, by + bh * 0.27);
  ctx.lineTo(cx - bw * 0.34 - stride * 0.65, by + bh * 0.55);
  ctx.moveTo(cx + bw * 0.26, by + bh * 0.27);
  ctx.lineTo(cx + bw * 0.34 + stride * 0.65, by + bh * 0.55);
  ctx.stroke();

  // Head
  ctx.fillStyle = p.actorHi;
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawVehicleSilhouette(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  p: VisionPalette,
  visionMode: VisionMode
) {
  ctx.save();
  // Headlight beam cone
  const beamGrad = ctx.createLinearGradient(bx + bw * 0.9, by + bh * 0.58, bx + bw * 1.9, by + bh * 0.72);
  beamGrad.addColorStop(0, visionMode === 'thermal' ? 'rgba(253,224,71,0.4)' : 'rgba(248,250,252,0.28)');
  beamGrad.addColorStop(1, 'rgba(248,250,252,0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(bx + bw * 0.96, by + bh * 0.5);
  ctx.lineTo(bx + bw * 1.85, by + bh * 0.22);
  ctx.lineTo(bx + bw * 1.85, by + bh * 1.02);
  ctx.lineTo(bx + bw * 0.96, by + bh * 0.72);
  ctx.closePath();
  ctx.fill();

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(bx + bw * 0.5, by + bh * 0.94, bw * 0.48, bh * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = p.actorMid;
  ctx.beginPath();
  ctx.roundRect(bx + bw * 0.02, by + bh * 0.38, bw * 0.95, bh * 0.42, 8);
  ctx.fill();

  // Cabin
  ctx.fillStyle = p.actorDark;
  ctx.beginPath();
  ctx.moveTo(bx + bw * 0.18, by + bh * 0.4);
  ctx.lineTo(bx + bw * 0.31, by + bh * 0.08);
  ctx.lineTo(bx + bw * 0.68, by + bh * 0.08);
  ctx.lineTo(bx + bw * 0.82, by + bh * 0.4);
  ctx.closePath();
  ctx.fill();

  // Windows
  ctx.fillStyle = p.actorHi;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(bx + bw * 0.24, by + bh * 0.36);
  ctx.lineTo(bx + bw * 0.34, by + bh * 0.14);
  ctx.lineTo(bx + bw * 0.65, by + bh * 0.14);
  ctx.lineTo(bx + bw * 0.76, by + bh * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Wheels
  const wheelR = Math.max(4, bh * 0.16);
  ctx.fillStyle = '#090d14';
  ctx.beginPath();
  ctx.arc(bx + bw * 0.23, by + bh * 0.82, wheelR, 0, Math.PI * 2);
  ctx.arc(bx + bw * 0.77, by + bh * 0.82, wheelR, 0, Math.PI * 2);
  ctx.fill();

  // Headlight / taillight
  ctx.fillStyle = visionMode === 'ir' ? '#d1fae5' : '#fef08a';
  ctx.fillRect(bx + bw * 0.92, by + bh * 0.5, bw * 0.05, bh * 0.1);
  ctx.fillStyle = visionMode === 'ir' ? '#86efac' : '#ef4444';
  ctx.fillRect(bx + bw * 0.02, by + bh * 0.5, bw * 0.04, bh * 0.1);
  ctx.restore();
}

function drawArchitecturalScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camera: CameraFeedSpec,
  p: VisionPalette,
  elapsedSec: number
) {
  // Sky / upper wall backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.46);
  skyGrad.addColorStop(0, p.skyTop);
  skyGrad.addColorStop(1, p.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h * 0.46);

  // Ground plane
  const groundGrad = ctx.createLinearGradient(0, h * 0.45, 0, h);
  groundGrad.addColorStop(0, p.groundTop);
  groundGrad.addColorStop(1, p.groundBottom);
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, h * 0.44, w, h * 0.56);

  if (camera.sceneType === 'driveway') {
    // Garage wall & house silhouette on right
    ctx.fillStyle = p.wallA;
    ctx.fillRect(w * 0.62, h * 0.08, w * 0.38, h * 0.4);
    ctx.fillStyle = p.wallB;
    ctx.fillRect(w * 0.68, h * 0.21, w * 0.25, h * 0.27);
    // Horizontal garage slats
    ctx.strokeStyle = p.accentLine;
    ctx.lineWidth = 1;
    for (let y = 0.25; y < 0.47; y += 0.045) {
      ctx.beginPath();
      ctx.moveTo(w * 0.68, h * y);
      ctx.lineTo(w * 0.93, h * y);
      ctx.stroke();
    }
    // Perspective driveway concrete
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.46);
    ctx.lineTo(w * 0.72, h * 0.46);
    ctx.lineTo(w * 0.94, h);
    ctx.lineTo(w * 0.06, h);
    ctx.closePath();
    ctx.fill();
    // Curb lines
    ctx.strokeStyle = p.accentLine;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.46);
    ctx.lineTo(w * 0.06, h);
    ctx.moveTo(w * 0.72, h * 0.46);
    ctx.lineTo(w * 0.94, h);
    ctx.stroke();
    // Distant street fence
    ctx.beginPath();
    ctx.moveTo(0, h * 0.44);
    ctx.lineTo(w * 0.62, h * 0.44);
    ctx.stroke();
    // Porch lamp cone
    const lamp = ctx.createRadialGradient(w * 0.64, h * 0.2, 6, w * 0.64, h * 0.36, w * 0.34);
    lamp.addColorStop(0, p.lampGlow);
    lamp.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(w * 0.25, 0, w * 0.75, h * 0.85);
  } else if (camera.sceneType === 'backyard') {
    // Timber fence across mid-plane
    ctx.fillStyle = p.wallB;
    ctx.fillRect(0, h * 0.24, w, h * 0.24);
    ctx.strokeStyle = p.accentLine;
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += w * 0.04) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.24);
      ctx.lineTo(x, h * 0.48);
      ctx.stroke();
    }
    // Side gate frame
    ctx.fillStyle = p.wallA;
    ctx.fillRect(w * 0.64, h * 0.22, w * 0.16, h * 0.28);
    ctx.strokeStyle = p.accentLine;
    ctx.strokeRect(w * 0.64, h * 0.22, w * 0.16, h * 0.28);
    // Patio pavers grid
    for (let row = 0; row < 5; row++) {
      const y = h * (0.5 + row * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Swaying foliage silhouette upper-left
    const sway = Math.sin(elapsedSec * 1.4) * 5;
    ctx.fillStyle = p.actorDark;
    ctx.beginPath();
    ctx.arc(w * 0.06 + sway, h * 0.22, w * 0.11, 0, Math.PI * 2);
    ctx.arc(w * 0.13 + sway * 0.7, h * 0.16, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Floodlight glow
    const lamp = ctx.createRadialGradient(w * 0.72, h * 0.18, 8, w * 0.72, h * 0.4, w * 0.35);
    lamp.addColorStop(0, p.lampGlow);
    lamp.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);
  } else if (camera.sceneType === 'corridor') {
    // Warehouse side walls converging
    ctx.fillStyle = p.wallA;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.22, h * 0.26);
    ctx.lineTo(w * 0.22, h * 0.62);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.wallB;
    ctx.fillRect(w * 0.22, h * 0.14, w * 0.56, h * 0.38);
    // Loading bay roll-up door
    ctx.strokeStyle = p.accentLine;
    ctx.strokeRect(w * 0.32, h * 0.22, w * 0.28, h * 0.3);
    for (let y = 0.26; y < 0.5; y += 0.04) {
      ctx.beginPath();
      ctx.moveTo(w * 0.32, h * y);
      ctx.lineTo(w * 0.6, h * y);
      ctx.stroke();
    }
    // Corridor floor perspective lane lines
    ctx.beginPath();
    ctx.moveTo(w * 0.22, h * 0.52);
    ctx.lineTo(0, h);
    ctx.moveTo(w * 0.78, h * 0.52);
    ctx.lineTo(w, h);
    ctx.stroke();
    // Upper-left floodlight housing glare
    const pulse = 0.8 + Math.sin(elapsedSec * 2.2) * 0.2;
    const glare = ctx.createRadialGradient(w * 0.1, h * 0.16, 4, w * 0.1, h * 0.16, w * 0.18 * pulse);
    glare.addColorStop(0, p.lampGlow);
    glare.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, w * 0.4, h * 0.5);
  } else {
    // Server bay interior racks
    const rackXs = [0.06, 0.2, 0.7, 0.84];
    for (const rx of rackXs) {
      ctx.fillStyle = p.wallA;
      ctx.fillRect(w * rx, h * 0.12, w * 0.11, h * 0.68);
      ctx.strokeStyle = p.accentLine;
      ctx.strokeRect(w * rx, h * 0.12, w * 0.11, h * 0.68);
      // Rack LED strips
      for (let i = 0; i < 9; i++) {
        const ly = h * (0.17 + i * 0.06);
        const blink = Math.sin(elapsedSec * 3.5 + i * 1.3 + rx * 10) > 0;
        ctx.fillStyle = blink ? 'rgba(16, 185, 129, 0.75)' : 'rgba(56, 189, 248, 0.4)';
        ctx.fillRect(w * (rx + 0.02), ly, 4, 2.5);
        ctx.fillRect(w * (rx + 0.035), ly, w * 0.055, 1.5);
      }
    }
    // Overhead light fixture
    ctx.fillStyle = p.lampGlow;
    ctx.fillRect(w * 0.36, h * 0.04, w * 0.28, 8);
    const beam = ctx.createLinearGradient(0, h * 0.04, 0, h * 0.85);
    beam.addColorStop(0, p.lampGlow);
    beam.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(w * 0.36, h * 0.05);
    ctx.lineTo(w * 0.64, h * 0.05);
    ctx.lineTo(w * 0.74, h);
    ctx.lineTo(w * 0.26, h);
    ctx.closePath();
    ctx.fill();
    // Raised floor tiles
    ctx.strokeStyle = p.accentLine;
    for (let x = 0; x <= w; x += w * 0.125) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + (x - w * 0.5) * 0.45, h * 0.45);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  }
}

function drawBoundingBox(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  box: ActiveBoundingBox,
  compact: boolean
) {
  const x = box.x * w;
  const y = box.y * h;
  const bw = box.w * w;
  const bh = box.h * h;

  const color =
    box.severity === 'alert'
      ? '#ef4444'
      : box.severity === 'watch'
      ? '#f59e0b'
      : '#10b981';
  const fillTint =
    box.severity === 'alert'
      ? 'rgba(239, 68, 68, 0.12)'
      : box.severity === 'watch'
      ? 'rgba(245, 158, 11, 0.09)'
      : 'rgba(16, 185, 129, 0.08)';

  ctx.save();
  // Soft inner fill
  ctx.fillStyle = fillTint;
  ctx.fillRect(x, y, bw, bh);

  // Subtle dashed perimeter
  ctx.strokeStyle = color;
  ctx.lineWidth = compact ? 1.1 : 1.3;
  ctx.globalAlpha = 0.65;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(x, y, bw, bh);
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Crisp corner brackets
  const corner = Math.max(8, Math.min(18, Math.min(bw, bh) * 0.24));
  ctx.lineWidth = compact ? 2 : 2.6;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(x, y + corner);
  ctx.lineTo(x, y);
  ctx.lineTo(x + corner, y);
  // Top-right
  ctx.moveTo(x + bw - corner, y);
  ctx.lineTo(x + bw, y);
  ctx.lineTo(x + bw, y + corner);
  // Bottom-left
  ctx.moveTo(x, y + bh - corner);
  ctx.lineTo(x, y + bh);
  ctx.lineTo(x + corner, y + bh);
  // Bottom-right
  ctx.moveTo(x + bw - corner, y + bh);
  ctx.lineTo(x + bw, y + bh);
  ctx.lineTo(x + bw, y + bh - corner);
  ctx.stroke();

  // Center tracking crosshair
  const cx = x + bw * 0.5;
  const cy = y + bh * 0.5;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy);
  ctx.lineTo(cx + 5, cy);
  ctx.moveTo(cx, cy - 5);
  ctx.lineTo(cx, cy + 5);
  ctx.stroke();

  // High-contrast label tag
  const severityTag = box.severity.toUpperCase();
  const labelText = compact
    ? `${box.label} ${box.confidencePct}%`
    : `${box.trackId} · ${box.label} ${box.confidencePct}% · ${severityTag}`;
  const fontSize = compact ? 10 : 11;
  ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const metrics = ctx.measureText(labelText);
  const padX = 6;
  const tagH = compact ? 16 : 19;
  const tagW = metrics.width + padX * 2;
  const tagX = Math.max(2, Math.min(w - tagW - 2, x));
  const tagY = y - tagH - 3 >= 2 ? y - tagH - 3 : Math.min(h - tagH - 2, y + 3);

  ctx.fillStyle = color;
  ctx.fillRect(tagX, tagY, tagW, tagH);
  ctx.fillStyle = box.severity === 'watch' ? '#0f172a' : '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, tagX + padX, tagY + tagH * 0.5 + 0.5);
  ctx.restore();
}

let cachedScanlinePattern: CanvasPattern | null = null;

function getScanlinePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedScanlinePattern) return cachedScanlinePattern;
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 4;
  tile.height = 4;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  tctx.fillStyle = 'rgba(0, 0, 0, 0.09)';
  tctx.fillRect(0, 0, 4, 1);
  cachedScanlinePattern = ctx.createPattern(tile, 'repeat');
  return cachedScanlinePattern;
}

export function renderCameraFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: RenderFrameOptions
) {
  const { camera, boxes, visionMode, showBoxes, showZone, elapsedSec, now, compact = false, videoEl } = opts;
  const palette = getPalette(visionMode, camera.defaultNight);

  ctx.clearRect(0, 0, width, height);

  // Base feed: live WebRTC video frame or architectural mock CCTV scene
  if (videoEl && videoEl.readyState >= 2) {
    ctx.save();
    if (visionMode === 'ir') {
      ctx.filter = 'grayscale(100%) contrast(1.22) brightness(0.92)';
    } else if (visionMode === 'thermal') {
      ctx.filter = 'contrast(1.45) saturate(1.9) hue-rotate(190deg)';
    } else {
      ctx.filter = 'none';
    }
    // Cover-fit video inside canvas preserving aspect ratio
    const vw = videoEl.videoWidth || width;
    const vh = videoEl.videoHeight || height;
    const scale = Math.max(width / vw, height / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    ctx.drawImage(videoEl, (width - dw) * 0.5, (height - dh) * 0.5, dw, dh);
    ctx.restore();

    if (visionMode === 'ir') {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
      ctx.fillRect(0, 0, width, height);
    }
  } else {
    drawArchitecturalScene(ctx, width, height, camera, palette, elapsedSec);

    // Draw moving silhouettes aligned directly with the active AI bounding boxes
    for (const box of boxes) {
      const bx = box.x * width;
      const by = box.y * height;
      const bw = box.w * width;
      const bh = box.h * height;
      if (box.label === 'Person') {
        drawPersonSilhouette(ctx, bx, by, bw, bh, palette, elapsedSec * 5.2);
      } else if (box.label === 'Vehicle') {
        drawVehicleSilhouette(ctx, bx, by, bw, bh, palette, visionMode);
      } else if (box.label === 'Package') {
        ctx.fillStyle = palette.actorHi;
        ctx.fillRect(bx + bw * 0.1, by + bh * 0.2, bw * 0.8, bh * 0.72);
        ctx.strokeStyle = palette.actorDark;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx + bw * 0.1, by + bh * 0.2, bw * 0.8, bh * 0.72);
      } else if (box.label === 'Animal') {
        ctx.fillStyle = palette.actorMid;
        ctx.beginPath();
        ctx.ellipse(bx + bw * 0.5, by + bh * 0.65, bw * 0.35, bh * 0.22, 0, 0, Math.PI * 2);
        ctx.arc(bx + bw * 0.78, by + bh * 0.45, bw * 0.12, 0, Math.PI * 2);
        ctx.fill();
      } else if (box.label === 'Tamper / Glare') {
        const g = ctx.createRadialGradient(
          bx + bw * 0.5,
          by + bh * 0.5,
          2,
          bx + bw * 0.5,
          by + bh * 0.5,
          bw * 0.6
        );
        g.addColorStop(0, palette.actorHi);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(bx, by, bw, bh);
      } else {
        ctx.fillStyle = palette.actorMid;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(bx, by, bw, bh);
        ctx.globalAlpha = 1;
      }
    }
  }

  // Subtle horizontal CCTV scanlines via cached pattern (full-size view)
  if (!compact) {
    const scanPattern = getScanlinePattern(ctx);
    if (scanPattern) {
      ctx.fillStyle = scanPattern;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // Restricted zone ROI overlay
  if (showZone) {
    const z = camera.restrictedZone.rect;
    const zx = z.x * width;
    const zy = z.y * height;
    const zw = z.w * width;
    const zh = z.h * height;
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.055)';
    ctx.fillRect(zx, zy, zw, zh);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(zx, zy, zw, zh);
    ctx.setLineDash([]);
    if (!compact) {
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
      ctx.fillText(`ROI: ${camera.restrictedZone.label}`, zx + 8, zy + 14);
    }
    ctx.restore();
  }

  // Active AI monitoring bounding boxes
  if (showBoxes) {
    for (const box of boxes) {
      drawBoundingBox(ctx, width, height, box, compact);
    }
  }

  // Optical lens vignette (full-size view)
  if (!compact) {
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, palette.vignette);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // Clean measured OSD scrim top & bottom
  const topScrim = ctx.createLinearGradient(0, 0, 0, compact ? 32 : 44);
  topScrim.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  topScrim.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, width, compact ? 32 : 44);

  const botScrim = ctx.createLinearGradient(0, height - (compact ? 26 : 36), 0, height);
  botScrim.addColorStop(0, 'rgba(2, 6, 23, 0)');
  botScrim.addColorStop(1, 'rgba(2, 6, 23, 0.76)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, height - (compact ? 26 : 36), width, compact ? 26 : 36);

  // OSD typography (clean unboxed monospace)
  ctx.save();
  ctx.fillStyle = palette.osdText;
  ctx.font = compact
    ? '600 10px ui-monospace, SFMono-Regular, Menlo, monospace'
    : '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillText(`${camera.code} · ${camera.name}`, 12, compact ? 8 : 11);

  const alertCount = boxes.filter((b) => b.severity === 'alert').length;
  const rightText = compact
    ? `${alertCount > 0 ? `${alertCount} ALERT` : 'CLEAR'}`
    : `${opts.sourceLabel} · ${visionMode.toUpperCase()} · ${formatOsdTimestamp(now)}`;
  const rw = ctx.measureText(rightText).width;
  ctx.fillStyle = alertCount > 0 && compact ? '#fca5a5' : palette.osdText;
  ctx.fillText(rightText, width - rw - 12, compact ? 8 : 11);

  // Bottom bar info
  ctx.font = compact
    ? '500 9px ui-monospace, SFMono-Regular, Menlo, monospace'
    : '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
  ctx.textBaseline = 'bottom';
  ctx.fillText(
    compact
      ? `${boxes.length} tracked`
      : `${camera.resolution} · ${camera.targetFps} fps · ${camera.protocolNote}`,
    12,
    height - (compact ? 7 : 10)
  );
  if (!compact) {
    const detSummary = `${boxes.length} Active Track${boxes.length === 1 ? '' : 's'} · ${alertCount} Alert${alertCount === 1 ? '' : 's'}`;
    const dw = ctx.measureText(detSummary).width;
    ctx.fillStyle = alertCount > 0 ? '#fca5a5' : '#6ee7b7';
    ctx.fillText(detSummary, width - dw - 12, height - 10);
  }
  ctx.restore();
}
