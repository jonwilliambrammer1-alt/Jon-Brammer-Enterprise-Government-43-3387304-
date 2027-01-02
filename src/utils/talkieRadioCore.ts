import { MASTER_TRIGGER_PHRASE, isMasterTriggerMatch, normalizeTriggerPhrase } from './masterTriggerCore';
import { DEFAULT_LAUNCH_TARGET_NAME, sanitizeLaunchTargetName } from './unifiedServerCore';

export const TALKIE_RADIO_VERSION = '1.0.0';
export const DEFAULT_STANDBY_PHONE = '512-568-4013';
export const TALKIE_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.wagner.talkie';
export const TALKIE_ZELLO_URL = 'https://zello.com/';

export type TalkieStandbyMode = 'standby' | 'active' | 'call-override';
export type TalkieWakeSource =
  | 'trigger-word'
  | 'phone-call'
  | 'ptt'
  | 'manual'
  | 'webhook'
  | 'system';

export interface TalkieChannelSpec {
  id: 'ch-1' | 'ch-2' | 'ch-3' | 'ch-4';
  code: string;
  name: string;
  freqLabel: string;
  description: string;
}

export const TALKIE_CHANNELS: readonly TalkieChannelSpec[] = [
  {
    id: 'ch-1',
    code: 'CH-01',
    name: 'Primary Dispatch',
    freqLabel: '462.5625 MHz',
    description: 'Main Talkie Radio voice & standby wake bridge.',
  },
  {
    id: 'ch-2',
    code: 'CH-02',
    name: 'Omega Nexus',
    freqLabel: '462.5875 MHz',
    description: 'Cross-project orchestration & ML evolution updates.',
  },
  {
    id: 'ch-3',
    code: 'CH-03',
    name: 'VibeCheck Studio',
    freqLabel: '462.6125 MHz',
    description: 'YouTube Labs VibeCheck cues & publishing alerts.',
  },
  {
    id: 'ch-4',
    code: 'CH-04',
    name: 'Standby Bridge',
    freqLabel: '462.6375 MHz',
    description: 'Low-noise standby channel awaiting trigger or call.',
  },
];

export interface TalkieTransmission {
  id: string;
  channelId: TalkieChannelSpec['id'];
  channelCode: string;
  sender: string;
  source: TalkieWakeSource;
  message: string;
  timestamp: string;
  wokeSystem?: boolean;
}

export interface TalkieRadioState {
  mode: TalkieStandbyMode;
  activeChannelId: TalkieChannelSpec['id'];
  standbyPhone: string;
  standbySince: string | null;
  lastWakeAt: string | null;
  lastWakeSource: TalkieWakeSource | null;
  lastWakeDetail: string;
  wakeCount: number;
  transmissionCount: number;
  transmissions: TalkieTransmission[];
}

export interface TalkieRadioSnapshot {
  appName: string;
  version: string;
  targetName: string;
  masterTriggerPhrase: string;
  mode: TalkieStandbyMode;
  isStandby: boolean;
  activeChannel: TalkieChannelSpec;
  channels: readonly TalkieChannelSpec[];
  standbyPhone: string;
  telHref: string;
  standbySince: string | null;
  lastWakeAt: string | null;
  lastWakeSource: TalkieWakeSource | null;
  lastWakeDetail: string;
  wakeCount: number;
  transmissionCount: number;
  transmissions: TalkieTransmission[];
  playStoreUrl: string;
  webhookPath: string;
}

const VALID_CHANNEL_IDS = new Set<string>(TALKIE_CHANNELS.map((c) => c.id));

export function createInitialTalkieRadioState(nowIso: string = new Date().toISOString()): TalkieRadioState {
  return {
    mode: 'standby',
    activeChannelId: 'ch-1',
    standbyPhone: DEFAULT_STANDBY_PHONE,
    standbySince: nowIso,
    lastWakeAt: null,
    lastWakeSource: null,
    lastWakeDetail: 'Armed on standby — waiting for trigger word or phone call.',
    wakeCount: 0,
    transmissionCount: 0,
    transmissions: [],
  };
}

export function sanitizeChannelId(raw: unknown): TalkieChannelSpec['id'] {
  if (typeof raw === 'string' && VALID_CHANNEL_IDS.has(raw.trim())) {
    return raw.trim() as TalkieChannelSpec['id'];
  }
  return 'ch-1';
}

export function sanitizeStandbyPhone(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_STANDBY_PHONE;
  const cleaned = raw.replace(/[^0-9+\-().\s]/g, '').trim().slice(0, 24);
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return DEFAULT_STANDBY_PHONE;
  return cleaned;
}

export function toTelHref(phone: string): string {
  const safe = sanitizeStandbyPhone(phone);
  const dialable = safe.replace(/[^0-9+]/g, '');
  return `tel:${dialable}`;
}

export function sanitizeRadioMessage(raw: unknown, maxLen: number = 280): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeWakeSource(raw: unknown): TalkieWakeSource {
  if (
    raw === 'trigger-word' ||
    raw === 'phone-call' ||
    raw === 'ptt' ||
    raw === 'manual' ||
    raw === 'webhook'
  ) {
    return raw;
  }
  return 'manual';
}

export function isTalkieWakePhrase(rawInput: unknown): boolean {
  if (isMasterTriggerMatch(rawInput, MASTER_TRIGGER_PHRASE)) return true;
  const norm = normalizeTriggerPhrase(rawInput);
  if (!norm) return false;
  const extras = new Set([
    'apex radio',
    'talkie radio',
    'wake up apex',
    'wake apex',
    'apex wake up',
    'copy that apex',
    'over and out',
  ]);
  return extras.has(norm) || norm.includes('apex vibe check') || norm.includes('apex vibecheck');
}

export function evaluateTalkieRadioSnapshot(options: {
  state: TalkieRadioState;
  targetName?: string;
}): TalkieRadioSnapshot {
  const targetName = sanitizeLaunchTargetName(options.targetName || DEFAULT_LAUNCH_TARGET_NAME);
  const activeChannel =
    TALKIE_CHANNELS.find((c) => c.id === options.state.activeChannelId) ?? TALKIE_CHANNELS[0];
  const standbyPhone = sanitizeStandbyPhone(options.state.standbyPhone);

  return {
    appName: 'Talkie Radio Standby Bridge',
    version: TALKIE_RADIO_VERSION,
    targetName,
    masterTriggerPhrase: MASTER_TRIGGER_PHRASE,
    mode: options.state.mode,
    isStandby: options.state.mode === 'standby',
    activeChannel,
    channels: TALKIE_CHANNELS,
    standbyPhone,
    telHref: toTelHref(standbyPhone),
    standbySince: options.state.standbySince,
    lastWakeAt: options.state.lastWakeAt,
    lastWakeSource: options.state.lastWakeSource,
    lastWakeDetail: options.state.lastWakeDetail,
    wakeCount: options.state.wakeCount,
    transmissionCount: options.state.transmissionCount,
    transmissions: [...options.state.transmissions].slice(-40),
    playStoreUrl: TALKIE_PLAY_STORE_URL,
    webhookPath: '/api/talkie-radio/wake',
  };
}

export function buildTalkieRadioContextLine(snapshot: TalkieRadioSnapshot): string {
  const stateLabel =
    snapshot.mode === 'standby'
      ? 'STANDBY(armed)'
      : snapshot.mode === 'call-override'
      ? 'CALL_OVERRIDE'
      : 'ACTIVE';
  return `TalkieRadio: ${stateLabel} ch=${snapshot.activeChannel.code} line=${snapshot.standbyPhone} wakes=${snapshot.wakeCount} msgs=${snapshot.transmissionCount}.`;
}
