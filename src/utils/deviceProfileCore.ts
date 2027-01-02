import { DEFAULT_LAUNCH_TARGET_NAME, sanitizeLaunchTargetName } from './unifiedServerCore';

export const DEVICE_PROFILE_VERSION = '1.0.0';
export const DEFAULT_DEVICE_NAME = 'Samsung Galaxy A37 5G';
export const DEFAULT_DEVICE_MODEL = 'SM-A376U';

export type DevicePlatform = 'android' | 'ios' | 'other';
export type DeviceProfileMode = 'configured' | 'linked' | 'standby';

export interface DeviceSubsystemLink {
  id: string;
  label: string;
  endpoint: string;
  purpose: string;
  linked: boolean;
}

export interface DeviceProfileState {
  deviceName: string;
  modelNumber: string;
  platform: DevicePlatform;
  mode: DeviceProfileMode;
  maskedSerial: string;
  serialFingerprint: string;
  maskedImei: string;
  imeiFingerprint: string;
  imeiLuhnValid: boolean | null;
  linkedSubsystems: string[];
  activatedAt: string | null;
  lastUpdatedAt: string | null;
  notes: string;
}

export interface DeviceProfileSnapshot {
  appName: string;
  version: string;
  targetName: string;
  deviceName: string;
  modelNumber: string;
  platform: DevicePlatform;
  mode: DeviceProfileMode;
  maskedSerial: string;
  serialFingerprint: string;
  maskedImei: string;
  imeiFingerprint: string;
  imeiLuhnValid: boolean | null;
  hasIdentifiersStored: boolean;
  subsystems: DeviceSubsystemLink[];
  linkedCount: number;
  totalSubsystems: number;
  activatedAt: string | null;
  lastUpdatedAt: string | null;
  notes: string;
  carrierNotice: string;
}

export const CARRIER_ACTIVATION_NOTICE =
  'Web apps cannot activate a phone on a cellular carrier network, provision SIM/eSIM profiles, or directly access Android hardware via IMEI or serial number. Real activation must be completed with your wireless carrier. Use this panel to keep Samsung Galaxy A37 5G (SM-A376U) configured as your workspace target device, optionally save masked + SHA-256 hashed identifiers privately in the local server vault, and link app subsystems together.';

export const DEVICE_SUBSYSTEM_CATALOG: readonly Omit<DeviceSubsystemLink, 'linked'>[] = [
  {
    id: 'master-trigger',
    label: 'Master Trigger ("Apex vibe check")',
    endpoint: '/api/master-trigger/fire',
    purpose: 'Routes voice and typed trigger runs to the configured device profile.',
  },
  {
    id: 'talkie-radio',
    label: 'Talkie Radio & Standby Gate',
    endpoint: '/api/talkie-radio/wake',
    purpose: 'Shares standby mode and webhook wake endpoint for Android automations.',
  },
  {
    id: 'phone-ai-hub',
    label: 'Phone & AI Apps Hub',
    endpoint: '/api/phone-ai-hub/status',
    purpose: 'Tracks linked Android companion apps and global AI ecosystem tools.',
  },
  {
    id: 'safety-scanner',
    label: 'Public Safety Scanner & Reference',
    endpoint: '/api/safety-scanner/status',
    purpose: 'Syncs saved public-safety bands, stream URL, and field sightings log.',
  },
  {
    id: 'omega-nexus',
    label: 'Omega Prime 4.5 Nexus',
    endpoint: '/api/omega-nexus/status',
    purpose: 'Registers the configured device target inside the unified build ledger.',
  },
  {
    id: 'platform-server',
    label: 'Platform & Unified Server',
    endpoint: '/api/platform/status',
    purpose: 'Publishes PWA install & OpenAPI discovery endpoints for mobile access.',
  },
];

export const DEFAULT_LINKED_SUBSYSTEM_IDS: readonly string[] = DEVICE_SUBSYSTEM_CATALOG.map(
  (item) => item.id
);

export function createInitialDeviceProfileState(): DeviceProfileState {
  return {
    deviceName: DEFAULT_DEVICE_NAME,
    modelNumber: DEFAULT_DEVICE_MODEL,
    platform: 'android',
    mode: 'linked',
    maskedSerial: '',
    serialFingerprint: '',
    maskedImei: '',
    imeiFingerprint: '',
    imeiLuhnValid: null,
    linkedSubsystems: [...DEFAULT_LINKED_SUBSYSTEM_IDS],
    activatedAt: null,
    lastUpdatedAt: null,
    notes: 'Workspace device profile configured for Samsung Galaxy A37 5G (SM-A376U). Identifiers are never hardcoded in source files.',
  };
}

export function sanitizeDeviceText(raw: unknown, maxLen: number = 80): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function normalizeImeiDigits(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\D/g, '').slice(0, 17);
}

export function validateImeiLuhn(raw: unknown): boolean {
  const digits = normalizeImeiDigits(raw);
  if (digits.length !== 15) return false;
  let sum = 0;
  for (let i = 0; i < 15; i += 1) {
    let val = Number(digits[i]);
    if (!Number.isFinite(val)) return false;
    if (i % 2 === 1) {
      val *= 2;
      if (val > 9) val -= 9;
    }
    sum += val;
  }
  return sum % 10 === 0;
}

export function maskImei(raw: unknown): string {
  const digits = normalizeImeiDigits(raw);
  if (digits.length < 4) return '';
  const tail = digits.slice(-4);
  return `••••••-••-••••••-${tail}`;
}

export function sanitizeSerialInput(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase().slice(0, 24);
}

export function maskSerial(raw: unknown): string {
  const cleaned = sanitizeSerialInput(raw);
  if (cleaned.length < 3) return '';
  if (cleaned.length <= 4) return `•••${cleaned.slice(-1)}`;
  const tail = cleaned.slice(-3);
  return `${'•'.repeat(Math.min(8, cleaned.length - 3))}${tail}`;
}

export function sanitizeDeviceSubsystems(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [...DEFAULT_LINKED_SUBSYSTEM_IDS];
  const valid = new Set(DEVICE_SUBSYSTEM_CATALOG.map((s) => s.id));
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && valid.has(item)) {
      seen.add(item);
    }
  }
  return Array.from(seen);
}

export function evaluateDeviceProfileSnapshot(options: {
  state: DeviceProfileState;
  targetName?: string;
}): DeviceProfileSnapshot {
  const targetName = sanitizeLaunchTargetName(options.targetName || DEFAULT_LAUNCH_TARGET_NAME);
  const linkedSet = new Set(sanitizeDeviceSubsystems(options.state.linkedSubsystems));
  const subsystems: DeviceSubsystemLink[] = DEVICE_SUBSYSTEM_CATALOG.map((spec) => ({
    ...spec,
    linked: linkedSet.has(spec.id),
  }));
  const linkedCount = subsystems.filter((s) => s.linked).length;

  return {
    appName: 'Device Profile & Workspace Link',
    version: DEVICE_PROFILE_VERSION,
    targetName,
    deviceName: sanitizeDeviceText(options.state.deviceName, 80) || DEFAULT_DEVICE_NAME,
    modelNumber: sanitizeDeviceText(options.state.modelNumber, 40) || DEFAULT_DEVICE_MODEL,
    platform:
      options.state.platform === 'ios' || options.state.platform === 'other'
        ? options.state.platform
        : 'android',
    mode:
      options.state.mode === 'configured' || options.state.mode === 'standby'
        ? options.state.mode
        : 'linked',
    maskedSerial: sanitizeDeviceText(options.state.maskedSerial, 32),
    serialFingerprint: sanitizeDeviceText(options.state.serialFingerprint, 16),
    maskedImei: sanitizeDeviceText(options.state.maskedImei, 32),
    imeiFingerprint: sanitizeDeviceText(options.state.imeiFingerprint, 16),
    imeiLuhnValid: options.state.imeiLuhnValid,
    hasIdentifiersStored: Boolean(options.state.maskedImei || options.state.maskedSerial),
    subsystems,
    linkedCount,
    totalSubsystems: subsystems.length,
    activatedAt: options.state.activatedAt,
    lastUpdatedAt: options.state.lastUpdatedAt,
    notes: sanitizeDeviceText(options.state.notes, 240),
    carrierNotice: CARRIER_ACTIVATION_NOTICE,
  };
}

export function buildDeviceProfileContextLine(snapshot: DeviceProfileSnapshot): string {
  return `DeviceProfile: "${snapshot.deviceName}" model=${snapshot.modelNumber} mode=${snapshot.mode} linked=${snapshot.linkedCount}/${snapshot.totalSubsystems} idsStored=${snapshot.hasIdentifiersStored ? 'masked-hashed' : 'none'}.`;
}
