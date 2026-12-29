import {
  formatMlContextSummary,
  type NeonOmegaMlContext,
} from './neonOmegaMlCore';

export const NEON_OMEGA_STORAGE_KEY = 'apex_neon_omega_evolution_v1';
export const NEON_OMEGA_LOGS_STORAGE_KEY = 'apex_omniverse_logs_v2';

export type NeonOmegaStageId = 'prime-3.5' | 'prime-4.0' | 'prime-4.5';
export type NeonOmegaExecutionMode = 'parallel-4-head' | 'unified-single';

export interface NeonOmegaStageSpec {
  id: NeonOmegaStageId;
  version: string;
  label: string;
  subtitle: string;
  description: string;
  capabilities: string[];
  defaultMode: NeonOmegaExecutionMode;
}

export const NEON_OMEGA_STAGES: ReadonlyArray<NeonOmegaStageSpec> = [
  {
    id: 'prime-3.5',
    version: '3.5',
    label: 'Prime 3.5 Supreme',
    subtitle: 'Baseline Ultimate AI',
    description:
      'Single-pass Hydra fusion combining 90 technology and safety certifications with AES-256-GCM sealing.',
    capabilities: ['Single-Pass Synthesis', '90 Certs Bound', 'AES-256-GCM Seal'],
    defaultMode: 'unified-single',
  },
  {
    id: 'prime-4.0',
    version: '4.0',
    label: 'Prime 4.0 Ascendant',
    subtitle: 'Evolved · Ultimate Intelligere',
    description:
      '4-head parallel multi-agent consensus fused directly with Meta Core, Engine Build One, and SHA-256 verified seals.',
    capabilities: [
      '4-Head Parallel Consensus',
      'Meta Core & Build One Link',
      'Ultimate Intelligere Tier',
      'Per-Head SHA-256 Verification',
    ],
    defaultMode: 'parallel-4-head',
  },
  {
    id: 'prime-4.5',
    version: '4.5',
    label: 'Prime 4.5 Sovereign Nexus',
    subtitle: 'Next-Level Full Orchestration + ML',
    description:
      'Continuous cross-domain reasoning uniting all 8 live build domains, in-browser Machine Learning (Deep MLP, Naive Bayes intent routing, K-Means++ anomaly clustering), recursive verification gates, and parallel Hydra execution.',
    capabilities: [
      'Full 8-Domain Context',
      'Adaptive ML Engine',
      '4-Head Parallel Consensus',
      'Strict Integrity Verification',
    ],
    defaultMode: 'parallel-4-head',
  },
];

export interface NeonOmegaEvolutionState {
  stageId: NeonOmegaStageId;
  evolutionCycle: number;
  executionMode: NeonOmegaExecutionMode;
  lastEvolvedAtIso: string | null;
}

export function createDefaultNeonOmegaState(): NeonOmegaEvolutionState {
  return {
    stageId: 'prime-4.0',
    evolutionCycle: 2,
    executionMode: 'parallel-4-head',
    lastEvolvedAtIso: null,
  };
}

export function getNeonOmegaStageSpec(stageId: NeonOmegaStageId): NeonOmegaStageSpec {
  return NEON_OMEGA_STAGES.find((s) => s.id === stageId) || NEON_OMEGA_STAGES[1];
}

export function getNextNeonOmegaStageId(stageId: NeonOmegaStageId): NeonOmegaStageId {
  if (stageId === 'prime-3.5') return 'prime-4.0';
  if (stageId === 'prime-4.0') return 'prime-4.5';
  return 'prime-4.5';
}

export function normalizeNeonOmegaState(
  raw: Partial<NeonOmegaEvolutionState> | null | undefined
): NeonOmegaEvolutionState {
  const fallback = createDefaultNeonOmegaState();
  if (!raw || typeof raw !== 'object') return fallback;
  const stageId: NeonOmegaStageId =
    raw.stageId === 'prime-3.5' || raw.stageId === 'prime-4.0' || raw.stageId === 'prime-4.5'
      ? raw.stageId
      : fallback.stageId;
  const evolutionCycle =
    typeof raw.evolutionCycle === 'number' && Number.isFinite(raw.evolutionCycle) && raw.evolutionCycle >= 1
      ? Math.floor(raw.evolutionCycle)
      : fallback.evolutionCycle;
  const executionMode: NeonOmegaExecutionMode =
    raw.executionMode === 'parallel-4-head' || raw.executionMode === 'unified-single'
      ? raw.executionMode
      : getNeonOmegaStageSpec(stageId).defaultMode;
  const lastEvolvedAtIso =
    typeof raw.lastEvolvedAtIso === 'string' && raw.lastEvolvedAtIso.trim().length > 0
      ? raw.lastEvolvedAtIso
      : null;

  return { stageId, evolutionCycle, executionMode, lastEvolvedAtIso };
}

export function advanceNeonOmegaEvolution(
  current: NeonOmegaEvolutionState,
  nowIso: string = new Date().toISOString()
): NeonOmegaEvolutionState {
  const nextStageId = getNextNeonOmegaStageId(current.stageId);
  const nextSpec = getNeonOmegaStageSpec(nextStageId);
  return {
    stageId: nextStageId,
    evolutionCycle: current.evolutionCycle + 1,
    executionMode: nextSpec.defaultMode,
    lastEvolvedAtIso: nowIso,
  };
}

export function buildNeonOmegaHydraPayload(params: {
  command: string;
  state: NeonOmegaEvolutionState;
  metaCoreContext?: {
    boundDomains: number;
    totalDomains: number;
    boundFiles: number;
    boundApiRoutes: number;
    readinessScore: number;
    intelligenceTier: string;
  } | null;
  mlContext?: NeonOmegaMlContext | null;
}): {
  command: string;
  headMode: 'ALL_HEADS' | 'MULTI_HEAD_PARALLEL';
  multiHeadParallel: boolean;
  currentPower: string;
} {
  const stage = getNeonOmegaStageSpec(params.state.stageId);
  const parallel = params.state.executionMode === 'parallel-4-head';
  const ctx = params.metaCoreContext;
  const contextLine = ctx
    ? ` [Meta Core: ${ctx.boundDomains}/${ctx.totalDomains} domains, ${ctx.boundFiles} files, ${ctx.boundApiRoutes} API routes, readiness ${ctx.readinessScore}/100, tier ${ctx.intelligenceTier}]`
    : '';
  const mlSummary = formatMlContextSummary(params.mlContext);
  const mlLine = mlSummary ? ` [Sovereign Nexus ML: ${mlSummary}]` : '';

  return {
    command: `[NEON OMEGA OMNIVERSE ${stage.label.toUpperCase()} · CYCLE ${params.state.evolutionCycle} · ULTIMATE INTELLIGERE]${contextLine}${mlLine}: ${params.command.trim()}`,
    headMode: parallel ? 'MULTI_HEAD_PARALLEL' : 'ALL_HEADS',
    multiHeadParallel: parallel,
    currentPower: `${stage.label} · Cycle ${params.state.evolutionCycle} · 90 Certs + Build One${mlSummary ? ' + ML' : ''}`,
  };
}

export function summarizeNeonOmegaMetrics(params: {
  logs: ReadonlyArray<{
    encryptionSeal?: { verified?: boolean };
    heads?: ReadonlyArray<unknown>;
  }>;
  metaCoreReadiness?: number | null;
  boundDomains?: number | null;
  totalDomains?: number | null;
}): {
  totalDirectives: number;
  verifiedSeals: number;
  parallelRuns: number;
  buildLinked: boolean;
  readinessLabel: string;
} {
  const totalDirectives = params.logs.length;
  const verifiedSeals = params.logs.filter((l) => l.encryptionSeal?.verified === true).length;
  const parallelRuns = params.logs.filter((l) => Array.isArray(l.heads) && l.heads.length >= 2).length;
  const buildLinked =
    typeof params.boundDomains === 'number' &&
    typeof params.totalDomains === 'number' &&
    params.totalDomains > 0;
  const readinessLabel =
    typeof params.metaCoreReadiness === 'number'
      ? `${params.metaCoreReadiness}/100`
      : 'Scanning';

  return {
    totalDirectives,
    verifiedSeals,
    parallelRuns,
    buildLinked,
    readinessLabel,
  };
}
