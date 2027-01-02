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
  Search,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  AI_CATEGORY_LABELS,
  AI_CATEGORY_ORDER,
  buildAiLaunchUrlWithPrompt,
  buildUnifiedAiPromptHandoff,
  filterHubApps,
  type HubAppCategory,
  type PhoneAiHubSnapshot,
} from '../utils/phoneAiHubCore';
import type { BuildNetworkNode } from '../utils/frameworkNetworkCore';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';
import { subscribeUnifiedStream } from '../utils/unifiedStreamClient';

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
  { value: 'google-ai', label: 'Google AI' },
  { value: 'assistant', label: 'AI Assistant' },
  { value: 'search-ai', label: 'Search & Research AI' },
  { value: 'ai-builders', label: 'AI App Builders' },
  { value: 'dev-ai', label: 'Code & IDEs' },
  { value: 'image-ai', label: 'Image & Design AI' },
  { value: 'video-ai', label: 'Video AI' },
  { value: 'audio-ai', label: 'Audio & Voice AI' },
  { value: 'open-local-ai', label: 'Open & Local AI' },
  { value: 'agents-automation', label: 'Agents & Automation' },
  { value: 'productivity-ai', label: 'Productivity AI' },
  { value: 'communication', label: 'Communication' },
  { value: 'media', label: 'Media & Video' },
  { value: 'productivity', label: 'Productivity (Phone)' },
  { value: 'navigation', label: 'Navigation' },
  { value: 'finance', label: 'Finance' },
  { value: 'social', label: 'Social' },
];

const INITIAL_VISIBLE_COUNT = 24;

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
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllCards, setShowAllCards] = useState(false);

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
    return subscribeUnifiedStream('phone-ai-hub', (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed?.hubName) setHub(parsed as PhoneAiHubSnapshot);
      } catch {
        // Ignore malformed SSE payload
      }
    });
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

  const handleBulkToggle = async (
    scope: 'all-ai' | 'category' | 'all',
    linked: boolean,
    category?: string
  ) => {
    const busyKey = scope === 'category' ? `bulk-${category}` : `bulk-${scope}-${linked}`;
    setBusy(busyKey);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/phone-ai-hub/bulk-toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope, linked, category }),
      });
      const data = await res.json();
      if (!res.ok || !data?.hub) throw new Error(data?.error || 'Batch update failed.');
      setHub(data.hub as PhoneAiHubSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      const label =
        scope === 'category' && category
          ? AI_CATEGORY_LABELS[category as keyof typeof AI_CATEGORY_LABELS] || category
          : scope === 'all-ai'
          ? 'AI apps'
          : 'apps';
      setNotice(
        `${linked ? 'Linked' : 'Unlinked'} ${data.updatedCount} ${label} in your hub.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not apply batch app link update.');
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
    return filterHubApps(hub.apps, {
      view: filterView,
      category: selectedCategory,
      query: searchQuery,
    });
  }, [hub, filterView, selectedCategory, searchQuery]);

  const shouldExpandAll =
    showAllCards || searchQuery.trim().length > 0 || selectedCategory !== 'all';

  const visibleApps = useMemo(
    () => (shouldExpandAll ? filteredApps : filteredApps.slice(0, INITIAL_VISIBLE_COUNT)),
    [filteredApps, shouldExpandAll]
  );

  const hiddenCount = Math.max(0, filteredApps.length - visibleApps.length);

  const linkedExternalAiApps = useMemo(() => {
    const apps = hub?.apps.filter((a) => a.kind === 'ai' && a.linked && a.launchUrl) ?? [];
    const featuredIds = [
      'ai-gemini',
      'ai-google-aistudio',
      'ai-chatgpt',
      'ai-claude',
      'ai-perplexity',
      'ai-notebooklm',
      'ai-lovable',
      'ai-bolt-new',
      'ai-v0',
      'ai-cursor',
      'ai-midjourney',
      'ai-manus',
    ];
    const rank = new Map(featuredIds.map((id, idx) => [id, idx]));
    return [...apps].sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id)! : 999;
      const rb = rank.has(b.id) ? rank.get(b.id)! : 999;
      return ra - rb;
    });
  }, [hub]);

  const allAiLinked = useMemo(
    () => Boolean(hub && hub.counts.aiTotal > 0 && hub.counts.aiLinked >= hub.counts.aiTotal),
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
            <span className="text-violet-300 font-medium">Global AI &amp; Mobile Ecosystem Bridge</span>
            <span aria-hidden="true">·</span>
            <span>Target: {hub?.targetName ?? 'Jon William Brammer'}</span>
            {hub && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-300 tabular-nums">
                  {hub.counts.aiVendorCount} vendors
                </span>
              </>
            )}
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
            <span>Global AI &amp; Phone Apps Unified Hub</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Unified launcher &amp; prompt-handoff directory spanning Google AI through the newest AI
            app builders, coding agents, creative studios, open-weight stacks, and your phone apps.
            Links open official public HTTPS web apps; private third-party accounts and device app
            lists are never read.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hub && (
            <button
              type="button"
              data-testid="hub-link-all-ai-btn"
              disabled={busy !== null}
              onClick={() => handleBulkToggle('all-ai', !allAiLinked)}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-emerald-500/45 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-60 text-emerald-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {busy?.startsWith('bulk-all-ai')
                  ? 'Updating...'
                  : allAiLinked
                  ? 'Unlink External AI'
                  : `Link All ${hub.counts.aiTotal} AI`}
              </span>
            </button>
          )}
          <button
            type="button"
            data-testid="phone-ai-combine-btn"
            disabled={busy !== null}
            onClick={handleCombine}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{busy === 'combine' ? 'Combining...' : 'Combine & Lock Into Build'}</span>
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
              <div className="text-[11px] text-slate-400">Global AI Apps</div>
              <div className="text-xl sm:text-2xl font-semibold text-violet-300 font-mono tabular-nums mt-0.5">
                {hub.counts.aiLinked}
                <span className="text-sm text-slate-500 font-normal"> / {hub.counts.aiTotal}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {hub.counts.aiVendorCount} vendors · {AI_CATEGORY_ORDER.length} categories
              </div>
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
              {linkedExternalAiApps.slice(0, 12).map((app) => {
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
              {linkedExternalAiApps.length > 12 && (
                <span className="text-[11px] text-slate-400 font-mono">
                  +{linkedExternalAiApps.length - 12} more in directory
                </span>
              )}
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

          {/* Filterable Global AI & Phone Directory */}
          <div className="space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <h4 className="text-sm font-semibold text-white">
                Connected Ecosystem Directory ({filteredApps.length}/{hub.counts.totalApps})
              </h4>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-initial sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    data-testid="hub-search-input"
                    aria-label="Search AI and phone apps"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Google, Lovable, Cursor..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs rounded-md bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'linked', label: 'Linked' },
                      { id: 'ai', label: 'AI Apps' },
                      { id: 'phone', label: 'Phone' },
                      { id: 'workspace-ai', label: 'Build AI' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setFilterView(opt.id);
                        if (opt.id === 'phone' || opt.id === 'workspace-ai') {
                          setSelectedCategory('all');
                        }
                      }}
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
            </div>

            {/* AI Category Bar (from Google AI through newest AI builders) */}
            {(filterView === 'all' || filterView === 'ai' || filterView === 'linked') && (
              <div className="flex flex-wrap items-center gap-1.5 pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                    selectedCategory === 'all'
                      ? 'border-violet-500/70 bg-violet-500/20 text-violet-100'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All AI Categories
                </button>
                {AI_CATEGORY_ORDER.map((cat) => {
                  const counts = hub.aiCategoryCounts?.[cat];
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(active ? 'all' : cat);
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors tabular-nums ${
                        active
                          ? 'border-violet-500/70 bg-violet-500/20 text-violet-100'
                          : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span>{AI_CATEGORY_LABELS[cat]}</span>
                      {counts && (
                        <span className="ml-1 text-[10px] font-mono text-slate-500">
                          {counts.linked}/{counts.total}
                        </span>
                      )}
                    </button>
                  );
                })}
                {selectedCategory !== 'all' && (() => {
                  const catCounts = hub.aiCategoryCounts?.[selectedCategory];
                  const catAllLinked = Boolean(
                    catCounts && catCounts.total > 0 && catCounts.linked >= catCounts.total
                  );
                  const catLabel =
                    AI_CATEGORY_LABELS[selectedCategory as keyof typeof AI_CATEGORY_LABELS] ||
                    selectedCategory;
                  return (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() =>
                        handleBulkToggle('category', !catAllLinked, selectedCategory)
                      }
                      className="ml-auto px-2.5 py-1 rounded-md text-[11px] font-medium border border-emerald-500/45 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 cursor-pointer disabled:opacity-60"
                    >
                      {catAllLinked ? `Unlink ${catLabel}` : `Link all ${catLabel}`}
                    </button>
                  );
                })()}
              </div>
            )}

            {visibleApps.length === 0 ? (
              <div className="border border-slate-800 rounded-lg bg-slate-950/60 p-6 text-center text-xs text-slate-400">
                No apps match your current filter. Clear the search box or switch categories to see
                the full directory.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {visibleApps.map((app) => (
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
                          <div className="text-xs font-semibold text-white truncate">
                            {app.name}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 truncate">
                            {app.vendor
                              ? `${app.vendor} · `
                              : app.kind === 'workspace-ai'
                              ? 'build AI engine · '
                              : 'phone app · '}
                            {AI_CATEGORY_LABELS[app.category as keyof typeof AI_CATEGORY_LABELS] ??
                              app.category}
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
            )}

            {(hiddenCount > 0 || (showAllCards && filteredApps.length > INITIAL_VISIBLE_COUNT)) && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  data-testid="hub-show-all-btn"
                  onClick={() => setShowAllCards((prev) => !prev)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer transition-colors"
                >
                  {hiddenCount > 0
                    ? `Show all ${filteredApps.length} apps (+${hiddenCount} more)`
                    : 'Show fewer apps'}
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
};
