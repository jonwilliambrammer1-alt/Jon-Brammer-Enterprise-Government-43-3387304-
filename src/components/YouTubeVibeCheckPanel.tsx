import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clapperboard,
  ExternalLink,
  Lightbulb,
  Link2,
  Lock,
  Play,
  RefreshCw,
  Rss,
  ShieldCheck,
  Sparkles,
  Trash2,
  Tv,
} from 'lucide-react';
import type { BuildNetworkNode } from '../utils/frameworkNetworkCore';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';
import {
  VIBE_CHECK_DISCLAIMER,
  type VibeCheckFormat,
  type VibeCheckHubSnapshot,
  type VibeCheckPillarScore,
  type VibeCheckResult,
} from '../utils/vibeCheckCore';

export interface YouTubeVibeCheckPanelProps {
  prefill?: {
    url?: string;
    title?: string;
    authorName?: string;
    category?: string;
  } | null;
  onSyncUpdates?: (payload: { unifiedServer?: UnifiedServerSnapshot }) => void;
  onNavigateTab?: (tabId: NonNullable<BuildNetworkNode['linkedTab']>) => void;
}

const PILLAR_STYLE: Record<
  VibeCheckPillarScore['status'],
  { text: string; bar: string; label: string }
> = {
  strong: { text: 'text-emerald-400', bar: 'bg-emerald-500', label: 'Strong' },
  good: { text: 'text-sky-400', bar: 'bg-sky-500', label: 'Good' },
  polish: { text: 'text-amber-400', bar: 'bg-amber-500', label: 'Polish' },
};

const PRIORITY_STYLE: Record<'high' | 'medium' | 'low', string> = {
  high: 'text-rose-400',
  medium: 'text-amber-400',
  low: 'text-sky-400',
};

const SAMPLE_SHORT = {
  url: '',
  title: 'Why 3-Second Hooks Decide Your Next AI Short',
  authorName: 'APEX Creator Lab',
  category: 'AI & Python',
  formatType: 'short' as VibeCheckFormat,
  durationSec: 42,
  hookText: 'Stop wasting your first 3 seconds—here is how I hooked viewers on an AI demo in 42 seconds.',
  scriptNotes:
    'Open with the finished live hub right away. Cut into the 3 steps behind the hook, pacing, and captions. Show a quick before-and-after beat. Comment which YouTube Short idea you want coached next.',
  visualNotes: 'Natural key lighting, tight 9:16 vertical framing, crisp captions and quick B-roll cuts.',
  audioNotes: 'Clear lav microphone voiceover with upbeat background beat ducked low under vocal energy.',
};

const QUICK_YOUTUBE_DESTINATIONS = [
  { label: 'Google Developers Channel', value: 'https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw' },
  { label: 'Intro to LLMs Video', value: 'https://www.youtube.com/watch?v=zjkBMFhNj_g' },
] as const;

export const YouTubeVibeCheckPanel: React.FC<YouTubeVibeCheckPanelProps> = ({
  prefill,
  onSyncUpdates,
  onNavigateTab,
}) => {
  const [hub, setHub] = useState<VibeCheckHubSnapshot | null>(null);
  const [activeResult, setActiveResult] = useState<VibeCheckResult | null>(null);

  const [formatType, setFormatType] = useState<VibeCheckFormat>('short');
  const [durationSec, setDurationSec] = useState<number>(45);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [category, setCategory] = useState('AI & Python');
  const [hookText, setHookText] = useState('');
  const [scriptNotes, setScriptNotes] = useState('');
  const [visualNotes, setVisualNotes] = useState('');
  const [audioNotes, setAudioNotes] = useState('');

  const [directYouTubeInput, setDirectYouTubeInput] = useState('');
  const [showEmbedPreview, setShowEmbedPreview] = useState(false);

  const [busy, setBusy] = useState<'analyze' | 'clear' | 'lockin' | 'linkyt' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const applyHubSnapshot = useCallback((snap: VibeCheckHubSnapshot) => {
    setHub(snap);
    if (snap.lastResult) {
      setActiveResult((prev) => prev ?? snap.lastResult);
    }
    if (snap.youtubeDirectLink?.canonicalUrl) {
      setDirectYouTubeInput((prev) => prev || snap.youtubeDirectLink!.canonicalUrl);
    }
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/youtube/vibe-check/status');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load VibeCheck status.');
      if (data.vibeCheck) {
        applyHubSnapshot(data.vibeCheck as VibeCheckHubSnapshot);
      }
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to reach YouTube VibeCheck endpoint.');
    }
  }, [applyHubSnapshot]);

  useEffect(() => {
    loadStatus();
    if (typeof EventSource === 'undefined') return;
    const source = new EventSource('/api/unified-server/stream');
    source.addEventListener('vibecheck', (event) => {
      try {
        const parsed = JSON.parse((event as MessageEvent).data) as VibeCheckHubSnapshot;
        applyHubSnapshot(parsed);
      } catch {
        // Ignore malformed SSE payload
      }
    });
    return () => source.close();
  }, [loadStatus, applyHubSnapshot]);

  const applyPrefill = () => {
    if (!prefill) return;
    if (prefill.url) {
      setUrl(prefill.url);
      setDirectYouTubeInput(prefill.url);
    }
    if (prefill.title) setTitle(prefill.title);
    if (prefill.authorName) setAuthorName(prefill.authorName);
    if (prefill.category) setCategory(prefill.category);
    setNotice('Loaded active YouTube video details into VibeCheck and Direct YouTube Link.');
  };

  const applySample = () => {
    setFormatType(SAMPLE_SHORT.formatType);
    setDurationSec(SAMPLE_SHORT.durationSec);
    setUrl(SAMPLE_SHORT.url);
    setTitle(SAMPLE_SHORT.title);
    setAuthorName(SAMPLE_SHORT.authorName);
    setCategory(SAMPLE_SHORT.category);
    setHookText(SAMPLE_SHORT.hookText);
    setScriptNotes(SAMPLE_SHORT.scriptNotes);
    setVisualNotes(SAMPLE_SHORT.visualNotes);
    setAudioNotes(SAMPLE_SHORT.audioNotes);
    setErrorMsg(null);
    setNotice('Loaded example YouTube Short draft—click Run VibeCheck to score it.');
  };

  const handleLockInBuildOne = async () => {
    setBusy('lockin');
    setErrorMsg(null);
    setNotice(null);
    try {
      const candidateUrl = directYouTubeInput.trim() || url.trim() || undefined;
      const res = await fetch('/api/youtube/vibe-check/lock-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          youtubeUrl: candidateUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Build-One lock-in failed.');
      if (data.vibeCheck) applyHubSnapshot(data.vibeCheck as VibeCheckHubSnapshot);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
      setNotice(
        data.lock?.summary ||
          'Build One integrated, sealed with SHA-256, and locked into YouTube VibeCheck AI.'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to lock Build One into VibeCheck.');
    } finally {
      setBusy(null);
    }
  };

  const handleLinkYouTube = async (overrideUrl?: string) => {
    const targetUrl = (overrideUrl ?? directYouTubeInput).trim();
    if (!targetUrl) {
      setErrorMsg('Enter a YouTube video, Shorts, playlist, Channel ID (UC...), or @handle URL.');
      return;
    }
    setBusy('linkyt');
    setErrorMsg(null);
    setNotice(null);
    if (overrideUrl) setDirectYouTubeInput(overrideUrl);
    try {
      const res = await fetch('/api/youtube/vibe-check/link-youtube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not link directly to YouTube.');
      if (data.vibeCheck) applyHubSnapshot(data.vibeCheck as VibeCheckHubSnapshot);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
      setShowEmbedPreview(false);
      setNotice(
        data.youtubeDirectLink?.verificationNote ||
          `Linked directly to YouTube (${data.youtubeDirectLink?.title || targetUrl}).`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to link directly to YouTube right now.');
    } finally {
      setBusy(null);
    }
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy('analyze');
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/youtube/vibe-check/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: url.trim() || undefined,
          title: title.trim() || undefined,
          authorName: authorName.trim() || undefined,
          category: category.trim() || 'AI & Python',
          formatType,
          durationSec,
          hookText,
          scriptNotes,
          visualNotes,
          audioNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'VibeCheck analysis failed.');
      if (data.result) setActiveResult(data.result as VibeCheckResult);
      if (data.vibeCheck) setHub(data.vibeCheck as VibeCheckHubSnapshot);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
      setNotice(
        data.metadataNote
          ? `${data.metadataNote} Score: ${data.result?.overallScore ?? 0}/100 (${data.result?.vibeBand ?? 'Reviewed'}).`
          : `VibeCheck complete: ${data.result?.overallScore ?? 0}/100.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to run YouTube VibeCheck right now.');
    } finally {
      setBusy(null);
    }
  };

  const handleClearHistory = async () => {
    setBusy('clear');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/youtube/vibe-check/clear', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not clear history.');
      if (data.vibeCheck) setHub(data.vibeCheck as VibeCheckHubSnapshot);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
      setActiveResult(null);
      setNotice('Cleared VibeCheck session history.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to clear session history.');
    } finally {
      setBusy(null);
    }
  };

  const lockState = hub?.buildOneLock;
  const ytLink = hub?.youtubeDirectLink;

  return (
    <section
      data-testid="youtube-vibecheck-panel"
      aria-label="YouTube Labs VibeCheck AI Coach"
      className="border border-slate-800 rounded-xl bg-slate-900/60 p-4 sm:p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-rose-400 font-medium">YouTube Labs Experiment</span>
            <span aria-hidden="true">·</span>
            <span className={lockState?.locked ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
              {lockState?.locked ? `BUILD-ONE LOCKED #${lockState.digestShort}` : 'Unlocked'}
            </span>
            <span aria-hidden="true">·</span>
            <span className={ytLink?.connected ? 'text-sky-400 font-medium' : 'text-slate-400'}>
              {ytLink?.connected ? `YouTube Linked (${ytLink.targetType})` : 'Direct YouTube Ready'}
            </span>
            <span aria-hidden="true">·</span>
            <span className={hub?.geminiPowered ? 'text-emerald-400' : 'text-amber-400'}>
              {hub?.geminiPowered ? 'Gemini + oEmbed Ready' : 'Deterministic Coach Mode'}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
            <Clapperboard className="w-4 h-4 text-rose-400 shrink-0" />
            <span>YouTube VibeCheck AI Coach</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Combines and locks the entire unified Build One platform into VibeCheck AI with a
            SHA-256 seal, then links directly to public YouTube videos, Shorts, channel RSS feeds,
            and YouTube Studio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="vibecheck-lockin-btn"
            disabled={busy !== null}
            onClick={handleLockInBuildOne}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Lock className={`w-3.5 h-3.5 ${busy === 'lockin' ? 'animate-pulse' : ''}`} />
            <span>{busy === 'lockin' ? 'Locking In…' : 'Integrate & Lock In Build One'}</span>
          </button>
          {prefill && (prefill.url || prefill.title) && (
            <button
              type="button"
              onClick={applyPrefill}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 whitespace-nowrap cursor-pointer transition-colors"
            >
              Use Active Video
            </button>
          )}
          <button
            type="button"
            data-testid="vibecheck-sample-btn"
            onClick={applySample}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
            <span>Load Sample Short</span>
          </button>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('youtube')}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-sky-400 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
            >
              <span>Open YouTube Hub</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Build-One Lock-In & Direct YouTube Bridge */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5">
        {/* Lock-In Status Box */}
        <div
          data-testid="vibecheck-lock-card"
          className={`xl:col-span-5 rounded-lg border p-3.5 space-y-2.5 ${
            lockState?.locked
              ? 'border-emerald-700/60 bg-emerald-950/20'
              : 'border-slate-800 bg-slate-950/70'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <ShieldCheck
                className={`w-4 h-4 shrink-0 ${
                  lockState?.locked ? 'text-emerald-400' : 'text-slate-400'
                }`}
              />
              <span>Build-One → VibeCheck Seal</span>
            </div>
            <span
              className={`font-mono text-[11px] ${
                lockState?.locked ? 'text-emerald-400' : 'text-slate-500'
              }`}
            >
              {lockState?.locked ? `#${lockState.digestShort}` : 'Not locked'}
            </span>
          </div>

          {lockState?.locked ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
                  <div className="text-slate-400">Readiness</div>
                  <div className="font-mono font-semibold text-emerald-400 tabular-nums">
                    {lockState.readinessScore}/100
                  </div>
                </div>
                <div className="rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
                  <div className="text-slate-400">Subsystems</div>
                  <div className="font-mono font-semibold text-white tabular-nums">
                    {lockState.servicesOnline}/{lockState.servicesTotal}
                  </div>
                </div>
                <div className="rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
                  <div className="text-slate-400">Planes / Routes</div>
                  <div className="font-mono font-semibold text-sky-400 tabular-nums">
                    {lockState.planesOnline}/{lockState.planesTotal} · {lockState.routeGroups}
                  </div>
                </div>
                <div className="rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
                  <div className="text-slate-400">AI Rise</div>
                  <div className="font-mono font-semibold text-white tabular-nums">
                    {lockState.aiRiseIndex}/100
                  </div>
                </div>
                <div className="rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
                  <div className="text-slate-400">ML Mesh</div>
                  <div className="font-mono font-semibold text-sky-400 tabular-nums">
                    Gen {lockState.mlGeneration}
                  </div>
                </div>
                <div className="rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
                  <div className="text-slate-400">Integrity</div>
                  <div className="font-mono font-semibold text-emerald-400 tabular-nums">
                    {lockState.integrityVerified}/{lockState.integrityTotal}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug break-words">
                Target: <span className="font-medium text-white">{lockState.targetName}</span> ·{' '}
                v{lockState.platformVersion} · Sealed {lockState.lockCount}× ·{' '}
                {lockState.chainsValid ? 'Audit chains valid' : 'Check audit chains'}
              </p>
            </>
          ) : (
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Click <span className="text-slate-200 font-medium">Integrate &amp; Lock In Build One</span>{' '}
              to sync all 5 planes, 18 subsystems, ML mesh, AI Rise, and burn-notice audit chains,
              then seal the live snapshot with SHA-256 directly into VibeCheck AI.
            </p>
          )}
        </div>

        {/* Direct YouTube Link Box */}
        <div
          data-testid="vibecheck-youtube-direct-card"
          className="xl:col-span-7 rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Tv className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Direct YouTube Link (From VibeCheck → YouTube)</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_YOUTUBE_DESTINATIONS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => handleLinkYouTube(preset.value)}
                  className="px-2 py-1 text-[10px] font-medium rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="vibecheck-yt-direct-input" className="sr-only">
              Direct YouTube URL, Video ID, Channel ID, or handle
            </label>
            <input
              id="vibecheck-yt-direct-input"
              data-testid="vibecheck-youtube-link-input"
              type="text"
              value={directYouTubeInput}
              onChange={(e) => setDirectYouTubeInput(e.target.value)}
              maxLength={300}
              placeholder="YouTube video, Shorts, playlist, Channel ID (UC...), or @handle"
              className="flex-1 min-w-0 px-3 py-2 text-xs font-mono rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
            />
            <button
              type="button"
              data-testid="vibecheck-link-youtube-btn"
              disabled={busy !== null}
              onClick={() => handleLinkYouTube()}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 transition-colors"
            >
              {busy === 'linkyt' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Link2 className="w-3.5 h-3.5" />
              )}
              <span>{busy === 'linkyt' ? 'Linking…' : 'Link to YouTube'}</span>
            </button>
          </div>

          {ytLink?.connected ? (
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {ytLink.thumbnailUrl && (
                  <img
                    src={ytLink.thumbnailUrl}
                    alt={ytLink.title}
                    referrerPolicy="no-referrer"
                    className="w-24 aspect-video object-cover rounded-md border border-slate-700 shrink-0 bg-slate-950"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase">
                    <span className="text-rose-400">{ytLink.targetType}</span>
                    <span className="text-slate-600">·</span>
                    <span className={ytLink.oembedVerified || ytLink.feedVerified ? 'text-emerald-400' : 'text-amber-400'}>
                      {ytLink.oembedVerified
                        ? 'oEmbed Verified'
                        : ytLink.feedVerified
                        ? `RSS Synced (${ytLink.feedEntriesCount})`
                        : 'Direct Link Active'}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-white break-words">{ytLink.title}</div>
                  <div className="text-[11px] text-slate-400 break-words">{ytLink.authorName}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={ytLink.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 text-[11px] font-semibold rounded-md bg-rose-600 hover:bg-rose-500 text-white inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open on YouTube</span>
                </a>
                <a
                  href={ytLink.studioUploadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <ExternalLink className="w-3 h-3 text-sky-400" />
                  <span>YouTube Studio</span>
                </a>
                {ytLink.shortsUrl && (
                  <a
                    href={ytLink.shortsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3 h-3 text-rose-400" />
                    <span>Open as Short</span>
                  </a>
                )}
                {ytLink.rssFeedUrl && (
                  <a
                    href={ytLink.rssFeedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Rss className="w-3 h-3 text-amber-400" />
                    <span>RSS Feed</span>
                  </a>
                )}
                {ytLink.embedUrl && (
                  <button
                    type="button"
                    onClick={() => setShowEmbedPreview((prev) => !prev)}
                    className="px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-slate-700 bg-slate-950 hover:bg-slate-800 text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>{showEmbedPreview ? 'Hide Preview' : 'Preview Embed'}</span>
                  </button>
                )}
              </div>

              {showEmbedPreview && ytLink.embedUrl && (
                <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-black border border-slate-800">
                  <iframe
                    src={ytLink.embedUrl}
                    title={ytLink.title}
                    className="absolute inset-0 w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}

              {ytLink.latestFeedEntries.length > 0 && (
                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-medium text-slate-400">
                    Latest Channel Uploads ({ytLink.latestFeedEntries.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {ytLink.latestFeedEntries.slice(0, 4).map((entry) => (
                      <a
                        key={entry.videoId}
                        href={entry.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-md border border-slate-800 bg-slate-950/70 hover:border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-200 flex items-center justify-between gap-2 min-w-0"
                      >
                        <span className="truncate">{entry.title}</span>
                        <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-400">{ytLink.verificationNote}</p>
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Paste any YouTube video, Shorts, playlist, Channel ID (<span className="font-mono text-slate-300">UC...</span>),
              or handle—or click a quick destination above—to verify and link straight from VibeCheck to YouTube.
            </p>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
          <div className="text-xs text-slate-400">Checks Run</div>
          <div className="text-xl font-semibold text-white font-mono tabular-nums mt-1">
            {hub?.totalChecks ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {hub?.shortsChecked ?? 0} Shorts · {hub?.videosChecked ?? 0} videos
          </div>
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
          <div className="text-xs text-slate-400">Avg Vibe Score</div>
          <div className="text-xl font-semibold text-emerald-400 font-mono tabular-nums mt-1">
            {hub?.totalChecks ? hub.averageScore : '—'}
            {hub?.totalChecks ? <span className="text-xs text-slate-500 font-normal"> / 100</span> : null}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Across saved drafts</div>
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
          <div className="text-xs text-slate-400">Best Score</div>
          <div className="text-xl font-semibold text-sky-400 font-mono tabular-nums mt-1">
            {hub?.totalChecks ? hub.bestScore : '—'}
            {hub?.totalChecks ? <span className="text-xs text-slate-500 font-normal"> / 100</span> : null}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Highest rated draft</div>
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
          <div className="text-xs text-slate-400">oEmbed Grounded</div>
          <div className="text-xl font-semibold text-white font-mono tabular-nums mt-1">
            {hub?.oembedGroundedCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Public YouTube lookups</div>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-lg border border-emerald-700/50 bg-emerald-950/30 text-emerald-200 text-xs flex items-center gap-2 break-words"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="min-w-0">{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-lg border border-rose-700/60 bg-rose-950/40 text-rose-200 text-xs break-words"
        >
          {errorMsg}
        </div>
      )}

      {/* Main Split: Form + Live Coaching Result */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <form
          onSubmit={handleAnalyze}
          className="xl:col-span-5 border border-slate-800 rounded-lg bg-slate-950/70 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wide whitespace-nowrap">
              Draft / Short Details
            </h4>
            <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setFormatType('short');
                  if (durationSec > 90) setDurationSec(45);
                }}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  formatType === 'short'
                    ? 'bg-rose-600 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Short
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormatType('video');
                  if (durationSec < 90) setDurationSec(240);
                }}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  formatType === 'video'
                    ? 'bg-sky-600 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Video
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="sm:col-span-2 block space-y-1">
              <span className="text-[11px] text-slate-400">Draft Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={180}
                placeholder="e.g., Why 3-Second Hooks Win"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Duration (sec)</span>
              <input
                type="number"
                min={5}
                max={7200}
                value={durationSec}
                onChange={(e) => setDurationSec(Math.max(5, Math.min(7200, Number(e.target.value) || 45)))}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] text-slate-400">
              Public YouTube URL (optional — grounds metadata via oEmbed)
            </span>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              maxLength={300}
              placeholder="https://www.youtube.com/shorts/..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] text-slate-400">Opening Hook (first 2–3 seconds)</span>
            <textarea
              rows={2}
              value={hookText}
              onChange={(e) => setHookText(e.target.value)}
              maxLength={400}
              placeholder="What is the very first line the viewer hears?"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500 resize-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] text-slate-400">Script / Key Beats &amp; CTA</span>
            <textarea
              rows={3}
              value={scriptNotes}
              onChange={(e) => setScriptNotes(e.target.value)}
              maxLength={1600}
              placeholder="Outline your pacing beats, payoff, and closing call-to-action..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500 resize-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Visuals &amp; Lighting</span>
              <input
                type="text"
                value={visualNotes}
                onChange={(e) => setVisualNotes(e.target.value)}
                maxLength={600}
                placeholder="9:16 framing, lighting, captions"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Audio &amp; Energy</span>
              <input
                type="text"
                value={audioNotes}
                onChange={(e) => setAudioNotes(e.target.value)}
                maxLength={600}
                placeholder="Mic clarity, beat ducking, energy"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </label>
          </div>

          <button
            type="submit"
            data-testid="vibecheck-analyze-btn"
            disabled={busy !== null}
            className="w-full px-4 py-2.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {busy === 'analyze' ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{busy === 'analyze' ? 'Running VibeCheck…' : 'Run VibeCheck'}</span>
          </button>
        </form>

        {/* Results Pane */}
        <div
          data-testid="vibecheck-result-card"
          className="xl:col-span-7 border border-slate-800 rounded-lg bg-slate-950/70 p-4 space-y-4"
        >
          {activeResult ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="text-rose-400 uppercase">
                      {activeResult.formatType === 'short' ? 'YouTube Short' : 'Standard Video'} ·{' '}
                      {activeResult.durationSec}s
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400">
                      {activeResult.source === 'gemini' ? 'Gemini Coach' : 'Deterministic Coach'}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className={activeResult.metadataGrounded ? 'text-emerald-400' : 'text-slate-400'}>
                      {activeResult.metadataGrounded ? 'oEmbed Grounded' : 'Creator Notes'}
                    </span>
                    {activeResult.buildOneLock?.locked && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span className="text-emerald-400 font-semibold">
                          Build-One Sealed #{activeResult.buildOneLock.digestShort}
                        </span>
                      </>
                    )}
                  </div>
                  <h4 className="text-base font-semibold text-white break-words">
                    {activeResult.title}
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{activeResult.summary}</p>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <div
                    className={`text-2xl font-semibold font-mono tabular-nums ${
                      activeResult.overallScore >= 85
                        ? 'text-emerald-400'
                        : activeResult.overallScore >= 72
                        ? 'text-sky-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {activeResult.overallScore}
                    <span className="text-xs text-slate-500 font-normal">/100</span>
                  </div>
                  <div className="text-[11px] font-medium text-slate-300">
                    {activeResult.vibeBand}
                  </div>
                </div>
              </div>

              {/* 6-Pillar Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {activeResult.pillars.map((pillar) => {
                  const st = PILLAR_STYLE[pillar.status];
                  return (
                    <div
                      key={pillar.id}
                      className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-100">{pillar.label}</span>
                        <span className={`font-mono tabular-nums font-semibold ${st.text}`}>
                          {pillar.score}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${st.bar}`}
                          style={{ width: `${pillar.score}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">{pillar.note}</p>
                    </div>
                  );
                })}
              </div>

              {/* Coaching Tips + Suggested Hooks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="space-y-2">
                  <h5 className="text-xs font-semibold text-white">Pre-Publish Coaching Tips</h5>
                  {activeResult.coachingTips.length > 0 ? (
                    <ul className="space-y-2">
                      {activeResult.coachingTips.map((tip, i) => (
                        <li
                          key={`${tip.pillar}-${i}`}
                          className="rounded-lg border border-slate-800/90 bg-slate-900/40 p-2.5 text-[11px] space-y-0.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono uppercase text-slate-400">{tip.pillar}</span>
                            <span className={`font-medium uppercase ${PRIORITY_STYLE[tip.priority]}`}>
                              {tip.priority}
                            </span>
                          </div>
                          <div className="text-slate-200 leading-snug">{tip.action}</div>
                          <div className="text-slate-400">{tip.impact}</div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11px] text-emerald-300">
                      All 6 coaching pillars look strong—ready to publish.
                    </p>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <h5 className="text-xs font-semibold text-white">Suggested Opening Hooks</h5>
                    <ul className="space-y-1.5">
                      {activeResult.suggestedHooks.map((hook, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-slate-800/90 bg-slate-900/40 px-2.5 py-2 text-[11px] text-slate-200 leading-snug"
                        >
                          &ldquo;{hook}&rdquo;
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <h5 className="text-xs font-semibold text-white">Key Strengths</h5>
                    <ul className="space-y-1">
                      {activeResult.strengths.map((s, idx) => (
                        <li key={idx} className="text-[11px] text-emerald-300/90 leading-snug">
                          • {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="py-10 text-center space-y-2">
              <Clapperboard className="w-6 h-6 text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-200">No VibeCheck run yet</p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Click <span className="text-slate-200 font-medium">Load Sample Short</span> or paste
                your own YouTube URL, hook, and beats to get pre-publish creator coaching across all
                6 VibeCheck pillars.
              </p>
            </div>
          )}

          {/* Session History Strip */}
          {hub && hub.history.length > 0 && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-400">
                  Recent Checks ({hub.history.length})
                </span>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleClearHistory}
                  className="text-[11px] text-slate-400 hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {[...hub.history].reverse().slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveResult(item)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      activeResult?.id === item.id
                        ? 'border-rose-500 bg-rose-950/30 text-white'
                        : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate max-w-[140px]">{item.title}</span>
                    <span className="font-mono text-emerald-400 tabular-nums">
                      {item.overallScore}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">{VIBE_CHECK_DISCLAIMER}</p>
    </section>
  );
};
