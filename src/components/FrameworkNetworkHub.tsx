import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Download,
  Globe,
  Lock,
  Network,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  getLinksForNode,
  type BuildNetworkNode,
  type FrameworkSnapshot,
} from '../utils/frameworkNetworkCore';
import type { LiveConnectivitySnapshot } from '../utils/networkConnectorsCore';
import type { BurnNoticeAiSnapshot } from '../utils/burnNoticeAiCore';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';
import type { AiRiseSnapshot } from '../utils/aiRiseCore';
import { BurnNoticeAiPanel } from './BurnNoticeAiPanel';
import { UnifiedServerPanel } from './UnifiedServerPanel';
import { AiRisePanel } from './AiRisePanel';
import { YouTubeVibeCheckPanel } from './YouTubeVibeCheckPanel';
import { PlatformServerPanel } from './PlatformServerPanel';
import { OmegaNexusPanel } from './OmegaNexusPanel';
import { PhoneAiHubPanel } from './PhoneAiHubPanel';
import { MasterTriggerBar } from './MasterTriggerBar';
import { TalkieRadioPanel } from './TalkieRadioPanel';
import { PublicSafetyScannerPanel } from './PublicSafetyScannerPanel';
import { DeviceProfilePanel } from './DeviceProfilePanel';
import { GovProvisioningServerPanel } from './GovProvisioningServerPanel';

export interface FrameworkNetworkHubProps {
  onNavigateTab?: (tabId: NonNullable<BuildNetworkNode['linkedTab']>) => void;
}

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  'spa-pwa': { x: 92, y: 95 },
  'camera-safety': { x: 92, y: 265 },
  'api-gateway': { x: 255, y: 180 },
  'security-shield': { x: 465, y: 52 },
  'platform-server': { x: 465, y: 116 },
  'unified-server': { x: 465, y: 180 },
  'gemini-proxy': { x: 465, y: 244 },
  'osi-policy-core': { x: 465, y: 308 },
  'multi-agent-mesh': { x: 675, y: 52 },
  'omega-nexus-core': { x: 675, y: 116 },
  'ai-rise-core': { x: 675, y: 180 },
  'youtube-vibecheck': { x: 675, y: 244 },
  'burn-notice-ai': { x: 675, y: 308 },
  'local-vault': { x: 865, y: 86 },
  'cert-store': { x: 865, y: 180 },
  'youtube-direct': { x: 865, y: 274 },
};

export const FrameworkNetworkHub: React.FC<FrameworkNetworkHubProps> = ({
  onNavigateTab,
}) => {
  const [snapshot, setSnapshot] = useState<FrameworkSnapshot | null>(null);
  const [connectivity, setConnectivity] = useState<LiveConnectivitySnapshot | null>(null);
  const [burnNoticeAi, setBurnNoticeAi] = useState<BurnNoticeAiSnapshot | null>(null);
  const [unifiedServer, setUnifiedServer] = useState<UnifiedServerSnapshot | null>(null);
  const [aiRise, setAiRise] = useState<AiRiseSnapshot | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('ai-rise-core');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'verify' | 'lock' | 'connect' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const [fwRes, connRes, burnRes] = await Promise.all([
        fetch('/api/framework/status'),
        fetch('/api/framework/connections'),
        fetch('/api/burn-notice-ai/status'),
      ]);
      const fwData = await fwRes.json();
      if (!fwRes.ok) throw new Error(fwData?.error || 'Unable to load framework status.');
      setSnapshot(fwData as FrameworkSnapshot);
      if (connRes.ok) {
        const connData = await connRes.json();
        if (connData?.snapshot) {
          setConnectivity(connData.snapshot as LiveConnectivitySnapshot);
        }
      }
      if (burnRes.ok) {
        const burnData = await burnRes.json();
        if (burnData?.metrics) {
          setBurnNoticeAi({
            metrics: burnData.metrics,
            lastReport: burnData.lastReport ?? null,
            advisoryConnectivity: burnData.advisoryConnectivity,
          });
        }
      }
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to reach framework status endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleConnectAndActivate = async () => {
    setBusy('connect');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/framework/connect-and-activate', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Connection & ML activation failed.');
      if (data.connectivity) setConnectivity(data.connectivity as LiveConnectivitySnapshot);
      if (data.framework) setSnapshot(data.framework as FrameworkSnapshot);
      if (data.burnNoticeAi) setBurnNoticeAi(data.burnNoticeAi as BurnNoticeAiSnapshot);
      setNotice(
        data.connectivity?.mlActivationSummary || 'Connected live probes and activated ML calibration.'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not run live connectivity & ML activation.');
    } finally {
      setBusy(null);
    }
  };

  const handleVerify = async () => {
    setBusy('verify');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/framework/verify', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Verification failed.');
      setSnapshot(data as FrameworkSnapshot);
      setNotice(
        data.driftCount === 0 && data.missingCount === 0
          ? `All ${data.verifiedCount} core files match the locked SHA-256 baseline.`
          : `Detected ${data.driftCount} changed and ${data.missingCount} missing file(s).`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Verification request failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleLockBaseline = async () => {
    setBusy('lock');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/framework/lock-baseline', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not lock baseline.');
      setSnapshot(data as FrameworkSnapshot);
      setNotice(`Locked new SHA-256 baseline across ${data.totalFilesChecked} core files.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lock baseline request failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleExportManifest = () => {
    if (!snapshot) return;
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `apex-framework-manifest-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice('Exported framework & network manifest JSON.');
  };

  const selectedNode = useMemo(
    () => snapshot?.nodes.find((n) => n.id === selectedNodeId) ?? snapshot?.nodes[0] ?? null,
    [snapshot, selectedNodeId]
  );

  const selectedLinks = useMemo(() => {
    if (!snapshot || !selectedNode) return { inbound: [], outbound: [] };
    return getLinksForNode(selectedNode.id, snapshot.links);
  }, [snapshot, selectedNode]);

  if (loading && !snapshot) {
    return (
      <section
        data-testid="framework-network-hub"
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

  return (
    <section
      data-testid="framework-network-hub"
      className="scroll-mt-32 lg:scroll-mt-24 bg-slate-950 text-slate-100 border border-slate-800 rounded-xl p-5 sm:p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Architecture Control Plane</span>
            <span aria-hidden="true">·</span>
            <span>Manifest v{snapshot?.manifestVersion ?? '1.0.0'}</span>
            {notice && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400">{notice}</span>
              </>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-sky-400 shrink-0" />
            <span>Build Framework & Internal Network</span>
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Maps the unified software framework, ordered boot sequence, live SHA-256 core module
            integrity baseline, and internal service network connecting every subsystem inside this
            build.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="connect-activate-ml-btn"
            disabled={busy !== null}
            onClick={handleConnectAndActivate}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Globe className={`w-3.5 h-3.5 ${busy === 'connect' ? 'animate-spin' : ''}`} />
            <span>{busy === 'connect' ? 'Connecting...' : 'Connect & Activate ML'}</span>
          </button>
          <button
            type="button"
            data-testid="verify-framework-btn"
            disabled={busy !== null}
            onClick={handleVerify}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy === 'verify' ? 'animate-spin' : ''}`} />
            <span>{busy === 'verify' ? 'Verifying...' : 'Verify Integrity'}</span>
          </button>
          <button
            type="button"
            data-testid="lock-baseline-btn"
            disabled={busy !== null}
            onClick={handleLockBaseline}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{busy === 'lock' ? 'Locking...' : 'Lock Baseline'}</span>
          </button>
          <button
            type="button"
            data-testid="export-manifest-btn"
            onClick={handleExportManifest}
            disabled={!snapshot}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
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

      {snapshot && (
        <>
          {/* Master Trigger Word ("Apex vibe check") */}
          <MasterTriggerBar
            onSyncUpdates={(payload) => {
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
              if (payload.aiRise) setAiRise(payload.aiRise);
              if (payload.connectivity) setConnectivity(payload.connectivity);
              if (payload.framework) setSnapshot(payload.framework);
              if (payload.burnNoticeAi) setBurnNoticeAi(payload.burnNoticeAi);
            }}
          />

          {/* Talkie Radio & Standby Gate (Trigger Word or Phone Call Wake) */}
          <TalkieRadioPanel
            onSyncUpdates={(payload) => {
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
            }}
          />

          {/* Public Safety Scanner & Law Enforcement Equipment Reference */}
          <PublicSafetyScannerPanel
            onSyncUpdates={(payload) => {
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
            }}
          />

          {/* Samsung Galaxy A37 5G (SM-A376U) Workspace Device Profile */}
          <DeviceProfilePanel
            onSyncUpdates={(payload) => {
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
            }}
          />

          {/* B2G & International Cellular Provisioning Server */}
          <GovProvisioningServerPanel
            onSyncUpdates={(payload) => {
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
            }}
          />

          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">Framework Readiness</div>
              <div
                className={`text-xl sm:text-2xl font-semibold font-mono tabular-nums mt-1 ${
                  snapshot.readinessScore >= 90
                    ? 'text-emerald-400'
                    : snapshot.readinessScore >= 75
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {snapshot.readinessScore}/100
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums">
                {snapshot.summary.layerCount} layers · uptime {Math.floor(snapshot.summary.nodeUptimeSec / 60)}m
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">SHA-256 Integrity</div>
              <div className="text-xl sm:text-2xl font-semibold text-sky-400 font-mono tabular-nums mt-1">
                {snapshot.verifiedCount}
                <span className="text-sm text-slate-500 font-normal"> / {snapshot.totalFilesChecked}</span>
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums">
                {snapshot.driftCount} changed · {snapshot.missingCount} missing
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">Internal Network</div>
              <div className="text-xl sm:text-2xl font-semibold text-white font-mono tabular-nums mt-1">
                {snapshot.summary.nodeCount} nodes
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums">
                {snapshot.summary.linkCount} directed links
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">Boot Pipeline</div>
              <div className="text-xl sm:text-2xl font-semibold text-emerald-400 font-mono tabular-nums mt-1">
                {snapshot.summary.criticalStagesReady}
                <span className="text-sm text-slate-500 font-normal"> / {snapshot.summary.totalCriticalStages}</span>
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums">
                critical stages ready
              </div>
            </div>
          </div>

          {/* Interactive Topology Map + Inspector */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-8 border border-slate-800 rounded-lg bg-slate-900/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Network className="w-4 h-4 text-sky-400" />
                  <span>Internal Build Network Topology</span>
                </h3>
                <span className="text-xs text-slate-400">
                  Select a node to inspect routes & encryption
                </span>
              </div>

              <div className="overflow-x-auto">
                <svg
                  viewBox="0 0 960 360"
                  role="img"
                  aria-label="Internal build network topology diagram"
                  className="w-full min-w-[680px] h-auto rounded-lg bg-slate-950/80 border border-slate-800/80"
                >
                  {/* Zone labels */}
                  <text x="92" y="22" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                    CLIENT
                  </text>
                  <text x="255" y="22" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                    EDGE
                  </text>
                  <text x="465" y="22" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                    SERVER CORE
                  </text>
                  <text x="675" y="22" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                    AI MESH
                  </text>
                  <text x="865" y="22" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                    DATA
                  </text>

                  {/* Directed links */}
                  {snapshot.links.map((link) => {
                    const p1 = NODE_POSITIONS[link.from];
                    const p2 = NODE_POSITIONS[link.to];
                    if (!p1 || !p2) return null;
                    const active =
                      selectedNode?.id === link.from || selectedNode?.id === link.to;
                    return (
                      <line
                        key={link.id}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke={active ? '#38bdf8' : '#334155'}
                        strokeWidth={active ? 2.2 : 1.2}
                        strokeOpacity={active ? 0.95 : 0.6}
                      />
                    );
                  })}

                  {/* Nodes */}
                  {snapshot.nodes.map((node) => {
                    const pos = NODE_POSITIONS[node.id];
                    if (!pos) return null;
                    const isSelected = selectedNode?.id === node.id;
                    const connected =
                      isSelected ||
                      selectedLinks.inbound.some((l) => l.from === node.id) ||
                      selectedLinks.outbound.some((l) => l.to === node.id);

                    return (
                      <g
                        key={node.id}
                        transform={`translate(${pos.x - 62}, ${pos.y - 24})`}
                        onClick={() => setSelectedNodeId(node.id)}
                        className="cursor-pointer"
                      >
                        <rect
                          width="124"
                          height="48"
                          rx="8"
                          fill={isSelected ? '#0c4a6e' : '#0f172a'}
                          stroke={
                            isSelected
                              ? '#38bdf8'
                              : connected
                              ? '#64748b'
                              : '#1e293b'
                          }
                          strokeWidth={isSelected ? 2 : 1.2}
                        />
                        <text
                          x="62"
                          y="22"
                          textAnchor="middle"
                          className="fill-slate-100 text-[11px] font-semibold"
                        >
                          {node.shortName}
                        </text>
                        <text
                          x="62"
                          y="37"
                          textAnchor="middle"
                          className="fill-slate-400 text-[9px] font-mono uppercase"
                        >
                          {node.layer}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Selected Node Inspector */}
            <div className="xl:col-span-4 border border-slate-800 rounded-lg bg-slate-900/50 p-4 flex flex-col justify-between gap-4">
              {selectedNode ? (
                <>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-mono uppercase text-sky-400">
                          {selectedNode.zone} · {selectedNode.layer}
                        </div>
                        <h4 className="text-base font-semibold text-white mt-0.5">
                          {selectedNode.name}
                        </h4>
                      </div>
                      {selectedNode.linkedTab && onNavigateTab && (
                        <button
                          type="button"
                          onClick={() => onNavigateTab(selectedNode.linkedTab!)}
                          className="text-xs font-medium text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{selectedNode.role}</p>

                    <div className="text-[11px] text-slate-400">
                      <span className="font-medium text-slate-300">Protocols:</span>{' '}
                      {selectedNode.protocols.join(' · ')}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      <div className="text-xs font-medium text-slate-300">
                        Connected Links ({selectedLinks.inbound.length} in · {selectedLinks.outbound.length} out)
                      </div>
                      <div className="max-h-48 overflow-y-auto divide-y divide-slate-800/80">
                        {[...selectedLinks.inbound, ...selectedLinks.outbound].map((link) => {
                          const isIn = link.to === selectedNode.id;
                          return (
                            <div key={link.id} className="py-2 text-[11px] space-y-0.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-sky-300">
                                  {isIn ? `← ${link.from}` : `→ ${link.to}`}
                                </span>
                                <span className="text-emerald-400">{link.encryption}</span>
                              </div>
                              <div className="text-slate-300">
                                {link.protocol} · {link.osiLayer}
                              </div>
                              <div className="text-slate-500">{link.authBoundary}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400">Select a node in the diagram to inspect it.</p>
              )}
            </div>
          </div>

          {/* Bottom Split: Boot Pipeline + SHA-256 Integrity Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 border border-slate-800 rounded-lg bg-slate-900/50 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <span>Ordered Boot Pipeline</span>
              </h3>
              <div className="divide-y divide-slate-800/80">
                {snapshot.bootStages.map((stage) => (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setSelectedNodeId(stage.nodeId)}
                    className="w-full text-left py-2.5 flex items-start justify-between gap-3 hover:bg-slate-800/30 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-medium text-slate-100">
                        <span className="font-mono text-slate-500 mr-1.5">
                          {String(stage.order).padStart(2, '0')}
                        </span>
                        {stage.name}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-snug">
                        {stage.responsibility}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
                        stage.status === 'ready' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {stage.status === 'ready' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      <span>{stage.status === 'ready' ? 'Ready' : 'Check'}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 border border-slate-800 rounded-lg bg-slate-900/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">
                  Core Module Integrity (SHA-256)
                </h3>
                <span className="text-xs text-slate-400 font-mono tabular-nums">
                  {snapshot.integrityBaselineLocked ? 'Baseline locked' : 'Uninitialized'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-medium">
                      <th className="py-2 pr-3">Module</th>
                      <th className="py-2 pr-3 whitespace-nowrap">SHA-256</th>
                      <th className="py-2 pr-3 whitespace-nowrap">Size</th>
                      <th className="py-2 whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {snapshot.integrityChecks.map((check) => (
                      <tr key={check.id}>
                        <td className="py-2 pr-3">
                          <div className="font-medium text-slate-100">{check.label}</div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {check.relativePath}
                          </div>
                        </td>
                        <td className="py-2 pr-3 font-mono text-[11px] text-sky-300 whitespace-nowrap">
                          {check.sha256Short}
                        </td>
                        <td className="py-2 pr-3 font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                          {check.exists ? `${Math.round(check.bytes / 1024 * 10) / 10} KB` : '—'}
                        </td>
                        <td className="py-2 text-[11px] font-medium whitespace-nowrap">
                          <span
                            className={
                              check.status === 'verified'
                                ? 'text-emerald-400'
                                : check.status === 'changed'
                                ? 'text-amber-400'
                                : 'text-rose-400'
                            }
                          >
                            {check.status === 'verified'
                              ? 'Verified'
                              : check.status === 'changed'
                              ? 'Changed'
                              : 'Missing'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* APEX-SYNAPSE Platform Server Console */}
          {/* Omega Prime 4.5 Nexus — Unifying Capstone & ML Core Engine */}
          <OmegaNexusPanel
            onSyncUpdates={(payload) => {
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
              if (payload.aiRise) setAiRise(payload.aiRise);
              if (payload.connectivity) setConnectivity(payload.connectivity);
              if (payload.framework) setSnapshot(payload.framework);
              if (payload.burnNoticeAi) setBurnNoticeAi(payload.burnNoticeAi);
            }}
            onNavigateTab={onNavigateTab}
          />

          {/* Phone Apps & AI Apps Unified Hub */}
          <PhoneAiHubPanel
            onSyncUpdates={(payload) => {
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
            }}
            onNavigateTab={onNavigateTab}
          />

          <PlatformServerPanel
            onSyncUpdates={(payload) => {
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
              if (payload.aiRise) setAiRise(payload.aiRise);
              if (payload.connectivity) setConnectivity(payload.connectivity);
              if (payload.framework) setSnapshot(payload.framework);
              if (payload.burnNoticeAi) setBurnNoticeAi(payload.burnNoticeAi);
            }}
            onNavigateTab={onNavigateTab}
          />

          {/* Unified Master Server & Online Network Hub */}
          <UnifiedServerPanel
            externalSnapshot={unifiedServer}
            onSyncUpdates={(payload) => {
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
              if (payload.aiRise) setAiRise(payload.aiRise);
              if (payload.connectivity) setConnectivity(payload.connectivity);
              if (payload.framework) setSnapshot(payload.framework);
              if (payload.burnNoticeAi) setBurnNoticeAi(payload.burnNoticeAi);
            }}
            onNavigateTab={onNavigateTab}
          />

          {/* Rise of Artificial Intelligence & Evolution Matrix */}
          <AiRisePanel
            externalSnapshot={aiRise}
            onSyncUpdates={(payload) => {
              if (payload.aiRise) setAiRise(payload.aiRise);
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
              if (payload.connectivity) setConnectivity(payload.connectivity);
              if (payload.framework) setSnapshot(payload.framework);
              if (payload.burnNoticeAi) setBurnNoticeAi(payload.burnNoticeAi);
            }}
            onNavigateTab={onNavigateTab}
          />

          {/* YouTube Labs VibeCheck AI Coach */}
          <YouTubeVibeCheckPanel
            onSyncUpdates={(payload) => {
              if (payload.unifiedServer) setUnifiedServer(payload.unifiedServer);
            }}
            onNavigateTab={onNavigateTab}
          />

          {/* Unified Burn Notice & All-Agency AI Supervisor */}
          <BurnNoticeAiPanel
            externalSnapshot={burnNoticeAi}
            onSyncUpdates={(payload) => {
              if (payload.burnNoticeAi) setBurnNoticeAi(payload.burnNoticeAi);
              if (payload.connectivity) setConnectivity(payload.connectivity);
              if (payload.framework) setSnapshot(payload.framework);
            }}
            onNavigateTab={
              onNavigateTab
                ? (tabId) => {
                    if (tabId !== 'framework-network') {
                      onNavigateTab(tabId);
                    }
                  }
                : undefined
            }
          />

          {/* Live Internet Connections & ML Activation */}
          <div className="border border-slate-800 rounded-lg bg-slate-900/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Live Internet & Build Connections</span>
              </h3>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {connectivity
                  ? `${connectivity.onlineCount + connectivity.configuredCount}/${connectivity.totalConnectors} active · ${connectivity.reachabilityPct}% · ${connectivity.averageLatencyMs}ms avg`
                  : 'Ready to probe allowlisted endpoints'}
              </span>
            </div>

            {connectivity ? (
              <>
                <p className="text-xs text-sky-300 leading-relaxed">
                  {connectivity.mlActivationSummary}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-medium">
                        <th className="py-2 pr-3">Connection</th>
                        <th className="hidden sm:table-cell py-2 pr-3 whitespace-nowrap">Protocol</th>
                        <th className="py-2 pr-3 whitespace-nowrap">Latency</th>
                        <th className="py-2 whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {connectivity.connectors.map((conn) => (
                        <tr key={conn.id}>
                          <td className="py-2 pr-3">
                            <div className="font-medium text-slate-100">{conn.name}</div>
                            <div className="text-[11px] text-slate-400 leading-snug">
                              {conn.detail}
                            </div>
                            <div className="sm:hidden text-[10px] font-mono text-slate-500 mt-0.5">
                              {conn.protocol}
                            </div>
                          </td>
                          <td className="hidden sm:table-cell py-2 pr-3 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                            {conn.protocol}
                          </td>
                          <td className="py-2 pr-3 font-mono text-[11px] text-slate-300 tabular-nums whitespace-nowrap">
                            {conn.latencyMs > 0 ? `${conn.latencyMs} ms` : '—'}
                          </td>
                          <td className="py-2 text-[11px] font-medium whitespace-nowrap">
                            <span
                              className={
                                conn.status === 'online'
                                  ? 'text-emerald-400'
                                  : conn.status === 'configured'
                                  ? 'text-sky-400'
                                  : conn.status === 'degraded'
                                  ? 'text-amber-400'
                                  : 'text-rose-400'
                              }
                            >
                              {conn.status === 'online'
                                ? 'Online'
                                : conn.status === 'configured'
                                ? 'Configured'
                                : conn.status === 'degraded'
                                ? 'Degraded'
                                : 'Offline'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed">
                Click <span className="text-slate-200 font-medium">Connect &amp; Activate ML</span>{' '}
                to verify safe allowlisted HTTPS endpoints (public internet, GitHub status, PyPI ML
                ecosystem, CISA KEV &amp; NIST NVD advisory feeds, Gemini API, and Firestore edge)
                alongside local build &amp; burn-notice services and feed their metrics directly
                into the multi-agent self-learning engine.
              </p>
            )}
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            This control plane reflects the application&apos;s real software architecture, live
            server-side SHA-256 digests over local project files, and internal service routing
            boundaries. External probes are limited to safe, allowlisted public HTTPS endpoints and
            do not access private networks, cellular carriers, or unauthorized accounts.
          </p>
        </>
      )}
    </section>
  );
};
