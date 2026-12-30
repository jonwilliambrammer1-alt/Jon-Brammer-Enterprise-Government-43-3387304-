import type { LaViewDeviceProfile } from './laviewCore';

export const LAVIEW_AI_STATE_KEY = 'apex_laview_security_ai_state_v1';
export const LAVIEW_AI_SNAPSHOT_KEY = 'apex_laview_ai_snapshot_v1';

export type SecuritySeverity = 'low' | 'medium' | 'high' | 'critical';

export interface SecurityProtocolSpec {
  id: string;
  title: string;
  category: 'transport' | 'auth' | 'network' | 'firmware' | 'ai-detect' | 'audit';
  weight: number; // points out of 100 total
  description: string;
  aiGuidance: string;
}

export interface DeviceAuditFinding {
  id: string;
  severity: SecuritySeverity;
  title: string;
  recommendation: string;
}

export interface AuditedCameraDevice {
  id: string;
  name: string;
  deviceType: LaViewDeviceProfile['deviceType'];
  hostOrP2p: string;
  port?: number;
  username?: string;
  isSyntheticSample: boolean;
  score: number; // 0..100
  grade: 'A+' | 'A' | 'B' | 'C' | 'D';
  findings: DeviceAuditFinding[];
}

export interface CameraSecurityEvent {
  id: string;
  cameraName: string;
  timestamp: string;
  eventType: 'perimeter-person' | 'vehicle-approach' | 'tamper-occlusion' | 'credential-probe' | 'motion-noise';
  summary: string;
  // Normalized features [motionIntensity, nighttime, zoneRisk, unknownSubject, persistency] in 0..1
  features: [number, number, number, number, number];
  trueThreat: boolean; // synthetic benchmark ground truth for learning evaluation
  userLabel?: 'threat' | 'false-alarm';
}

export interface ScoredCameraEvent extends CameraSecurityEvent {
  threatProb: number; // 0..1
  predictedThreat: boolean;
  confidenceLabel: 'Low' | 'Moderate' | 'High';
}

export interface CameraAiWeights {
  weights: [number, number, number, number, number];
  bias: number;
  threshold: number; // decision boundary in 0.35..0.75
}

export interface CameraAiCycleLog {
  cycle: number;
  timestamp: string;
  accuracyPct: number;
  precisionPct: number;
  recallPct: number;
  falsePositiveRatePct: number;
  threshold: number;
  labeledFeedbackCount: number;
  note: string;
}

export interface CameraAiEvalSummary {
  totalEvents: number;
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  accuracyPct: number;
  precisionPct: number;
  recallPct: number;
  falsePositiveRatePct: number;
  threatAlertsFlagged: number;
}

export interface BuildAiThreatInput {
  aladdinThreatLevel?: string | null;
  aladdinPosteriorPct?: number | null;
  aladdinAnomalies?: number | null;
  unifiedBuildScore?: number | null;
  nexusMlValAcc?: number | null;
}

export interface LaViewAiState {
  enabledProtocolIds: string[];
  model: CameraAiWeights;
  cycleCount: number;
  feedbackCount: number;
  events: CameraSecurityEvent[];
  cycleHistory: CameraAiCycleLog[];
  lastAiAdvice: string | null;
  updatedAtIso: string;
}

export interface LaViewAiSnapshot {
  fleetScore: number;
  fleetGrade: 'A+' | 'A' | 'B' | 'C' | 'D';
  auditedDeviceCount: number;
  protocolsEnabled: number;
  protocolsTotal: number;
  aiAccuracyPct: number;
  falsePositiveRatePct: number;
  cycleCount: number;
  feedbackCount: number;
  activeThreshold: number;
  flaggedEvents: number;
  updatedAtIso: string;
}

export const CAMERA_SECURITY_PROTOCOLS: ReadonlyArray<SecurityProtocolSpec> = [
  {
    id: 'tls-enforce',
    title: 'TLS / HTTPS Portal & Control Transport',
    category: 'transport',
    weight: 16,
    description: 'Prefer encrypted HTTPS (443/8443) or official cloud portal login instead of plaintext HTTP.',
    aiGuidance: 'Prevents credential sniffing and session tampering on local and remote camera links.',
  },
  {
    id: 'unique-creds',
    title: 'Non-Default Unique Device Credentials',
    category: 'auth',
    weight: 16,
    description: 'Replace default admin/root usernames and enforce strong unique passwords on every NVR/DVR.',
    aiGuidance: 'Blocks automated botnets targeting standard factory camera logins.',
  },
  {
    id: 'mfa-qr-auth',
    title: 'MFA & Mobile QR Login Verification',
    category: 'auth',
    weight: 12,
    description: 'Require mobile QR authorization on iSmartLife cloud sessions and monitor login timestamps.',
    aiGuidance: 'Stops unauthorized web-viewer access even if an email password is exposed.',
  },
  {
    id: 'vlan-vpn-isolation',
    title: 'Private VLAN / VPN Camera Isolation',
    category: 'network',
    weight: 14,
    description: 'Keep local NVR/DVR addresses segmented behind Fortress VPN instead of public internet forwarding.',
    aiGuidance: 'Cuts external attack surface dramatically for local IP recorders.',
  },
  {
    id: 'port-lockdown',
    title: 'Legacy Port Lockdown (80 / 554 / 8000)',
    category: 'network',
    weight: 12,
    description: 'Restrict plaintext web, RTSP, and SDK ports strictly to LAN or authenticated tunnel access.',
    aiGuidance: 'Prevents unauthenticated stream discovery and port-scan enumeration.',
  },
  {
    id: 'firmware-patching',
    title: 'Signed Firmware & Scheduled Patching',
    category: 'firmware',
    weight: 10,
    description: 'Track vendor firmware releases monthly and disable unused legacy services (Telnet/UPnP).',
    aiGuidance: 'Closes known embedded camera vulnerabilities before exploitation.',
  },
  {
    id: 'tamper-detection',
    title: 'Tamper, Occlusion & Heartbeat Monitoring',
    category: 'ai-detect',
    weight: 10,
    description: 'Elevate priority immediately when frames drop, lenses are occluded, or angle shifts abruptly.',
    aiGuidance: 'Protects physical blind spots and catches camera-disabling attempts early.',
  },
  {
    id: 'encrypted-audit-log',
    title: 'Encrypted Event Retention & Audit Trail',
    category: 'audit',
    weight: 10,
    description: 'Preserve hashed alert logs and human feedback decisions for incident review and model tuning.',
    aiGuidance: 'Enables continuous false-alarm reduction without exposing raw camera credentials.',
  },
];

export const DEFAULT_ENABLED_PROTOCOLS: string[] = [
  'mfa-qr-auth',
  'tamper-detection',
  'encrypted-audit-log',
];

export const SAMPLE_BASELINE_DEVICES: ReadonlyArray<LaViewDeviceProfile> = [
  {
    id: 'sample-front-nvr',
    name: 'Front Entry NVR (Sample)',
    deviceType: 'nvr-local',
    region: 'us',
    hostOrP2p: '192.168.1.120',
    port: 80,
    username: 'admin',
    notes: 'Sample local recorder baseline — replace by adding your saved LaView devices.',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'sample-cloud-cam',
    name: 'Backyard Wi-Fi Cam (Sample)',
    deviceType: 'wifi-cloud',
    region: 'us',
    hostOrP2p: 'LV-CLOUD-SAMPLE-01',
    username: 'owner-mfa',
    notes: 'Cloud portal pairing via QR authorization.',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'sample-nvms-node',
    name: 'Perimeter NVMS Bridge (Sample)',
    deviceType: 'nvms-p2p',
    region: 'us',
    hostOrP2p: 'NVMS-P2P-SAMPLE-09',
    port: 8000,
    username: 'sec_ops_cam',
    notes: 'P2P monitoring node baseline.',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-clamp(z, -24, 24)));
}

export function scoreToGrade(score: number): 'A+' | 'A' | 'B' | 'C' | 'D' {
  if (score >= 93) return 'A+';
  if (score >= 82) return 'A';
  if (score >= 70) return 'B';
  if (score >= 55) return 'C';
  return 'D';
}

export function createInitialCameraAiWeights(): CameraAiWeights {
  // Deliberately starts modestly calibrated so user feedback & AI tuning produce measurable gains
  return {
    weights: [1.45, 0.55, 1.35, 1.5, 0.85],
    bias: -2.05,
    threshold: 0.48,
  };
}

export function createDeterministicRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSyntheticCameraEvents(seed = 404): CameraSecurityEvent[] {
  const rng = createDeterministicRng(seed);
  const templates: Array<{
    eventType: CameraSecurityEvent['eventType'];
    summary: string;
    cameraName: string;
    trueThreat: boolean;
    base: [number, number, number, number, number];
  }> = [
    {
      eventType: 'perimeter-person',
      summary: 'Unrecognized person crossing driveway boundary at night',
      cameraName: 'Front Entry NVR',
      trueThreat: true,
      base: [0.84, 0.9, 0.88, 0.92, 0.72],
    },
    {
      eventType: 'tamper-occlusion',
      summary: 'Sudden lens darkening and signal-noise spike (>8s)',
      cameraName: 'Perimeter NVMS Bridge',
      trueThreat: true,
      base: [0.76, 0.65, 0.95, 0.85, 0.9],
    },
    {
      eventType: 'credential-probe',
      summary: 'Repeated failed login handshakes against port 80/8000',
      cameraName: 'Front Entry NVR',
      trueThreat: true,
      base: [0.62, 0.72, 0.92, 0.95, 0.84],
    },
    {
      eventType: 'vehicle-approach',
      summary: 'Unlisted vehicle idling near side gate past midnight',
      cameraName: 'Backyard Wi-Fi Cam',
      trueThreat: true,
      base: [0.79, 0.85, 0.76, 0.82, 0.78],
    },
    {
      eventType: 'motion-noise',
      summary: 'Wind-swept foliage & headlamp reflection near walkway',
      cameraName: 'Backyard Wi-Fi Cam',
      trueThreat: false,
      base: [0.68, 0.78, 0.35, 0.3, 0.25],
    },
    {
      eventType: 'motion-noise',
      summary: 'Delivery courier brief drop-off during daylight hours',
      cameraName: 'Front Entry NVR',
      trueThreat: false,
      base: [0.58, 0.12, 0.48, 0.55, 0.22],
    },
    {
      eventType: 'vehicle-approach',
      summary: 'Neighbor car passing outer curb frame (2 seconds)',
      cameraName: 'Perimeter NVMS Bridge',
      trueThreat: false,
      base: [0.72, 0.6, 0.32, 0.45, 0.16],
    },
    {
      eventType: 'motion-noise',
      summary: 'Rain/insect flare triggering IR motion sensor briefly',
      cameraName: 'Backyard Wi-Fi Cam',
      trueThreat: false,
      base: [0.74, 0.92, 0.4, 0.24, 0.18],
    },
    {
      eventType: 'perimeter-person',
      summary: 'Authorized household entry matching routine schedule',
      cameraName: 'Front Entry NVR',
      trueThreat: false,
      base: [0.52, 0.25, 0.35, 0.18, 0.3],
    },
    {
      eventType: 'tamper-occlusion',
      summary: 'Brief cloud shadow brightness drop on exterior lens',
      cameraName: 'Perimeter NVMS Bridge',
      trueThreat: false,
      base: [0.64, 0.15, 0.44, 0.22, 0.2],
    },
  ];

  const baseTime = Date.now();
  return templates.map((tpl, idx) => {
    const jittered = tpl.base.map((v) =>
      round3(clamp(v + (rng() - 0.5) * 0.12, 0.02, 0.99))
    ) as [number, number, number, number, number];
    const dt = new Date(baseTime - (templates.length - idx) * 4 * 60 * 1000);
    return {
      id: `cam-evt-${seed}-${idx}`,
      cameraName: tpl.cameraName,
      timestamp: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      eventType: tpl.eventType,
      summary: tpl.summary,
      features: jittered,
      trueThreat: tpl.trueThreat,
    };
  });
}

export function predictCameraThreatProb(
  model: CameraAiWeights,
  features: ReadonlyArray<number>
): number {
  let z = model.bias;
  for (let i = 0; i < 5; i++) {
    z += model.weights[i] * clamp(features[i] ?? 0, 0, 1);
  }
  return sigmoid(z);
}

export function scoreAndEvaluateCameraEvents(
  model: CameraAiWeights,
  events: ReadonlyArray<CameraSecurityEvent>
): { scored: ScoredCameraEvent[]; summary: CameraAiEvalSummary } {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  let flagged = 0;

  const scored: ScoredCameraEvent[] = events.map((evt) => {
    const prob = predictCameraThreatProb(model, evt.features);
    const predictedThreat = prob >= model.threshold;
    if (predictedThreat) flagged += 1;
    const target =
      evt.userLabel === 'threat'
        ? true
        : evt.userLabel === 'false-alarm'
        ? false
        : evt.trueThreat;
    if (predictedThreat && target) tp++;
    else if (predictedThreat && !target) fp++;
    else if (!predictedThreat && !target) tn++;
    else fn++;

    const dist = Math.abs(prob - model.threshold);
    const confidenceLabel: ScoredCameraEvent['confidenceLabel'] =
      dist >= 0.28 ? 'High' : dist >= 0.13 ? 'Moderate' : 'Low';

    return {
      ...evt,
      threatProb: round3(prob),
      predictedThreat,
      confidenceLabel,
    };
  });

  const total = Math.max(1, events.length);
  const precision = tp + fp > 0 ? tp / (tp + fp) : 1;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 1;
  const fpr = fp + tn > 0 ? fp / (fp + tn) : 0;

  return {
    scored,
    summary: {
      totalEvents: events.length,
      tp,
      fp,
      tn,
      fn,
      accuracyPct: round1(((tp + tn) / total) * 100),
      precisionPct: round1(precision * 100),
      recallPct: round1(recall * 100),
      falsePositiveRatePct: round1(fpr * 100),
      threatAlertsFlagged: flagged,
    },
  };
}

export function trainCameraAiModel(
  current: CameraAiWeights,
  events: ReadonlyArray<CameraSecurityEvent>,
  iterations = 35,
  learningRate = 0.28
): CameraAiWeights {
  if (events.length === 0) return current;
  const w: [number, number, number, number, number] = [...current.weights];
  let bias = current.bias;
  const l2 = 0.03;

  for (let step = 0; step < iterations; step++) {
    const gradW: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    let gradB = 0;
    let totalWeight = 0;

    for (const evt of events) {
      const y =
        evt.userLabel === 'threat'
          ? 1
          : evt.userLabel === 'false-alarm'
          ? 0
          : evt.trueThreat
          ? 1
          : 0;
      // Give explicit user-labeled examples 2.2x learning weight
      const sampleWeight = evt.userLabel ? 2.2 : 1;
      let z = bias;
      for (let i = 0; i < 5; i++) z += w[i] * evt.features[i];
      const err = (sigmoid(z) - y) * sampleWeight;
      for (let i = 0; i < 5; i++) gradW[i] += err * evt.features[i];
      gradB += err;
      totalWeight += sampleWeight;
    }

    const denom = Math.max(1, totalWeight);
    for (let i = 0; i < 5; i++) {
      w[i] -= learningRate * (gradW[i] / denom + l2 * w[i]);
    }
    bias -= learningRate * (gradB / denom);
  }

  return {
    weights: w.map((val) => round3(clamp(val, -6, 6))) as [number, number, number, number, number],
    bias: round3(clamp(bias, -6, 6)),
    threshold: current.threshold,
  };
}

export function auditLaViewDevice(
  profile: LaViewDeviceProfile,
  enabledProtocolIds: ReadonlyArray<string>,
  isSyntheticSample: boolean
): AuditedCameraDevice {
  const enabled = new Set(enabledProtocolIds);
  let score = 100;
  const findings: DeviceAuditFinding[] = [];

  const isLocal = profile.deviceType === 'nvr-local' || profile.deviceType === 'dvr-local';
  const isHttpsPort = profile.port === 443 || profile.port === 8443;
  const isPlainPort = profile.port === 80 || profile.port === 8080 || profile.port === 8000 || profile.port === 554;

  if (isLocal && !isHttpsPort && !enabled.has('tls-enforce')) {
    score -= 20;
    findings.push({
      id: `${profile.id}-http`,
      severity: 'high',
      title: `Unencrypted local transport (${profile.port ?? 80})`,
      recommendation: 'Enable HTTPS (443/8443) or tunnel access through Fortress VPN.',
    });
  }

  const user = (profile.username ?? '').trim().toLowerCase();
  if ((!user || user === 'admin' || user === 'root' || user === 'user') && !enabled.has('unique-creds')) {
    score -= 22;
    findings.push({
      id: `${profile.id}-cred`,
      severity: 'critical',
      title: `Default or generic username ("${profile.username || 'unset'}")`,
      recommendation: 'Create a unique non-admin account name and rotate to a 14+ char password.',
    });
  }

  if (isPlainPort && !enabled.has('port-lockdown')) {
    score -= 14;
    findings.push({
      id: `${profile.id}-port`,
      severity: 'medium',
      title: `Standard camera/NVR port ${profile.port} noted`,
      recommendation: 'Keep port restricted to private LAN/VPN; never port-forward publicly.',
    });
  }

  if (profile.deviceType === 'wifi-cloud' && !enabled.has('mfa-qr-auth')) {
    score -= 18;
    findings.push({
      id: `${profile.id}-mfa`,
      severity: 'high',
      title: 'Cloud portal QR/MFA protocol not active',
      recommendation: 'Verify QR login authorization on iSmartLife and enable app MFA.',
    });
  }

  if (!enabled.has('vlan-vpn-isolation') && profile.deviceType !== 'wifi-cloud') {
    score -= 12;
    findings.push({
      id: `${profile.id}-vlan`,
      severity: 'medium',
      title: 'No VLAN/VPN isolation protocol marked',
      recommendation: 'Place camera recorder on an isolated VLAN or behind Fortress VPN.',
    });
  }

  if (!enabled.has('firmware-patching')) {
    score -= 8;
    findings.push({
      id: `${profile.id}-fw`,
      severity: 'low',
      title: 'Firmware schedule unconfirmed',
      recommendation: 'Confirm signed vendor firmware updates are scheduled monthly.',
    });
  }

  const finalScore = Math.round(clamp(score, 15, 100));
  return {
    id: profile.id,
    name: profile.name,
    deviceType: profile.deviceType,
    hostOrP2p: profile.hostOrP2p,
    port: profile.port,
    username: profile.username,
    isSyntheticSample,
    score: finalScore,
    grade: scoreToGrade(finalScore),
    findings,
  };
}

export function computeProtocolHardeningScore(enabledProtocolIds: ReadonlyArray<string>): number {
  const enabled = new Set(enabledProtocolIds);
  const total = CAMERA_SECURITY_PROTOCOLS.reduce((s, p) => s + p.weight, 0) || 1;
  const active = CAMERA_SECURITY_PROTOCOLS.reduce(
    (s, p) => (enabled.has(p.id) ? s + p.weight : s),
    0
  );
  return Math.round((active / total) * 100);
}

export function auditLaViewFleet(
  devices: ReadonlyArray<LaViewDeviceProfile>,
  enabledProtocolIds: ReadonlyArray<string>
): {
  devices: AuditedCameraDevice[];
  usingSampleDevices: boolean;
  fleetScore: number;
  fleetGrade: 'A+' | 'A' | 'B' | 'C' | 'D';
  protocolScore: number;
  criticalCount: number;
} {
  const usingSampleDevices = devices.length === 0;
  const source = usingSampleDevices ? SAMPLE_BASELINE_DEVICES : devices;
  const audited = source.map((d) => auditLaViewDevice(d, enabledProtocolIds, usingSampleDevices));
  const avgDeviceScore =
    audited.reduce((s, d) => s + d.score, 0) / Math.max(1, audited.length);
  const protocolScore = computeProtocolHardeningScore(enabledProtocolIds);
  // Weighted blend: 55% device posture + 45% active security protocol matrix
  const fleetScore = Math.round(clamp(avgDeviceScore * 0.55 + protocolScore * 0.45, 0, 100));
  const criticalCount = audited.reduce(
    (s, d) => s + d.findings.filter((f) => f.severity === 'critical' || f.severity === 'high').length,
    0
  );

  return {
    devices: audited,
    usingSampleDevices,
    fleetScore,
    fleetGrade: scoreToGrade(fleetScore),
    protocolScore,
    criticalCount,
  };
}

export function synthesizeBuildAiProtocolAdvice(
  enabledProtocolIds: ReadonlyArray<string>,
  buildSignals: BuildAiThreatInput
): {
  recommendedThreshold: number;
  protocolsToEnable: string[];
  adviceSummary: string;
} {
  const level = (buildSignals.aladdinThreatLevel ?? '').toLowerCase();
  const highRisk =
    level === 'critical' ||
    level === 'high' ||
    (typeof buildSignals.aladdinPosteriorPct === 'number' && buildSignals.aladdinPosteriorPct >= 65);

  const recommendedThreshold = highRisk ? 0.42 : level === 'elevated' ? 0.48 : 0.54;
  const enabled = new Set(enabledProtocolIds);
  const priorityOrder = highRisk
    ? ['tls-enforce', 'unique-creds', 'mfa-qr-auth', 'vlan-vpn-isolation', 'port-lockdown', 'tamper-detection', 'firmware-patching', 'encrypted-audit-log']
    : ['tls-enforce', 'unique-creds', 'mfa-qr-auth', 'vlan-vpn-isolation', 'port-lockdown', 'tamper-detection'];
  const protocolsToEnable = priorityOrder.filter((id) => !enabled.has(id));

  const reasons: string[] = [];
  if (highRisk) {
    reasons.push(
      `Aladdin Risk signals ${level.toUpperCase() || 'HIGH'}${
        typeof buildSignals.aladdinPosteriorPct === 'number'
          ? ` (${buildSignals.aladdinPosteriorPct.toFixed(1)}% posterior)`
          : ''
      } — lowering camera alert threshold to ${recommendedThreshold.toFixed(2)} for faster detection.`
    );
  } else {
    reasons.push(
      `Normal/moderate risk posture detected — balancing threshold at ${recommendedThreshold.toFixed(2)} to minimize false alarms.`
    );
  }
  if (typeof buildSignals.unifiedBuildScore === 'number') {
    reasons.push(`Unified Build score ${buildSignals.unifiedBuildScore.toFixed(1)}/100 linked.`);
  }
  if (protocolsToEnable.length > 0) {
    reasons.push(`Recommends enabling ${protocolsToEnable.length} missing security protocol(s).`);
  } else {
    reasons.push('All priority camera security protocols are already active.');
  }

  return {
    recommendedThreshold,
    protocolsToEnable,
    adviceSummary: reasons.join(' '),
  };
}

export function createDefaultLaViewAiState(): LaViewAiState {
  const events = generateSyntheticCameraEvents(404);
  const model = createInitialCameraAiWeights();
  const evalRes = scoreAndEvaluateCameraEvents(model, events);
  return {
    enabledProtocolIds: [...DEFAULT_ENABLED_PROTOCOLS],
    model,
    cycleCount: 1,
    feedbackCount: 0,
    events,
    cycleHistory: [
      {
        cycle: 1,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        accuracyPct: evalRes.summary.accuracyPct,
        precisionPct: evalRes.summary.precisionPct,
        recallPct: evalRes.summary.recallPct,
        falsePositiveRatePct: evalRes.summary.falsePositiveRatePct,
        threshold: model.threshold,
        labeledFeedbackCount: 0,
        note: 'Initial camera AI baseline monitor',
      },
    ],
    lastAiAdvice: null,
    updatedAtIso: new Date().toISOString(),
  };
}

export function normalizeLaViewAiState(raw: unknown): LaViewAiState {
  if (!raw || typeof raw !== 'object') return createDefaultLaViewAiState();
  const obj = raw as Partial<LaViewAiState>;
  const validIds = new Set(CAMERA_SECURITY_PROTOCOLS.map((p) => p.id));
  const enabledProtocolIds = Array.isArray(obj.enabledProtocolIds)
    ? obj.enabledProtocolIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))
    : [...DEFAULT_ENABLED_PROTOCOLS];
  const base = createDefaultLaViewAiState();
  const model =
    obj.model &&
    Array.isArray(obj.model.weights) &&
    obj.model.weights.length === 5 &&
    typeof obj.model.bias === 'number' &&
    typeof obj.model.threshold === 'number'
      ? {
          weights: obj.model.weights.map((w) => clamp(Number(w), -6, 6)) as [
            number,
            number,
            number,
            number,
            number,
          ],
          bias: clamp(obj.model.bias, -6, 6),
          threshold: clamp(obj.model.threshold, 0.3, 0.8),
        }
      : base.model;
  const events = Array.isArray(obj.events) && obj.events.length > 0 ? obj.events : base.events;
  const cycleHistory =
    Array.isArray(obj.cycleHistory) && obj.cycleHistory.length > 0
      ? obj.cycleHistory.slice(0, 12)
      : base.cycleHistory;
  return {
    enabledProtocolIds,
    model,
    cycleCount: typeof obj.cycleCount === 'number' && obj.cycleCount >= 1 ? Math.round(obj.cycleCount) : 1,
    feedbackCount: typeof obj.feedbackCount === 'number' && obj.feedbackCount >= 0 ? Math.round(obj.feedbackCount) : 0,
    events,
    cycleHistory,
    lastAiAdvice: typeof obj.lastAiAdvice === 'string' ? obj.lastAiAdvice : null,
    updatedAtIso: typeof obj.updatedAtIso === 'string' ? obj.updatedAtIso : base.updatedAtIso,
  };
}

export function buildLaViewAiSnapshot(
  devices: ReadonlyArray<LaViewDeviceProfile>,
  state: LaViewAiState
): LaViewAiSnapshot {
  const fleet = auditLaViewFleet(devices, state.enabledProtocolIds);
  const evalRes = scoreAndEvaluateCameraEvents(state.model, state.events);
  return {
    fleetScore: fleet.fleetScore,
    fleetGrade: fleet.fleetGrade,
    auditedDeviceCount: fleet.devices.length,
    protocolsEnabled: state.enabledProtocolIds.length,
    protocolsTotal: CAMERA_SECURITY_PROTOCOLS.length,
    aiAccuracyPct: evalRes.summary.accuracyPct,
    falsePositiveRatePct: evalRes.summary.falsePositiveRatePct,
    cycleCount: state.cycleCount,
    feedbackCount: state.feedbackCount,
    activeThreshold: round3(state.model.threshold),
    flaggedEvents: evalRes.summary.threatAlertsFlagged,
    updatedAtIso: new Date().toISOString(),
  };
}

export function normalizeLaViewAiSnapshot(raw: unknown): LaViewAiSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<LaViewAiSnapshot>;
  if (typeof obj.fleetScore !== 'number' || typeof obj.aiAccuracyPct !== 'number') return null;
  const score = Math.round(clamp(obj.fleetScore, 0, 100));
  return {
    fleetScore: score,
    fleetGrade: scoreToGrade(score),
    auditedDeviceCount: Math.max(0, Math.round(typeof obj.auditedDeviceCount === 'number' ? obj.auditedDeviceCount : 0)),
    protocolsEnabled: Math.max(0, Math.round(typeof obj.protocolsEnabled === 'number' ? obj.protocolsEnabled : 0)),
    protocolsTotal: CAMERA_SECURITY_PROTOCOLS.length,
    aiAccuracyPct: round1(clamp(obj.aiAccuracyPct, 0, 100)),
    falsePositiveRatePct: round1(clamp(typeof obj.falsePositiveRatePct === 'number' ? obj.falsePositiveRatePct : 0, 0, 100)),
    cycleCount: Math.max(1, Math.round(typeof obj.cycleCount === 'number' ? obj.cycleCount : 1)),
    feedbackCount: Math.max(0, Math.round(typeof obj.feedbackCount === 'number' ? obj.feedbackCount : 0)),
    activeThreshold: round3(clamp(typeof obj.activeThreshold === 'number' ? obj.activeThreshold : 0.48, 0.3, 0.8)),
    flaggedEvents: Math.max(0, Math.round(typeof obj.flaggedEvents === 'number' ? obj.flaggedEvents : 0)),
    updatedAtIso: typeof obj.updatedAtIso === 'string' ? obj.updatedAtIso : new Date().toISOString(),
  };
}

export function buildLaViewSecurityBrief(snapshot: LaViewAiSnapshot): string {
  return `Review LaView Camera AI Security Monitor status: Fleet Security Score=${snapshot.fleetScore}/100 (Grade ${snapshot.fleetGrade}) across ${snapshot.auditedDeviceCount} camera profiles, Protocols Hardened=${snapshot.protocolsEnabled}/${snapshot.protocolsTotal}, Camera AI Accuracy=${snapshot.aiAccuracyPct.toFixed(1)}%, False-Positive Rate=${snapshot.falsePositiveRatePct.toFixed(1)}%, Decision Threshold=${snapshot.activeThreshold.toFixed(2)}, Active Flagged Alerts=${snapshot.flaggedEvents}, Evolution Cycle #${snapshot.cycleCount} (${snapshot.feedbackCount} operator feedback labels). Recommend next protocol hardening and alert tuning actions.`;
}
