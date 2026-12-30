import { formatMlContextSummary, type NeonOmegaMlContext } from './neonOmegaMlCore';
import type { AladdinMlSnapshot } from './aladdinMlCore';
import type { PortfolioRiskSnapshot } from './portfolioRiskCore';
import type { LaViewAiSnapshot } from './laviewSecurityAiCore';

export type LinkedApexTabId =
  | 'meta-core-build-one'
  | 'hyper-ml-core'
  | 'gemini-super-intel'
  | 'ml-studio'
  | 'unified-ai'
  | 'hydra-fusion'
  | 'aladdin-ml-core'
  | 'laview';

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
  aladdinMl?: AladdinMlSnapshot | null;
  portfolioRisk?: PortfolioRiskSnapshot | null;
  laviewAi?: LaViewAiSnapshot | null;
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
    {
      id: 'aladdin-ml-core',
      title: 'Aladdin ML & Portfolio Risk',
      role: 'Risk, Portfolio, Bayes & Anomaly (Synthetic)',
      statusLabel: state.aladdinMl
        ? `VaR ${state.aladdinMl.var95.toFixed(1)}%`
        : state.portfolioRisk
        ? `Sharpe ${state.portfolioRisk.sharpeRatio.toFixed(2)}`
        : 'Ready',
      isLive: Boolean(state.aladdinMl || state.portfolioRisk),
      detail:
        state.aladdinMl && state.portfolioRisk
          ? `Posterior ${state.aladdinMl.posteriorThreatPct.toFixed(1)}% (${state.aladdinMl.threatLevel.toUpperCase()}) · Portfolio σ ${state.portfolioRisk.volatilityPct.toFixed(1)}% · Sharpe ${state.portfolioRisk.sharpeRatio.toFixed(2)} · ${state.aladdinMl.flaggedAnomalies}/${state.aladdinMl.totalEntities} anomalies`
          : state.aladdinMl
          ? `Posterior ${state.aladdinMl.posteriorThreatPct.toFixed(1)}% (${state.aladdinMl.threatLevel.toUpperCase()}) · ${state.aladdinMl.flaggedAnomalies}/${state.aladdinMl.totalEntities} anomalies · Logistic ${state.aladdinMl.logisticAccuracy.toFixed(1)}%`
          : state.portfolioRisk
          ? `Portfolio Return ${state.portfolioRisk.expectedReturnPct.toFixed(1)}% · Vol ${state.portfolioRisk.volatilityPct.toFixed(1)}% · Top risk: ${state.portfolioRisk.topRiskAsset}`
          : 'Monte Carlo VaR, BlackRock-style portfolio risk & Sharpe optimizer, Bayesian beliefs, and anomaly attribution',
    },
    {
      id: 'laview',
      title: 'LaView Camera AI',
      role: 'Security Protocol Monitor & Self-Learning Loop',
      statusLabel: state.laviewAi
        ? `${state.laviewAi.fleetScore}/100 (${state.laviewAi.fleetGrade})`
        : 'Ready',
      isLive: Boolean(state.laviewAi),
      detail: state.laviewAi
        ? `${state.laviewAi.protocolsEnabled}/${state.laviewAi.protocolsTotal} protocols · AI Acc ${state.laviewAi.aiAccuracyPct.toFixed(1)}% · Cycle #${state.laviewAi.cycleCount} · ${state.laviewAi.flaggedEvents} alerts`
        : 'Audits saved LaView cameras, enforces 8 security protocols, and adapts alert thresholds from feedback',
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
  if (state.aladdinMl) {
    parts.push(
      `AladdinML=[VaR95:${state.aladdinMl.var95.toFixed(1)}%,Threat:${state.aladdinMl.posteriorThreatPct.toFixed(1)}%,Anom:${state.aladdinMl.flaggedAnomalies}/${state.aladdinMl.totalEntities}]`
    );
  }
  if (state.portfolioRisk) {
    parts.push(
      `PortfolioRisk=[Ret:${state.portfolioRisk.expectedReturnPct.toFixed(1)}%,Vol:${state.portfolioRisk.volatilityPct.toFixed(1)}%,Sharpe:${state.portfolioRisk.sharpeRatio.toFixed(2)}]`
    );
  }
  if (state.laviewAi) {
    parts.push(
      `LaViewAI=[Score:${state.laviewAi.fleetScore}/100(${state.laviewAi.fleetGrade}),Protocols:${state.laviewAi.protocolsEnabled}/${state.laviewAi.protocolsTotal},Acc:${state.laviewAi.aiAccuracyPct.toFixed(1)}%,Cycle:${state.laviewAi.cycleCount}]`
    );
  }
  return parts.join(' | ');
}

export function buildCombinedSynthesisDirective(state: UnifiedNexusState): string {
  const summary = buildUnifiedNexusContextLine(state);
  return `Execute unified ${state.stageLabel} (Cycle ${state.evolutionCycle}) cross-engine synthesis linking Meta Core / Build One, Hyper-ML Core, Gemini Super-Intel, ML Intelligence Core, Unified AI, Aladdin ML & Portfolio Risk (conceptual synthetic model), LaView Camera AI security protocols, and Hydra 4-Head consensus. Live telemetry: ${summary}. Identify highest-impact optimizations, security checks, and next integration action.`;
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
        aladdinMl: state.aladdinMl ?? null,
        portfolioRisk: state.portfolioRisk ?? null,
        laviewAi: state.laviewAi ?? null,
      },
    },
    null,
    2
  );
}
