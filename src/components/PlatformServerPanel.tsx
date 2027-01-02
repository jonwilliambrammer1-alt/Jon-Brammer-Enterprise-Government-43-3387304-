import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  FileJson,
  Layers,
  Lock,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type { BuildNetworkNode, FrameworkSnapshot } from '../utils/frameworkNetworkCore';
import type { LiveConnectivitySnapshot } from '../utils/networkConnectorsCore';
import type { BurnNoticeAiSnapshot } from '../utils/burnNoticeAiCore';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';
import type { AiRiseSnapshot } from '../utils/aiRiseCore';
import type { PlatformServerSnapshot } from '../utils/platformServerCore';

export interface PlatformServerPanelProps {
  onSyncUpdates?: (payload: {
    unifiedServer?: UnifiedServerSnapshot;
    aiRise?: AiRiseSnapshot;
    connectivity?: LiveConnectivitySnapshot;
    framework?: FrameworkSnapshot;
    burnNoticeAi?: BurnNoticeAiSnapshot;
  }) => void;
  onNavigateTab?: (tabId: NonNullable<BuildNetworkNode['linkedTab']>) => void;
}

interface ProbeCheck {
  id: string;
  label: string;
  path: string;
  status: 'pass' | 'degraded';
  latencyMs: number;
  detail: string;
}

function formatUptime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${Math.max(0, sec)}s`;
}

export const PlatformServerPanel: React.FC<PlatformServerPanelProps> = ({
  onSyncUpdates,
  onNavigateTab,
}) => {
  const [platform, setPlatform] = useState<PlatformServerSnapshot | null>(null);
  const [probeChecks, setProbeChecks] = useState<ProbeCheck[] | null>(null);
  const [busy, setBusy] = useState<'activate' | 'probe' | 'lockin' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/platform/status');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load platform server status.');
      if (data.platform) setPlatform(data.platform as PlatformServerSnapshot);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to reach platform server endpoint.');
    }
  }, []);

  useEffect(() => {
    loadStatus();
    if (typeof EventSource === 'undefined') return;
    const source = new EventSource('/api/unified-server/stream');
    source.addEventListener('platform', (event) => {
      try {
        const parsed = JSON.parse((event as MessageEvent).data) as PlatformServerSnapshot;
        setPlatform(parsed);
      } catch {
        // ignore malformed event
      }
    });
    return () => source.close();
  }, [loadStatus]);

  const handleActivate = async () => {
    setBusy('activate');
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/platform/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetName: platform?.activation.targetName || 'Jon William Brammer',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Platform activation failed.');
      if (data.platform) setPlatform(data.platform as PlatformServerSnapshot);
      onSyncUpdates?.({
        unifiedServer: data.unifiedServer,
        aiRise: data.aiRise,
        connectivity: data.connectivity,
        framework: data.framework,
        burnNoticeAi: data.burnNoticeAi,
      });
      setNotice(
        data.platform?.activation?.lastActivationSummary ||
          'Platform server applied and synchronized across all 5 service planes.'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to activate platform server.');
    } finally {
      setBusy(null);
    }
  };

  const handleRunProbe = async () => {
    setBusy('probe');
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/platform/probe', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Platform self-check failed.');
      if (data.platform) setPlatform(data.platform as PlatformServerSnapshot);
      if (Array.isArray(data.checks)) setProbeChecks(data.checks as ProbeCheck[]);
      setNotice(`Platform self-check passed ${data.passed ?? 0}/${data.total ?? 0} core endpoint checks.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to run platform self-check.');
    } finally {
      setBusy(null);
    }
  };

  const handleLockInVibeCheck = async () => {
    setBusy('lockin');
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/youtube/vibe-check/lock-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetName: platform?.activation.targetName || 'Jon William Brammer',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not lock Build One into VibeCheck.');
      if (data.platform) setPlatform(data.platform as PlatformServerSnapshot);
      onSyncUpdates?.({
        unifiedServer: data.unifiedServer,
        aiRise: data.aiRise,
        connectivity: data.connectivity,
        framework: data.framework,
        burnNoticeAi: data.burnNoticeAi,
      });
      setNotice(
        data.lock?.summary ||
          'Build One locked into YouTube VibeCheck AI with SHA-256 verification.'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to lock Build One into VibeCheck.');
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadJson = async (endpoint: string, filename: string, label: string) => {
    try {
      const res = await fetch(endpoint);
      const data = await res.json();
      if (!res.ok) throw new Error(`Could not fetch ${label}.`);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      setNotice(`Exported ${label}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || `Failed to export ${label}.`);
    }
  };

  const handleCopyPath = async (relPath: string) => {
    const fullUrl = `${platform?.publicOrigin || window.location.origin}${relPath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setNotice(`Copied endpoint URL: ${fullUrl}`);
    } catch {
      setNotice(`Endpoint: ${fullUrl}`);
    }
  };

  return (
    <section
      data-testid="platform-server-panel"
      aria-label="APEX-SYNAPSE Platform Server Console"
      className="border border-sky-800/60 rounded-xl bg-slate-900/70 p-4 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-semibold">
              {platform?.activation.mode === 'active' ? 'PLATFORM ACTIVE' : 'PLATFORM READY'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-sky-400">v{platform?.schemaVersion ?? '2.0.0'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-300 font-medium break-words">
              Target: {platform?.activation.targetName ?? 'Jon William Brammer'}
            </span>
            {platform && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {platform.runtime.nodeVersion} · up {formatUptime(platform.runtime.uptimeSec)}
                </span>
              </>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-400 shrink-0" />
            <span>APEX-SYNAPSE Platform Server</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Runs the entire build as one unified platform server—organizing all{' '}
            {platform?.totals.servicesTotal ?? 18} subsystems and{' '}
            {platform?.totals.routeGroups ?? 22} route groups into 5 service planes with standard{' '}
            <span className="font-mono text-slate-300">/.well-known/apex-platform.json</span>{' '}
            discovery, OpenAPI 3.1.0 contract, live SSE telemetry, and internal self-checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="platform-activate-btn"
            disabled={busy !== null}
            onClick={handleActivate}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Zap className={`w-3.5 h-3.5 ${busy === 'activate' ? 'animate-pulse' : ''}`} />
            <span>{busy === 'activate' ? 'Applying…' : 'Apply Platform Server'}</span>
          </button>
          <button
            type="button"
            data-testid="platform-lockin-vibecheck-btn"
            disabled={busy !== null}
            onClick={handleLockInVibeCheck}
            className="px-3 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Lock className={`w-3.5 h-3.5 ${busy === 'lockin' ? 'animate-pulse' : ''}`} />
            <span>{busy === 'lockin' ? 'Locking…' : 'Lock In → VibeCheck'}</span>
          </button>
          <button
            type="button"
            data-testid="platform-probe-btn"
            disabled={busy !== null}
            onClick={handleRunProbe}
            className="px-3 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy === 'probe' ? 'animate-spin' : ''}`} />
            <span>{busy === 'probe' ? 'Checking…' : 'Run Self-Check'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              handleDownloadJson(
                '/api/platform/openapi.json',
                'apex-platform-openapi-3.1.json',
                'OpenAPI 3.1.0 spec'
              )
            }
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <FileJson className="w-3.5 h-3.5 text-sky-400" />
            <span>OpenAPI JSON</span>
          </button>
          <button
            type="button"
            onClick={() =>
              handleDownloadJson(
                '/.well-known/apex-platform.json',
                'apex-platform-discovery.json',
                'Discovery JSON'
              )
            }
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <FileJson className="w-3.5 h-3.5 text-emerald-400" />
            <span>Discovery</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-lg border border-rose-700/60 bg-rose-950/40 text-rose-200 text-xs break-words"
        >
          {errorMsg}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-lg border border-emerald-700/50 bg-emerald-950/30 text-emerald-200 text-xs flex items-center gap-2"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="break-words">{notice}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Platform Readiness</div>
          <div
            className={`text-xl font-semibold font-mono tabular-nums mt-1 ${
              (platform?.readinessScore ?? 0) >= 90 ? 'text-emerald-400' : 'text-sky-400'
            }`}
          >
            {platform?.readinessScore ?? '—'}
            {platform ? <span className="text-xs text-slate-500 font-normal"> / 100</span> : null}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 capitalize">
            Posture: {platform?.posture ?? 'loading'}
          </div>
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Service Planes</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">
            {platform?.totals.planesOnline ?? 0}
            <span className="text-xs text-slate-500 font-normal"> / {platform?.totals.planesTotal ?? 5}</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {platform?.totals.servicesOnline ?? 0}/{platform?.totals.servicesTotal ?? 18} subsystems
          </div>
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">API Route Groups</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-sky-400 mt-1">
            {platform?.totals.routeGroups ?? 22}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {platform?.totals.onlineLinksCount ?? 0}/{platform?.totals.totalLinksCount ?? 0} online links
          </div>
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
          <div className="text-[11px] text-slate-400">Requests Served</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">
            {platform?.runtime.apiRequestsTotal ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {platform?.runtime.apiErrorsTotal ?? 0} 5xx · {platform?.runtime.memoryRssMb ?? 0} MB RSS
          </div>
        </div>
      </div>

      {/* 5 Platform Service Planes */}
      {platform && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {platform.planes.map((plane) => (
            <div
              key={plane.id}
              className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white leading-tight">{plane.name}</span>
                  <span
                    className={`text-[11px] font-mono tabular-nums font-medium shrink-0 ${
                      plane.status === 'online' ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {plane.readinessPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      plane.status === 'online' ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${plane.readinessPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{plane.description}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                <span className="font-mono text-slate-400 tabular-nums">
                  {plane.servicesOnline}/{plane.servicesTotal} svcs · {plane.routeGroupCount} routes
                </span>
                {plane.linkedTab && onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(plane.linkedTab!)}
                    aria-label={`Open ${plane.name}`}
                    className="text-sky-400 hover:text-sky-300 cursor-pointer shrink-0"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Discovery Endpoints & Probe Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-6 border border-slate-800 rounded-lg bg-slate-950/60 p-3.5 space-y-2.5">
          <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-sky-400" />
            <span>Platform Endpoints &amp; Contracts</span>
          </h4>
          <div className="divide-y divide-slate-800/80">
            {(platform?.endpoints ?? []).map((ep) => (
              <div key={ep.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-emerald-400 uppercase shrink-0">
                      {ep.method}
                    </span>
                    <span className="font-medium text-slate-100 truncate">{ep.label}</span>
                  </div>
                  <div className="font-mono text-[11px] text-sky-300 break-all">{ep.path}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyPath(ep.path)}
                  aria-label={`Copy ${ep.label} URL`}
                  className="p-1.5 rounded-md border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-100 cursor-pointer shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-6 border border-slate-800 rounded-lg bg-slate-950/60 p-3.5 space-y-2.5">
          <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Internal Platform Self-Check</span>
          </h4>
          {probeChecks ? (
            <div className="divide-y divide-slate-800/80">
              {probeChecks.map((check) => (
                <div key={check.id} className="py-2 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-medium text-slate-100">{check.label}</div>
                    <div className="text-[11px] text-slate-400 break-words">{check.detail}</div>
                  </div>
                  <div className="text-right shrink-0 font-mono text-[11px]">
                    <div className={check.status === 'pass' ? 'text-emerald-400' : 'text-amber-400'}>
                      {check.status === 'pass' ? 'PASS' : 'CHECK'}
                    </div>
                    <div className="text-slate-500 tabular-nums">{check.latencyMs}ms</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 leading-relaxed py-3">
              Click <span className="text-slate-200 font-medium">Run Self-Check</span> to verify all
              6 core platform contracts (health, discovery document, OpenAPI 3.1.0 spec, AI Rise
              matrix, YouTube VibeCheck, and burn-notice audit chains) in-process.
            </p>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Operates inside this single Express server host on port 3000 with same-origin mutation
        guards, rate limiting, and allowlisted read-only HTTPS checks. No secrets or private keys
        are exposed through discovery or OpenAPI documents.
      </p>
    </section>
  );
};
