import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clapperboard,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Trash2,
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

  const [busy, setBusy] = useState<'analyze' | 'clear' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/youtube/vibe-check/status');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load VibeCheck status.');
      if (data.vibeCheck) {
        const snap = data.vibeCheck as VibeCheckHubSnapshot;
        setHub(snap);
        if (snap.lastResult) setActiveResult(snap.lastResult);
      }
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to reach YouTube VibeCheck endpoint.');
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const applyPrefill = () => {
    if (!prefill) return;
    if (prefill.url) setUrl(prefill.url);
    if (prefill.title) setTitle(prefill.title);
    if (prefill.authorName) setAuthorName(prefill.authorName);
    if (prefill.category) setCategory(prefill.category);
    setNotice('Loaded active YouTube video details into VibeCheck.');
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
            <span>Pre-Publish Creator Coach</span>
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
            Reviews YouTube Shorts and videos before you publish—evaluating hook strength, pacing,
            structure, lighting/visuals, audio energy, and audience vibe using public YouTube oEmbed
            metadata and server-side Gemini coaching inside this unified server.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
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
          <div className="text-[11px] text-slate-400 mt-0.5">Across session drafts</div>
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
