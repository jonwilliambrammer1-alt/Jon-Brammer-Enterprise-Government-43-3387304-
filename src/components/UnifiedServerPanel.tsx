import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Copy,
  Download,
  Globe,
  RefreshCw,
  Rocket,
  Server,
  ShieldCheck,
} from 'lucide-react';
import type { BuildNetworkNode, FrameworkSnapshot } from '../utils/frameworkNetworkCore';
import type { LiveConnectivitySnapshot } from '../utils/networkConnectorsCore';
import type { BurnNoticeAiSnapshot } from '../utils/burnNoticeAiCore';
import type { AiRiseSnapshot } from '../utils/aiRiseCore';
import {
  DEFAULT_LAUNCH_TARGET_NAME,
  type UnifiedServerSnapshot,
} from '../utils/unifiedServerCore';

export interface UnifiedServerPanelProps {
  externalSnapshot?: UnifiedServerSnapshot | null;
  onSyncUpdates?: (payload: {
    unifiedServer?: UnifiedServerSnapshot;
    aiRise?: AiRiseSnapshot;
    connectivity?: LiveConnectivitySnapshot;
    framework?: FrameworkSnapshot;
    burnNoticeAi?: BurnNoticeAiSnapshot;
  }) => void;
  onNavigateTab?: (tabId: NonNullable<BuildNetworkNode['linkedTab']>) => void;
}

const STATUS_CLASS: Record<string, string> = {
  online: 'text-emerald-400',
  configured: 'text-sky-400',
  degraded: 'text-amber-400',
  offline: 'text-rose-400',
};

const STATUS_LABEL: Record<string, string> = {
  online: 'Online',
  configured: 'Configured',
  degraded: 'Degraded',
  offline: 'Offline',
};

function formatUptime(uptimeSec: number): string {
  const hrs = Math.floor(uptimeSec / 3600);
  const mins = Math.floor((uptimeSec % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${Math.max(0, uptimeSec)}s`;
}

export const UnifiedServerPanel: React.FC<UnifiedServerPanelProps> = ({
  externalSnapshot,
  onSyncUpdates,
  onNavigateTab,
}) => {
  const [snapshot, setSnapshot] = useState<UnifiedServerSnapshot | null>(externalSnapshot ?? null);
  const [streamState, setStreamState] = useState<'connecting' | 'connected' | 'offline'>('connecting');
  const [syncing, setSyncing] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [targetNameInput, setTargetNameInput] = useState(
    externalSnapshot?.launchState?.targetName || DEFAULT_LAUNCH_TARGET_NAME
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRoutes, setShowRoutes] = useState(false);

  useEffect(() => {
    if (externalSnapshot) {
      setSnapshot(externalSnapshot);
      if (externalSnapshot.launchState?.targetName) {
        setTargetNameInput(externalSnapshot.launchState.targetName);
      }
    }
  }, [externalSnapshot]);

  const loadSnapshot = useCallback(async () => {
    try {
      const res = await fetch('/api/unified-server/status');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load unified server status.');
      if (data.unifiedServer) {
        setSnapshot(data.unifiedServer as UnifiedServerSnapshot);
      }
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to reach unified server status.');
    }
  }, []);

  useEffect(() => {
    loadSnapshot();

    if (typeof EventSource === 'undefined') {
      setStreamState('offline');
      return;
    }

    const source = new EventSource('/api/unified-server/stream');
    source.onopen = () => setStreamState('connected');
    source.addEventListener('snapshot', (event) => {
      try {
        const parsed = JSON.parse((event as MessageEvent).data) as UnifiedServerSnapshot;
        setSnapshot(parsed);
        setStreamState('connected');
      } catch {
        // ignore malformed event
      }
    });
    source.addEventListener('sync', (event) => {
      try {
        const parsed = JSON.parse((event as MessageEvent).data) as UnifiedServerSnapshot;
        setSnapshot(parsed);
        if (parsed.launchState?.targetName) {
          setTargetNameInput(parsed.launchState.targetName);
        }
        setStreamState('connected');
      } catch {
        // ignore malformed event
      }
    });
    source.addEventListener('launch', (event) => {
      try {
        const parsed = JSON.parse((event as MessageEvent).data) as UnifiedServerSnapshot;
        setSnapshot(parsed);
        if (parsed.launchState?.targetName) {
          setTargetNameInput(parsed.launchState.targetName);
        }
        setStreamState('connected');
      } catch {
        // ignore malformed event
      }
    });
    source.addEventListener('heartbeat', (event) => {
      try {
        const beat = JSON.parse((event as MessageEvent).data) as Partial<UnifiedServerSnapshot>;
        setSnapshot((prev) =>
          prev
            ? {
                ...prev,
                generatedAt: beat.generatedAt ?? prev.generatedAt,
                posture: beat.posture ?? prev.posture,
                readinessScore: beat.readinessScore ?? prev.readinessScore,
                servicesOnline: beat.servicesOnline ?? prev.servicesOnline,
                servicesTotal: beat.servicesTotal ?? prev.servicesTotal,
                onlineLinksCount: beat.onlineLinksCount ?? prev.onlineLinksCount,
                totalLinksCount: beat.totalLinksCount ?? prev.totalLinksCount,
                uptimeSec: beat.uptimeSec ?? prev.uptimeSec,
                memoryRssMb: beat.memoryRssMb ?? prev.memoryRssMb,
                activeStreamWatchers: beat.activeStreamWatchers ?? prev.activeStreamWatchers,
              }
            : prev
        );
        setStreamState('connected');
      } catch {
        // ignore malformed heartbeat
      }
    });
    source.onerror = () => setStreamState('offline');

    return () => {
      source.close();
    };
  }, [loadSnapshot]);

  const handleSyncAll = async () => {
    setSyncing(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/unified-server/sync-all', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Unified sync failed.');
      if (data.unifiedServer) setSnapshot(data.unifiedServer as UnifiedServerSnapshot);
      onSyncUpdates?.({
        unifiedServer: data.unifiedServer,
        connectivity: data.connectivity,
        framework: data.framework,
        burnNoticeAi: data.burnNoticeAi,
      });
      setNotice(
        data.unifiedServer?.lastSyncSummary ||
          'Synced all 15 subsystems and linked online networks.'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to sync unified server.');
    } finally {
      setSyncing(false);
    }
  };

  const handleFullLaunch = async () => {
    setLaunching(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/unified-server/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetName: targetNameInput.trim() || DEFAULT_LAUNCH_TARGET_NAME,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Full-on launch failed.');
      if (data.unifiedServer) {
        const nextSnap = data.unifiedServer as UnifiedServerSnapshot;
        setSnapshot(nextSnap);
        setTargetNameInput(nextSnap.launchState?.targetName || DEFAULT_LAUNCH_TARGET_NAME);
      }
      onSyncUpdates?.({
        unifiedServer: data.unifiedServer,
        aiRise: data.aiRise,
        connectivity: data.connectivity,
        framework: data.framework,
        burnNoticeAi: data.burnNoticeAi,
      });
      setNotice(
        data.unifiedServer?.launchState?.lastLaunchSummary ||
          `Full-on launch executed for "${targetNameInput.trim() || DEFAULT_LAUNCH_TARGET_NAME}".`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to execute full-on launch.');
    } finally {
      setLaunching(false);
    }
  };

  const handleCopyHealthUrl = async () => {
    const url =
      snapshot?.publicOrigin
        ? `${snapshot.publicOrigin}/api/unified-server/health`
        : `${window.location.origin}/api/unified-server/health`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice(`Copied live health URL: ${url}`);
    } catch {
      setNotice(`Health endpoint: ${url}`);
    }
  };

  const handleExportManifest = async () => {
    try {
      const res = await fetch('/api/unified-server/manifest');
      const data = await res.json();
      if (!res.ok) throw new Error('Could not export manifest.');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `apex-unified-server-manifest-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setNotice('Exported Unified Master Server manifest JSON.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Manifest export failed.');
    }
  };

  return (
    <section
      data-testid="unified-server-panel"
      aria-label="Unified Master Server and Online Network Hub"
      className="border border-slate-800 rounded-xl bg-slate-900/60 p-4 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-sky-400 font-medium">Single Express Host</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Port {snapshot?.port ?? 3000}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                streamState === 'connected'
                  ? 'text-emerald-400 font-medium'
                  : streamState === 'connecting'
                  ? 'text-amber-400'
                  : 'text-slate-400'
              }
            >
              {streamState === 'connected'
                ? 'Live Stream Connected'
                : streamState === 'connecting'
                ? 'Connecting Stream…'
                : 'Stream Reconnecting'}
            </span>
            {snapshot && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {snapshot.activeStreamWatchers} watcher{snapshot.activeStreamWatchers === 1 ? '' : 's'}
                </span>
              </>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Unified Master Server &amp; Online Network Hub</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Consolidates all {snapshot?.servicesTotal ?? 17} backend subsystems,{' '}
            {snapshot?.routeGroupCount ?? 21} route groups, live SSE streams, and safe read-only
            online network checks into one Express server running on port 3000.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="unified-server-sync-btn"
            disabled={syncing}
            onClick={handleSyncAll}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing All…' : 'Sync All & Link Online'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyHealthUrl}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Health URL</span>
          </button>
          <button
            type="button"
            onClick={handleExportManifest}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Manifest</span>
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
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="break-words">{notice}</span>
        </div>
      )}

      {/* Launch Target Control Bar */}
      <div
        data-testid="unified-launch-bar"
        className="border border-emerald-800/60 bg-slate-950/80 rounded-lg p-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={
                snapshot?.launchState?.mode === 'full-launch'
                  ? 'text-emerald-400 font-semibold'
                  : 'text-amber-400 font-semibold'
              }
            >
              {snapshot?.launchState?.mode === 'full-launch' ? 'FULL LAUNCH ACTIVE' : 'LAUNCH STANDBY'}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-300 font-medium break-words">
              Target: {snapshot?.launchState?.targetName ?? DEFAULT_LAUNCH_TARGET_NAME}
            </span>
            {snapshot?.launchState && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono text-sky-400 tabular-nums">
                  {snapshot.launchState.aiBuildsOnline}/{snapshot.launchState.aiBuildsTotal} AI builds online
                </span>
              </>
            )}
          </div>
          <p className="text-[11px] text-slate-400 leading-snug break-words">
            {snapshot?.launchState?.lastLaunchSummary ??
              `Target "${DEFAULT_LAUNCH_TARGET_NAME}" bound across all AI builds inside this server.`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <input
            type="text"
            aria-label="Launch target name"
            data-testid="unified-launch-target-input"
            value={targetNameInput}
            onChange={(e) => setTargetNameInput(e.target.value)}
            maxLength={80}
            placeholder={DEFAULT_LAUNCH_TARGET_NAME}
            className="px-3 py-2 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 sm:w-52"
          />
          <button
            type="button"
            data-testid="unified-full-launch-btn"
            disabled={launching || syncing}
            onClick={handleFullLaunch}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Rocket className={`w-3.5 h-3.5 ${launching ? 'animate-pulse' : ''}`} />
            <span>{launching ? 'Launching All…' : 'Full-On Launch'}</span>
          </button>
        </div>
      </div>

      {snapshot ? (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Unified Server Score</div>
              <div
                className={`text-xl font-semibold font-mono tabular-nums mt-1 ${
                  snapshot.readinessScore >= 90
                    ? 'text-emerald-400'
                    : snapshot.readinessScore >= 75
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {snapshot.readinessScore}
                <span className="text-xs font-normal text-slate-500"> / 100</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 capitalize">
                Posture: {snapshot.posture}
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Subsystems Integrated</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">
                {snapshot.servicesOnline}
                <span className="text-xs font-normal text-slate-500"> / {snapshot.servicesTotal}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                {snapshot.routeGroupCount} route groups mounted
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Online Networks Linked</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-sky-400 mt-1">
                {snapshot.onlineLinksCount}
                <span className="text-xs font-normal text-slate-500"> / {snapshot.totalLinksCount}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {snapshot.totalLinksCount > 1 ? 'Self + allowlisted HTTPS' : 'Click Sync All to probe'}
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Host Runtime &amp; Integrity</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">
                {snapshot.memoryRssMb.toFixed(0)} MB
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                up {formatUptime(snapshot.uptimeSec)} · {snapshot.integrityVerified}/{snapshot.integrityTotal} SHA-256
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">{snapshot.lastSyncSummary}</p>

          {/* Split: All 15 Subsystems + Linked Online Networks */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7 border border-slate-800 rounded-lg bg-slate-950/50 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-sky-400" />
                  <span>All Integrated Subsystems ({snapshot.servicesTotal})</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setShowRoutes((prev) => !prev)}
                  className="text-[11px] text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
                >
                  {showRoutes ? 'Hide Route Map' : `Show ${snapshot.routeGroupCount} Route Groups`}
                </button>
              </div>

              {showRoutes && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800/80 text-[11px]">
                  {snapshot.routeGroups.map((rg) => (
                    <div key={rg.prefix} className="min-w-0">
                      <div className="font-mono text-sky-300 truncate">{rg.prefix}</div>
                      <div className="text-slate-400 truncate">
                        {rg.label} · {rg.transport}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-medium">
                      <th className="py-1.5 pr-3">Service</th>
                      <th className="hidden sm:table-cell py-1.5 pr-3 whitespace-nowrap">API Prefix</th>
                      <th className="py-1.5 whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {snapshot.services.map((svc) => (
                      <tr key={svc.id}>
                        <td className="py-2 pr-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-slate-100">{svc.name}</span>
                            {svc.linkedTab && onNavigateTab && (
                              <button
                                type="button"
                                onClick={() => onNavigateTab(svc.linkedTab!)}
                                className="text-sky-400 hover:text-sky-300 cursor-pointer shrink-0"
                                aria-label={`Open ${svc.name}`}
                              >
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 leading-snug">{svc.detail}</div>
                        </td>
                        <td className="hidden sm:table-cell py-2 pr-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                          {svc.apiPrefix}
                        </td>
                        <td className={`py-2 text-[11px] font-medium whitespace-nowrap ${STATUS_CLASS[svc.status] ?? 'text-slate-400'}`}>
                          {STATUS_LABEL[svc.status] ?? svc.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="xl:col-span-5 border border-slate-800 rounded-lg bg-slate-950/50 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Linked Online Networks ({snapshot.totalLinksCount})</span>
                </h4>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {snapshot.onlineLinksCount} ready
                </span>
              </div>

              <div className="divide-y divide-slate-800/70">
                {snapshot.onlineLinks.map((link) => (
                  <div key={link.id} className="py-2 space-y-0.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-slate-100 leading-snug">{link.name}</span>
                      <span
                        className={`text-[11px] font-medium shrink-0 ${
                          STATUS_CLASS[link.status] ?? 'text-slate-400'
                        }`}
                      >
                        {STATUS_LABEL[link.status] ?? link.status}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-sky-300/90 break-all">
                      {link.endpointLabel}
                    </div>
                    <div className="text-[11px] text-slate-400 leading-snug">
                      {link.detail}
                      {link.latencyMs > 0 ? ` · ${link.latencyMs} ms` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="h-24 rounded-lg bg-slate-950/60 animate-pulse" />
      )}

      <p className="text-[11px] text-slate-500 leading-relaxed">
        All subsystems run inside this single Express server (port 3000) with zero exposed API
        keys. Online network links only probe fixed, read-only public HTTPS endpoints and this
        server&apos;s own health route.
      </p>
    </section>
  );
};
