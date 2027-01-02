import { DEFAULT_LAUNCH_TARGET_NAME, sanitizeLaunchTargetName } from './unifiedServerCore';

export const MASTER_TRIGGER_PHRASE = 'Apex vibe check';
export const MASTER_TRIGGER_VERSION = '1.0.0';
export const MASTER_TRIGGER_ALIASES: readonly string[] = [
  'apex vibe check',
  'apex vibecheck',
  'hey apex vibe check',
  'ok apex vibe check',
];

export type MasterTriggerSource = 'button' | 'typed' | 'voice' | 'api';
export type MasterTriggerStepStatus = 'pass' | 'degraded' | 'skipped';

export interface MasterTriggerStepResult {
  id:
    | 'connectivity-ml'
    | 'phone-ai-combine'
    | 'omega-nexus-evolve'
    | 'vibecheck-lock'
    | 'integrity-check'
    | 'platform-probes';
  label: string;
  status: MasterTriggerStepStatus;
  latencyMs: number;
  detail: string;
}

export interface MasterTriggerExecutionRecord {
  id: string;
  phrase: string;
  source: MasterTriggerSource;
  triggeredAt: string;
  targetName: string;
  overallStatus: 'pass' | 'degraded';
  passedSteps: number;
  totalSteps: number;
  totalLatencyMs: number;
  digestSha256: string;
  digestShort: string;
  summary: string;
  steps: MasterTriggerStepResult[];
}

export interface MasterTriggerSnapshot {
  masterPhrase: string;
  aliases: string[];
  version: string;
  targetName: string;
  totalRuns: number;
  lastRun: MasterTriggerExecutionRecord | null;
  history: MasterTriggerExecutionRecord[];
  status: 'armed' | 'verified' | 'degraded';
}

export function normalizeTriggerPhrase(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .toLowerCase()
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

export function isMasterTriggerMatch(
  rawInput: unknown,
  activePhrase: string = MASTER_TRIGGER_PHRASE
): boolean {
  const normalizedInput = normalizeTriggerPhrase(rawInput);
  if (!normalizedInput) return false;
  const normalizedActive = normalizeTriggerPhrase(activePhrase) || 'apex vibe check';

  const candidates = new Set<string>([
    normalizedActive,
    normalizedActive.replace(/\s+/g, ''),
    `hey ${normalizedActive}`,
    `ok ${normalizedActive}`,
    ...MASTER_TRIGGER_ALIASES.map((a) => normalizeTriggerPhrase(a)),
  ]);

  if (candidates.has(normalizedInput)) return true;
  const compact = normalizedInput.replace(/\s+/g, '');
  return candidates.has(compact);
}

export function sanitizeMasterTriggerSource(raw: unknown): MasterTriggerSource {
  if (raw === 'typed' || raw === 'voice' || raw === 'api') return raw;
  return 'button';
}

export function buildCanonicalTriggerDigestPayload(options: {
  phrase: string;
  source: MasterTriggerSource;
  targetName: string;
  steps: readonly MasterTriggerStepResult[];
  triggeredAt: string;
}) {
  return {
    masterPhrase: options.phrase,
    source: options.source,
    targetName: sanitizeLaunchTargetName(options.targetName || DEFAULT_LAUNCH_TARGET_NAME),
    triggeredAt: options.triggeredAt,
    steps: options.steps.map((s) => ({
      id: s.id,
      status: s.status,
      detail: s.detail,
    })),
  };
}

export function evaluateMasterTriggerSnapshot(options: {
  history: readonly MasterTriggerExecutionRecord[];
  totalRuns?: number;
  targetName?: string;
}): MasterTriggerSnapshot {
  const targetName = sanitizeLaunchTargetName(options.targetName || DEFAULT_LAUNCH_TARGET_NAME);
  const history = [...options.history].slice(-12);
  const lastRun = history.length > 0 ? history[history.length - 1] : null;
  const totalRuns = Math.max(history.length, Math.floor(options.totalRuns ?? history.length));
  const status: MasterTriggerSnapshot['status'] = !lastRun
    ? 'armed'
    : lastRun.overallStatus === 'pass'
    ? 'verified'
    : 'degraded';

  return {
    masterPhrase: MASTER_TRIGGER_PHRASE,
    aliases: [...MASTER_TRIGGER_ALIASES],
    version: MASTER_TRIGGER_VERSION,
    targetName,
    totalRuns,
    lastRun,
    history,
    status,
  };
}

export function buildMasterTriggerContextLine(snapshot: MasterTriggerSnapshot): string {
  if (!snapshot.lastRun) {
    return `MasterTrigger: ARMED phrase="${snapshot.masterPhrase}" runs=0.`;
  }
  return `MasterTrigger: "${snapshot.masterPhrase}" ${snapshot.lastRun.overallStatus.toUpperCase()} (${snapshot.lastRun.passedSteps}/${snapshot.lastRun.totalSteps}) #${snapshot.lastRun.digestShort} runs=${snapshot.totalRuns}.`;
}
