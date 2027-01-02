import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Brain,
  CheckCircle2,
  Download,
  ExternalLink,
  FileJson,
  FolderPlus,
  GitBranch,
  Lock,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  OMEGA_ML_FEATURE_KEYS,
  OMEGA_ML_FEATURE_LABELS,
  buildOmegaNexusExportManifest,
  type NexusProjectCategory,
  type OmegaNexusSnapshot,
} from '../utils/omegaNexusCore';
import type { BuildNetworkNode } from '../utils/frameworkNetworkCore';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';
import type { LiveConnectivitySnapshot } from '../utils/networkConnectorsCore';
import type { FrameworkSnapshot } from '../utils/frameworkNetworkCore';
import type { BurnNoticeAiSnapshot } from '../utils/burnNoticeAiCore';
import type { AiRiseSnapshot } from '../utils/aiRiseCore';

export interface OmegaNexusPanelProps {
  onSyncUpdates?: (payload: {
    unifiedServer?: UnifiedServerSnapshot | null;
    aiRise?: AiRiseSnapshot | null;
    connectivity?: LiveConnectivitySnapshot | null;
    framework?: FrameworkSnapshot | null;
    burnNoticeAi?: BurnNoticeAiSnapshot | null;
  }) => void;
  onNavigateTab?: (tabId: NonNullable<BuildNetworkNode['linkedTab']>) => void;
}

type ImportMode = 'manual' | 'github' | 'manifest-json';

const CATEGORY_OPTIONS: Array<{ value: 'all' | NexusProjectCategory; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'platform', label: 'Platform' },
  { value: 'ml-ai', label: 'ML / AI' },
  { value: 'security', label: 'Security' },
  { value: 'comms', label: 'Comms' },
  { value: 'media', label: 'Media' },
  { value: 'enterprise-app', label: 'Apps' },
  { value: 'recipes-workspace', label: 'Workspace' },
  { value: 'python-core', label: 'Python' },
];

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

const SAMPLE_MANIFEST = JSON.stringify(
  {
    projects: [
      {
        name: 'My External AI Project',
        category: 'ml-ai',
        version: '1.0.0',
        description: 'Separate project started outside this workspace.',
        capabilities: ['automation', 'ml-pipeline'],
      },
    ],
  },
  null,
  2
);

export const OmegaNexusPanel: React.FC<OmegaNexusPanelProps> = ({
  onSyncUpdates,
  onNavigateTab,
}) => {
  const [nexus, setNexus] = useState<OmegaNexusSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'evolve' | 'lock' | 'import' | string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | NexusProjectCategory>('all');
  const [importMode, setImportMode] = useState<ImportMode>('manual');

  // Importer form state
  const [manualName, setManualName] = useState('');
  const [manualCategory, setManualCategory] = useState<NexusProjectCategory>('ml-ai');
  const [manualDesc, setManualDesc] = useState('');
  const [manualCaps, setManualCaps] = useState('');
  const [manualRepoUrl, setManualRepoUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [githubCategory, setGithubCategory] = useState<NexusProjectCategory>('enterprise-app');
  const [manifestJson, setManifestJson] = useState('');

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/omega-nexus/status', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data?.nexus) throw new Error(data?.error || 'Could not load Omega Nexus.');
      setNexus(data.nexus as OmegaNexusSnapshot);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to reach Omega Prime 4.5 Nexus endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
    if (typeof EventSource === 'undefined') return;
    const stream = new EventSource('/api/unified-server/stream');
    const onOmega = (ev: MessageEvent) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed?.nexusName) {
          setNexus(parsed as OmegaNexusSnapshot);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    };
    stream.addEventListener('omega-nexus', onOmega);
    return () => {
      stream.removeEventListener('omega-nexus', onOmega);
      stream.close();
    };
  }, [loadStatus]);

  const handleEvolveAndLock = async () => {
    setBusy('evolve');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/omega-nexus/evolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ includeAiBrief: true }),
      });
      const data = await res.json();
      if (!res.ok || !data?.nexus) {
        throw new Error(data?.error || 'Nexus evolution failed.');
      }
      setNexus(data.nexus as OmegaNexusSnapshot);
      onSyncUpdates?.({
        unifiedServer: data.unifiedServer ?? null,
        aiRise: data.aiRise ?? null,
        connectivity: data.connectivity ?? null,
        framework: data.framework ?? null,
        burnNoticeAi: data.burnNoticeAi ?? null,
      });
      setNotice(
        `Evolved ML Epoch ${data.nexus.mlState.epoch} (${data.nexus.stage.label}) & sealed #${data.nexus.lockState.digestShort}.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to evolve Omega Prime 4.5 Nexus.');
    } finally {
      setBusy(null);
    }
  };

  const handleLockOnly = async () => {
    setBusy('lock');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/omega-nexus/lock-in', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data?.nexus) throw new Error(data?.error || 'Could not seal Nexus.');
      setNexus(data.nexus as OmegaNexusSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      setNotice(
        `Locked ${data.nexus.counts.totalProjects} projects under SHA-256 #${data.nexus.lockState.digestShort}.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Nexus lock-in failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('import');
    setErrorMsg(null);
    try {
      const payload =
        importMode === 'github'
          ? { mode: 'github', repoUrl: githubUrl.trim(), category: githubCategory }
          : importMode === 'manifest-json'
          ? { mode: 'manifest-json', manifestJson }
          : {
              mode: 'manual',
              name: manualName.trim(),
              category: manualCategory,
              description: manualDesc.trim(),
              capabilities: manualCaps,
              repoUrl: manualRepoUrl.trim() || undefined,
            };

      const res = await fetch('/api/omega-nexus/projects/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.nexus) {
        throw new Error(data?.error || 'Project import failed.');
      }
      setNexus(data.nexus as OmegaNexusSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      if (importMode === 'manual') {
        setManualName('');
        setManualDesc('');
        setManualCaps('');
        setManualRepoUrl('');
      } else if (importMode === 'github') {
        setGithubUrl('');
      } else {
        setManifestJson('');
      }
      setNotice(
        `Imported ${data.importedCount} external project(s). Run Evolve & Lock In to seal under SHA-256.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not import external project.');
    } finally {
      setBusy(null);
    }
  };

  const handleRemoveExternal = async (projectId: string) => {
    setBusy(projectId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/omega-nexus/projects/${encodeURIComponent(projectId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data?.nexus) {
        throw new Error(data?.error || 'Could not remove project.');
      }
      setNexus(data.nexus as OmegaNexusSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      setNotice('Removed external project from Nexus registry.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to remove external project.');
    } finally {
      setBusy(null);
    }
  };

  const handleExportManifest = () => {
    if (!nexus) return;
    const blob = new Blob([JSON.stringify(buildOmegaNexusExportManifest(nexus), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `omega-prime-4.5-nexus-manifest-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice('Exported Omega Prime 4.5 Nexus manifest JSON.');
  };

  const filteredProjects = useMemo(() => {
    if (!nexus) return [];
    if (categoryFilter === 'all') return nexus.projects;
    return nexus.projects.filter((p) => p.category === categoryFilter);
  }, [nexus, categoryFilter]);

  if (loading && !nexus) {
    return (
      <section
        data-testid="omega-nexus-panel"
        className="border border-cyan-500/30 rounded-xl bg-slate-950/90 p-5 space-y-3"
      >
        <div className="h-6 w-72 bg-slate-900 rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-20 bg-slate-900 rounded-lg animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      data-testid="omega-nexus-panel"
      className="border border-cyan-500/35 rounded-xl bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900/90 p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-cyan-400 font-medium">
              {nexus?.stage.label ?? 'Omega Prime 4.5 Nexus'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">v{nexus?.version ?? '4.5.0'}</span>
            <span aria-hidden="true">·</span>
            <span>Target: {nexus?.targetName ?? 'Jon William Brammer'}</span>
            {nexus?.lockState.locked && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-emerald-400">
                  Sealed #{nexus.lockState.digestShort}
                </span>
              </>
            )}
          </div>
          <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-400 shrink-0" />
            <span>Omega Prime 4.5 Nexus — Core &amp; ML Engine</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Unifies all {nexus?.counts.builtInProjects ?? 18} workspace modules built inside this
            project with any external projects you import below, seals them together with SHA-256,
            and evolves adaptive ML core weights across live platform telemetry. Separate private
            projects outside this workspace cannot be pulled automatically—import them here via
            manual entry, public GitHub URL, or JSON manifest.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="omega-evolve-btn"
            disabled={busy !== null}
            onClick={handleEvolveAndLock}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy === 'evolve' ? 'animate-spin' : ''}`} />
            <span>{busy === 'evolve' ? 'Evolving...' : 'Evolve & Lock In Nexus'}</span>
          </button>
          <button
            type="button"
            data-testid="omega-lock-btn"
            disabled={busy !== null}
            onClick={handleLockOnly}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>{busy === 'lock' ? 'Sealing...' : 'Seal SHA-256'}</span>
          </button>
          <button
            type="button"
            data-testid="omega-export-btn"
            disabled={!nexus}
            onClick={handleExportManifest}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Manifest</span>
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

      {nexus && (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Nexus Readiness</div>
              <div
                className={`text-xl sm:text-2xl font-semibold font-mono tabular-nums mt-0.5 ${
                  nexus.nexusReadinessScore >= 95
                    ? 'text-cyan-400'
                    : nexus.nexusReadinessScore >= 84
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}
              >
                {nexus.nexusReadinessScore}/100
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                {nexus.stage.label}
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">ML Core Engine</div>
              <div className="text-xl sm:text-2xl font-semibold text-emerald-400 font-mono tabular-nums mt-0.5">
                {nexus.mlCoreIndex}/100
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                {nexus.mlState.confidencePct}% conf · loss {nexus.mlState.mseLoss.toFixed(4)}
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Unified Projects</div>
              <div className="text-xl sm:text-2xl font-semibold text-white font-mono tabular-nums mt-0.5">
                {nexus.counts.totalProjects}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                {nexus.counts.builtInProjects} built-in · {nexus.counts.externalProjects} imported
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-400">Evolution Cycle</div>
              <div className="text-xl sm:text-2xl font-semibold text-sky-400 font-mono tabular-nums mt-0.5">
                Epoch {nexus.mlState.epoch}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                {nexus.counts.lockedProjects} locked · {nexus.counts.categoriesCovered} domains
              </div>
            </div>
          </div>

          {/* Latest Briefing */}
          {nexus.lastBriefing && (
            <div className="border border-slate-800 rounded-lg bg-slate-900/50 p-3.5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-cyan-300">{nexus.lastBriefing.headline}</span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {nexus.lastBriefing.source === 'gemini' ? 'Gemini brief' : 'Deterministic brief'}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {nexus.lastBriefing.summary}
              </p>
            </div>
          )}

          {/* External Project Importer */}
          <div className="border border-slate-800 rounded-lg bg-slate-900/45 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Import External Project</span>
              </h4>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    { id: 'manual', label: 'Manual Entry', icon: Plus },
                    { id: 'github', label: 'GitHub Repo', icon: GitBranch },
                    { id: 'manifest-json', label: 'JSON Manifest', icon: FileJson },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    data-testid={`omega-import-tab-${id}`}
                    onClick={() => setImportMode(id)}
                    className={`px-2.5 py-1.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      importMode === id
                        ? 'border-cyan-500/70 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-700/80 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-3">
              {importMode === 'manual' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Project Name *</span>
                    <input
                      type="text"
                      required
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      placeholder="e.g. Custom Drone Telemetry Core"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Category</span>
                    <select
                      value={manualCategory}
                      onChange={(e) => setManualCategory(e.target.value as NexusProjectCategory)}
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                    >
                      {CATEGORY_OPTIONS.filter((c) => c.value !== 'all').map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 md:col-span-2">
                    <span className="text-[11px] text-slate-400">Description</span>
                    <input
                      type="text"
                      value={manualDesc}
                      onChange={(e) => setManualDesc(e.target.value)}
                      placeholder="What does this project do?"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Capabilities (comma-separated)</span>
                    <input
                      type="text"
                      value={manualCaps}
                      onChange={(e) => setManualCaps(e.target.value)}
                      placeholder="python, vision, rest-api"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Optional Public GitHub URL</span>
                    <input
                      type="url"
                      value={manualRepoUrl}
                      onChange={(e) => setManualRepoUrl(e.target.value)}
                      placeholder="https://github.com/owner/repo"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </label>
                </div>
              )}

              {importMode === 'github' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <label className="block space-y-1 md:col-span-2">
                    <span className="text-[11px] text-slate-400">Public GitHub Repository URL *</span>
                    <input
                      type="url"
                      required
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://github.com/owner/repository"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Category</span>
                    <select
                      value={githubCategory}
                      onChange={(e) => setGithubCategory(e.target.value as NexusProjectCategory)}
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                    >
                      {CATEGORY_OPTIONS.filter((c) => c.value !== 'all').map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              {importMode === 'manifest-json' && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">
                      Paste single project JSON or &#123; &quot;projects&quot;: [...] &#125; (max 10)
                    </span>
                    <button
                      type="button"
                      onClick={() => setManifestJson(SAMPLE_MANIFEST)}
                      className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
                    >
                      Load template
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    required
                    value={manifestJson}
                    onChange={(e) => setManifestJson(e.target.value)}
                    placeholder={SAMPLE_MANIFEST}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  GitHub lookups are strictly allowlisted to public github.com repositories (5s timeout).
                </span>
                <button
                  type="submit"
                  data-testid="omega-import-submit-btn"
                  disabled={busy !== null}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{busy === 'import' ? 'Importing...' : 'Integrate Into Nexus'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* ML Core Weights & Cross-Domain Synergy */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 border border-slate-800 rounded-lg bg-slate-900/45 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Brain className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>ML Core Learned Feature Weights</span>
                </h4>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  lr {nexus.mlState.learningRate.toFixed(3)} · Epoch {nexus.mlState.epoch}
                </span>
              </div>
              <div className="space-y-2.5">
                {OMEGA_ML_FEATURE_KEYS.map((key) => {
                  const weight = nexus.mlState.weights[key];
                  const feature = nexus.mlState.lastFeatures[key];
                  return (
                    <div key={key} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-200">{OMEGA_ML_FEATURE_LABELS[key]}</span>
                        <span className="font-mono text-slate-400 tabular-nums">
                          w {(weight * 100).toFixed(1)}% · sig {(feature * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400"
                          style={{ width: `${Math.min(100, Math.round(weight * 320))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {nexus.mlState.history.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1">
                  <div className="text-[11px] text-slate-400 font-medium">Recent Evolution Log</div>
                  {nexus.mlState.history
                    .slice(-4)
                    .reverse()
                    .map((h) => (
                      <div
                        key={h.epoch}
                        className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-300 tabular-nums"
                      >
                        <span className="truncate">{h.summary}</span>
                        <span className="text-slate-500 shrink-0">{h.totalProjects}p</span>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 border border-slate-800 rounded-lg bg-slate-900/45 p-4 space-y-3">
              <h4 className="text-sm font-semibold text-white">Cross-Domain Synergy Lock</h4>
              <div className="divide-y divide-slate-800/80">
                {nexus.synergyLinks.map((link) => (
                  <div
                    key={link.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="text-slate-100 truncate">{link.label}</div>
                      <div className="text-[11px] text-slate-400">
                        {link.fromCategory} → {link.toCategory}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] tabular-nums">
                      <span
                        className={link.status === 'locked' ? 'text-emerald-400' : 'text-sky-400'}
                      >
                        {link.status === 'locked' ? 'Locked' : 'Active'}
                      </span>
                      <span className="text-slate-200 w-9 text-right">{link.strengthPct}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Unified Project Catalog */}
          <div className="border border-slate-800 rounded-lg bg-slate-900/40 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h4 className="text-sm font-semibold text-white">
                Unified Project Registry ({filteredProjects.length}/{nexus.counts.totalProjects})
              </h4>
              <div className="flex flex-wrap items-center gap-1.5">
                {CATEGORY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCategoryFilter(opt.value)}
                    className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                      categoryFilter === opt.value
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredProjects.map((project) => (
                <div
                  key={project.id}
                  data-testid={`omega-project-${project.id}`}
                  className="border border-slate-800 rounded-lg bg-slate-950/75 p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold text-white leading-snug">
                        {project.name}
                      </div>
                      <span
                        className={`text-[10px] font-mono shrink-0 ${
                          project.status === 'locked'
                            ? 'text-emerald-400'
                            : project.status === 'verified'
                            ? 'text-sky-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 leading-snug">
                      {project.description}
                    </div>
                    {project.metadataSummary && (
                      <div className="text-[10px] font-mono text-slate-500">
                        {project.metadataSummary}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/70 text-[11px]">
                    <span className="text-slate-500 font-mono truncate">
                      {project.origin === 'external' ? `external · ${project.sourceType}` : project.category}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                        >
                          <span>Repo</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {project.linkedTab &&
                        NAVIGABLE_TABS.has(project.linkedTab) &&
                        onNavigateTab && (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigateTab(
                                project.linkedTab as NonNullable<BuildNetworkNode['linkedTab']>
                              )
                            }
                            className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            <span>Open</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        )}
                      {project.origin === 'external' && (
                        <button
                          type="button"
                          disabled={busy === project.id}
                          onClick={() => handleRemoveExternal(project.id)}
                          className="text-rose-400 hover:text-rose-300 inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                          aria-label={`Remove ${project.name}`}
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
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
