import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Mic,
  RefreshCw,
  Terminal,
  Zap,
} from 'lucide-react';
import {
  MASTER_TRIGGER_PHRASE,
  type MasterTriggerSnapshot,
  type MasterTriggerSource,
} from '../utils/masterTriggerCore';
import { VOICE_APEX_VIBE_CHECK_EVENT } from '../utils/voiceCommands';
import { subscribeUnifiedStream } from '../utils/unifiedStreamClient';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';
import type { AiRiseSnapshot } from '../utils/aiRiseCore';
import type { LiveConnectivitySnapshot } from '../utils/networkConnectorsCore';
import type { FrameworkSnapshot } from '../utils/frameworkNetworkCore';
import type { BurnNoticeAiSnapshot } from '../utils/burnNoticeAiCore';

export interface MasterTriggerBarProps {
  onSyncUpdates?: (payload: {
    unifiedServer?: UnifiedServerSnapshot | null;
    aiRise?: AiRiseSnapshot | null;
    connectivity?: LiveConnectivitySnapshot | null;
    framework?: FrameworkSnapshot | null;
    burnNoticeAi?: BurnNoticeAiSnapshot | null;
  }) => void;
}

export const MasterTriggerBar: React.FC<MasterTriggerBarProps> = ({ onSyncUpdates }) => {
  const [snapshot, setSnapshot] = useState<MasterTriggerSnapshot | null>(null);
  const [typedPhrase, setTypedPhrase] = useState('');
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/master-trigger/status', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data?.masterTrigger) {
        setSnapshot(data.masterTrigger as MasterTriggerSnapshot);
      }
    } catch {
      // Non-fatal initial load
    }
  }, []);

  const fireTrigger = useCallback(
    async (phrase: string, source: MasterTriggerSource) => {
      setRunning(true);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/master-trigger/fire', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phrase, source }),
        });
        const data = await res.json();
        if (!res.ok || !data?.masterTrigger) {
          throw new Error(data?.error || `Say or type "${MASTER_TRIGGER_PHRASE}".`);
        }
        setSnapshot(data.masterTrigger as MasterTriggerSnapshot);
        onSyncUpdates?.({
          unifiedServer: data.unifiedServer ?? null,
          aiRise: data.aiRise ?? null,
          connectivity: data.connectivity ?? null,
          framework: data.framework ?? null,
          burnNoticeAi: data.burnNoticeAi ?? null,
        });
        setNotice(data.run?.summary || `Master trigger "${MASTER_TRIGGER_PHRASE}" completed.`);
        if (source === 'typed') setTypedPhrase('');
      } catch (err: any) {
        setErrorMsg(err?.message || 'Master trigger execution failed.');
      } finally {
        setRunning(false);
      }
    },
    [onSyncUpdates]
  );

  useEffect(() => {
    loadStatus();

    const onVoiceTrigger = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.masterTrigger) {
        setSnapshot(detail.masterTrigger as MasterTriggerSnapshot);
        if (detail.run?.summary) setNotice(detail.run.summary);
      } else {
        loadStatus();
      }
    };
    window.addEventListener(VOICE_APEX_VIBE_CHECK_EVENT, onVoiceTrigger);

    const unsubscribe = subscribeUnifiedStream('master-trigger', (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed?.masterPhrase) {
          setSnapshot(parsed as MasterTriggerSnapshot);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    });
    return () => {
      window.removeEventListener(VOICE_APEX_VIBE_CHECK_EVENT, onVoiceTrigger);
      unsubscribe();
    };
  }, [loadStatus]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fireTrigger(typedPhrase.trim() || MASTER_TRIGGER_PHRASE, 'typed');
  };

  const lastRun = snapshot?.lastRun ?? null;

  return (
    <section
      data-testid="master-trigger-bar"
      className="border border-amber-500/40 rounded-xl bg-gradient-to-r from-slate-950 via-slate-900/95 to-slate-950 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
              <Zap className="w-3.5 h-3.5" />
              <span>Master Trigger Word</span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono text-white">&quot;{MASTER_TRIGGER_PHRASE}&quot;</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span
              className={`font-mono ${
                snapshot?.status === 'verified'
                  ? 'text-emerald-400'
                  : snapshot?.status === 'degraded'
                  ? 'text-amber-400'
                  : 'text-sky-400'
              }`}
            >
              {snapshot?.status === 'verified' && lastRun
                ? `VERIFIED #${lastRun.digestShort}`
                : snapshot?.status === 'degraded'
                ? 'CHECK'
                : 'ARMED'}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Mic className="w-3 h-3" />
              <span>Voice &amp; Typed Ready</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Say or type <span className="text-slate-200 font-medium">&quot;{MASTER_TRIGGER_PHRASE}&quot;</span> from
            any tab to run connectivity &amp; ML activation, combine the Phone &amp; AI Apps Hub,
            evolve Omega Prime 4.5 Nexus, seal YouTube VibeCheck, and verify SHA-256 baseline &amp;
            ledger chains in one command.
          </p>
        </div>

        <button
          type="button"
          data-testid="fire-master-trigger-btn"
          disabled={running}
          onClick={() => void fireTrigger(MASTER_TRIGGER_PHRASE, 'button')}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
          <span>{running ? 'Running Apex Vibe Check...' : `Fire "${MASTER_TRIGGER_PHRASE}"`}</span>
        </button>
      </div>

      {/* Type-to-trigger command bar */}
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Terminal className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            data-testid="master-trigger-input"
            value={typedPhrase}
            onChange={(e) => setTypedPhrase(e.target.value)}
            placeholder='Type "Apex vibe check" and press Enter...'
            className="w-full pl-9 pr-3 py-2 text-xs font-mono rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
        <button
          type="submit"
          data-testid="master-trigger-submit-btn"
          disabled={running}
          className="px-4 py-2 text-xs font-medium rounded-lg border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-60 text-amber-200 whitespace-nowrap cursor-pointer transition-colors"
        >
          Execute Trigger
        </button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-lg border border-rose-700/60 bg-rose-950/40 text-rose-200 text-xs"
        >
          {errorMsg}
        </div>
      )}

      {notice && !errorMsg && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-lg border border-emerald-700/50 bg-emerald-950/30 text-emerald-200 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Last execution stage breakdown */}
      {lastRun && lastRun.steps.length > 0 && (
        <div className="space-y-2.5 pt-1 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
            <span>
              Last Run: {lastRun.passedSteps}/{lastRun.totalSteps} stages · {lastRun.totalLatencyMs}ms · via {lastRun.source}
            </span>
            <span>
              {snapshot?.totalRuns ?? 1} total run(s) · #{lastRun.digestShort}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {lastRun.steps.map((step) => (
              <div
                key={step.id}
                className="border border-slate-800 rounded-lg bg-slate-950/70 px-3 py-2 flex items-start justify-between gap-2"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[11px] font-medium text-slate-100 truncate">
                    {step.label}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 leading-snug">
                    {step.detail}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-mono shrink-0 ${
                    step.status === 'pass' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {step.status === 'pass' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <AlertTriangle className="w-3 h-3" />
                  )}
                  <span>{step.status}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
