import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Boxes,
  CheckCircle2,
  Flame,
  Globe,
  Layers,
  Lock,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { EIN_DATA } from '../data/userDocuments';
import { loadSavedState, saveState } from '../utils/buildPersistence';
import {
  META_CORE_UPDATED_EVENT,
  type MetaCoreSnapshot,
} from '../utils/metaCoreEngineCore';
import {
  NEON_OMEGA_LOGS_STORAGE_KEY,
  NEON_OMEGA_STAGES,
  NEON_OMEGA_STORAGE_KEY,
  advanceNeonOmegaEvolution,
  buildNeonOmegaHydraPayload,
  getNeonOmegaStageSpec,
  normalizeNeonOmegaState,
  summarizeNeonOmegaMetrics,
  type NeonOmegaEvolutionState,
  type NeonOmegaStageId,
} from '../utils/neonOmegaEvolutionCore';
import {
  NEON_OMEGA_ML_SNAPSHOT_KEY,
  normalizeMlContext,
  type NeonOmegaMlContext,
} from '../utils/neonOmegaMlCore';
import { HYPER_ML_LEDGER_KEY } from '../utils/hyperMlEngineCore';
import { SUPER_INTEL_HISTORY_STORAGE_KEY } from '../utils/geminiSuperIntelCore';
import {
  ALADDIN_ML_STORAGE_KEY,
  normalizeAladdinSnapshot,
  type AladdinMlSnapshot,
} from '../utils/aladdinMlCore';
import {
  PORTFOLIO_RISK_STORAGE_KEY,
  normalizePortfolioRiskSnapshot,
  type PortfolioRiskSnapshot,
} from '../utils/portfolioRiskCore';
import {
  LAVIEW_AI_SNAPSHOT_KEY,
  normalizeLaViewAiSnapshot,
  type LaViewAiSnapshot,
} from '../utils/laviewSecurityAiCore';
import {
  summarizeHyperMlLedger,
  summarizeSuperIntelHistory,
  type LinkedApexTabId,
  type NexusHyperMlSummary,
  type NexusSuperIntelSummary,
} from '../utils/nexusIntegrationCore';
import { NeonOmegaMlPanel } from './NeonOmegaMlPanel';
import { NexusIntegrationBridge } from './NexusIntegrationBridge';
import { UnifiedBuildEvolutionCard } from './UnifiedBuildEvolutionCard';

interface HeadSeal {
  id: string;
  title: string;
  reply: string;
  model: string;
  sha256?: string;
  verified?: boolean;
}

interface OmniverseLog {
  id: string;
  phase: string;
  detail: string;
  timestamp: string;
  powerLevel: string;
  executionMode?: 'parallel-4-head' | 'unified-single';
  heads?: HeadSeal[];
  encryptionSeal?: {
    algorithm: string;
    sha256: string;
    iv: string;
    authTag: string;
    verified?: boolean;
  };
}

async function verifyDigest(text: string, expectedHex: string): Promise<boolean> {
  if (!window.crypto?.subtle) return false;
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const hex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return hex === expectedHex;
}

const DEFAULT_LOGS: OmniverseLog[] = [
  {
    id: 'log-prime-4',
    phase: 'EVOLVED: NEON OMEGA OMNIVERSE PRIME 3.5 → PRIME 4.0 ASCENDANT',
    detail:
      'Upgraded from single-pass Prime 3.5 Supreme to Prime 4.0 Ascendant featuring 4-head parallel Hydra consensus, live Meta Core / Engine Build One domain binding, Ultimate Intelligere synthesis, and per-head SHA-256 seal verification.',
    timestamp: new Date().toLocaleTimeString(),
    powerLevel: 'Prime 4.0 · Ultimate Intelligere',
    executionMode: 'parallel-4-head',
  },
  {
    id: 'log-1',
    phase: 'NEON OMEGA PRIME 3.5 SUPREME + TECHNOLOGY CERTIFICATIONS FUSION',
    detail:
      'Combined Neon Omega Omniverse Prime 3.5 Supreme Ultimate AI with all technology, Python coding, Computer Science Principles, AI, Communications Strategy, Virtual Teams, ICS-100, and NewTek certifications under EIN 43-3387304 / 43-3387403 and secure line 512-568-4013.',
    timestamp: new Date(Date.now() - 2000).toLocaleTimeString(),
    powerLevel: '90 / 90 Certs Bound',
  },
];

export interface NeonOmegaOmniversePrimeSupremeHubProps {
  onNavigateTab?: (tabId: LinkedApexTabId) => void;
}

export const NeonOmegaOmniversePrimeSupremeHub: React.FC<NeonOmegaOmniversePrimeSupremeHubProps> = ({
  onNavigateTab,
}) => {
  const [evolutionState, setEvolutionState] = useState<NeonOmegaEvolutionState>(() =>
    normalizeNeonOmegaState(loadSavedState<Partial<NeonOmegaEvolutionState> | null>(NEON_OMEGA_STORAGE_KEY, null))
  );
  const [metaCoreContext, setMetaCoreContext] = useState<{
    boundDomains: number;
    totalDomains: number;
    boundFiles: number;
    boundApiRoutes: number;
    readinessScore: number;
    intelligenceTier: string;
    buildFingerprint: string;
  } | null>(null);

  const [activeCommand, setActiveCommand] = useState('');
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isVerifyingSeals, setIsVerifyingSeals] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [logs, setLogs] = useState<OmniverseLog[]>(() =>
    loadSavedState<OmniverseLog[]>(NEON_OMEGA_LOGS_STORAGE_KEY, DEFAULT_LOGS)
  );
  const [mlContext, setMlContext] = useState<NeonOmegaMlContext>(() =>
    normalizeMlContext(
      loadSavedState<Partial<NeonOmegaMlContext> | null>(NEON_OMEGA_ML_SNAPSHOT_KEY, null)
    )
  );
  const [hyperMlSummary, setHyperMlSummary] = useState<NexusHyperMlSummary>(() =>
    summarizeHyperMlLedger(loadSavedState<unknown>(HYPER_ML_LEDGER_KEY, []))
  );
  const [superIntelSummary, setSuperIntelSummary] = useState<NexusSuperIntelSummary>(() =>
    summarizeSuperIntelHistory(loadSavedState<unknown>(SUPER_INTEL_HISTORY_STORAGE_KEY, []))
  );
  const [aladdinSnapshot, setAladdinSnapshot] = useState<AladdinMlSnapshot | null>(() =>
    normalizeAladdinSnapshot(loadSavedState<unknown>(ALADDIN_ML_STORAGE_KEY, null))
  );
  const [portfolioRiskSnapshot, setPortfolioRiskSnapshot] = useState<PortfolioRiskSnapshot | null>(() =>
    normalizePortfolioRiskSnapshot(loadSavedState<unknown>(PORTFOLIO_RISK_STORAGE_KEY, null))
  );
  const [laviewAiSnapshot, setLaviewAiSnapshot] = useState<LaViewAiSnapshot | null>(() =>
    normalizeLaViewAiSnapshot(loadSavedState<unknown>(LAVIEW_AI_SNAPSHOT_KEY, null))
  );

  const logsEndRef = useRef<HTMLDivElement>(null);
  const commandInputRef = useRef<HTMLInputElement>(null);

  const refreshLinkedModules = () => {
    setHyperMlSummary(summarizeHyperMlLedger(loadSavedState<unknown>(HYPER_ML_LEDGER_KEY, [])));
    setSuperIntelSummary(
      summarizeSuperIntelHistory(loadSavedState<unknown>(SUPER_INTEL_HISTORY_STORAGE_KEY, []))
    );
    setAladdinSnapshot(
      normalizeAladdinSnapshot(loadSavedState<unknown>(ALADDIN_ML_STORAGE_KEY, null))
    );
    setPortfolioRiskSnapshot(
      normalizePortfolioRiskSnapshot(loadSavedState<unknown>(PORTFOLIO_RISK_STORAGE_KEY, null))
    );
    setLaviewAiSnapshot(
      normalizeLaViewAiSnapshot(loadSavedState<unknown>(LAVIEW_AI_SNAPSHOT_KEY, null))
    );
    fetch('/api/meta-core/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const snap = data as MetaCoreSnapshot | null;
        if (!snap?.summary || !snap?.config) return;
        setMetaCoreContext({
          boundDomains: snap.summary.boundDomainsCount,
          totalDomains: snap.summary.totalDomainsCount,
          boundFiles: snap.summary.boundFilesCount,
          boundApiRoutes: snap.summary.boundApiRoutesCount,
          readinessScore: snap.summary.readinessScore,
          intelligenceTier: snap.config.intelligenceTier,
          buildFingerprint: snap.summary.buildFingerprint,
        });
      })
      .catch(() => undefined);
    setStatusBanner('Synchronized live status across all linked AI & ML hubs.');
    setTimeout(() => setStatusBanner(null), 3000);
  };

  const currentStage = getNeonOmegaStageSpec(evolutionState.stageId);

  useEffect(() => {
    saveState(NEON_OMEGA_STORAGE_KEY, evolutionState);
  }, [evolutionState]);

  useEffect(() => {
    saveState(NEON_OMEGA_LOGS_STORAGE_KEY, logs);
  }, [logs]);

  useEffect(() => {
    let cancelled = false;
    const applySnapshot = (snap: MetaCoreSnapshot | null | undefined) => {
      if (!snap?.summary || !snap?.config) return;
      setMetaCoreContext({
        boundDomains: snap.summary.boundDomainsCount,
        totalDomains: snap.summary.totalDomainsCount,
        boundFiles: snap.summary.boundFilesCount,
        boundApiRoutes: snap.summary.boundApiRoutesCount,
        readinessScore: snap.summary.readinessScore,
        intelligenceTier: snap.config.intelligenceTier,
        buildFingerprint: snap.summary.buildFingerprint,
      });
    };
    fetch('/api/meta-core/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) applySnapshot(data as MetaCoreSnapshot | null);
      })
      .catch(() => undefined);

    const handleUpdate = (evt: Event) => {
      applySnapshot((evt as CustomEvent<MetaCoreSnapshot | undefined>).detail);
    };
    window.addEventListener(META_CORE_UPDATED_EVENT, handleUpdate);
    return () => {
      cancelled = true;
      window.removeEventListener(META_CORE_UPDATED_EVENT, handleUpdate);
    };
  }, []);

  const metrics = useMemo(
    () =>
      summarizeNeonOmegaMetrics({
        logs,
        metaCoreReadiness: metaCoreContext?.readinessScore ?? null,
        boundDomains: metaCoreContext?.boundDomains ?? null,
        totalDomains: metaCoreContext?.totalDomains ?? null,
      }),
    [logs, metaCoreContext]
  );

  const handleSelectStage = (stageId: NeonOmegaStageId) => {
    const spec = getNeonOmegaStageSpec(stageId);
    setEvolutionState((prev) => ({
      ...prev,
      stageId,
      executionMode: spec.defaultMode,
      lastEvolvedAtIso: new Date().toISOString(),
    }));
    setStatusBanner(`Switched active tier to ${spec.label} (${spec.defaultMode === 'parallel-4-head' ? '4-Head Parallel' : 'Unified Single Pass'}).`);
    setTimeout(() => setStatusBanner(null), 3500);
  };

  const handleEvolveNext = () => {
    const next = advanceNeonOmegaEvolution(evolutionState);
    const nextSpec = getNeonOmegaStageSpec(next.stageId);
    setEvolutionState(next);
    setLogs((prev) => [
      {
        id: 'log-evolve-' + Date.now(),
        phase: `EVOLUTION CYCLE ${next.evolutionCycle}: ${nextSpec.label.toUpperCase()}`,
        detail: `Promoted Neon Omega Omniverse to ${nextSpec.label} (${nextSpec.subtitle}). Execution mode: ${next.executionMode === 'parallel-4-head' ? '4-Head Parallel Consensus' : 'Unified Single Pass'}.${metaCoreContext ? ` Bound to ${metaCoreContext.boundDomains}/${metaCoreContext.totalDomains} live build domains (${metaCoreContext.boundFiles} files, ${metaCoreContext.boundApiRoutes} API routes, fp:${metaCoreContext.buildFingerprint.slice(0, 12)}).` : ''}`,
        timestamp: new Date().toLocaleTimeString(),
        powerLevel: `${nextSpec.label} · Cycle ${next.evolutionCycle}`,
        executionMode: next.executionMode,
      },
      ...prev,
    ]);
    setStatusBanner(`Evolved to ${nextSpec.label} (Cycle ${next.evolutionCycle}).`);
    setTimeout(() => setStatusBanner(null), 3500);
  };

  const handleExecuteOmniverseCommand = async (cmdText?: string) => {
    const text = (cmdText ?? activeCommand).trim();
    if (!text || isSynthesizing) return;

    setIsSynthesizing(true);
    setErrorMsg(null);
    if (!cmdText) setActiveCommand('');

    const payload = buildNeonOmegaHydraPayload({
      command: text,
      state: evolutionState,
      metaCoreContext,
      mlContext,
    });

    try {
      const res = await fetch('/api/hydra-fusion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to execute Neon Omega Omniverse directive.');
      }

      let verified = false;
      if (data.encryption?.sha256 && data.reply) {
        verified = await verifyDigest(data.reply, data.encryption.sha256);
      }

      let heads: HeadSeal[] | undefined;
      if (Array.isArray(data.heads)) {
        heads = await Promise.all(
          data.heads.map(async (h: Record<string, unknown>) => {
            const reply = String(h.reply || '');
            const enc = (h.encryption || {}) as { sha256?: string };
            const headVerified = enc.sha256 ? await verifyDigest(reply, enc.sha256) : false;
            return {
              id: String(h.id || ''),
              title: String(h.title || 'Hydra Head'),
              reply,
              model: String(h.model || data.model || 'gemini'),
              sha256: enc.sha256,
              verified: headVerified,
            };
          })
        );
      }

      const newLog: OmniverseLog = {
        id: 'log-' + Date.now(),
        phase: `${currentStage.label.toUpperCase()} · ${payload.multiHeadParallel ? '4-HEAD PARALLEL' : 'UNIFIED'}: ${text.toUpperCase().slice(0, 38)}`,
        detail: data.reply,
        timestamp: new Date().toLocaleTimeString(),
        powerLevel: `${data.model || 'gemini-4-hydrogen'} · Cycle ${evolutionState.evolutionCycle}`,
        executionMode: evolutionState.executionMode,
        heads,
        encryptionSeal: data.encryption
          ? {
              algorithm: data.encryption.algorithm,
              sha256: data.encryption.sha256,
              iv: data.encryption.iv,
              authTag: data.encryption.authTag,
              verified,
            }
          : undefined,
      };

      setLogs((prev) => [newLog, ...prev]);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Neon Omega Omniverse execution failed.');
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleVerifyAllSeals = async () => {
    if (isVerifyingSeals) return;
    setIsVerifyingSeals(true);
    try {
      const updated = await Promise.all(
        logs.map(async (log) => {
          if (!log.encryptionSeal?.sha256) return log;
          const verified = await verifyDigest(log.detail, log.encryptionSeal.sha256);
          const updatedHeads = log.heads
            ? await Promise.all(
                log.heads.map(async (h) => ({
                  ...h,
                  verified: h.sha256 ? await verifyDigest(h.reply, h.sha256) : h.verified,
                }))
              )
            : undefined;
          return {
            ...log,
            heads: updatedHeads,
            encryptionSeal: { ...log.encryptionSeal, verified },
          };
        })
      );
      setLogs(updated);
      const count = updated.filter((l) => l.encryptionSeal?.verified).length;
      setStatusBanner(`SHA-256 verification completed: ${count} sealed directive(s) verified intact.`);
      setTimeout(() => setStatusBanner(null), 3500);
    } finally {
      setIsVerifyingSeals(false);
    }
  };

  return (
    <div id="neon-omega-prime-4-hub" className="space-y-6 font-mono">
      {/* Evolved Prime 4.0 Banner */}
      <section className="bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 text-white p-6 sm:p-10 rounded-3xl border border-amber-400/50 shadow-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-20 pointer-events-none hidden lg:flex items-center justify-center">
          <Sparkles className="w-72 h-72 text-amber-300" />
        </div>
        <div className="relative z-10 max-w-4xl space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/40">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              NEON OMEGA OMNIVERSE {currentStage.label.toUpperCase()}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
              <Boxes className="w-3.5 h-3.5" />
              {metaCoreContext
                ? `BUILD ONE: ${metaCoreContext.boundDomains}/${metaCoreContext.totalDomains} DOMAINS · ${metaCoreContext.readinessScore}/100`
                : 'SYNCING BUILD ONE…'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
              <Lock className="w-3.5 h-3.5" />
              90 CERTS &amp; AES-256-GCM
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-500/20 text-indigo-200 border border-indigo-400/40 tabular-nums">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              {mlContext.enabled
                ? mlContext.epoch > 0
                  ? `ML LIVE: ${(mlContext.valAccuracy * 100).toFixed(1)}% · EP ${mlContext.epoch}`
                  : 'ML ENGINE READY'
                : 'ML DETACHED'}
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-3xl sm:text-5xl font-serif font-bold tracking-tight bg-gradient-to-r from-white via-amber-200 to-cyan-300 bg-clip-text text-transparent leading-tight">
                Neon Omega Omniverse {currentStage.label}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                Evolved from Prime 3.5 Supreme into <strong>{currentStage.label}</strong> under{' '}
                <strong>Ultimate Intelligere</strong>: 4-head parallel Hydra consensus fused with
                Meta Core &amp; Engine Build One, 90 certifications, EIN{' '}
                <strong>{EIN_DATA.ein}</strong>, and fortress line <strong>512-568-4013</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="neon-omega-evolve-btn"
                onClick={handleEvolveNext}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {evolutionState.stageId === 'prime-4.5'
                    ? `Ascend Cycle ${evolutionState.evolutionCycle + 1}`
                    : 'Evolve Next Level'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleVerifyAllSeals}
                disabled={isVerifyingSeals}
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-emerald-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Verify Seals</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Active Evolution</div>
              <div className="text-sm sm:text-base font-bold text-amber-300 mt-0.5 tabular-nums whitespace-nowrap">
                v{currentStage.version} · Cycle {evolutionState.evolutionCycle}
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Build One Readiness</div>
              <div className="text-base font-bold text-cyan-300 mt-0.5 tabular-nums">
                {metrics.readinessLabel}
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">Directives / Parallel</div>
              <div className="text-base font-bold text-emerald-400 mt-0.5 tabular-nums">
                {metrics.totalDirectives} / {metrics.parallelRuns}
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
              <div className="text-[10px] text-slate-400 uppercase">SHA-256 Verified</div>
              <div className="text-base font-bold text-indigo-300 mt-0.5 tabular-nums">
                {metrics.verifiedSeals} Sealed
              </div>
            </div>
          </div>
        </div>
      </section>

      {statusBanner && (
        <div className="rounded-xl px-4 py-2.5 bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {/* Evolution Ladder: Prime 3.5 -> Prime 4.0 -> Prime 4.5 */}
      <section
        data-testid="neon-omega-evolution-ladder"
        className="rounded-3xl bg-slate-950 border border-slate-800 p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-white">
            <Layers className="w-4 h-4 text-amber-400" />
            <span>Prime 3.5 Supreme</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-cyan-300">Prime 4.0 Ascendant</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-amber-300">Prime 4.5 Sovereign Nexus</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              data-testid="neon-omega-mode-parallel"
              onClick={() =>
                setEvolutionState((prev) => ({ ...prev, executionMode: 'parallel-4-head' }))
              }
              className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                evolutionState.executionMode === 'parallel-4-head'
                  ? 'bg-cyan-600 border-cyan-400/60 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              4-Head Parallel
            </button>
            <button
              type="button"
              data-testid="neon-omega-mode-single"
              onClick={() =>
                setEvolutionState((prev) => ({ ...prev, executionMode: 'unified-single' }))
              }
              className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                evolutionState.executionMode === 'unified-single'
                  ? 'bg-indigo-600 border-indigo-400/60 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              Single Pass
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {NEON_OMEGA_STAGES.map((stage) => {
            const isActive = evolutionState.stageId === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                data-testid={`neon-omega-stage-${stage.id}`}
                onClick={() => handleSelectStage(stage.id)}
                className={`text-left rounded-2xl border p-4 space-y-2 transition-colors cursor-pointer ${
                  isActive
                    ? stage.id === 'prime-4.5'
                      ? 'bg-amber-950/30 border-amber-400/60'
                      : stage.id === 'prime-4.0'
                      ? 'bg-cyan-950/30 border-cyan-400/60'
                      : 'bg-indigo-950/30 border-indigo-400/60'
                    : 'bg-slate-900/60 border-slate-800 hover:bg-slate-900 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">{stage.label}</span>
                  <span className={isActive ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                    {isActive ? 'ACTIVE' : `v${stage.version}`}
                  </span>
                </div>
                <div className="text-[11px] text-amber-300">{stage.subtitle}</div>
                <p className="text-[11px] text-slate-400 leading-snug">{stage.description}</p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {stage.capabilities.map((cap) => (
                    <span
                      key={cap}
                      className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] text-slate-300"
                    >
                      {cap}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Unified Setup, Prediction & Evolution Build */}
      <UnifiedBuildEvolutionCard
        metaCoreReadiness={metaCoreContext?.readinessScore ?? null}
        metaCoreDomains={metaCoreContext?.boundDomains ?? null}
        metaCoreTotalDomains={metaCoreContext?.totalDomains ?? null}
        onBuildCompleted={(report) => {
          setHyperMlSummary(summarizeHyperMlLedger(loadSavedState<unknown>(HYPER_ML_LEDGER_KEY, [])));
          setMlContext(report.mlContext);
          setEvolutionState((prev) => ({
            ...prev,
            stageId: 'prime-4.5',
            evolutionCycle: Math.max(prev.evolutionCycle, report.buildNumber + 2),
            executionMode: 'parallel-4-head',
            lastEvolvedAtIso: report.createdAtIso,
          }));
          setLogs((prev) => [
            {
              id: `log-ub-${report.id}`,
              phase: `UNIFIED BUILD #${report.buildNumber} · ${report.profileLabel.toUpperCase()}`,
              detail: `Combined 6 engines in ${report.runtimeMs}ms → Composite Score ${report.compositeScore.toFixed(1)}/100. Synced ${report.hyperMlEntries.length} tabular tournament runs to Hyper-ML Core and refreshed Sovereign Nexus ML telemetry.`,
              timestamp: new Date().toLocaleTimeString(),
              powerLevel: `Score ${report.compositeScore.toFixed(1)}/100`,
              executionMode: 'parallel-4-head',
            },
            ...prev,
          ]);
          setStatusBanner(
            `Unified Build #${report.buildNumber} (${report.profileLabel}) completed: ${report.compositeScore.toFixed(1)}/100 · all engines synced.`
          );
          setTimeout(() => setStatusBanner(null), 4000);
        }}
        onSendBriefToConsole={(brief) => {
          setActiveCommand(brief);
          setStatusBanner('Unified build brief loaded into the Hydra 4-Head console.');
          commandInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => commandInputRef.current?.focus(), 200);
          setTimeout(() => setStatusBanner(null), 3500);
        }}
      />

      {/* Unified AI & ML Integration Bridge */}
      <NexusIntegrationBridge
        state={{
          stageLabel: currentStage.label,
          evolutionCycle: evolutionState.evolutionCycle,
          metaCore: metaCoreContext,
          hyperMl: hyperMlSummary,
          superIntel: superIntelSummary,
          sovereignMl: mlContext,
          aladdinMl: aladdinSnapshot,
          portfolioRisk: portfolioRiskSnapshot,
          laviewAi: laviewAiSnapshot,
        }}
        onNavigateTab={onNavigateTab}
        onRefreshLinks={refreshLinkedModules}
        onRouteCombinedDirective={(directive) => {
          setActiveCommand(directive);
          setStatusBanner('Combined cross-engine audit directive loaded into the live console.');
          commandInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => commandInputRef.current?.focus(), 200);
          setTimeout(() => setStatusBanner(null), 3500);
        }}
      />

      {/* Sovereign Nexus Machine Learning Engine */}
      <NeonOmegaMlPanel
        stageId={evolutionState.stageId}
        stageLabel={currentStage.label}
        onMlContextChange={setMlContext}
        onRouteDirective={(directive) => {
          setActiveCommand(directive);
          setStatusBanner('Directive routed from Sovereign Nexus ML Intent Classifier to live console.');
          commandInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => commandInputRef.current?.focus(), 200);
          setTimeout(() => setStatusBanner(null), 3500);
        }}
      />

      {/* Live Terminal & Multi-Head Output */}
      <section className="bg-slate-950 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-2xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-sm sm:text-base">
              Neon Omega Omniverse {currentStage.label} // Live Console
            </span>
          </div>
          <span className="text-xs text-cyan-300">
            Mode: {evolutionState.executionMode === 'parallel-4-head' ? '4-Head Parallel Consensus' : 'Unified Single Pass'}
          </span>
        </div>

        {/* Quick Triggers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() =>
              handleExecuteOmniverseCommand(
                'Execute 4-head parallel architecture, security, legal, and Engine Build One synthesis.'
              )
            }
            disabled={isSynthesizing}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-cyan-500/30 text-xs text-cyan-200 text-left flex items-center justify-between gap-2 disabled:opacity-50 cursor-pointer"
          >
            <span>4-Head Parallel Audit</span>
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() =>
              handleExecuteOmniverseCommand(
                'Synthesize all 90 technology certifications, Python coding, CS Principles, and AI knowledge into Prime 4.0 Ascendant.'
              )
            }
            disabled={isSynthesizing}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-amber-500/30 text-xs text-amber-200 text-left flex items-center justify-between gap-2 disabled:opacity-50 cursor-pointer"
          >
            <span>Synthesize 90 Certs</span>
            <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() =>
              handleExecuteOmniverseCommand(
                'Enforce communications strategy, NewTek broadcast protocols, Virtual Teams, and ICS-100 emergency readiness.'
              )
            }
            disabled={isSynthesizing}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-500/30 text-xs text-purple-200 text-left flex items-center justify-between gap-2 disabled:opacity-50 cursor-pointer"
          >
            <span>Enforce Comms &amp; ICS</span>
            <Shield className="w-3.5 h-3.5 text-purple-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() =>
              handleExecuteOmniverseCommand(
                'Verify binding between Neon Omega Omniverse Prime 4.0, Meta Core / Engine Build One, EIN 43-3387304, and line 512-568-4013.'
              )
            }
            disabled={isSynthesizing}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-emerald-500/30 text-xs text-emerald-200 text-left flex items-center justify-between gap-2 disabled:opacity-50 cursor-pointer"
          >
            <span>Bind Build One &amp; EIN</span>
            <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Log Stream */}
        <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-1 text-xs">
          {isSynthesizing && (
            <div className="flex items-center gap-2 text-amber-300 py-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>
                Executing {currentStage.label} (
                {evolutionState.executionMode === 'parallel-4-head'
                  ? '4 Hydra heads in parallel'
                  : 'unified pass'}
                ) with AES-256-GCM sealing…
              </span>
            </div>
          )}
          {logs.map((log) => (
            <div key={log.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
              <div className="flex flex-wrap justify-between gap-2 text-[10px]">
                <span className="text-amber-300 font-bold uppercase">{log.phase}</span>
                <div className="flex flex-wrap items-center gap-2">
                  {log.encryptionSeal && (
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>
                        {log.encryptionSeal.verified
                          ? 'AES-256-GCM + SHA-256 VERIFIED'
                          : log.encryptionSeal.algorithm}
                      </span>
                    </span>
                  )}
                  <span className="text-cyan-400">
                    {log.timestamp} · {log.powerLevel}
                  </span>
                </div>
              </div>

              {log.heads && log.heads.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {log.heads.map((head) => (
                    <div
                      key={head.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="font-bold text-cyan-300">{head.title}</span>
                        <span className={head.verified ? 'text-emerald-400' : 'text-slate-500'}>
                          {head.verified ? 'SHA-256 OK' : head.model}
                        </span>
                      </div>
                      <p className="text-slate-200 leading-relaxed whitespace-pre-wrap text-[11px]">
                        {head.reply}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{log.detail}</p>
              )}

              {log.encryptionSeal && (
                <div className="text-[10px] text-emerald-300/80 bg-black/40 px-3 py-1.5 rounded-lg border border-emerald-500/20 break-all">
                  SEAL: IV={log.encryptionSeal.iv} | TAG={log.encryptionSeal.authTag} | SHA256=
                  {log.encryptionSeal.sha256.slice(0, 24)}…
                </div>
              )}
            </div>
          ))}
          <div ref={logsEndRef} />
        </div>

        {/* Command Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleExecuteOmniverseCommand();
          }}
          className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 bg-black/60 p-2 rounded-2xl border border-amber-500/40"
        >
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="pl-2 sm:pl-3 text-amber-400 font-bold shrink-0">&gt;</span>
            <input
              ref={commandInputRef}
              type="text"
              value={activeCommand}
              onChange={(e) => setActiveCommand(e.target.value)}
              placeholder={`Enter directive for Neon Omega ${currentStage.label}…`}
              className="flex-1 min-w-0 w-full bg-transparent text-white placeholder-slate-500 text-xs sm:text-sm outline-none py-2"
            />
          </div>
          <button
            type="submit"
            disabled={isSynthesizing || !activeCommand.trim()}
            className="w-full sm:w-auto px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white font-bold text-xs disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {evolutionState.executionMode === 'parallel-4-head'
              ? 'Run 4-Head Sealed'
              : 'Execute Sealed'}
          </button>
        </form>
      </section>
    </div>
  );
};
