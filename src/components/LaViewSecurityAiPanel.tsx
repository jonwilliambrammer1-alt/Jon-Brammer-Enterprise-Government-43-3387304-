import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
  Download,
  History,
  Info,
  Play,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { loadSavedState, saveState } from '../utils/buildPersistence';
import type { LaViewDeviceProfile } from '../utils/laviewCore';
import {
  CAMERA_SECURITY_PROTOCOLS,
  LAVIEW_AI_SNAPSHOT_KEY,
  LAVIEW_AI_STATE_KEY,
  auditLaViewFleet,
  buildLaViewAiSnapshot,
  buildLaViewSecurityBrief,
  generateSyntheticCameraEvents,
  normalizeLaViewAiState,
  scoreAndEvaluateCameraEvents,
  synthesizeBuildAiProtocolAdvice,
  trainCameraAiModel,
  type LaViewAiState,
} from '../utils/laviewSecurityAiCore';
import { ALADDIN_ML_STORAGE_KEY, normalizeAladdinSnapshot } from '../utils/aladdinMlCore';
import { UNIFIED_BUILD_LEDGER_KEY, type UnifiedBuildReport } from '../utils/unifiedBuildCore';
import {
  NEON_OMEGA_ML_SNAPSHOT_KEY,
  normalizeMlContext,
  type NeonOmegaMlContext,
} from '../utils/neonOmegaMlCore';

interface LaViewSecurityAiPanelProps {
  devices: ReadonlyArray<LaViewDeviceProfile>;
  regionLabel: string;
  onNavigateTab?: (tabId: 'live-camera' | 'neon-omniverse-prime-supreme' | 'aladdin-ml-core' | 'hydra-fusion') => void;
}

type CameraAiTab = 'protocols' | 'monitor' | 'audit';

export const LaViewSecurityAiPanel: React.FC<LaViewSecurityAiPanelProps> = ({
  devices,
  regionLabel,
  onNavigateTab,
}) => {
  const [subTab, setSubTab] = useState<CameraAiTab>('protocols');
  const [aiState, setAiState] = useState<LaViewAiState>(() =>
    normalizeLaViewAiState(loadSavedState<unknown>(LAVIEW_AI_STATE_KEY, null))
  );
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const fleetAudit = useMemo(
    () => auditLaViewFleet(devices, aiState.enabledProtocolIds),
    [devices, aiState.enabledProtocolIds]
  );

  const eventEval = useMemo(
    () => scoreAndEvaluateCameraEvents(aiState.model, aiState.events),
    [aiState.model, aiState.events]
  );

  const snapshot = useMemo(
    () => buildLaViewAiSnapshot(devices, aiState),
    [devices, aiState]
  );

  useEffect(() => {
    saveState(LAVIEW_AI_STATE_KEY, aiState);
    saveState(LAVIEW_AI_SNAPSHOT_KEY, snapshot);
  }, [aiState, snapshot]);

  const showNotice = (msg: string) => {
    setStatusNote(msg);
    window.setTimeout(() => {
      setStatusNote((prev) => (prev === msg ? null : prev));
    }, 3800);
  };

  const handleToggleProtocol = (protocolId: string) => {
    setAiState((prev) => {
      const exists = prev.enabledProtocolIds.includes(protocolId);
      const next = exists
        ? prev.enabledProtocolIds.filter((id) => id !== protocolId)
        : [...prev.enabledProtocolIds, protocolId];
      return {
        ...prev,
        enabledProtocolIds: next,
        updatedAtIso: new Date().toISOString(),
      };
    });
  };

  const handleAutoHardenAll = () => {
    const allIds = CAMERA_SECURITY_PROTOCOLS.map((p) => p.id);
    setAiState((prev) => ({
      ...prev,
      enabledProtocolIds: allIds,
      lastAiAdvice:
        'All 8 recommended camera security protocols enabled — TLS, credentials, MFA/QR, VLAN/VPN, port lockdown, firmware, tamper detection, and audit logging active.',
      updatedAtIso: new Date().toISOString(),
    }));
    showNotice('All 8 camera security protocols hardened.');
  };

  const handleSyncWithBuildAi = () => {
    const aladdin = normalizeAladdinSnapshot(
      loadSavedState<unknown>(ALADDIN_ML_STORAGE_KEY, null)
    );
    const ledger = loadSavedState<UnifiedBuildReport[]>(UNIFIED_BUILD_LEDGER_KEY, []);
    const nexusMl = normalizeMlContext(
      loadSavedState<Partial<NeonOmegaMlContext> | null>(NEON_OMEGA_ML_SNAPSHOT_KEY, null)
    );

    const advice = synthesizeBuildAiProtocolAdvice(aiState.enabledProtocolIds, {
      aladdinThreatLevel: aladdin?.threatLevel ?? null,
      aladdinPosteriorPct: aladdin?.posteriorThreatPct ?? null,
      aladdinAnomalies: aladdin?.flaggedAnomalies ?? null,
      unifiedBuildScore: Array.isArray(ledger) && ledger[0] ? ledger[0].compositeScore : null,
      nexusMlValAcc: nexusMl.valAccuracy,
    });

    const mergedProtocols = Array.from(
      new Set([...aiState.enabledProtocolIds, ...advice.protocolsToEnable])
    );

    setAiState((prev) => {
      const nextModel = {
        ...prev.model,
        threshold: advice.recommendedThreshold,
      };
      const nextTrained = trainCameraAiModel(nextModel, prev.events, 45, 0.3);
      const nextEval = scoreAndEvaluateCameraEvents(nextTrained, prev.events).summary;
      const nextCycle = prev.cycleCount + 1;
      return {
        ...prev,
        enabledProtocolIds: mergedProtocols,
        model: nextTrained,
        cycleCount: nextCycle,
        lastAiAdvice: advice.adviceSummary,
        cycleHistory: [
          {
            cycle: nextCycle,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            accuracyPct: nextEval.accuracyPct,
            precisionPct: nextEval.precisionPct,
            recallPct: nextEval.recallPct,
            falsePositiveRatePct: nextEval.falsePositiveRatePct,
            threshold: nextTrained.threshold,
            labeledFeedbackCount: prev.feedbackCount,
            note: 'Synced with Build AI (Aladdin & Nexus)',
          },
          ...prev.cycleHistory,
        ].slice(0, 10),
        updatedAtIso: new Date().toISOString(),
      };
    });
    showNotice(advice.adviceSummary);
  };

  const handleRunEvolutionCycle = () => {
    setAiState((prev) => {
      const nextCycle = prev.cycleCount + 1;
      const refreshedEvents = generateSyntheticCameraEvents(404 + nextCycle * 19);
      const trained = trainCameraAiModel(prev.model, prev.events, 55, 0.32);
      const nextEval = scoreAndEvaluateCameraEvents(trained, refreshedEvents).summary;
      return {
        ...prev,
        model: trained,
        events: refreshedEvents,
        cycleCount: nextCycle,
        cycleHistory: [
          {
            cycle: nextCycle,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            accuracyPct: nextEval.accuracyPct,
            precisionPct: nextEval.precisionPct,
            recallPct: nextEval.recallPct,
            falsePositiveRatePct: nextEval.falsePositiveRatePct,
            threshold: trained.threshold,
            labeledFeedbackCount: prev.feedbackCount,
            note: 'AI self-improvement monitor cycle',
          },
          ...prev.cycleHistory,
        ].slice(0, 10),
        updatedAtIso: new Date().toISOString(),
      };
    });
    showNotice('Camera AI completed a self-improvement training cycle on fresh monitor events.');
  };

  const handleLabelEvent = (eventId: string, label: 'threat' | 'false-alarm') => {
    setAiState((prev) => {
      const updatedEvents = prev.events.map((evt) =>
        evt.id === eventId ? { ...evt, userLabel: label } : evt
      );
      const trained = trainCameraAiModel(prev.model, updatedEvents, 40, 0.32);
      const evalSummary = scoreAndEvaluateCameraEvents(trained, updatedEvents).summary;
      const nextFeedback = prev.feedbackCount + 1;
      const nextCycle = prev.cycleCount + 1;
      return {
        ...prev,
        events: updatedEvents,
        model: trained,
        feedbackCount: nextFeedback,
        cycleCount: nextCycle,
        cycleHistory: [
          {
            cycle: nextCycle,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            accuracyPct: evalSummary.accuracyPct,
            precisionPct: evalSummary.precisionPct,
            recallPct: evalSummary.recallPct,
            falsePositiveRatePct: evalSummary.falsePositiveRatePct,
            threshold: trained.threshold,
            labeledFeedbackCount: nextFeedback,
            note: label === 'threat' ? 'Retrained from Threat confirmation' : 'Retrained from False-Alarm feedback',
          },
          ...prev.cycleHistory,
        ].slice(0, 10),
        updatedAtIso: new Date().toISOString(),
      };
    });
    showNotice(
      label === 'threat'
        ? 'Confirmed threat — Camera AI boosted sensitivity to similar patterns.'
        : 'Marked false alarm — Camera AI adjusted weights to suppress noise.'
    );
  };

  const handleCopyBrief = () => {
    const brief = buildLaViewSecurityBrief(snapshot);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(brief).catch(() => undefined);
    }
    showNotice('LaView Camera AI security brief copied for Hydra AI / Sovereign Nexus.');
  };

  const handleExportReport = () => {
    const payload = JSON.stringify(
      {
        format: 'apex-laview-camera-ai-report-v1',
        disclaimer:
          'Audits saved LaView device metadata and runs adaptive security learning on synthetic camera event benchmarks; does not connect to live LaView video feeds.',
        regionLabel,
        snapshot,
        enabledProtocolIds: aiState.enabledProtocolIds,
        devices: fleetAudit.devices,
        cycleHistory: aiState.cycleHistory,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laview-camera-ai-security-cycle-${aiState.cycleCount}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const gradeColor =
    fleetAudit.fleetGrade === 'A+' || fleetAudit.fleetGrade === 'A'
      ? 'text-emerald-300 bg-emerald-500/15 border-emerald-400/40'
      : fleetAudit.fleetGrade === 'B'
      ? 'text-cyan-300 bg-cyan-500/15 border-cyan-400/40'
      : 'text-amber-300 bg-amber-500/15 border-amber-400/40';

  return (
    <div
      id="laview-camera-ai-monitor"
      data-testid="laview-security-ai-panel"
      className="scroll-mt-28 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-sky-500/35 p-5 sm:p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-sky-400" />
            <h3 className="text-lg sm:text-xl font-bold text-white">
              Camera AI Security Monitor &amp; Protocol Optimizer
            </h3>
            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${gradeColor}`}>
              GRADE {fleetAudit.fleetGrade}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Connects your LaView camera directory with your build&apos;s AI engines to audit device
            configurations, enforce hardened security protocols, and continuously improve alert
            accuracy through feedback training.
          </p>
          <div className="flex items-start gap-2 rounded-xl bg-sky-950/35 border border-sky-500/25 px-3 py-2 text-[11px] text-sky-200/90">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-sky-400" />
            <span>
              {fleetAudit.usingSampleDevices
                ? 'Showing sample baseline camera profiles until you sign in and save your real LaView devices above. '
                : `Auditing ${devices.length} saved LaView device configuration(s). `}
              Event monitoring runs on synthetic benchmarks in-browser (no access to live LaView
              cloud video streams).
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="laview-sync-ai-btn"
            onClick={handleSyncWithBuildAi}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-emerald-600 hover:from-sky-500 hover:to-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sync &amp; Harden with Build AI</span>
          </button>
          <button
            type="button"
            data-testid="laview-copy-brief-btn"
            onClick={handleCopyBrief}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Copy Brief</span>
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          {onNavigateTab && (
            <>
              <button
                type="button"
                onClick={() => onNavigateTab('live-camera')}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Live Feed</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('neon-omniverse-prime-supreme')}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/35 text-cyan-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Nexus Bridge</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {statusNote && (
        <div
          role="status"
          className="rounded-xl bg-emerald-950/50 border border-emerald-500/40 px-3.5 py-2 text-xs text-emerald-200 font-semibold"
        >
          {statusNote}
        </div>
      )}

      {/* 4 KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
          <div className="text-[10px] uppercase text-slate-400">Fleet Security Score</div>
          <div
            data-testid="laview-kpi-score"
            className="text-2xl font-bold text-emerald-300"
          >
            {fleetAudit.fleetScore}
            <span className="text-sm text-slate-500 font-normal">/100</span>
          </div>
          <div className="text-[11px] text-slate-400">
            {fleetAudit.criticalCount} high/critical findings
          </div>
        </div>

        <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
          <div className="text-[10px] uppercase text-slate-400">Protocols Hardened</div>
          <div
            data-testid="laview-kpi-protocols"
            className="text-2xl font-bold text-sky-300"
          >
            {aiState.enabledProtocolIds.length}
            <span className="text-sm text-slate-500 font-normal">
              /{CAMERA_SECURITY_PROTOCOLS.length}
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            Policy score {fleetAudit.protocolScore}%
          </div>
        </div>

        <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
          <div className="text-[10px] uppercase text-slate-400">Camera AI Accuracy</div>
          <div
            data-testid="laview-kpi-accuracy"
            className="text-2xl font-bold text-cyan-300"
          >
            {eventEval.summary.accuracyPct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-400">
            FP rate {eventEval.summary.falsePositiveRatePct.toFixed(1)}%
          </div>
        </div>

        <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
          <div className="text-[10px] uppercase text-slate-400">AI Evolution Cycle</div>
          <div
            data-testid="laview-kpi-cycle"
            className="text-2xl font-bold text-amber-300"
          >
            #{aiState.cycleCount}
          </div>
          <div className="text-[11px] text-slate-400">
            Threshold {aiState.model.threshold.toFixed(2)} · {aiState.feedbackCount} {aiState.feedbackCount === 1 ? 'label' : 'labels'}
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'protocols' as const, label: 'Security Protocols (8)', icon: ShieldCheck },
          { id: 'monitor' as const, label: 'AI Monitor & Self-Improve', icon: Activity },
          { id: 'audit' as const, label: `Device Audit (${fleetAudit.devices.length})`, icon: ShieldAlert },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`laview-subtab-${tab.id}`}
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                active
                  ? 'bg-sky-600 border-sky-400/60 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Security Protocol Hardening Matrix */}
      {subTab === 'protocols' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-300">
              Toggle active security protocols or let the build AI auto-harden your posture.
            </p>
            <button
              type="button"
              data-testid="laview-autoharden-btn"
              onClick={handleAutoHardenAll}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Apply All 8 Protocols</span>
            </button>
          </div>

          {aiState.lastAiAdvice && (
            <div className="rounded-xl bg-slate-950/90 border border-cyan-500/30 p-3 text-xs text-cyan-200 leading-relaxed">
              <strong className="text-cyan-300">Latest Build AI Advice:</strong>{' '}
              {aiState.lastAiAdvice}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {CAMERA_SECURITY_PROTOCOLS.map((proto) => {
              const active = aiState.enabledProtocolIds.includes(proto.id);
              return (
                <button
                  key={proto.id}
                  type="button"
                  data-testid={`laview-proto-${proto.id}`}
                  onClick={() => handleToggleProtocol(proto.id)}
                  className={`text-left rounded-2xl border p-4 space-y-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-emerald-950/30 border-emerald-500/45 text-white'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold leading-snug">{proto.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                        active
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {active ? 'ACTIVE' : `+${proto.weight} pts`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{proto.description}</p>
                  <p className="text-[10px] text-sky-300/90 leading-snug">AI: {proto.aiGuidance}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Live Monitor & Self-Improvement Loop */}
      {subTab === 'monitor' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              Review synthetic camera security events and mark{' '}
              <strong className="text-rose-300">Threat</strong> or{' '}
              <strong className="text-emerald-300">False Alarm</strong> to retrain the Camera AI
              live.
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                data-testid="laview-run-cycle-btn"
                onClick={handleRunEvolutionCycle}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Monitor Cycle</span>
              </button>
              <button
                type="button"
                onClick={() => handleSyncWithBuildAi()}
                className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Pull Build Threshold</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 space-y-2">
              {eventEval.scored.map((evt) => (
                <div
                  key={evt.id}
                  className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white">
                      <span>{evt.cameraName}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                          evt.predictedThreat
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {evt.predictedThreat ? 'ALERT' : 'CLEAR'} {(evt.threatProb * 100).toFixed(0)}%
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">{evt.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{evt.summary}</p>
                    {evt.userLabel && (
                      <div className="text-[10px] text-cyan-300 font-semibold">
                        Operator feedback: {evt.userLabel === 'threat' ? 'Confirmed Threat' : 'False Alarm'}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid={`laview-label-threat-${evt.id}`}
                      onClick={() => handleLabelEvent(evt.id, 'threat')}
                      className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1 cursor-pointer ${
                        evt.userLabel === 'threat'
                          ? 'bg-rose-600 border-rose-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-rose-500/60'
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                      <span>Threat</span>
                    </button>
                    <button
                      type="button"
                      data-testid={`laview-label-fp-${evt.id}`}
                      onClick={() => handleLabelEvent(evt.id, 'false-alarm')}
                      className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1 cursor-pointer ${
                        evt.userLabel === 'false-alarm'
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-emerald-500/60'
                      }`}
                    >
                      <ThumbsDown className="w-3 h-3" />
                      <span>False Alarm</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4 rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-3 h-fit">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <History className="w-3.5 h-3.5 text-sky-400" />
                <span>AI Learning Cycle History</span>
              </div>
              <div className="space-y-2 tabular-nums">
                {aiState.cycleHistory.map((log) => (
                  <div
                    key={log.cycle}
                    className="rounded-xl bg-slate-900/70 border border-slate-800 p-2.5 text-[11px] space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">Cycle #{log.cycle}</span>
                      <span className="text-emerald-300 font-bold">
                        {log.accuracyPct.toFixed(1)}% Acc
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>FP {log.falsePositiveRatePct.toFixed(1)}%</span>
                      <span>Thr {log.threshold.toFixed(2)}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">{log.note}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Device Posture Audit */}
      {subTab === 'audit' && (
        <div className="space-y-3">
          {fleetAudit.devices.map((dev) => (
            <div
              key={dev.id}
              className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-white flex flex-wrap items-center gap-2">
                    <span>{dev.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 font-mono">
                      {dev.hostOrP2p}
                      {dev.port ? `:${dev.port}` : ''}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Type: {dev.deviceType} · User: {dev.username || 'unset'}
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-lg font-bold text-emerald-300">{dev.score}/100</div>
                  <div className="text-[10px] text-slate-400 font-bold">Grade {dev.grade}</div>
                </div>
              </div>

              {dev.findings.length === 0 ? (
                <div className="text-xs text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>All monitored security checks satisfied for this device.</span>
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {dev.findings.map((f) => (
                    <li
                      key={f.id}
                      className="rounded-xl bg-slate-900/70 border border-slate-800 px-3 py-2 text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                    >
                      <div>
                        <span
                          className={`uppercase font-bold mr-2 text-[9px] ${
                            f.severity === 'critical'
                              ? 'text-rose-400'
                              : f.severity === 'high'
                              ? 'text-amber-300'
                              : f.severity === 'medium'
                              ? 'text-yellow-200'
                              : 'text-sky-300'
                          }`}
                        >
                          {f.severity}
                        </span>
                        <span className="text-white font-semibold">{f.title}</span>
                      </div>
                      <span className="text-slate-400 text-[10px]">{f.recommendation}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
