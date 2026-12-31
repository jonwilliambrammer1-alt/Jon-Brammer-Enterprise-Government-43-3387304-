import {
  predictCameraThreatProb,
  type CameraAiWeights,
  type CameraSecurityEvent,
} from './laviewSecurityAiCore';

export type CameraFeedId =
  | 'cam-front-entry'
  | 'cam-backyard'
  | 'cam-nvms-perimeter'
  | 'cam-server-bay';

export type VisionMode = 'color' | 'ir' | 'thermal';
export type FeedSourceMode = 'mock' | 'webrtc';
export type ViewerLayoutMode = 'single' | 'grid';
export type DetectionClass =
  | 'Person'
  | 'Vehicle'
  | 'Motion Region'
  | 'Package'
  | 'Tamper / Glare'
  | 'Animal';
export type DetectionSeverity = 'nominal' | 'watch' | 'alert';

export interface NormalizedRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CameraZoneConfig {
  label: string;
  rect: NormalizedRect;
}

export interface CameraFeedSpec {
  id: CameraFeedId;
  code: string;
  name: string;
  location: string;
  sceneType: 'driveway' | 'backyard' | 'corridor' | 'server-bay';
  defaultNight: boolean;
  resolution: string;
  targetFps: number;
  restrictedZone: CameraZoneConfig;
  protocolNote: string;
}

export interface MockActorBlueprint {
  trackId: string;
  label: DetectionClass;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  w: number;
  h: number;
  cycleSec: number;
  phaseOffset: number;
  mode: 'pingpong' | 'loop' | 'idle-pulse';
  eventType: CameraSecurityEvent['eventType'];
  unknownSubject: number;
  baseMotion: number;
  summary: string;
}

export interface ActiveBoundingBox {
  id: string;
  cameraId: CameraFeedId;
  trackId: string;
  label: DetectionClass;
  x: number; // normalized 0..1
  y: number;
  w: number;
  h: number;
  confidencePct: number;
  threatProb: number; // 0..1 from Camera AI logistic model
  severity: DetectionSeverity;
  inRestrictedZone: boolean;
  eventType: CameraSecurityEvent['eventType'];
  features: [number, number, number, number, number];
  summary: string;
  source: FeedSourceMode;
}

export interface LiveDetectionLogEntry {
  id: string;
  cameraId: CameraFeedId;
  cameraName: string;
  trackId: string;
  label: DetectionClass;
  timestamp: string;
  threatProb: number;
  severity: DetectionSeverity;
  inRestrictedZone: boolean;
  summary: string;
  features: [number, number, number, number, number];
  eventType: CameraSecurityEvent['eventType'];
  userLabel?: 'threat' | 'false-alarm';
}

export const CAMERA_FEEDS: ReadonlyArray<CameraFeedSpec> = [
  {
    id: 'cam-front-entry',
    code: 'CAM-01',
    name: 'Front Entry Driveway',
    location: 'North Gate · Exterior',
    sceneType: 'driveway',
    defaultNight: true,
    resolution: '1920x1080',
    targetFps: 24,
    restrictedZone: {
      label: 'Driveway Perimeter',
      rect: { x: 0.28, y: 0.42, w: 0.56, h: 0.48 },
    },
    protocolNote: 'TLS 1.3 · VLAN Isolated',
  },
  {
    id: 'cam-backyard',
    code: 'CAM-02',
    name: 'Backyard Gate & Patio',
    location: 'South Fence · Exterior',
    sceneType: 'backyard',
    defaultNight: true,
    resolution: '1920x1080',
    targetFps: 24,
    restrictedZone: {
      label: 'Side Gate Access',
      rect: { x: 0.52, y: 0.28, w: 0.4, h: 0.56 },
    },
    protocolNote: 'MFA / QR Auth Active',
  },
  {
    id: 'cam-nvms-perimeter',
    code: 'CAM-03',
    name: 'Perimeter Corridor',
    location: 'East Loading Bay · NVMS',
    sceneType: 'corridor',
    defaultNight: true,
    resolution: '2560x1440',
    targetFps: 30,
    restrictedZone: {
      label: 'Bay Door Exclusion',
      rect: { x: 0.22, y: 0.24, w: 0.48, h: 0.6 },
    },
    protocolNote: 'RTSP Locked to VPN',
  },
  {
    id: 'cam-server-bay',
    code: 'CAM-04',
    name: 'Secure Operations Bay',
    location: 'Core Rack Room · Interior',
    sceneType: 'server-bay',
    defaultNight: false,
    resolution: '1920x1080',
    targetFps: 30,
    restrictedZone: {
      label: 'Rack Cage Entry',
      rect: { x: 0.34, y: 0.25, w: 0.36, h: 0.62 },
    },
    protocolNote: 'Tamper & Occlusion Guard',
  },
];

const MOCK_ACTORS_BY_CAMERA: Record<CameraFeedId, ReadonlyArray<MockActorBlueprint>> = {
  'cam-front-entry': [
    {
      trackId: 'TRK-104',
      label: 'Person',
      startX: 0.14,
      startY: 0.46,
      endX: 0.62,
      endY: 0.54,
      w: 0.085,
      h: 0.28,
      cycleSec: 15,
      phaseOffset: 0.18,
      mode: 'pingpong',
      eventType: 'perimeter-person',
      unknownSubject: 0.9,
      baseMotion: 0.82,
      summary: 'Unrecognized person traversing driveway perimeter',
    },
    {
      trackId: 'TRK-108',
      label: 'Vehicle',
      startX: -0.22,
      startY: 0.54,
      endX: 1.05,
      endY: 0.56,
      w: 0.22,
      h: 0.17,
      cycleSec: 22,
      phaseOffset: 0.42,
      mode: 'loop',
      eventType: 'vehicle-approach',
      unknownSubject: 0.68,
      baseMotion: 0.76,
      summary: 'Dark sedan passing outer driveway lane',
    },
    {
      trackId: 'TRK-112',
      label: 'Package',
      startX: 0.89,
      startY: 0.78,
      endX: 0.89,
      endY: 0.78,
      w: 0.075,
      h: 0.1,
      cycleSec: 9,
      phaseOffset: 0,
      mode: 'idle-pulse',
      eventType: 'motion-noise',
      unknownSubject: 0.18,
      baseMotion: 0.14,
      summary: 'Stationary parcel logged near entry porch',
    },
  ],
  'cam-backyard': [
    {
      trackId: 'TRK-201',
      label: 'Person',
      startX: 0.8,
      startY: 0.36,
      endX: 0.45,
      endY: 0.46,
      w: 0.09,
      h: 0.29,
      cycleSec: 17,
      phaseOffset: 0.31,
      mode: 'pingpong',
      eventType: 'perimeter-person',
      unknownSubject: 0.86,
      baseMotion: 0.78,
      summary: 'Movement approaching locked south side gate',
    },
    {
      trackId: 'TRK-207',
      label: 'Animal',
      startX: 0.1,
      startY: 0.71,
      endX: 0.48,
      endY: 0.75,
      w: 0.075,
      h: 0.095,
      cycleSec: 11,
      phaseOffset: 0.55,
      mode: 'pingpong',
      eventType: 'motion-noise',
      unknownSubject: 0.18,
      baseMotion: 0.62,
      summary: 'Low-profile animal crossing patio edge',
    },
  ],
  'cam-nvms-perimeter': [
    {
      trackId: 'TRK-305',
      label: 'Person',
      startX: 0.24,
      startY: 0.38,
      endX: 0.66,
      endY: 0.42,
      w: 0.08,
      h: 0.29,
      cycleSec: 19,
      phaseOffset: 0.12,
      mode: 'pingpong',
      eventType: 'tamper-occlusion',
      unknownSubject: 0.92,
      baseMotion: 0.84,
      summary: 'Subject lingering near East Loading Bay door sensor',
    },
    {
      trackId: 'TRK-311',
      label: 'Tamper / Glare',
      startX: 0.09,
      startY: 0.24,
      endX: 0.17,
      endY: 0.29,
      w: 0.11,
      h: 0.13,
      cycleSec: 8,
      phaseOffset: 0.6,
      mode: 'pingpong',
      eventType: 'tamper-occlusion',
      unknownSubject: 0.42,
      baseMotion: 0.58,
      summary: 'Intermittent floodlight flare near upper-left housing',
    },
  ],
  'cam-server-bay': [
    {
      trackId: 'TRK-402',
      label: 'Person',
      startX: 0.37,
      startY: 0.35,
      endX: 0.61,
      endY: 0.44,
      w: 0.095,
      h: 0.31,
      cycleSec: 16,
      phaseOffset: 0.27,
      mode: 'pingpong',
      eventType: 'credential-probe',
      unknownSubject: 0.34,
      baseMotion: 0.54,
      summary: 'Routine rack inspection sweep inside core cage',
    },
    {
      trackId: 'TRK-409',
      label: 'Motion Region',
      startX: 0.18,
      startY: 0.42,
      endX: 0.24,
      endY: 0.42,
      w: 0.1,
      h: 0.18,
      cycleSec: 10,
      phaseOffset: 0.5,
      mode: 'idle-pulse',
      eventType: 'motion-noise',
      unknownSubject: 0.22,
      baseMotion: 0.38,
      summary: 'Cooling louver vibration and LED activity flicker',
    },
  ],
};

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

export function rectsOverlap(a: NormalizedRect, b: NormalizedRect): boolean {
  const ax2 = a.x + a.w;
  const ay2 = a.y + a.h;
  const bx2 = b.x + b.w;
  const by2 = b.y + b.h;
  return a.x < bx2 && ax2 > b.x && a.y < by2 && ay2 > b.y;
}

export function rectOverlapFraction(inner: NormalizedRect, zone: NormalizedRect): number {
  const ix1 = Math.max(inner.x, zone.x);
  const iy1 = Math.max(inner.y, zone.y);
  const ix2 = Math.min(inner.x + inner.w, zone.x + zone.w);
  const iy2 = Math.min(inner.y + inner.h, zone.y + zone.h);
  if (ix2 <= ix1 || iy2 <= iy1) return 0;
  const interArea = (ix2 - ix1) * (iy2 - iy1);
  const innerArea = Math.max(0.0001, inner.w * inner.h);
  return clamp01(interArea / innerArea);
}

export function classifyDetectionSeverity(
  threatProb: number,
  threshold: number
): DetectionSeverity {
  if (threatProb >= threshold) return 'alert';
  if (threatProb >= threshold - 0.16) return 'watch';
  return 'nominal';
}

export function getCameraFeedSpec(cameraId: CameraFeedId): CameraFeedSpec {
  return CAMERA_FEEDS.find((c) => c.id === cameraId) ?? CAMERA_FEEDS[0];
}

export function computeMockCameraBoxes(
  cameraId: CameraFeedId,
  elapsedSec: number,
  model: CameraAiWeights
): ActiveBoundingBox[] {
  const camera = getCameraFeedSpec(cameraId);
  const actors = MOCK_ACTORS_BY_CAMERA[cameraId] ?? [];
  const results: ActiveBoundingBox[] = [];

  for (const actor of actors) {
    const rawPhase = ((elapsedSec / actor.cycleSec) + actor.phaseOffset) % 1;
    const phase = rawPhase < 0 ? rawPhase + 1 : rawPhase;

    let t = 0;
    if (actor.mode === 'pingpong') {
      t = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
      // Smooth ease-in-out
      t = t * t * (3 - 2 * t);
    } else if (actor.mode === 'loop') {
      t = phase;
    } else {
      t = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);
    }

    const cx = actor.startX + (actor.endX - actor.startX) * t;
    const cy = actor.startY + (actor.endY - actor.startY) * t;

    // Slight natural gait / bob for moving targets
    const bob = actor.label === 'Person' ? Math.sin(elapsedSec * 5.2 + actor.phaseOffset * 10) * 0.008 : 0;
    const rawX = cx - actor.w / 2;
    const rawY = cy - actor.h / 2 + bob;

    // Skip looped vehicles that are completely off-frame
    if (rawX + actor.w < 0.01 || rawX > 0.99) {
      continue;
    }

    const x = clamp01(rawX);
    const y = clamp01(rawY);
    const w = clamp01(Math.min(actor.w, 1 - x));
    const h = clamp01(Math.min(actor.h, 1 - y));
    if (w < 0.02 || h < 0.02) continue;

    const overlap = rectOverlapFraction({ x, y, w, h }, camera.restrictedZone.rect);
    const inRestrictedZone = overlap >= 0.25;
    const nightFeature = camera.defaultNight ? 0.88 : 0.24;
    const zoneRisk = clamp01(0.22 + overlap * 0.72);
    const motionIntensity = clamp01(
      actor.baseMotion + (actor.mode === 'idle-pulse' ? Math.sin(elapsedSec * 1.9) * 0.08 : Math.sin(elapsedSec * 3.1) * 0.05)
    );
    const persistency = clamp01(actor.mode === 'idle-pulse' ? 0.35 : 0.38 + overlap * 0.45);
    const features: [number, number, number, number, number] = [
      motionIntensity,
      nightFeature,
      zoneRisk,
      actor.unknownSubject,
      persistency,
    ];

    const threatProb = predictCameraThreatProb(model, features);
    const severity = classifyDetectionSeverity(threatProb, model.threshold);
    const confidencePct = Math.round(
      Math.min(99, Math.max(61, 74 + overlap * 16 + Math.abs(threatProb - 0.5) * 18))
    );

    results.push({
      id: `${cameraId}-${actor.trackId}`,
      cameraId,
      trackId: actor.trackId,
      label: actor.label,
      x,
      y,
      w,
      h,
      confidencePct,
      threatProb,
      severity,
      inRestrictedZone,
      eventType: actor.eventType,
      features,
      summary: inRestrictedZone
        ? `${actor.summary} (inside ${camera.restrictedZone.label})`
        : actor.summary,
      source: 'mock',
    });
  }

  return results;
}

export interface MotionDetectionOptions {
  diffThreshold?: number;
  minCells?: number;
  maxBoxes?: number;
  nightMode?: boolean;
  cameraId?: CameraFeedId;
}

/**
 * Connected-component motion detector for live WebRTC video luminance grids.
 * Compares previous and current downsampled grayscale buffers (values 0..255)
 * and extracts normalized bounding boxes scored through the Camera AI model.
 */
export function detectMotionBoxesFromFrames(
  prevLuma: Uint8Array,
  currLuma: Uint8Array,
  cols: number,
  rows: number,
  model: CameraAiWeights,
  options: MotionDetectionOptions = {}
): ActiveBoundingBox[] {
  const total = cols * rows;
  if (cols <= 0 || rows <= 0 || prevLuma.length < total || currLuma.length < total) {
    return [];
  }

  const diffThreshold = options.diffThreshold ?? 22;
  const minCells = options.minCells ?? 6;
  const maxBoxes = options.maxBoxes ?? 5;
  const cameraId = options.cameraId ?? 'cam-front-entry';
  const camera = getCameraFeedSpec(cameraId);

  const active = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const diffValues = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const diff = Math.abs(currLuma[i] - prevLuma[i]);
    diffValues[i] = diff;
    if (diff >= diffThreshold) {
      active[i] = 1;
    }
  }

  interface RawBlob {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    cells: number;
    diffSum: number;
  }

  const blobs: RawBlob[] = [];
  const queue = new Int32Array(total);

  for (let idx = 0; idx < total; idx++) {
    if (!active[idx] || visited[idx]) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = idx;
    visited[idx] = 1;

    let minX = cols;
    let minY = rows;
    let maxX = 0;
    let maxY = 0;
    let cells = 0;
    let diffSum = 0;

    while (head < tail) {
      const cur = queue[head++];
      const cy = Math.floor(cur / cols);
      const cx = cur - cy * cols;
      cells++;
      diffSum += diffValues[cur];
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;

      // 4-neighbors
      if (cx > 0) {
        const n = cur - 1;
        if (active[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (cx < cols - 1) {
        const n = cur + 1;
        if (active[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (cy > 0) {
        const n = cur - cols;
        if (active[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (cy < rows - 1) {
        const n = cur + cols;
        if (active[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }

    if (cells >= minCells) {
      blobs.push({ minX, minY, maxX, maxY, cells, diffSum });
    }
  }

  blobs.sort((a, b) => b.cells - a.cells);

  return blobs.slice(0, maxBoxes).map((blob, i) => {
    const x = clamp01(blob.minX / cols);
    const y = clamp01(blob.minY / rows);
    const w = clamp01((blob.maxX - blob.minX + 1) / cols);
    const h = clamp01((blob.maxY - blob.minY + 1) / rows);
    const overlap = rectOverlapFraction({ x, y, w, h }, camera.restrictedZone.rect);
    const inRestrictedZone = overlap >= 0.2;
    const avgDiff = blob.diffSum / Math.max(1, blob.cells);
    const motionIntensity = clamp01(avgDiff / 80);
    const nightFeature = options.nightMode ? 0.8 : 0.25;
    const zoneRisk = clamp01(0.25 + overlap * 0.72);
    const areaFrac = clamp01(w * h * 4);
    const features: [number, number, number, number, number] = [
      motionIntensity,
      nightFeature,
      zoneRisk,
      clamp01(0.45 + areaFrac * 0.4),
      clamp01(0.35 + motionIntensity * 0.45),
    ];
    const threatProb = predictCameraThreatProb(model, features);
    const severity = classifyDetectionSeverity(threatProb, model.threshold);

    return {
      id: `webrtc-blob-${i + 1}`,
      cameraId,
      trackId: `LIVE-0${i + 1}`,
      label: h > w * 1.15 ? 'Person' : 'Motion Region',
      x,
      y,
      w,
      h,
      confidencePct: Math.round(clamp01(0.6 + motionIntensity * 0.36) * 100),
      threatProb,
      severity,
      inRestrictedZone,
      eventType: inRestrictedZone ? 'perimeter-person' : 'motion-noise',
      features,
      summary: inRestrictedZone
        ? `Live WebRTC motion inside ${camera.restrictedZone.label}`
        : 'Live WebRTC motion region detected',
      source: 'webrtc',
    };
  });
}

export function formatOsdTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function boxToCameraEvent(
  box: ActiveBoundingBox,
  cameraName: string,
  userLabel?: 'threat' | 'false-alarm'
): CameraSecurityEvent {
  return {
    id: `live-${box.cameraId}-${box.trackId}-${Date.now()}`,
    cameraName,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    eventType: box.eventType,
    summary: box.summary,
    features: box.features,
    trueThreat: userLabel ? userLabel === 'threat' : box.severity === 'alert',
    userLabel,
  };
}
