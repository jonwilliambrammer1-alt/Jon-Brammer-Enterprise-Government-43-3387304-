import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Brain,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { BuildNetworkNode, FrameworkSnapshot } from '../utils/frameworkNetworkCore';
import type { LiveConnectivitySnapshot } from '../utils/networkConnectorsCore';
import type { BurnNoticeAiSnapshot } from '../utils/burnNoticeAiCore';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';
import type { AiRiseEra, AiRiseSnapshot } from '../utils/aiRiseCore';

export interface AiRisePanelProps {
  externalSnapshot?: AiRiseSnapshot | null;
  onSyncUpdates?: (payload: {
    aiRise?: AiRiseSnapshot;
    unifiedServer?: UnifiedServerSnapshot;
    connectivity?: LiveConnectivitySnapshot;
    framework?: FrameworkSnapshot;
    burnNoticeAi?: BurnNoticeAiSnapshot;
  }) => void;
  onNavigateTab?: (tabId: NonNullable<BuildNetworkNode['linkedTab']>) => void;
}

const STATUS_STYLE: Record<AiRiseEra['status'], { label: string; text: string; bar: string }> = {
  active: { label: 'Active', text: 'text-emerald-400', bar: 'bg-emerald-500' },
  ready: { label: 'Ready', text: 'text-sky-400', bar: 'bg-sky-500' },
  evolving: { label: 'Evolving', text: 'text-amber-400', bar: 'bg-amber-500' },
};

export const AiRisePanel: React.FC<AiRisePanelProps> = ({
  externalSnapshot,
  onSyncUpdates,
  onNavigateTab,
}) => {
  const [snapshot, setSnapshot] = useState<AiRiseSnapshot | null>(externalSnapshot ?? null);
  const [selectedEraId, setSelectedEraId] = useState<string>('unified-ai-control');
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState<'evolve' | 'briefing' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (externalSnapshot) {
      setSnapshot(externalSnapshot);
    }
  }, [externalSnapshot]);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/ai-rise/status');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load AI Rise status.');
      if (data.aiRise) setSnapshot(data.aiRise as AiRiseSnapshot);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to reach AI Rise status endpoint.');
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleEvolve = async () => {
    setBusy('evolve');
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/ai-rise/evolve', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not advance AI integration.');
      if (data.aiRise) setSnapshot(data.aiRise as AiRiseSnapshot);
      onSyncUpdates?.({
        aiRise: data.aiRise,
        unifiedServer: data.unifiedServer,
        connectivity: data.connectivity,
        framework: data.framework,
        burnNoticeAi: data.burnNoticeAi,
      });
      setNotice(
        `Updated AI Evolution Index to ${data.aiRise?.evolutionIndex ?? 0}/100 (${data.aiRise?.momentumLabel ?? 'steady'}) across ${data.aiRise?.activeErasCount ?? 0}/${data.aiRise?.totalErasCount ?? 6} active eras.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to advance AI Rise integration.');
    } finally {
      setBusy(null);
    }
  };

  const handleRunBriefing = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy('briefing');
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/ai-rise/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim() || undefined,
          evolveNow: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Briefing request failed.');
      if (data.aiRise) setSnapshot(data.aiRise as AiRiseSnapshot);
      onSyncUpdates?.({
        aiRise: data.aiRise,
        unifiedServer: data.unifiedServer,
        connectivity: data.connectivity,
        framework: data.framework,
        burnNoticeAi: data.burnNoticeAi,
      });
      setNotice(
        `Refreshed ${data.briefing?.source === 'gemini' ? 'Gemini AI' : 'grounded deterministic'} evolution briefing.`
      );
      setQuestion('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not generate AI Rise briefing.');
    } finally {
      setBusy(null);
    }
  };

  const selectedEra =
    snapshot?.eras.find((e) => e.id === selectedEraId) ?? snapshot?.eras[5] ?? null;

  return (
    <section
      data-testid="ai-rise-panel"
      aria-label="Rise of Artificial Intelligence Integration Matrix"
      className="border border-slate-800 rounded-xl bg-slate-900/60 p-4 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-sky-400 font-medium">6-Era Evolution Matrix</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">
              {snapshot?.momentumLabel ?? 'calibrating'}
            </span>
            {snapshot && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {snapshot.activeErasCount}/{snapshot.totalErasCount} eras active
                </span>
              </>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Rise of Artificial Intelligence &amp; Evolution Matrix</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Connects every major wave of AI—from symbolic rules and statistical learning to
            AutoML, multi-agent consensus, generative foundation models, and this build&apos;s
            unified live server—using real runtime metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="ai-rise-evolve-btn"
            disabled={busy !== null}
            onClick={handleEvolve}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy === 'evolve' ? 'animate-spin' : ''}`} />
            <span>{busy === 'evolve' ? 'Advancing…' : 'Advance AI Integration'}</span>
          </button>
          <button
            type="button"
            data-testid="ai-rise-briefing-btn"
            disabled={busy !== null}
            onClick={() => handleRunBriefing()}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{busy === 'briefing' ? 'Analyzing…' : 'AI Evolution Briefing'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-lg border border-rose-700/60 bg-rose-950/40 text-rose-200 text-xs"
        >
          {errorMsg}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-lg border border-emerald-700/50 bg-emerald-950/30 text-emerald-200 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="break-words">{notice}</span>
        </div>
      )}

      {snapshot ? (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">AI Evolution Index</div>
              <div
                className={`text-xl font-semibold font-mono tabular-nums mt-1 ${
                  snapshot.evolutionIndex >= 85
                    ? 'text-emerald-400'
                    : snapshot.evolutionIndex >= 65
                    ? 'text-sky-400'
                    : 'text-amber-400'
                }`}
              >
                {snapshot.evolutionIndex}
                <span className="text-xs font-normal text-slate-500"> / 100</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 capitalize">
                Momentum: {snapshot.momentumLabel}
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Active AI Eras</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">
                {snapshot.activeErasCount}
                <span className="text-xs font-normal text-slate-500"> / {snapshot.totalErasCount}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                Peak: {snapshot.dominantEraTitle}
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">ML &amp; Agent Mesh</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-sky-400 mt-1">
                Gen {snapshot.signals.mlGeneration}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                {snapshot.signals.mlConfidencePct}% conf · {snapshot.signals.agentCount} agents
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Unified Host Link</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">
                {snapshot.signals.servicesOnline}
                <span className="text-xs font-normal text-slate-500"> / {snapshot.signals.servicesTotal}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                {snapshot.signals.onlineLinksCount}/{snapshot.signals.totalLinksCount} online · {snapshot.signals.integrityVerified}/{snapshot.signals.integrityTotal} SHA-256
              </div>
            </div>
          </div>

          {/* 6-Era Interactive Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {snapshot.eras.map((era) => {
              const st = STATUS_STYLE[era.status];
              const isSelected = selectedEra?.id === era.id;
              return (
                <button
                  key={era.id}
                  type="button"
                  onClick={() => setSelectedEraId(era.id)}
                  className={`text-left rounded-lg border p-3.5 space-y-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-sky-500/80 bg-sky-950/25'
                      : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-slate-400">
                        0{era.order} · {era.period}
                      </div>
                      <div className="text-sm font-semibold text-white leading-snug mt-0.5">
                        {era.title}
                      </div>
                    </div>
                    <span className={`text-[11px] font-medium shrink-0 ${st.text}`}>
                      {era.score}%
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${st.bar}`}
                      style={{ width: `${era.score}%` }}
                    />
                  </div>

                  <div className="text-[11px] text-slate-400 leading-snug">
                    {era.liveMetric}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Era Detail + Ask Strategist */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {selectedEra && (
              <div className="xl:col-span-5 border border-slate-800 rounded-lg bg-slate-950/50 p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono text-sky-400 uppercase">
                      Era 0{selectedEra.order} · {selectedEra.period}
                    </div>
                    <h4 className="text-sm font-semibold text-white mt-0.5">
                      {selectedEra.title}
                    </h4>
                  </div>
                  {selectedEra.linkedTab && onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab(selectedEra.linkedTab!)}
                      className="text-xs font-medium text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0"
                    >
                      <span>Open Hub</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {selectedEra.breakthrough}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  <span className="text-slate-200 font-medium">In this build:</span>{' '}
                  {selectedEra.workspaceIntegration}
                </p>
                <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                  {selectedEra.capabilities.join(' · ')}
                </div>
              </div>
            )}

            <div className="xl:col-span-7 border border-slate-800 rounded-lg bg-slate-950/50 p-3.5 space-y-3">
              <form onSubmit={handleRunBriefing} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  maxLength={500}
                  aria-label="Ask AI Rise Strategist"
                  placeholder="Ask how the 6 AI eras connect or what to optimize next…"
                  className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  disabled={busy !== null}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-slate-100 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Brain className="w-3.5 h-3.5 text-sky-400" />
                  <span>Ask AI</span>
                </button>
              </form>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-medium text-slate-200">Latest Evolution Briefing</span>
                  <span className="font-mono text-slate-400">
                    {snapshot.lastBriefing
                      ? `${snapshot.lastBriefing.source === 'gemini' ? 'Gemini AI' : 'Deterministic'} · Gen ${snapshot.lastBriefing.mlGeneration}`
                      : 'Ready to run'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {snapshot.lastBriefing
                    ? snapshot.lastBriefing.narrative
                    : 'Click "Advance AI Integration" or "AI Evolution Briefing" to probe live build & online signals and synthesize a grounded assessment across all 6 AI eras.'}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 space-y-1">
                <div className="text-[11px] font-medium text-slate-300">Next Integration Steps</div>
                <ul className="space-y-1">
                  {snapshot.recommendations.map((rec, idx) => (
                    <li key={idx} className="text-[11px] text-slate-400 flex items-start gap-2">
                      <span className="font-mono text-sky-400 shrink-0">0{idx + 1}</span>
                      <span className="leading-snug">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="h-24 rounded-lg bg-slate-950/60 animate-pulse" />
      )}

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Scores reflect real modules, test-verified logic, local ML telemetry, and allowlisted
        public HTTPS checks inside this single Express server.
      </p>
    </section>
  );
};
