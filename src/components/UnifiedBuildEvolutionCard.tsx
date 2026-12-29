import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Cpu,
  History,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { loadSavedState, saveState } from '../utils/buildPersistence';
import {
  HYPER_ML_LEDGER_KEY,
  type HyperMlExperimentEntry,
} from '../utils/hyperMlEngineCore';
import {
  NEON_OMEGA_ML_SAMPLES_KEY,
  NEON_OMEGA_ML_SNAPSHOT_KEY,
  normalizeIntentSamples,
  type NeonOmegaMlContext,
} from '../utils/neonOmegaMlCore';
import {
  EVOLUTION_PROFILES,
  UNIFIED_BUILD_LEDGER_KEY,
  buildHydraBriefFromUnifiedBuild,
  getEvolutionProfileSpec,
  runUnifiedIntelligenceBuild,
  type EvolutionProfileId,
  type UnifiedBuildReport,
} from '../utils/unifiedBuildCore';

interface UnifiedBuildEvolutionCardProps {
  metaCoreReadiness?: number | null;
  metaCoreDomains?: number | null;
  metaCoreTotalDomains?: number | null;
  onBuildCompleted: (report: UnifiedBuildReport) => void;
  onSendBriefToConsole: (brief: string) => void;
}

export const UnifiedBuildEvolutionCard: React.FC<UnifiedBuildEvolutionCardProps> = ({
  metaCoreReadiness,
  metaCoreDomains,
  metaCoreTotalDomains,
  onBuildCompleted,
  onSendBriefToConsole,
}) => {
  const [selectedProfile, setSelectedProfile] = useState<EvolutionProfileId>('balanced');
  const [isRunning, setIsRunning] = useState(false);
  const [ledger, setLedger] = useState<UnifiedBuildReport[]>(() =>
    loadSavedState<UnifiedBuildReport[]>(UNIFIED_BUILD_LEDGER_KEY, [])
  );
  const latest = ledger[0] ?? null;

  useEffect(() => {
    saveState(UNIFIED_BUILD_LEDGER_KEY, ledger.slice(0, 12));
  }, [ledger]);

  const executeUnifiedBuild = (profileId: EvolutionProfileId = selectedProfile) => {
    if (isRunning) return;
    setSelectedProfile(profileId);
    setIsRunning(true);

    setTimeout(() => {
      try {
        const intentSamples = normalizeIntentSamples(
          loadSavedState<unknown>(NEON_OMEGA_ML_SAMPLES_KEY, null)
        );
        const buildNumber = (latest?.buildNumber ?? 0) + 1;
        const report = runUnifiedIntelligenceBuild({
          profileId,
          buildNumber,
          previousScore: latest?.compositeScore ?? null,
          metaCoreReadiness: metaCoreReadiness ?? null,
          metaCoreDomains: metaCoreDomains ?? null,
          metaCoreTotalDomains: metaCoreTotalDomains ?? null,
          intentSamples,
        });

        // Persist winning Hyper-ML experiments into the shared Hyper-ML Core ledger
        const prevHyperLedger = loadSavedState<HyperMlExperimentEntry[]>(HYPER_ML_LEDGER_KEY, []);
        const nextHyperLedger = [...report.hyperMlEntries, ...(Array.isArray(prevHyperLedger) ? prevHyperLedger : [])].slice(0, 30);
        saveState(HYPER_ML_LEDGER_KEY, nextHyperLedger);

        // Sync live ML context snapshot across the hub
        const nextMlCtx: NeonOmegaMlContext = report.mlContext;
        saveState(NEON_OMEGA_ML_SNAPSHOT_KEY, nextMlCtx);

        setLedger((prev) => [report, ...prev].slice(0, 12));
        onBuildCompleted(report);
      } finally {
        setIsRunning(false);
      }
    }, 15);
  };

  const recommendedSpec = latest
    ? getEvolutionProfileSpec(latest.recommendedNextProfile)
    : null;

  return (
    <section
      id="unified-intelligence-build"
      data-testid="unified-build-card"
      className="scroll-mt-24 rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950/50 to-slate-950 border border-emerald-500/40 p-6 space-y-5 shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-400" />
            <h3 className="text-base sm:text-lg font-bold text-white">
              Unified Setup, Prediction &amp; Evolution Build
            </h3>
            {latest && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-bold text-emerald-300 tabular-nums">
                BUILD #{latest.buildNumber} · {latest.compositeScore.toFixed(1)}/100
              </span>
            )}
          </div>
          <p className="text-xs text-slate-300 max-w-2xl">
            One unified run sweeps the Deep MLP classifier, runs all 3 Hyper-ML prediction
            tournaments, fits Polynomial Ridge regression, converges K-Means++ anomaly clustering,
            cross-validates Naive Bayes intent routing, and syncs live telemetry into Hydra AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="unified-build-run-btn"
            disabled={isRunning}
            onClick={() => executeUnifiedBuild(selectedProfile)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-cyan-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60 shadow-lg shadow-emerald-600/20"
          >
            {isRunning ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span>{isRunning ? 'Building All Engines…' : 'Run Unified Build & Evolve'}</span>
          </button>

          {latest && (
            <button
              type="button"
              data-testid="unified-build-send-brief-btn"
              onClick={() => onSendBriefToConsole(buildHydraBriefFromUnifiedBuild(latest))}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Brief to Hydra AI</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Evolution Pathways */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {EVOLUTION_PROFILES.map((profile) => {
          const active = selectedProfile === profile.id;
          return (
            <button
              key={profile.id}
              type="button"
              data-testid={`unified-profile-${profile.id}`}
              onClick={() => setSelectedProfile(profile.id)}
              className={`text-left rounded-2xl border p-3.5 space-y-1 transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-950/40 border-emerald-400/60 text-white'
                  : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{profile.label}</span>
                {active && <span className="text-[10px] text-emerald-400">SELECTED</span>}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">{profile.tagline}</p>
            </button>
          );
        })}
      </div>

      {/* Latest Unified Build Report */}
      {!latest ? (
        <div className="rounded-2xl bg-slate-900/60 border border-dashed border-slate-700 p-5 text-center space-y-2">
          <Sparkles className="w-6 h-6 text-emerald-400 mx-auto" />
          <div className="text-xs font-bold text-white">
            Ready to compile your first unified ML, prediction &amp; AI build
          </div>
          <p className="text-[11px] text-slate-400 max-w-lg mx-auto">
            Select an evolution pathway above and click{' '}
            <strong className="text-emerald-300">Run Unified Build &amp; Evolve</strong> to train
            every engine together and update your Hyper-ML ledger automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Score Banner */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-4 rounded-2xl bg-slate-900/80 border border-emerald-500/35 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] text-slate-400 uppercase">
                  Composite Intelligence Score
                </div>
                <div
                  data-testid="unified-build-score"
                  className="text-3xl font-bold text-emerald-400 tabular-nums mt-0.5"
                >
                  {latest.compositeScore.toFixed(1)}
                  <span className="text-sm text-slate-500 font-normal">/100</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {latest.profileLabel} · {latest.runtimeMs}ms
                </div>
              </div>
              <div className="text-right">
                <div className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-cyan-300">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>
                    {latest.deltaFromPrevious === null
                      ? 'Baseline'
                      : latest.deltaFromPrevious >= 0
                      ? `+${latest.deltaFromPrevious.toFixed(1)}`
                      : latest.deltaFromPrevious.toFixed(1)}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {latest.hyperMlEntries.length} ledger runs synced
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex flex-col justify-between gap-2">
              <div className="space-y-1">
                <div className="text-[10px] text-amber-300 uppercase font-bold">
                  Evolution Guidance
                </div>
                <ul className="space-y-1 text-xs text-slate-200">
                  {latest.evolutionIdeas.map((idea, idx) => (
                    <li key={idx} className="leading-snug">
                      • {idea}
                    </li>
                  ))}
                </ul>
              </div>
              {recommendedSpec && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800">
                  <span className="text-[11px] text-slate-400">
                    Suggested next pathway:{' '}
                    <strong className="text-white">{recommendedSpec.label}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => executeUnifiedBuild(recommendedSpec.id)}
                    className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Evolve via {recommendedSpec.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 6 Engine Breakdown Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {latest.engines.map((engine) => (
              <div
                key={engine.id}
                className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{engine.name}</div>
                    <div className="text-[10px] text-slate-400">{engine.family}</div>
                  </div>
                  <span className="text-sm font-bold text-emerald-400 tabular-nums shrink-0">
                    {engine.score.toFixed(1)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-400"
                    style={{ width: `${Math.max(2, Math.min(100, engine.score))}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-1 text-[11px] text-cyan-300 tabular-nums">
                  <span>{engine.primaryMetric}</span>
                  <span className="text-slate-400">{engine.secondaryMetric}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Build History Ledger */}
          {ledger.length > 0 && (
            <div className="rounded-2xl bg-slate-900/50 border border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
                <History className="w-3.5 h-3.5 text-slate-400" />
                <span>Unified Evolution Build Ledger ({ledger.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px]">
                {ledger.slice(0, 6).map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 tabular-nums"
                  >
                    <span className="text-slate-300 truncate">
                      #{entry.buildNumber} · {entry.profileLabel}
                    </span>
                    <span className="font-bold text-emerald-400 shrink-0">
                      {entry.compositeScore.toFixed(1)}
                      {entry.deltaFromPrevious !== null && (
                        <span className="text-[10px] text-cyan-300 ml-1">
                          ({entry.deltaFromPrevious >= 0 ? '+' : ''}
                          {entry.deltaFromPrevious.toFixed(1)})
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
