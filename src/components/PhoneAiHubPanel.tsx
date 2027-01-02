import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Copy,
  ExternalLink,
  Layers,
  ListPlus,
  Plus,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  buildAiLaunchUrlWithPrompt,
  buildUnifiedAiPromptHandoff,
  type HubAppCategory,
  type PhoneAiHubSnapshot,
} from '../utils/phoneAiHubCore';
import type { BuildNetworkNode } from '../utils/frameworkNetworkCore';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';

export interface PhoneAiHubPanelProps {
  onSyncUpdates?: (payload: {
    unifiedServer?: UnifiedServerSnapshot | null;
  }) => void;
  onNavigateTab?: (tabId: NonNullable<BuildNetworkNode['linkedTab']>) => void;
}

type FilterView = 'all' | 'phone' | 'ai' | 'workspace-ai' | 'linked';

const NAVIGABLE_TABS = new Set<string>([
  'multi-agents',
  'network-protocols',
  'live-camera',
  'laview',
  'threat-matrix',
  'ein-compliance',
  'gemini-super-intel',
  'vault',
  'firmware',
  'burn-notice',
  'agency-burn-noticer',
  'hyper-ml-core',
  'framework-network',
  'youtube',
]);

const CUSTOM_CATEGORIES: Array<{ value: HubAppCategory; label: string }> = [
  { value: 'communication', label: 'Communication' },
  { value: 'media', label: 'Media & Video' },
  { value: 'productivity', label: 'Productivity' },
  { value: 'navigation', label: 'Navigation' },
  { value: 'finance', label: 'Finance' },
  { value: 'social', label: 'Social' },
  { value: 'assistant', label: 'AI Assistant' },
  { value: 'creative-ai', label: 'Creative AI' },
  { value: 'dev-ai', label: 'Dev / Coding AI' },
];

export const PhoneAiHubPanel: React.FC<PhoneAiHubPanelProps> = ({
  onSyncUpdates,
  onNavigateTab,
}) => {
  const [hub, setHub] = useState<PhoneAiHubSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterView, setFilterView] = useState<FilterView>('all');

  // Shared prompt handoff state
  const [sharedPrompt, setSharedPrompt] = useState(
    'Coordinate my next launch steps across my unified workspace and connected mobile & AI tools.'
  );
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Add / bulk import state
  const [importTab, setImportTab] = useState<'single' | 'bulk'>('single');
  const [appName, setAppName] = useState('');
  const [appKind, setAppKind] = useState<'phone' | 'ai'>('phone');
  const [appCategory, setAppCategory] = useState<HubAppCategory>('productivity');
  const [appUrl, setAppUrl] = useState('');
  const [appDesc, setAppDesc] = useState('');
  const [bulkKind, setBulkKind] = useState<'phone' | 'ai'>('phone');
  const [bulkText, setBulkText] = useState('');

  const loadHub = useCallback(async () => {
    try {
      const res = await fetch('/api/phone-ai-hub/status', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data?.hub) throw new Error(data?.error || 'Could not load app hub.');
      setHub(data.hub as PhoneAiHubSnapshot);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to reach Mobile & AI Apps Hub.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHub();
    if (typeof EventSource === 'undefined') return;
    const stream = new EventSource('/api/unified-server/stream');
    const onHub = (ev: MessageEvent) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed?.hubName) setHub(parsed as PhoneAiHubSnapshot);
      } catch {
        // Ignore malformed SSE payload
      }
    };
    stream.addEventListener('phone-ai-hub', onHub);
    return () => {
      stream.removeEventListener('phone-ai-hub', onHub);
      stream.close();
    };
  }, [loadHub]);

  const handleToggle = async (appId: string, nextLinked: boolean) => {
    setBusy(appId);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/phone-ai-hub/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId, linked: nextLinked }),
      });
      const data = await res.json();
      if (!res.ok || !data?.hub) throw new Error(data?.error || 'Toggle failed.');
      setHub(data.hub as PhoneAiHubSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not update app link status.');
    } finally {
      setBusy(null);
    }
  };

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('add');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/phone-ai-hub/apps/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: appName.trim(),
          kind: appKind,
          category: appCategory,
          launchUrl: appUrl.trim() || undefined,
          description: appDesc.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.hub) throw new Error(data?.error || 'Could not add app.');
      setHub(data.hub as PhoneAiHubSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      setAppName('');
      setAppUrl('');
      setAppDesc('');
      setNotice(`Added "${data.added?.name ?? 'app'}" and linked it to the hub.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to add custom app.');
    } finally {
      setBusy(null);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('bulk');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/phone-ai-hub/apps/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: bulkKind, appList: bulkText }),
      });
      const data = await res.json();
      if (!res.ok || !data?.hub) throw new Error(data?.error || 'Bulk import failed.');
      setHub(data.hub as PhoneAiHubSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      setBulkText('');
      setNotice(`Imported ${data.importedCount} ${bulkKind} app(s) into your hub.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Bulk app import failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleRemove = async (id: string) => {
    setBusy(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/phone-ai-hub/apps/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data?.hub) throw new Error(data?.error || 'Could not remove app.');
      setHub(data.hub as PhoneAiHubSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      setNotice('Removed custom app from hub.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to remove custom app.');
    } finally {
      setBusy(null);
    }
  };

  const handleCombine = async () => {
    setBusy('combine');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/phone-ai-hub/combine', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data?.hub) throw new Error(data?.error || 'Combine failed.');
      setHub(data.hub as PhoneAiHubSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      setNotice(
        `Combined ${data.hub.counts.phoneLinked} phone + ${data.hub.counts.aiLinked} AI + ${data.hub.counts.workspaceAiLinked} workspace AI engines into Omega Prime 4.5 Nexus (#${data.hub.combineState.digestShort}).`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not combine apps into build.');
    } finally {
      setBusy(null);
    }
  };

  const fullPromptText = useMemo(() => {
    if (!hub) return sharedPrompt;
    return buildUnifiedAiPromptHandoff({
      userPrompt: sharedPrompt,
      targetName: hub.targetName,
      nexusSummaryLine: `Mobile & AI Hub: ${hub.counts.phoneLinked} phone apps, ${hub.counts.aiLinked} external AI apps, ${hub.counts.workspaceAiLinked} build AI engines (${hub.combineState.combined ? `sealed #${hub.combineState.digestShort}` : 'ready'}).`,
      linkedPhoneNames: hub.apps.filter((a) => a.kind === 'phone' && a.linked).map((a) => a.name),
      linkedAiNames: hub.apps
        .filter((a) => (a.kind === 'ai' || a.kind === 'workspace-ai') && a.linked)
        .map((a) => a.name),
    });
  }, [hub, sharedPrompt]);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(fullPromptText);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      setErrorMsg('Clipboard access unavailable — select and copy the prompt manually.');
    }
  };

  const filteredApps = useMemo(() => {
    if (!hub) return [];
    if (filterView === 'linked') return hub.apps.filter((a) => a.linked);
    if (filterView === 'all') return hub.apps;
    return hub.apps.filter((a) => a.kind === filterView);
  }, [hub, filterView]);

  const linkedExternalAiApps = useMemo(
    () => hub?.apps.filter((a) => a.kind === 'ai' && a.linked && a.launchUrl) ?? [],
    [hub]
  );

  if (loading && !hub) {
    return (
      <section
        data-testid="phone-ai-hub-panel"
        className="border border-slate-800 rounded-xl bg-slate-950/90 p-5"
      >
        <div className="h-6 w-64 bg-slate-900 rounded animate-pulse" />
      </section>
    );
  }

  return (
    <section
      data-testid="phone-ai-hub-panel"
      className="border border-violet-500/35 rounded-xl bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900/90 p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-violet-300 font-medium">Mobile &amp; AI Ecosystem Bridge</span>
            <span aria-hidden="true">·</span>
            <span>Target: {hub?.targetName ?? 'Jon William Brammer'}</span>
            {hub?.combineState.combined && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-emerald-400">
                  Combined #{hub.combineState.digestShort}
                </span>
              </>
            )}
          </div>
          <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-white flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-violet-400 shrink-0" />
            <span>Phone Apps &amp; AI Apps Unified Hub</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Because web browsers cannot scan or read apps installed on your personal phone, toggle
            the apps you use below or paste your own app list to bring them together with all AI
            apps and this build&apos;s built-in AI engines, then seal the combined hub into Omega
            Prime 4.5 Nexus.
          </p>
        </div>

        <button
          type="button"
          data-testid="phone-ai-combine-btn"
          disabled={busy !== null}
          onClick={handleCombine}
          className="px-4 py-2 text-xs font-medium rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shrink-0"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{busy === 'combine' ? 'Combining...' : 'Combine & Lock Into Build'}</span>
        </button>
      </div>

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
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {hub && (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Phone Apps Linked</div>
              <div className="text-xl sm:text-2xl font-semibold text-white font-mono tabular-nums mt-0.5">
                {hub.counts.phoneLinked}
                <span className="text-sm text-slate-500 font-normal"> / {hub.counts.phoneTotal}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Device launcher registry</div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">External AI Apps</div>
              <div className="text-xl sm:text-2xl font-semibold text-violet-300 font-mono tabular-nums mt-0.5">
                {hub.counts.aiLinked}
                <span className="text-sm text-slate-500 font-normal"> / {hub.counts.aiTotal}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Unified prompt handoff</div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Build AI Engines</div>
              <div className="text-xl sm:text-2xl font-semibold text-emerald-400 font-mono tabular-nums mt-0.5">
                {hub.counts.workspaceAiLinked}
                <span className="text-sm text-slate-500 font-normal">
                  {' '}
                  / {hub.counts.workspaceAiTotal}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Always active on server</div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Combined Hub Seal</div>
              <div className="text-lg sm:text-xl font-semibold text-cyan-400 font-mono tabular-nums mt-1">
                {hub.combineState.combined ? `#${hub.combineState.digestShort}` : 'Ready'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {hub.counts.totalLinked} total linked
              </div>
            </div>
          </div>

          {/* Unified AI Prompt Handoff */}
          <div className="border border-slate-800 rounded-lg bg-slate-900/45 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <Bot className="w-4 h-4 text-violet-400 shrink-0" />
                <span>Unified AI Prompt Handoff</span>
              </h4>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedPrompt ? 'Copied!' : 'Copy Full Context'}</span>
              </button>
            </div>
            <textarea
              rows={2}
              value={sharedPrompt}
              onChange={(e) => setSharedPrompt(e.target.value)}
              placeholder="Write one task to share across your linked AI apps..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
            />
            <div className="flex flex-wrap items-center gap-2">
              {linkedExternalAiApps.slice(0, 8).map((app) => {
                const href = buildAiLaunchUrlWithPrompt(app, fullPromptText) || app.launchUrl!;
                return (
                  <a
                    key={app.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-violet-500/40 bg-violet-500/10 hover:bg-violet-500/20 text-violet-200 inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Open {app.name}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Add Custom Phone / AI App or Bulk Paste */}
          <div className="border border-slate-800 rounded-lg bg-slate-900/45 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <ListPlus className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Add Your Phone or AI Apps</span>
              </h4>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setImportTab('single')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                    importTab === 'single'
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Single App
                </button>
                <button
                  type="button"
                  onClick={() => setImportTab('bulk')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                    importTab === 'bulk'
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Paste App List
                </button>
              </div>
            </div>

            {importTab === 'single' ? (
              <form onSubmit={handleAddSingle} className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <input
                  type="text"
                  required
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="App name (e.g. Notion, Cash App, Character AI)"
                  className="md:col-span-4 px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
                <select
                  value={appKind}
                  onChange={(e) => setAppKind(e.target.value as 'phone' | 'ai')}
                  className="md:col-span-2 px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-violet-500"
                >
                  <option value="phone">Phone App</option>
                  <option value="ai">AI App</option>
                </select>
                <select
                  value={appCategory}
                  onChange={(e) => setAppCategory(e.target.value as HubAppCategory)}
                  className="md:col-span-2 px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-violet-500"
                >
                  {CUSTOM_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="url"
                  value={appUrl}
                  onChange={(e) => setAppUrl(e.target.value)}
                  placeholder="Optional https:// link"
                  className="md:col-span-4 px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
                <input
                  type="text"
                  value={appDesc}
                  onChange={(e) => setAppDesc(e.target.value)}
                  placeholder="Optional short note on how you use this app"
                  className="md:col-span-9 px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
                <button
                  type="submit"
                  disabled={busy !== null}
                  className="md:col-span-3 px-3 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{busy === 'add' ? 'Adding...' : 'Add & Link'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleBulkImport} className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-400">Import as:</span>
                  <select
                    value={bulkKind}
                    onChange={(e) => setBulkKind(e.target.value as 'phone' | 'ai')}
                    className="px-2.5 py-1.5 text-xs rounded-md bg-slate-950 border border-slate-700 text-slate-100"
                  >
                    <option value="phone">Phone Apps</option>
                    <option value="ai">AI Apps</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  required
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Paste app names separated by commas or new lines (max 30)..."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
                <button
                  type="submit"
                  disabled={busy !== null}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  <span>{busy === 'bulk' ? 'Importing...' : 'Import All Into Hub'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Filterable App Grid */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-white">
                Connected Apps Directory ({filteredApps.length}/{hub.counts.totalApps})
              </h4>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'linked', label: 'Linked' },
                    { id: 'phone', label: 'Phone' },
                    { id: 'ai', label: 'AI Apps' },
                    { id: 'workspace-ai', label: 'Build AI' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilterView(opt.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                      filterView === opt.id
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredApps.map((app) => (
                <div
                  key={app.id}
                  data-testid={`hub-app-${app.id}`}
                  className={`border rounded-lg p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                    app.linked
                      ? 'border-violet-500/35 bg-slate-950/90'
                      : 'border-slate-800 bg-slate-950/55'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{app.name}</div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {app.kind === 'workspace-ai'
                            ? 'build AI engine'
                            : app.kind === 'ai'
                            ? 'external AI'
                            : 'phone app'}{' '}
                          · {app.category}
                        </div>
                      </div>
                      {app.kind === 'workspace-ai' ? (
                        <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                          Always On
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy === app.id}
                          onClick={() => handleToggle(app.id, !app.linked)}
                          className={`px-2 py-0.5 rounded text-[10px] font-medium border cursor-pointer shrink-0 transition-colors ${
                            app.linked
                              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                              : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {app.linked ? 'Linked' : 'Link'}
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">{app.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/70 text-[11px]">
                    <div className="flex items-center gap-2">
                      {app.launchUrl && (
                        <a
                          href={app.launchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-violet-300 hover:text-violet-200 inline-flex items-center gap-1"
                        >
                          <span>Launch</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {app.linkedTab && NAVIGABLE_TABS.has(app.linkedTab) && onNavigateTab && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigateTab(
                              app.linkedTab as NonNullable<BuildNetworkNode['linkedTab']>
                            )
                          }
                          className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Open Tab</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {!app.builtIn && (
                      <button
                        type="button"
                        disabled={busy === app.id}
                        onClick={() => handleRemove(app.id)}
                        className="text-rose-400 hover:text-rose-300 inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
