import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Flame,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { BurnNoticeAiSnapshot } from '../utils/burnNoticeAiCore';
import type { LiveConnectivitySnapshot } from '../utils/networkConnectorsCore';
import type { FrameworkSnapshot } from '../utils/frameworkNetworkCore';

export interface BurnNoticeAiPanelProps {
  externalSnapshot?: BurnNoticeAiSnapshot | null;
  onSyncUpdates?: (payload: {
    burnNoticeAi?: BurnNoticeAiSnapshot;
    connectivity?: LiveConnectivitySnapshot | null;
    framework?: FrameworkSnapshot | null;
  }) => void;
  onNavigateTab?: (tabId: 'burn-notice' | 'agency-burn-noticer' | 'framework-network') => void;
  compact?: boolean;
  onApplyDraftSuggestion?: (draft: {
    suggestedTarget: string;
    category: string;
    severity: string;
    remediation: string;
    recommendedDeskIds: string[];
  }) => void;
}

function postureBadgeClass(posture: 'nominal' | 'elevated' | 'critical'): string {
  switch (posture) {
    case 'critical':
      return 'text-rose-400';
    case 'elevated':
      return 'text-amber-300';
    default:
      return 'text-emerald-400';
  }
}

export const BurnNoticeAiPanel: React.FC<BurnNoticeAiPanelProps> = ({
  externalSnapshot,
  onSyncUpdates,
  onNavigateTab,
  compact = false,
  onApplyDraftSuggestion,
}) => {
  const [snapshot, setSnapshot] = useState<BurnNoticeAiSnapshot | null>(externalSnapshot ?? null);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState<'triage' | 'activate' | 'draft' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (externalSnapshot) {
      setSnapshot(externalSnapshot);
    }
  }, [externalSnapshot]);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/burn-notice-ai/status');
      if (!res.ok) return;
      const data = await res.json();
      setSnapshot({
        metrics: data.metrics,
        lastReport: data.lastReport ?? null,
        advisoryConnectivity: data.advisoryConnectivity,
      });
    } catch {
      // keep existing state silently
    }
  }, []);

  useEffect(() => {
    if (!externalSnapshot) {
      void loadStatus();
    }
  }, [externalSnapshot, loadStatus]);

  const runAnalysis = async (activateMl: boolean) => {
    setBusy(activateMl ? 'activate' : 'triage');
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/burn-notice-ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim() || undefined,
          activateMl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Burn Notice AI triage failed.');
      }
      if (data.burnNoticeAi) {
        setSnapshot(data.burnNoticeAi as BurnNoticeAiSnapshot);
      }
      onSyncUpdates?.({
        burnNoticeAi: data.burnNoticeAi,
        connectivity: data.connectivity ?? null,
        framework: data.framework ?? null,
      });
      setStatusMsg(
        activateMl
          ? `Connected advisory feeds, activated ML (Gen ${data.report?.mlGeneration ?? '—'}), and refreshed ${data.report?.source === 'gemini' ? 'Gemini' : 'deterministic'} triage.`
          : `Refreshed ${data.report?.source === 'gemini' ? 'Gemini' : 'deterministic'} Burn Notice AI assessment.`
      );
      setQuestion('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to run Burn Notice AI triage.');
    } finally {
      setBusy(null);
    }
  };

  const handleSuggestDraft = async () => {
    if (!onApplyDraftSuggestion) return;
    const summary = question.trim();
    if (!summary) {
      setErrorMsg('Enter a short incident summary first to generate a suggested draft.');
      return;
    }
    setBusy('draft');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/burn-notice-ai/recommend-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not generate draft suggestion.');
      onApplyDraftSuggestion(data);
      setStatusMsg(
        `Applied ${data.source === 'gemini' ? 'Gemini' : 'local'} draft recommendation (${data.suggestedTarget}).`
      );
      setQuestion('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not generate draft suggestion.');
    } finally {
      setBusy(null);
    }
  };

  const metrics = snapshot?.metrics;
  const report = snapshot?.lastReport;
  const advisory = snapshot?.advisoryConnectivity;

  return (
    <section
      data-testid="burn-notice-ai-panel"
      aria-labelledby="burn-notice-ai-heading"
      className="rounded-xl bg-slate-900/55 border border-slate-800 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 border-b border-slate-800/90 pb-3.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-400">
            <span className="text-sky-400">Unified AI Control</span>
            <span aria-hidden="true">·</span>
            <span>Internal + 48 Local Agency Desks</span>
            <span aria-hidden="true">·</span>
            <span>CISA KEV / NIST NVD</span>
            {metrics && (
              <>
                <span aria-hidden="true">·</span>
                <span className={`font-semibold uppercase ${postureBadgeClass(metrics.posture)}`}>
                  {metrics.posture} ({metrics.burnRiskScore}/100)
                </span>
              </>
            )}
          </div>
          <h3
            id="burn-notice-ai-heading"
            className="text-sm sm:text-base font-semibold text-white flex items-center gap-2"
          >
            <Flame className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Burn Notice &amp; All-Agency AI Supervisor</span>
          </h3>
          {!compact && (
            <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
              Correlates internal revocation notices, all 48 local agency desk receipts, both
              SHA-256 audit chains, and public CISA/NVD advisory reachability—feeding risk features
              directly into the multi-agent ML engine and Gemini triage.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="burn-ai-activate-ml-btn"
            disabled={busy !== null}
            onClick={() => void runAnalysis(true)}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Cpu className={`w-3.5 h-3.5 ${busy === 'activate' ? 'animate-spin' : ''}`} />
            <span>{busy === 'activate' ? 'Activating…' : 'Activate ML & Analyze'}</span>
          </button>
          <button
            type="button"
            data-testid="burn-ai-triage-btn"
            disabled={busy !== null}
            onClick={() => void runAnalysis(false)}
            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Sparkles className={`w-3.5 h-3.5 ${busy === 'triage' ? 'animate-pulse' : ''}`} />
            <span>{busy === 'triage' ? 'Analyzing…' : 'Run AI Triage'}</span>
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      {metrics ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-3 space-y-0.5">
            <div className="text-slate-400">Unified Risk Score</div>
            <div
              className={`text-lg font-semibold font-mono tabular-nums ${postureBadgeClass(metrics.posture)}`}
            >
              {metrics.burnRiskScore}
              <span className="text-xs font-normal text-slate-500"> / 100</span>
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              ML signal: {metrics.mlRiskFeatures.severitySignal} ({metrics.mlRiskFeatures.recommendedEpochs} ep)
            </div>
          </div>

          <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-3 space-y-0.5">
            <div className="text-slate-400">Internal Burn Notices</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-white">
              {metrics.internal.activeNotices}
              <span className="text-xs font-normal text-slate-500"> open</span>
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {metrics.internal.criticalOpen} critical · chain{' '}
              <span className={metrics.internal.chainValid ? 'text-emerald-400' : 'text-rose-400'}>
                {metrics.internal.chainValid ? 'valid' : 'alert'}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-3 space-y-0.5">
            <div className="text-slate-400">All-Agency ({metrics.agency.desksTracked} Desks)</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-white">
              {metrics.agency.activeNotices}
              <span className="text-xs font-normal text-slate-500"> open</span>
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {metrics.agency.blockedReceipts} blocked · {metrics.agency.queuedReceipts} queued
            </div>
          </div>

          <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-3 space-y-0.5">
            <div className="text-slate-400">Advisory Feeds &amp; Chains</div>
            <div className="text-sm font-semibold text-white mt-1 flex items-center gap-1.5">
              {metrics.chainIntegrityAllValid ? (
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{metrics.chainIntegrityAllValid ? 'Chains Verified' : 'Chain Alert'}</span>
            </div>
            <div className="text-[11px] text-slate-500">
              CISA:{' '}
              <span className={advisory?.cisaReachable ? 'text-emerald-400' : 'text-slate-400'}>
                {advisory?.cisaReachable ? 'online' : 'standby'}
              </span>{' '}
              · NVD:{' '}
              <span className={advisory?.nvdReachable ? 'text-emerald-400' : 'text-slate-400'}>
                {advisory?.nvdReachable ? 'online' : 'standby'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="h-16 rounded-lg bg-slate-950/60 border border-slate-800 animate-pulse" />
      )}

      {/* Ask AI Triage Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runAnalysis(false);
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={400}
          placeholder={
            onApplyDraftSuggestion
              ? 'Ask AI triage or describe an incident to pre-fill a Burn Notice draft…'
              : 'Ask Burn Notice AI about open notices, blocked desks, or ML readiness…'
          }
          aria-label="Ask Burn Notice AI"
          className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        />
        {onApplyDraftSuggestion && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handleSuggestDraft()}
            className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            {busy === 'draft' ? 'Drafting…' : 'Pre-Fill Draft'}
          </button>
        )}
        <button
          type="submit"
          disabled={busy !== null}
          className="px-3.5 py-2 rounded-lg border border-sky-700/70 bg-sky-950/60 hover:bg-sky-900/60 text-xs font-medium text-sky-200 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${busy === 'triage' ? 'animate-spin' : ''}`} />
          <span>Ask AI</span>
        </button>
      </form>

      {(statusMsg || errorMsg) && (
        <div className="space-y-1.5">
          {statusMsg && (
            <div
              role="status"
              className="px-3 py-2 rounded-lg bg-slate-950 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div
              role="alert"
              className="px-3 py-2 rounded-lg bg-slate-950 border border-rose-500/40 text-xs text-rose-300 flex items-center gap-2"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      )}

      {/* Latest AI Narrative & Action Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
        <div className="lg:col-span-7 rounded-lg bg-slate-950/75 border border-slate-800/80 p-3.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-slate-200">Latest AI Triage Briefing</span>
            <span className="text-[11px] font-mono text-slate-500">
              {report
                ? `${report.source === 'gemini' ? 'Gemini' : 'Deterministic'} · ${new Date(report.generatedAt).toLocaleTimeString()}${report.mlGeneration !== undefined ? ` · Gen ${report.mlGeneration}` : ''}`
                : 'Ready to run'}
            </span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            {report
              ? report.narrative
              : 'Click "Activate ML & Analyze" to probe live CISA/NVD advisory feeds, run a multi-agent learning cycle, and generate a grounded Burn Notice & All-Agency triage briefing.'}
          </p>
        </div>

        <div className="lg:col-span-5 rounded-lg bg-slate-950/75 border border-slate-800/80 p-3.5 space-y-2">
          <div className="font-medium text-slate-200">Recommended Actions</div>
          <ul className="space-y-1.5 text-slate-300">
            {(metrics?.recommendedActions ?? []).map((action, idx) => (
              <li key={idx} className="flex items-start gap-2 leading-snug">
                <span className="font-mono text-[10px] text-sky-400 mt-0.5 shrink-0">
                  0{idx + 1}
                </span>
                <span>{action}</span>
              </li>
            ))}
          </ul>
          {onNavigateTab && (
            <div className="flex flex-wrap gap-3 pt-1.5 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => onNavigateTab('burn-notice')}
                className="text-[11px] font-medium text-sky-400 hover:text-sky-300 inline-flex items-center gap-0.5 cursor-pointer"
              >
                <span>Burn Notice</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('agency-burn-noticer')}
                className="text-[11px] font-medium text-sky-400 hover:text-sky-300 inline-flex items-center gap-0.5 cursor-pointer"
              >
                <span>All-Agency (48)</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('framework-network')}
                className="text-[11px] font-medium text-sky-400 hover:text-sky-300 inline-flex items-center gap-0.5 cursor-pointer"
              >
                <span>Framework</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        All agency desks stay local to this workspace; no external government orders are
        transmitted. Advisory reachability checks use safe, read-only public HTTPS endpoints.
      </p>
    </section>
  );
};
