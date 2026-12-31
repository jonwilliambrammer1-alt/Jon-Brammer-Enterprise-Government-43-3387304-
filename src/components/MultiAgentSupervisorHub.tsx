import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Bot,
  Brain,
  Clock,
  Network,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  ArrowUpRight,
} from 'lucide-react';
import type {
  AgentId,
  AgentRecord,
  MultiAgentSupervisorState,
  SupervisorHealthSummary,
  SweepIntervalSec,
} from '../utils/multiAgentCore';
import {
  MULTI_AGENT_NETWORK_PROTOCOLS,
  type MultiAgentNetworkProtocolSpec,
} from '../utils/multiAgentLearning';

interface MultiAgentApiSnapshot {
  state: MultiAgentSupervisorState;
  health: SupervisorHealthSummary;
  protocolsCatalog?: MultiAgentNetworkProtocolSpec[];
}

const INTERVAL_OPTIONS: Array<{ value: SweepIntervalSec; label: string }> = [
  { value: 60, label: '1 min' },
  { value: 300, label: '5 min' },
  { value: 900, label: '15 min' },
  { value: 3600, label: '60 min' },
];

const STRATEGY_LABEL: Record<string, string> = {
  'deep-audit': 'Deep Audit',
  'balanced-sweep': 'Balanced',
  'fast-heartbeat': 'Heartbeat',
};

export interface MultiAgentSupervisorHubProps {
  onNavigateTab?: (tabId: AgentRecord['linkedTab']) => void;
}

export const MultiAgentSupervisorHub: React.FC<MultiAgentSupervisorHubProps> = ({
  onNavigateTab,
}) => {
  const [snapshot, setSnapshot] = useState<MultiAgentApiSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busySweep, setBusySweep] = useState(false);
  const [busyTrain, setBusyTrain] = useState(false);
  const [busyBriefing, setBusyBriefing] = useState(false);
  const [busyFeedbackId, setBusyFeedbackId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/multi-agents/status');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Unable to load multi-agent status.');
      setSnapshot(data as MultiAgentApiSnapshot);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to reach multi-agent supervisor.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    const poll = window.setInterval(fetchStatus, 15_000);
    return () => window.clearInterval(poll);
  }, [fetchStatus]);

  const handleRunSweep = async () => {
    setBusySweep(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/multi-agents/run-sweep', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Sweep failed.');
      setSnapshot(data as MultiAgentApiSnapshot);
      setNotice(`Sweep #${data.state.totalSweeps} completed · ML Gen ${data.state.learning?.learningGeneration ?? 0}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Manual sweep failed.');
    } finally {
      setBusySweep(false);
    }
  };

  const handleRunLearningCycle = async () => {
    setBusyTrain(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/multi-agents/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ epochs: 3 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Learning cycle failed.');
      setSnapshot(data as MultiAgentApiSnapshot);
      const gen = data.state.learning?.learningGeneration ?? 0;
      const conf = Math.round((data.state.learning?.averageConfidence ?? 0) * 100);
      setNotice(`Self-learning complete: Gen ${gen} (${conf}% confidence).`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Self-learning cycle failed.');
    } finally {
      setBusyTrain(false);
    }
  };

  const handleFeedback = async (agentId: AgentId, rating: 'helpful' | 'needs-tuning') => {
    setBusyFeedbackId(agentId);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/multi-agents/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId, rating }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not record feedback.');
      setSnapshot(data as MultiAgentApiSnapshot);
      setNotice(
        rating === 'helpful'
          ? 'Feedback recorded: reinforced strategy reward.'
          : 'Feedback recorded: lowered Q-value & raised attention.'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Feedback submission failed.');
    } finally {
      setBusyFeedbackId(null);
    }
  };

  const handleUpdateConfig = async (payload: {
    autoMaintenanceEnabled?: boolean;
    intervalSec?: SweepIntervalSec;
    agentId?: AgentId;
    enabled?: boolean;
  }) => {
    setErrorMsg(null);
    try {
      const res = await fetch('/api/multi-agents/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not update schedule.');
      setSnapshot(data as MultiAgentApiSnapshot);
      if (typeof payload.autoMaintenanceEnabled === 'boolean') {
        setNotice(
          payload.autoMaintenanceEnabled
            ? 'Automatic maintenance enabled.'
            : 'Automatic maintenance paused.'
        );
      } else if (payload.intervalSec) {
        setNotice(`Sweep interval updated to ${Math.round(payload.intervalSec / 60)} min.`);
      } else if (payload.agentId) {
        setNotice(payload.enabled ? 'Agent enabled.' : 'Agent paused.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Configuration update failed.');
    }
  };

  const handleGenerateBriefing = async () => {
    setBusyBriefing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/multi-agents/briefing', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not generate briefing.');
      setSnapshot((prev) => ({
        state: data.state,
        health: data.health,
        protocolsCatalog: prev?.protocolsCatalog,
      }));
      setNotice(
        data.source === 'gemini'
          ? 'Updated supervisor briefing with Gemini.'
          : 'Generated local summary briefing.'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Briefing request failed.');
    } finally {
      setBusyBriefing(false);
    }
  };

  if (loading && !snapshot) {
    return (
      <section
        data-testid="multi-agent-supervisor-hub"
        className="scroll-mt-32 lg:scroll-mt-24 bg-slate-950 text-slate-100 border border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div className="h-6 w-64 bg-slate-900 rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 bg-slate-900 rounded-lg animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  const state = snapshot?.state;
  const health = snapshot?.health;
  const learning = state?.learning;
  const mesh = state?.mesh;
  const protocols = snapshot?.protocolsCatalog ?? MULTI_AGENT_NETWORK_PROTOCOLS;

  return (
    <section
      data-testid="multi-agent-supervisor-hub"
      className="scroll-mt-32 lg:scroll-mt-24 bg-slate-950 text-slate-100 border border-slate-800 rounded-xl p-5 sm:p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Top-Tier Supervisor</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {health ? `${health.activeCount}/${state?.agents.length ?? 7} Agents Active` : 'Initializing'}
            </span>
            <span aria-hidden="true">·</span>
            <span>EIN {state?.certifications.entityEin ?? '43-3387304'}</span>
            {notice && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400">{notice}</span>
              </>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white flex items-center gap-2.5">
            <Bot className="w-5 h-5 text-sky-400 shrink-0" />
            <span>Autonomous Multi-Agent Supervisor</span>
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Runs online machine learning (EWMA anomaly detection, UCB1 bandit strategies, and
            adaptive attention weights) over a 12-protocol multi-agent networking mesh (FIPA-ACL,
            Contract Net, A2A, MCP, Raft consensus, Vector Clocks, SWIM gossip, and TCP AIMD),
            bound directly to your certifications and Gemini AI reasoning endpoints.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {state && (
            <>
              <button
                type="button"
                data-testid="toggle-auto-maintenance"
                aria-pressed={state.autoMaintenanceEnabled}
                onClick={() =>
                  handleUpdateConfig({ autoMaintenanceEnabled: !state.autoMaintenanceEnabled })
                }
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  state.autoMaintenanceEnabled
                    ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-300 hover:bg-emerald-950'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {state.autoMaintenanceEnabled ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{state.autoMaintenanceEnabled ? 'Auto-Maintain On' : 'Auto-Maintain Paused'}</span>
              </button>

              <label htmlFor="sweep-interval-select" className="sr-only">
                Automatic sweep interval
              </label>
              <select
                id="sweep-interval-select"
                value={state.intervalSec}
                onChange={(e) =>
                  handleUpdateConfig({ intervalSec: Number(e.target.value) as SweepIntervalSec })
                }
                className="pl-3 pr-7 py-2 text-xs font-medium bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-sky-500 cursor-pointer"
              >
                {INTERVAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Every {opt.label}
                  </option>
                ))}
              </select>
            </>
          )}

          <button
            type="button"
            data-testid="run-learning-cycle"
            disabled={busyTrain}
            onClick={handleRunLearningCycle}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-sky-700/70 bg-sky-950/60 hover:bg-sky-900/70 disabled:opacity-60 text-sky-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Brain className={`w-3.5 h-3.5 ${busyTrain ? 'animate-pulse' : ''}`} />
            <span>{busyTrain ? 'Training...' : 'Learn (+3 Epochs)'}</span>
          </button>

          <button
            type="button"
            data-testid="run-multi-agent-sweep"
            disabled={busySweep}
            onClick={handleRunSweep}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busySweep ? 'animate-spin' : ''}`} />
            <span>{busySweep ? 'Running...' : 'Run Sweep Now'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg border border-rose-700/60 bg-rose-950/40 text-rose-200 text-xs"
        >
          {errorMsg}
        </div>
      )}

      {state && health && (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">Supervisor Health</div>
              <div
                className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${
                  health.overallHealth >= 90
                    ? 'text-emerald-400'
                    : health.overallHealth >= 75
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {health.overallHealth}/100
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums">
                {health.nominalCount} nominal · {health.watchCount} watch · {state.certifications.totalPassed} certs
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">Self-Learning Gen</div>
              <div className="text-2xl font-semibold text-sky-400 font-mono tabular-nums mt-1">
                {learning?.learningGeneration ?? 0}
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums">
                {Math.round((learning?.averageConfidence ?? 0.25) * 100)}% conf · {learning?.anomaliesDetected ?? 0} anomal{(learning?.anomaliesDetected ?? 0) === 1 ? 'y' : 'ies'}
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">Raft & Mesh Quorum</div>
              <div className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
                T{mesh?.raft.term ?? 1}
                <span className="text-sm text-slate-500 font-normal"> · #{mesh?.raft.commitIndex ?? 0}</span>
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums">
                {mesh?.raft.quorumMet ? 'Quorum met' : 'Degraded'} · {mesh?.protocolCount ?? protocols.length} protocols
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">AIMD & Lamport Clock</div>
              <div className="text-xl sm:text-2xl font-semibold text-white font-mono tabular-nums whitespace-nowrap mt-1">
                cwnd {mesh?.aimd.cwnd ?? 2}
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums truncate">
                Tick {mesh?.lamportClock ?? 0} · {mesh?.osiAlignment.hardenedCoveragePct ?? 0}% OSI hardened
              </div>
            </div>
          </div>

          {/* Agent Roster Grid */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <span>Specialized Autonomous Agents</span>
              </h3>
              <span className="text-xs text-slate-400 tabular-nums">
                {state.certifications.cypherWorxPassed} CypherWorx ({state.certifications.totalCeu} CEUs) · {state.certifications.edovoPassed} Edovo · Next sweep{' '}
                {state.nextSweepAt ? new Date(state.nextSweepAt).toLocaleTimeString() : 'paused'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {state.agents.map((agent) => {
                const statusColor =
                  agent.status === 'nominal'
                    ? 'text-emerald-400'
                    : agent.status === 'watch'
                    ? 'text-amber-400'
                    : 'text-slate-500';
                const statusText =
                  agent.status === 'nominal'
                    ? 'Nominal'
                    : agent.status === 'watch'
                    ? 'Watch'
                    : 'Paused';
                const isSupervisor = agent.id === 'ai-orchestrator';
                const ml = learning?.agents?.[agent.id];
                const vTick = mesh?.vectorClock?.[agent.id] ?? 0;
                const gossipState = mesh?.gossipMembership?.[agent.id] ?? 'alive';

                return (
                  <article
                    key={agent.id}
                    className={`border rounded-lg p-4 flex flex-col justify-between gap-3 ${
                      isSupervisor
                        ? 'md:col-span-2 xl:col-span-3 border-sky-500/40 bg-slate-900/80'
                        : 'border-slate-800 bg-slate-900/50'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span>
                          {agent.tierLabel}
                          {isSupervisor ? ' · Raft Leader' : ''}
                        </span>
                        <span className={`font-medium ${statusColor} tabular-nums`}>
                          {statusText} · {agent.enabled ? `${agent.healthScore}/100` : 'Off'}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-white">{agent.name}</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">{agent.role}</p>
                      <p className="text-xs text-slate-300 leading-relaxed pt-1 border-t border-slate-800/80">
                        {agent.lastSummary}
                      </p>

                      {/* Online ML & Mesh Telemetry Line */}
                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-400 pt-1">
                        <span>
                          ML: <span className="text-sky-300">{STRATEGY_LABEL[ml?.selectedStrategy ?? 'balanced-sweep'] ?? 'Balanced'}</span>
                        </span>
                        <span>
                          Attn: <span className="text-slate-200">{Math.round((ml?.attentionWeight ?? 0.14) * 100)}%</span>
                        </span>
                        <span>
                          Q: <span className="text-slate-200">{(ml?.qValue ?? 0.5).toFixed(2)}</span>
                        </span>
                        <span>
                          VC: <span className="text-slate-200">{vTick}</span> ·{' '}
                          <span className={gossipState === 'alive' ? 'text-emerald-400' : gossipState === 'suspect' ? 'text-amber-400' : 'text-slate-500'}>
                            {gossipState}
                          </span>
                        </span>
                        {ml?.anomalyFlag && (
                          <span className="text-amber-400 font-semibold">
                            Anomaly (z={ml.lastZScore})
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <Award className="w-3 h-3 shrink-0" />
                        <span className="truncate">{agent.boundCertifications.join(' · ')}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-pressed={agent.enabled}
                          onClick={() =>
                            handleUpdateConfig({ agentId: agent.id, enabled: !agent.enabled })
                          }
                          className="px-2.5 py-1 text-xs font-medium rounded border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                        >
                          {agent.enabled ? 'Pause' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          data-testid={`feedback-up-${agent.id}`}
                          disabled={busyFeedbackId === agent.id}
                          onClick={() => handleFeedback(agent.id, 'helpful')}
                          title="Reinforce this agent's current strategy"
                          aria-label={`Mark ${agent.name} helpful`}
                          className="p-1.5 rounded border border-slate-800 bg-slate-950 text-slate-400 hover:text-emerald-400 hover:border-emerald-700/60 disabled:opacity-50 cursor-pointer"
                        >
                          <ThumbsUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-testid={`feedback-down-${agent.id}`}
                          disabled={busyFeedbackId === agent.id}
                          onClick={() => handleFeedback(agent.id, 'needs-tuning')}
                          title="Flag agent for tighter supervision and strategy exploration"
                          aria-label={`Flag ${agent.name} for tuning`}
                          className="p-1.5 rounded border border-slate-800 bg-slate-950 text-slate-400 hover:text-amber-400 hover:border-amber-700/60 disabled:opacity-50 cursor-pointer"
                        >
                          <ThumbsDown className="w-3 h-3" />
                        </button>
                      </div>

                      {onNavigateTab && (
                        <button
                          type="button"
                          onClick={() => onNavigateTab(agent.linkedTab)}
                          className="text-xs font-medium text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <span>Inspect</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Computer-Network Multi-Agent Protocols & Live Message Bus */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 border border-slate-800 rounded-lg bg-slate-900/50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Network className="w-4 h-4 text-sky-400" />
                  <span>Multi-Agent Network Protocols</span>
                </h3>
                <span className="text-xs text-slate-400 font-mono tabular-nums">
                  {protocols.length} active · {mesh?.osiAlignment.totalCatalogProtocols ?? 79} OSI refs
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-medium">
                      <th className="py-2 pr-3">Protocol</th>
                      <th className="py-2 pr-3 whitespace-nowrap">OSI Layer</th>
                      <th className="py-2 whitespace-nowrap">Security</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {protocols.map((proto) => (
                      <tr key={proto.id} className="align-top">
                        <td className="py-2 pr-3">
                          <div className="font-medium text-slate-100">{proto.name}</div>
                          <div className="text-[11px] text-slate-400 leading-snug">{proto.role}</div>
                        </td>
                        <td className="py-2 pr-3 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                          {proto.osiLayer}
                        </td>
                        <td className="py-2 text-[11px] text-emerald-400 whitespace-nowrap">
                          {proto.security}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-6 border border-slate-800 rounded-lg bg-slate-900/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2 whitespace-nowrap">
                  <Activity className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Protocol Message Bus</span>
                </h3>
                <span className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
                  {mesh?.totalMessages ?? 0} msgs · {mesh?.aimd.mode ?? 'slow-start'}
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/80">
                {!mesh || mesh.messages.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    Run a sweep to emit live Contract Net and FIPA-ACL protocol envelopes.
                  </p>
                ) : (
                  mesh.messages.slice(0, 14).map((msg) => (
                    <div key={msg.id} className="py-2.5 text-xs space-y-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-sky-300 font-medium">
                          {msg.performative}{' '}
                          <span className="text-slate-400 font-normal">({msg.protocol})</span>
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-slate-500">
                          L{msg.lamportTick} · {new Date(msg.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono truncate">
                        {msg.from} → {msg.to} · {msg.topic}
                      </div>
                      <div className="text-slate-200 leading-snug">{msg.payload}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Bottom Split: Briefing & Maintenance Log */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 border border-slate-800 rounded-lg bg-slate-900/50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  <span>Executive Briefing</span>
                </h3>
                <button
                  type="button"
                  data-testid="generate-agent-briefing"
                  disabled={busyBriefing}
                  onClick={handleGenerateBriefing}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-950 text-slate-100 hover:bg-slate-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {busyBriefing ? 'Updating...' : 'Generate Briefing'}
                </button>
              </div>
              {state.lastBriefing ? (
                <div className="space-y-2">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {state.lastBriefing.text}
                  </p>
                  <div className="text-xs text-slate-500 tabular-nums">
                    Source: {state.lastBriefing.source === 'gemini' ? 'Gemini AI' : 'Local summary'} ·{' '}
                    {new Date(state.lastBriefing.generatedAt).toLocaleString()}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 leading-relaxed">
                  Click Generate Briefing for a concise status report synthesized from the latest
                  autonomous sweep, ML learning generation, and networking consensus state.
                </p>
              )}
            </div>

            <div className="lg:col-span-7 border border-slate-800 rounded-lg bg-slate-900/50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-400" />
                  <span>Automated Sweep & Learning Log</span>
                </h3>
                <span className="text-xs text-slate-400 font-mono tabular-nums">
                  {state.logs.length} recent
                </span>
              </div>

              <div className="max-h-56 overflow-y-auto divide-y divide-slate-800/80">
                {state.logs.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    No maintenance sweeps recorded yet.
                  </p>
                ) : (
                  state.logs.slice(0, 12).map((entry) => (
                    <div key={entry.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-slate-200">{entry.summary}</div>
                        <div className="text-slate-500 font-mono tabular-nums">
                          {new Date(entry.timestamp).toLocaleTimeString()} · {entry.trigger} ·{' '}
                          {entry.activeAgents} active
                        </div>
                      </div>
                      <span
                        className={`font-mono tabular-nums font-medium shrink-0 ${
                          entry.overallHealth >= 90 ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {entry.overallHealth}/100
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Scheduled sweeps, online ML updates (Welford/EWMA anomaly baselines, UCB1 bandit
            strategy selection, Q-value attention weighting), and distributed coordination protocols
            (Raft, Vector Clocks, Contract Net, FIPA-ACL, SWIM gossip, TCP AIMD) run locally inside
            the server process while the app host is active (they pause if a serverless host sleeps
            or restarts). Agents perform safe, read-only local checks and do not modify external
            accounts or networks.
          </p>
        </>
      )}
    </section>
  );
};
