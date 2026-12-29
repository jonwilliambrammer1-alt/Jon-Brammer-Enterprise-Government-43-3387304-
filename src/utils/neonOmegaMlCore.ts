import {
  DEFAULT_INTENT_SAMPLES,
  type TextTrainingSample,
} from './machineLearningEngine';
import type {
  DeepActivation,
  ExtendedDatasetId,
  KMeansState,
  MlOptimizerId,
} from './mlCoreEngine';

export const NEON_OMEGA_ML_SNAPSHOT_KEY = 'apex_neon_omega_ml_snapshot_v1';
export const NEON_OMEGA_ML_SAMPLES_KEY = 'apex_neon_omega_ml_intent_samples_v1';

export type NeonOmegaMlTabId = 'classifier' | 'routing' | 'clustering';

export type HydraHeadId =
  | 'PYTHON_CS_CORE'
  | 'AES256_CYBER_SHIELD'
  | 'ENTERPRISE_LEGAL'
  | 'MULTIVERSE_ORCHESTRATOR';

export interface HydraRouteRecommendation {
  headId: HydraHeadId;
  headTitle: string;
  rationale: string;
  executionBias: 'parallel-4-head' | 'unified-single';
  accentClass: string;
}

export interface NeonOmegaMlContext {
  enabled: boolean;
  datasetId: ExtendedDatasetId;
  architecture: string;
  activation: DeepActivation;
  optimizer: MlOptimizerId;
  epoch: number;
  valAccuracy: number;
  valLoss: number;
  f1: number;
  auc: number;
  topIntentClass: string | null;
  topIntentConfidence: number | null;
  loocvAccuracy: number | null;
  intentSampleCount: number;
  clusterK: number;
  clusterIteration: number;
  clusterSilhouette: number;
  anomalyCount: number;
  updatedAtIso: string | null;
}

export const SOVEREIGN_NEXUS_EXTRA_SAMPLES: ReadonlyArray<TextTrainingSample> = [
  {
    id: 'sn-1',
    text: 'Audit IRS CP575E EIN 43-3387304 legal compliance governance filings and tax records',
    label: 'governance',
  },
  {
    id: 'sn-2',
    text: 'Review legal studies compliance obligations EIN 43-3387304 governance filings and contracts',
    label: 'governance',
  },
  {
    id: 'sn-3',
    text: 'Verify governance compliance transcript EIN 43-3387304 IRS CP575E legal records',
    label: 'governance',
  },
  {
    id: 'sn-4',
    text: 'Check OSHA HIPAA ICS-100 legal compliance governance filings and credential records',
    label: 'governance',
  },
  {
    id: 'sn-5',
    text: 'Synchronize Prime 4.5 Sovereign Nexus Build One domains across parallel consensus orchestration',
    label: 'orchestration',
  },
  {
    id: 'sn-6',
    text: 'Orchestrate Sovereign Nexus Build One domains Prime 4.5 multi-agent consensus relays',
    label: 'orchestration',
  },
  {
    id: 'sn-7',
    text: 'Coordinate Build One domains Prime 4.5 Sovereign Nexus parallel orchestration protocols',
    label: 'orchestration',
  },
  {
    id: 'sn-8',
    text: 'Evolve Neon Omega Sovereign Nexus cycle orchestrating Build One domains and line 512-568-4013',
    label: 'orchestration',
  },
  {
    id: 'sn-9',
    text: 'Run hyperparameter sweep Adam optimizer ROC AUC loss curve neural network model',
    label: 'machine-learning',
  },
  {
    id: 'sn-10',
    text: 'Train deep neural network classification accuracy validation loss and clustering anomaly model',
    label: 'machine-learning',
  },
  {
    id: 'sn-11',
    text: 'Verify AES-256 encryption keys firewall zero-trust security shield and SHA-256 integrity',
    label: 'security',
  },
  {
    id: 'sn-12',
    text: 'Audit AES-256 security compliance firewall rules encryption keys and intrusion detection',
    label: 'security',
  },
];

export function createDefaultIntentSamples(): TextTrainingSample[] {
  return [...DEFAULT_INTENT_SAMPLES, ...SOVEREIGN_NEXUS_EXTRA_SAMPLES];
}

export function normalizeIntentSamples(raw: unknown): TextTrainingSample[] {
  if (!Array.isArray(raw)) return createDefaultIntentSamples();
  const valid = raw
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Partial<TextTrainingSample>;
      const text = typeof obj.text === 'string' ? obj.text.trim() : '';
      const label = typeof obj.label === 'string' ? obj.label.trim().toLowerCase() : '';
      if (text.length < 3 || label.length < 2) return null;
      return {
        id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `custom-${idx}`,
        text,
        label,
      };
    })
    .filter((item): item is TextTrainingSample => item !== null);
  return valid.length >= 4 ? valid : createDefaultIntentSamples();
}

export function createDefaultMlContext(): NeonOmegaMlContext {
  return {
    enabled: true,
    datasetId: 'moons',
    architecture: '2→8→6→1',
    activation: 'tanh',
    optimizer: 'adam',
    epoch: 0,
    valAccuracy: 0,
    valLoss: 0,
    f1: 0,
    auc: 0.5,
    topIntentClass: null,
    topIntentConfidence: null,
    loocvAccuracy: null,
    intentSampleCount: createDefaultIntentSamples().length,
    clusterK: 4,
    clusterIteration: 0,
    clusterSilhouette: 0,
    anomalyCount: 0,
    updatedAtIso: null,
  };
}

export function normalizeMlContext(raw: Partial<NeonOmegaMlContext> | null | undefined): NeonOmegaMlContext {
  const fallback = createDefaultMlContext();
  if (!raw || typeof raw !== 'object') return fallback;

  const validDatasets: ExtendedDatasetId[] = ['moons', 'circles', 'xor', 'spiral', 'linear'];
  const validActivations: DeepActivation[] = ['tanh', 'relu', 'gelu', 'sigmoid'];
  const validOptimizers: MlOptimizerId[] = ['adam', 'momentum', 'sgd'];

  const safeNum = (val: unknown, def: number, min: number, max: number) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.min(max, Math.max(min, val)) : def;

  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : fallback.enabled,
    datasetId: validDatasets.includes(raw.datasetId as ExtendedDatasetId)
      ? (raw.datasetId as ExtendedDatasetId)
      : fallback.datasetId,
    architecture:
      typeof raw.architecture === 'string' && raw.architecture.trim().length > 0
        ? raw.architecture.trim().slice(0, 24)
        : fallback.architecture,
    activation: validActivations.includes(raw.activation as DeepActivation)
      ? (raw.activation as DeepActivation)
      : fallback.activation,
    optimizer: validOptimizers.includes(raw.optimizer as MlOptimizerId)
      ? (raw.optimizer as MlOptimizerId)
      : fallback.optimizer,
    epoch: Math.floor(safeNum(raw.epoch, 0, 0, 100000)),
    valAccuracy: safeNum(raw.valAccuracy, 0, 0, 1),
    valLoss: safeNum(raw.valLoss, 0, 0, 100),
    f1: safeNum(raw.f1, 0, 0, 1),
    auc: safeNum(raw.auc, 0.5, 0, 1),
    topIntentClass:
      typeof raw.topIntentClass === 'string' && raw.topIntentClass.trim().length > 0
        ? raw.topIntentClass.trim().slice(0, 32)
        : null,
    topIntentConfidence:
      typeof raw.topIntentConfidence === 'number' && Number.isFinite(raw.topIntentConfidence)
        ? Math.min(1, Math.max(0, raw.topIntentConfidence))
        : null,
    loocvAccuracy:
      typeof raw.loocvAccuracy === 'number' && Number.isFinite(raw.loocvAccuracy)
        ? Math.min(1, Math.max(0, raw.loocvAccuracy))
        : null,
    intentSampleCount: Math.floor(safeNum(raw.intentSampleCount, fallback.intentSampleCount, 0, 500)),
    clusterK: Math.floor(safeNum(raw.clusterK, 4, 2, 6)),
    clusterIteration: Math.floor(safeNum(raw.clusterIteration, 0, 0, 1000)),
    clusterSilhouette: safeNum(raw.clusterSilhouette, 0, -1, 1),
    anomalyCount: Math.floor(safeNum(raw.anomalyCount, 0, 0, 500)),
    updatedAtIso:
      typeof raw.updatedAtIso === 'string' && raw.updatedAtIso.trim().length > 0
        ? raw.updatedAtIso
        : null,
  };
}

export function routeIntentToHydraHead(intentLabel: string): HydraRouteRecommendation {
  const normalized = intentLabel.trim().toLowerCase();

  if (normalized === 'security' || normalized.includes('cyber') || normalized.includes('threat')) {
    return {
      headId: 'AES256_CYBER_SHIELD',
      headTitle: 'Head II: AES-256 Cyber Shield',
      rationale: 'Prioritizes encryption posture, zero-trust isolation, SHA-256 verification, and safety fail-safes.',
      executionBias: 'parallel-4-head',
      accentClass: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/40',
    };
  }

  if (
    normalized === 'governance' ||
    normalized.includes('legal') ||
    normalized.includes('ein') ||
    normalized.includes('compliance')
  ) {
    return {
      headId: 'ENTERPRISE_LEGAL',
      headTitle: 'Head III: Enterprise & Legal',
      rationale: 'Grounds response in IRS CP575E (EIN 43-3387304), Legal Studies, and credential auditability.',
      executionBias: 'parallel-4-head',
      accentClass: 'text-amber-300 border-amber-500/40 bg-amber-950/40',
    };
  }

  if (
    normalized === 'machine-learning' ||
    normalized === 'automation' ||
    normalized.includes('python') ||
    normalized.includes('code')
  ) {
    return {
      headId: 'PYTHON_CS_CORE',
      headTitle: 'Head I: Python & CS Core',
      rationale: 'Targets model engineering, Python/TypeScript synthesis, evaluation math, and automated pipelines.',
      executionBias: 'parallel-4-head',
      accentClass: 'text-cyan-300 border-cyan-500/40 bg-cyan-950/40',
    };
  }

  return {
    headId: 'MULTIVERSE_ORCHESTRATOR',
    headTitle: 'Head IV: Sovereign Nexus & Build One',
    rationale: 'Coordinates cross-domain orchestration across all 8 Build One domains and Prime 4.5 consensus.',
    executionBias: 'parallel-4-head',
    accentClass: 'text-indigo-300 border-indigo-500/40 bg-indigo-950/40',
  };
}

export function formatMlContextSummary(ctx: NeonOmegaMlContext | null | undefined): string {
  if (!ctx || !ctx.enabled) return '';
  const parts: string[] = [
    `MLP ${ctx.architecture} ${ctx.activation}/${ctx.optimizer} on ${ctx.datasetId} @ep${ctx.epoch}`,
    `valAcc=${(ctx.valAccuracy * 100).toFixed(1)}%`,
    `AUC=${ctx.auc.toFixed(3)}`,
    `F1=${ctx.f1.toFixed(3)}`,
  ];
  if (ctx.topIntentClass) {
    const conf =
      ctx.topIntentConfidence !== null ? ` ${(ctx.topIntentConfidence * 100).toFixed(0)}%` : '';
    parts.push(`intent=${ctx.topIntentClass}${conf}`);
  }
  if (ctx.clusterIteration > 0 || ctx.anomalyCount > 0) {
    parts.push(
      `kmeans(k=${ctx.clusterK}, sil=${ctx.clusterSilhouette.toFixed(2)}, anomalies=${ctx.anomalyCount})`
    );
  }
  return parts.join(', ');
}

export function summarizeClusterAnomalies(state: KMeansState): Array<{
  index: number;
  x: number;
  y: number;
  cluster: number;
  distance: number;
}> {
  return state.anomalyIndices
    .map((idx) => {
      const pt = state.points[idx];
      const cluster = state.assignments[idx] ?? 0;
      const centroid = state.centroids[cluster];
      if (!pt || !centroid) return null;
      const dx = pt.x - centroid.x;
      const dy = pt.y - centroid.y;
      return {
        index: idx,
        x: pt.x,
        y: pt.y,
        cluster,
        distance: Math.sqrt(dx * dx + dy * dy),
      };
    })
    .filter(
      (item): item is { index: number; x: number; y: number; cluster: number; distance: number } =>
        item !== null
    )
    .sort((a, b) => b.distance - a.distance);
}

export function formatArchitectureLabel(layerSizes: ReadonlyArray<number>): string {
  return layerSizes.join('→');
}
