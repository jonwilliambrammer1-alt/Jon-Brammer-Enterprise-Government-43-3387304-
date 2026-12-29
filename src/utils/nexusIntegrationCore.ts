import { formatMlContextSummary, type NeonOmegaMlContext } from './neonOmegaMlCore';

export type LinkedApexTabId =
  | 'meta-core-build-one'
  | 'hyper-ml-core'
  | 'gemini-super-intel'
  | 'ml-studio'
  | 'unified-ai'
  | 'hydra-fusion';

export interface NexusMetaCoreSnapshot {
  boundDomains: number;
  totalDomains: number;
  boundFiles: number;
  boundApiRoutes: number;
  readinessScore: number;
  intelligenceTier: string;
  buildFingerprint?: string;
}

export interface NexusHyperMlSummary {
  experimentCount: number;
  latestWinner: string | null;
  latestDataset: string | null;
  latestMetric: string | null;
}

export interface NexusSuperIntelSummary {
  historyCount: number;
  latestMode: string | null;
}

export interface LinkedModuleCard {
  id: LinkedApexTabId;
  title: string;
  role: string;
  statusLabel: string;
  isLive: boolean;
  detail: string;
}

export interface UnifiedNexusState {
  stageLabel: string;
  evolutionCycle: number;
  metaCore: NexusMetaCoreSnapshot | null;
  hyperMl: NexusHyperMlSummary;
  superIntel: NexusSuperIntelSummary;
  sovereignMl: NeonOmegaMlContext | null;
}

export function summarizeHyperMlLedger(rawLedger: unknown): NexusHyperMlSummary {
  if (!Array.isArray(rawLedger) || rawLedger.length === 0) {
    return {
      experimentCount: 0,
      latestWinner: null,
      latestDataset: null,
      latestMetric: null,
    };
  }

  const valid = rawLedger.filter(
    (entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object')
  );
  if (valid.length === 0) {
    return {
      experimentCount: 0,
      latestWinner: null,
      latestDataset: null,
      latestMetric: null,
    };
  }

  const latest = valid[0];
  const label =
    typeof latest.primaryMetricLabel === 'string' ? latest.primaryMetricLabel : '';
  const display =
    typeof latest.primaryDisplay === 'string' ? latest.primaryDisplay : '';

  return {
    experimentCount: valid.length,
    latestWinner: typeof latest.winnerName === 'string' ? latest.winnerName : null,
    latestDataset: typeof latest.datasetName === 'string' ? latest.datasetName : null,
    latestMetric: label && display ? `${label}: ${display}` : display || null,
  };
}

export function summarizeSuperIntelHistory(rawHistory: unknown): NexusSuperIntelSummary {
  if (!Array.isArray(rawHistory) || rawHistory.length === 0) {
    return { historyCount: 0, latestMode: null };
  }
  const valid = rawHistory.filter(
    (entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object')
  );
  if (valid.length === 0) {
    return { historyCount: 0, latestMode: null };
  }
  const latest = valid[0];
  const latestMode =
    typeof latest.mode === 'string'
      ? latest.mode
      : typeof latest.task === 'string'
      ? latest.task
      : null;

  return {
    historyCount: valid.length,
    latestMode,
  };
}

export function buildLinkedModuleCards(state: UnifiedNexusState): LinkedModuleCard[] {
  const { metaCore, hyperMl, superIntel, sovereignMl } = state;

  return [
    {
      id: 'meta-core-build-one',
      title: 'Meta Core & Build One',
      role: 'Domain & API Spine',
      statusLabel: metaCore ? `${metaCore.readinessScore}/100` : 'Scanning',
      isLive: Boolean(metaCore && metaCore.boundDomains > 0),
      detail: metaCore
        ? `${metaCore.boundDomains}/${metaCore.totalDomains} domains · ${metaCore.boundFiles} files · ${metaCore.boundApiRoutes} routes`
        : 'Waiting for live Meta Core snapshot',
    },
    {
      id: 'hyper-ml-core',
      title: 'Hyper-ML Core',
      role: 'Tabular AutoML Tournament',
      statusLabel: hyperMl.experimentCount > 0 ? `${hyperMl.experimentCount} Runs` : 'Ready',
      isLive: hyperMl.experimentCount > 0,
      detail: hyperMl.latestWinner
        ? `${hyperMl.latestWinner}${hyperMl.latestMetric ? ` · ${hyperMl.latestMetric}` : ''}`
        : 'No saved experiments yet',
    },
    {
      id: 'gemini-super-intel',
      title: 'Gemini Super-Intel',
      role: 'ML + Reasoning Synthesis',
      statusLabel: superIntel.historyCount > 0 ? `${superIntel.historyCount} Saved` : 'Ready',
      isLive: superIntel.historyCount > 0,
      detail: superIntel.latestMode
        ? `Latest run: ${superIntel.latestMode}`
        : 'Open to run Gemini-assisted ML synthesis',
    },
    {
      id: 'ml-studio',
      title: 'ML Intelligence Core',
      role: '5-Engine Visual Studio',
      statusLabel: sovereignMl && sovereignMl.epoch > 0 ? `Ep ${sovereignMl.epoch}` : 'Linked',
      isLive: true,
      detail: 'MLP, clustering, regression, and NLP diagnostics',
    },
    {
      id: 'unified-ai',
      title: 'Unified AI Singularity',
      role: 'Multi-Developer Router',
      statusLabel: 'Linked',
      isLive: true,
      detail: 'Cross-provider model orchestration hub',
    },
    {
      id: 'hydra-fusion',
      title: 'Hydra × Gemini 4',
      role: '4-Head Sealed Engine',
      statusLabel: 'AES-256',
      isLive: true,
      detail: 'Executes parallel multi-head verified directives',
    },
  ];
}

export function buildUnifiedNexusContextLine(state: UnifiedNexusState): string {
  const parts: string[] = [];
  if (state.metaCore) {
    parts.push(
      `BuildOne=${state.metaCore.boundDomains}/${state.metaCore.totalDomains}(${state.metaCore.readinessScore}/100)`
    );
  }
  parts.push(`HyperML=${state.hyperMl.experimentCount}runs`);
  if (state.hyperMl.latestWinner) {
    parts.push(`TopTabular=${state.hyperMl.latestWinner}`);
  }
  parts.push(`SuperIntel=${state.superIntel.historyCount}saved`);
  const mlSummary = formatMlContextSummary(state.sovereignMl);
  if (mlSummary) {
    parts.push(`NexusML=[${mlSummary}]`);
  }
  return parts.join(' | ');
}

export function buildCombinedSynthesisDirective(state: UnifiedNexusState): string {
  const summary = buildUnifiedNexusContextLine(state);
  return `Execute unified ${state.stageLabel} (Cycle ${state.evolutionCycle}) cross-engine synthesis linking Meta Core / Build One, Hyper-ML Core, Gemini Super-Intel, ML Intelligence Core, Unified AI, and Hydra 4-Head consensus. Live telemetry: ${summary}. Identify highest-impact optimizations, security checks, and next integration action.`;
}

export function buildUnifiedNexusManifest(state: UnifiedNexusState): string {
  return JSON.stringify(
    {
      format: 'apex-sovereign-nexus-manifest-v1',
      generatedAt: new Date().toISOString(),
      stageLabel: state.stageLabel,
      evolutionCycle: state.evolutionCycle,
      links: buildLinkedModuleCards(state),
      telemetry: {
        metaCore: state.metaCore,
        hyperMl: state.hyperMl,
        superIntel: state.superIntel,
        sovereignMl: state.sovereignMl,
      },
    },
    null,
    2
  );
}
