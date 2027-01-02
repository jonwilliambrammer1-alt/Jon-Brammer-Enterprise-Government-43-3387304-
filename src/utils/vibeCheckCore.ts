export type VibeCheckFormat = 'short' | 'video';

export type VibeCheckPillarId =
  | 'hook'
  | 'pacing'
  | 'structure'
  | 'visuals'
  | 'audio'
  | 'audience-vibe';

export type VibeCheckBand =
  | 'Publish-Ready'
  | 'Strong — Polish Hook'
  | 'Needs Tightening'
  | 'Rebuild Concept';

export interface VibeCheckInput {
  url?: string;
  title?: string;
  authorName?: string;
  category?: string;
  formatType: VibeCheckFormat;
  durationSec: number;
  hookText: string;
  scriptNotes: string;
  visualNotes: string;
  audioNotes: string;
}

export interface VibeCheckPillarScore {
  id: VibeCheckPillarId;
  label: string;
  score: number; // 0..100
  status: 'strong' | 'good' | 'polish';
  note: string;
}

export interface VibeCheckTip {
  priority: 'high' | 'medium' | 'low';
  pillar: VibeCheckPillarId;
  action: string;
  impact: string;
}

export interface VibeCheckMetadata {
  title: string;
  authorName: string;
  canonicalUrl: string;
  videoId?: string;
  thumbnailUrl?: string;
  groundedVia: 'youtube-oembed' | 'creator-input';
}

export interface VibeCheckBuildOneSummary {
  locked: boolean;
  lockId: string;
  digestShort: string;
  targetName: string;
  platformVersion: string;
  readinessScore: number;
  servicesOnline: number;
  servicesTotal: number;
  aiRiseIndex: number;
  mlGeneration: number;
}

export interface VibeCheckBuildOneLockState {
  locked: boolean;
  lockId: string;
  lockDigest: string;
  digestShort: string;
  lockedAt: string | null;
  lockCount: number;
  targetName: string;
  platformVersion: string;
  readinessScore: number;
  planesOnline: number;
  planesTotal: number;
  servicesOnline: number;
  servicesTotal: number;
  routeGroups: number;
  onlineLinksCount: number;
  totalLinksCount: number;
  integrityVerified: number;
  integrityTotal: number;
  aiRiseIndex: number;
  mlGeneration: number;
  burnRiskScore: number;
  chainsValid: boolean;
  linkedYouTubeUrl: string | null;
  summary: string;
}

export interface YouTubeDirectFeedPreview {
  videoId: string;
  title: string;
  authorName: string;
  publishedAt: string;
  watchUrl: string;
  thumbnailUrl: string;
}

export interface YouTubeDirectLink {
  connected: boolean;
  targetType: 'video' | 'short' | 'playlist' | 'channel';
  canonicalUrl: string;
  videoId?: string;
  playlistId?: string;
  channelId?: string;
  handle?: string;
  title: string;
  authorName: string;
  thumbnailUrl?: string;
  embedUrl?: string;
  studioUploadUrl: string;
  channelVideosUrl?: string;
  rssFeedUrl?: string;
  shortsUrl?: string;
  oembedVerified: boolean;
  feedVerified: boolean;
  feedEntriesCount: number;
  latestFeedEntries: YouTubeDirectFeedPreview[];
  verificationNote: string;
  lastLinkedAt: string;
}

export interface VibeCheckResult {
  id: string;
  analyzedAt: string;
  source: 'gemini' | 'deterministic';
  formatType: VibeCheckFormat;
  durationSec: number;
  title: string;
  authorName: string;
  category: string;
  watchUrl?: string;
  thumbnailUrl?: string;
  metadataGrounded: boolean;
  overallScore: number; // 0..100
  vibeBand: VibeCheckBand;
  summary: string;
  pillars: VibeCheckPillarScore[];
  strengths: string[];
  coachingTips: VibeCheckTip[];
  suggestedHooks: string[];
  buildOneLock?: VibeCheckBuildOneSummary;
  disclaimer: string;
}

export interface VibeCheckHubSnapshot {
  generatedAt: string;
  experimentName: string;
  status: 'online' | 'ready';
  totalChecks: number;
  shortsChecked: number;
  videosChecked: number;
  averageScore: number;
  bestScore: number;
  oembedGroundedCount: number;
  geminiPowered: boolean;
  buildOneLock: VibeCheckBuildOneLockState | null;
  youtubeDirectLink: YouTubeDirectLink | null;
  lastResult: VibeCheckResult | null;
  history: VibeCheckResult[];
}

export const VIBE_CHECK_DISCLAIMER =
  'Coaching feedback is generated from public YouTube oEmbed metadata (when provided) and creator-supplied hook, script, visual, and audio notes—direct YouTube linking connects via public YouTube URLs, oEmbed, RSS feeds, and YouTube Studio launch links without accessing private account analytics or auto-uploading videos.';

const HOOK_POWER_WORDS = [
  'why',
  'how',
  'stop',
  'wait',
  'secret',
  'never',
  'mistake',
  'before',
  'here is',
  "here's",
  'what if',
  'don’t',
  "dont",
  'truth',
  'watch',
  'tested',
  'built',
  'revealed',
  'real',
  'fast',
];

const CTA_SIGNALS = [
  'subscribe',
  'follow',
  'comment',
  'share',
  'save',
  'try',
  'check out',
  'link',
  'next',
  'part 2',
  'watch',
  'tell me',
  'let me know',
];

const VISUAL_SIGNAL_GROUPS: readonly RegExp[] = [
  /\b(light|lighting|ring light|exposure|bright)\b/i,
  /\b(frame|framing|vertical|9:16|safe zone)\b/i,
  /\b(caption|captions|subtitle|subtitles|text overlay)\b/i,
  /\b(b-?roll|cuts?|jump cut|zoom|close-?up)\b/i,
  /\b(contrast|background|4k|hd|color)\b/i,
];

const AUDIO_SIGNAL_GROUPS: readonly RegExp[] = [
  /\b(mic|microphone|lav|lavalier)\b/i,
  /\b(voice|voiceover|vocal|speech|dialogue)\b/i,
  /\b(music|beat|soundtrack|sfx|sound)\b/i,
  /\b(duck|ducking|mix|normalize|noise)\b/i,
  /\b(clear|crisp|energy|tone|pace|loud)\b/i,
];

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

function countMatches(text: string, terms: readonly string[]): number {
  const lower = text.toLowerCase();
  return terms.reduce((sum, term) => (lower.includes(term) ? sum + 1 : sum), 0);
}

function countPatternMatches(text: string, groups: readonly RegExp[]): number {
  return groups.reduce((sum, pattern) => (pattern.test(text) ? sum + 1 : sum), 0);
}

function toPillarStatus(score: number): VibeCheckPillarScore['status'] {
  if (score >= 82) return 'strong';
  if (score >= 65) return 'good';
  return 'polish';
}

export function resolveVibeBand(overallScore: number): VibeCheckBand {
  if (overallScore >= 85) return 'Publish-Ready';
  if (overallScore >= 72) return 'Strong — Polish Hook';
  if (overallScore >= 55) return 'Needs Tightening';
  return 'Rebuild Concept';
}

export function sanitizeVibeCheckInput(raw: Partial<VibeCheckInput> | undefined): VibeCheckInput {
  const formatType: VibeCheckFormat = raw?.formatType === 'video' ? 'video' : 'short';
  const rawDur = Number(raw?.durationSec);
  const defaultDur = formatType === 'short' ? 45 : 240;
  const durationSec = Number.isFinite(rawDur)
    ? Math.max(5, Math.min(7200, Math.round(rawDur)))
    : defaultDur;

  return {
    url: typeof raw?.url === 'string' ? raw.url.trim().slice(0, 300) : undefined,
    title: typeof raw?.title === 'string' ? raw.title.trim().slice(0, 180) : undefined,
    authorName: typeof raw?.authorName === 'string' ? raw.authorName.trim().slice(0, 100) : undefined,
    category: typeof raw?.category === 'string' ? raw.category.trim().slice(0, 60) : 'Creator Tech',
    formatType,
    durationSec,
    hookText: typeof raw?.hookText === 'string' ? raw.hookText.trim().slice(0, 400) : '',
    scriptNotes: typeof raw?.scriptNotes === 'string' ? raw.scriptNotes.trim().slice(0, 1600) : '',
    visualNotes: typeof raw?.visualNotes === 'string' ? raw.visualNotes.trim().slice(0, 600) : '',
    audioNotes: typeof raw?.audioNotes === 'string' ? raw.audioNotes.trim().slice(0, 600) : '',
  };
}

export function evaluateDeterministicVibeCheck(options: {
  input: VibeCheckInput;
  metadata?: VibeCheckMetadata | null;
  nowIso?: string;
  id?: string;
}): VibeCheckResult {
  const nowIso = options.nowIso ?? new Date().toISOString();
  const input = options.input;
  const meta = options.metadata ?? null;
  const title = meta?.title || input.title || 'Untitled YouTube Draft';
  const authorName = meta?.authorName || input.authorName || 'Creator Workspace';
  const category = input.category || 'Creator Tech';

  // 1. Hook & Opening (first 2–3 seconds)
  const hookWords = countWords(input.hookText);
  const hookPowerHits = countMatches(`${input.hookText} ${title}`, HOOK_POWER_WORDS);
  const hasQuestionOrNumber = /[?!]|\b\d+\b/.test(`${input.hookText} ${title}`);
  let hookScore = 44;
  if (hookWords >= 5 && hookWords <= 24) hookScore += 22;
  else if (hookWords >= 3 && hookWords <= 36) hookScore += 14;
  else if (hookWords > 36) hookScore += 6;
  hookScore += Math.min(20, hookPowerHits * 8);
  if (hasQuestionOrNumber) hookScore += 12;
  hookScore = clampScore(hookScore);

  // 2. Pacing & Rhythm (duration + speaking density estimate)
  const combinedScript = `${input.hookText} ${input.scriptNotes}`.trim();
  const scriptWords = countWords(combinedScript);
  const estimatedWpm = input.durationSec > 0 ? Math.round((scriptWords / input.durationSec) * 60) : 0;
  let pacingScore = 52;
  if (input.formatType === 'short') {
    if (input.durationSec >= 18 && input.durationSec <= 58) pacingScore += 20;
    else if (input.durationSec <= 90) pacingScore += 12;
    else pacingScore += 2;
  } else {
    if (input.durationSec >= 90 && input.durationSec <= 600) pacingScore += 20;
    else pacingScore += 10;
  }
  if (scriptWords >= 20) {
    if (estimatedWpm >= 115 && estimatedWpm <= 185) pacingScore += 24;
    else if (estimatedWpm >= 85 && estimatedWpm <= 215) pacingScore += 14;
    else pacingScore += 6;
  } else if (scriptWords > 0) {
    pacingScore += 10;
  }
  pacingScore = clampScore(pacingScore);

  // 3. Structure & Clarity (title sharpness, beats, payoff/CTA)
  const titleLen = title.trim().length;
  const hasCta = countMatches(input.scriptNotes, CTA_SIGNALS) > 0;
  const sentenceBeats = input.scriptNotes
    ? input.scriptNotes.split(/[.!?\n]+/).filter((s) => s.trim().length > 4).length
    : 0;
  let structureScore = 46;
  if (titleLen >= 16 && titleLen <= 72) structureScore += 18;
  else if (titleLen >= 8 && titleLen <= 100) structureScore += 10;
  if (sentenceBeats >= 3) structureScore += 20;
  else if (sentenceBeats >= 1) structureScore += 10;
  if (hasCta) structureScore += 14;
  structureScore = clampScore(structureScore);

  // 4. Visuals & Framing (lighting, captions, framing, B-roll)
  const visualMatches = countPatternMatches(input.visualNotes, VISUAL_SIGNAL_GROUPS);
  const visualWords = countWords(input.visualNotes);
  let visualsScore = 48;
  if (visualWords >= 6) visualsScore += 18;
  else if (visualWords >= 2) visualsScore += 10;
  visualsScore += Math.min(30, visualMatches * 10);
  visualsScore = clampScore(visualsScore);

  // 5. Audio & Energy
  const audioMatches = countPatternMatches(input.audioNotes, AUDIO_SIGNAL_GROUPS);
  const audioWords = countWords(input.audioNotes);
  let audioScore = 48;
  if (audioWords >= 5) audioScore += 18;
  else if (audioWords >= 2) audioScore += 10;
  audioScore += Math.min(30, audioMatches * 10);
  audioScore = clampScore(audioScore);

  // 6. Audience Vibe & Metadata Grounding
  const groundedBoost = meta?.groundedVia === 'youtube-oembed' ? 14 : 0;
  const audienceVibeScore = clampScore(
    hookScore * 0.35 +
      pacingScore * 0.25 +
      structureScore * 0.2 +
      visualsScore * 0.1 +
      audioScore * 0.1 +
      groundedBoost * 0.45
  );

  const pillars: VibeCheckPillarScore[] = [
    {
      id: 'hook',
      label: 'Hook & First 3s',
      score: hookScore,
      status: toPillarStatus(hookScore),
      note:
        hookWords === 0
          ? 'No opening hook line provided yet—add the exact first spoken sentence.'
          : hookWords <= 24
          ? `Concise ${hookWords}-word opening with ${hookPowerHits} attention cue${hookPowerHits === 1 ? '' : 's'}.`
          : `Opening runs ${hookWords} words; tighten toward 8–18 words for instant scroll-stop impact.`,
    },
    {
      id: 'pacing',
      label: 'Pacing & Rhythm',
      score: pacingScore,
      status: toPillarStatus(pacingScore),
      note:
        scriptWords > 0
          ? `${input.durationSec}s target · ~${estimatedWpm} WPM from ${scriptWords} drafted words.`
          : `${input.durationSec}s ${input.formatType} target—add script beats to verify spoken pacing.`,
    },
    {
      id: 'structure',
      label: 'Structure & Payoff',
      score: structureScore,
      status: toPillarStatus(structureScore),
      note: hasCta
        ? `${sentenceBeats} content beat${sentenceBeats === 1 ? '' : 's'} with a clear viewer payoff/CTA.`
        : `${sentenceBeats} content beat${sentenceBeats === 1 ? '' : 's'}; add a closing prompt or loop payoff.`,
    },
    {
      id: 'visuals',
      label: 'Visuals & Lighting',
      score: visualsScore,
      status: toPillarStatus(visualsScore),
      note:
        visualMatches > 0
          ? `Covered ${visualMatches} visual production cue${visualMatches === 1 ? '' : 's'} (framing/lighting/captions).`
          : 'Note lighting, camera framing, B-roll cuts, and on-screen captions before publishing.',
    },
    {
      id: 'audio',
      label: 'Audio & Energy',
      score: audioScore,
      status: toPillarStatus(audioScore),
      note:
        audioMatches > 0
          ? `Included ${audioMatches} audio readiness cue${audioMatches === 1 ? '' : 's'} (mic/music/tone).`
          : 'Document mic clarity, vocal energy, and background music balance.',
    },
    {
      id: 'audience-vibe',
      label: 'Audience Vibe',
      score: audienceVibeScore,
      status: toPillarStatus(audienceVibeScore),
      note:
        meta?.groundedVia === 'youtube-oembed'
          ? 'Grounded in live YouTube oEmbed metadata plus creator coaching notes.'
          : 'Estimated from creator draft notes; attach a public YouTube URL to ground metadata.',
    },
  ];

  // Weighted composite emphasizing hook, pacing, and audience vibe like YouTube Shorts coaching
  const overallScore = clampScore(
    hookScore * 0.25 +
      pacingScore * 0.2 +
      structureScore * 0.17 +
      visualsScore * 0.12 +
      audioScore * 0.1 +
      audienceVibeScore * 0.16
  );

  const strengths: string[] = [];
  for (const p of [...pillars].sort((a, b) => b.score - a.score)) {
    if (p.score >= 75 && strengths.length < 3) {
      strengths.push(`${p.label} (${p.score}/100): ${p.note}`);
    }
  }
  if (strengths.length === 0) {
    strengths.push(`Draft structure established for ${input.formatType === 'short' ? 'YouTube Shorts' : 'standard video'} coaching.`);
  }

  const coachingTips: VibeCheckTip[] = [];
  if (hookScore < 80) {
    coachingTips.push({
      priority: 'high',
      pillar: 'hook',
      action: 'Trim the opening line under 16 words and lead with the surprising payoff, mistake, or number immediately.',
      impact: 'Reduces early swipe-away in the first 3 seconds.',
    });
  }
  if (pacingScore < 80) {
    coachingTips.push({
      priority: 'high',
      pillar: 'pacing',
      action:
        input.formatType === 'short'
          ? 'Aim for 130–170 words/minute with a visual pattern interrupt every 3–5 seconds.'
          : 'Front-load the promise within 20 seconds and break talking points into crisp chapters.',
      impact: 'Keeps retention curves flatter past the midpoint.',
    });
  }
  if (visualsScore < 78) {
    coachingTips.push({
      priority: 'medium',
      pillar: 'visuals',
      action: 'Check key-light exposure, keep subjects centered for 9:16 safe zones, and add high-contrast captions.',
      impact: 'Boosts mute-autoplay readability on mobile feeds.',
    });
  }
  if (audioScore < 78) {
    coachingTips.push({
      priority: 'medium',
      pillar: 'audio',
      action: 'Normalize dialogue ahead of background music (-18dB to -24dB ducking) and cut dead-air pauses.',
      impact: 'Improves perceived polish and watch completion.',
    });
  }
  if (!hasCta || structureScore < 78) {
    coachingTips.push({
      priority: 'low',
      pillar: 'structure',
      action:
        input.formatType === 'short'
          ? 'End with a seamless verbal loop back to frame 1 or a single focused comment question.'
          : 'Close with one clear next-video bridge or viewer question instead of multiple asks.',
      impact: 'Lifts replays and meaningful comment engagement.',
    });
  }

  const shortTopic = title.replace(/\s+[-|–—]\s+.*$/, '').trim().slice(0, 64);
  const suggestedHooks = [
    `Stop scrolling—here is the 1 thing most creators miss about ${shortTopic}.`,
    `I tested ${shortTopic} in ${input.durationSec} seconds, and the result changed everything.`,
    `Before you publish your next ${input.formatType === 'short' ? 'Short' : 'video'}, check this first: ${shortTopic}.`,
  ];

  const vibeBand = resolveVibeBand(overallScore);
  const summary = `${vibeBand} (${overallScore}/100) for "${title}" (${input.formatType === 'short' ? 'YouTube Short' : 'Video'}, ${input.durationSec}s). Strongest signal is ${[...pillars].sort((a, b) => b.score - a.score)[0].label}, and top upgrade focus is ${[...pillars].sort((a, b) => a.score - b.score)[0].label}.`;

  return {
    id: options.id ?? `vibe-${Date.now().toString(36)}`,
    analyzedAt: nowIso,
    source: 'deterministic',
    formatType: input.formatType,
    durationSec: input.durationSec,
    title,
    authorName,
    category,
    watchUrl: meta?.canonicalUrl,
    thumbnailUrl: meta?.thumbnailUrl,
    metadataGrounded: meta?.groundedVia === 'youtube-oembed',
    overallScore,
    vibeBand,
    summary,
    pillars,
    strengths,
    coachingTips: coachingTips.slice(0, 4),
    suggestedHooks,
    disclaimer: VIBE_CHECK_DISCLAIMER,
  };
}

export function buildVibeCheckPrompt(options: {
  input: VibeCheckInput;
  baseline: VibeCheckResult;
  metadata?: VibeCheckMetadata | null;
  buildOneLock?: VibeCheckBuildOneLockState | null;
}): string {
  const { input, baseline, metadata, buildOneLock } = options;
  const lines = [
    'You are modeling YouTube Labs\' pre-publish creator coach ("VibeCheck") for YouTube Shorts and videos.',
    'Give honest, constructive creator coaching based strictly on the metadata and notes below. Do NOT claim to have watched the actual video frames, heard the raw audio, or accessed private YouTube Studio data.',
    'Respond with STRICT JSON ONLY (no markdown fences) matching this shape:',
    '{"summary":"2 concise sentences","strengths":["max 3 items"],"coachingTips":[{"priority":"high|medium|low","pillar":"hook|pacing|structure|visuals|audio|audience-vibe","action":"specific edit tip","impact":"expected creator benefit"}],"suggestedHooks":["3 crisp opening lines under 18 words"],"pillarNotes":{"hook":"short note","pacing":"short note","structure":"short note","visuals":"short note","audio":"short note","audience-vibe":"short note"}}',
    `Format: ${input.formatType === 'short' ? 'YouTube Short' : 'Standard Video'} (${input.durationSec}s)`,
    `Title: ${baseline.title}`,
    `Author: ${baseline.authorName} · Category: ${baseline.category}`,
    `Metadata grounded via oEmbed: ${metadata?.groundedVia === 'youtube-oembed' ? 'yes' : 'no'}`,
    `Hook draft: ${input.hookText || '(none provided)'}`,
    `Script / Beats: ${input.scriptNotes || '(none provided)'}`,
    `Visual / Lighting notes: ${input.visualNotes || '(none provided)'}`,
    `Audio / Energy notes: ${input.audioNotes || '(none provided)'}`,
    `Baseline scores: overall=${baseline.overallScore}/100, ` +
      baseline.pillars.map((p) => `${p.id}=${p.score}`).join(', '),
  ];
  if (buildOneLock?.locked) {
    lines.push(
      `Locked Build-One Context: target="${buildOneLock.targetName}" v${buildOneLock.platformVersion} lock=#${buildOneLock.digestShort} readiness=${buildOneLock.readinessScore}/100 planes=${buildOneLock.planesOnline}/${buildOneLock.planesTotal} services=${buildOneLock.servicesOnline}/${buildOneLock.servicesTotal} aiRise=${buildOneLock.aiRiseIndex}/100 mlGen=${buildOneLock.mlGeneration}`
    );
  }
  return lines.join('\n');
}

const VALID_PILLARS = new Set<VibeCheckPillarId>([
  'hook',
  'pacing',
  'structure',
  'visuals',
  'audio',
  'audience-vibe',
]);

export function applyGeminiVibeCheckOverlay(
  baseline: VibeCheckResult,
  rawModelText: string
): VibeCheckResult | null {
  const trimmed = rawModelText.trim();
  if (!trimmed) return null;

  const jsonStart = trimmed.indexOf('{');
  const jsonEnd = trimmed.lastIndexOf('}');
  if (jsonStart === -1 || jsonEnd <= jsonStart) return null;

  try {
    const parsed = JSON.parse(trimmed.slice(jsonStart, jsonEnd + 1)) as Record<string, any>;
    const summary =
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim().slice(0, 500)
        : baseline.summary;

    const strengths = Array.isArray(parsed.strengths)
      ? parsed.strengths
          .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
          .map((s: string) => s.trim().slice(0, 220))
          .slice(0, 3)
      : baseline.strengths;

    const coachingTips: VibeCheckTip[] = Array.isArray(parsed.coachingTips)
      ? parsed.coachingTips
          .map((t: any): VibeCheckTip | null => {
            if (!t || typeof t.action !== 'string' || !t.action.trim()) return null;
            const priority: VibeCheckTip['priority'] =
              t.priority === 'high' || t.priority === 'low' ? t.priority : 'medium';
            const pillar: VibeCheckPillarId = VALID_PILLARS.has(t.pillar)
              ? t.pillar
              : 'audience-vibe';
            return {
              priority,
              pillar,
              action: t.action.trim().slice(0, 240),
              impact:
                typeof t.impact === 'string' && t.impact.trim()
                  ? t.impact.trim().slice(0, 180)
                  : 'Supports stronger viewer retention and clarity.',
            };
          })
          .filter((t: VibeCheckTip | null): t is VibeCheckTip => t !== null)
          .slice(0, 4)
      : baseline.coachingTips;

    const suggestedHooks = Array.isArray(parsed.suggestedHooks)
      ? parsed.suggestedHooks
          .filter((h: unknown): h is string => typeof h === 'string' && h.trim().length > 0)
          .map((h: string) => h.trim().slice(0, 180))
          .slice(0, 3)
      : baseline.suggestedHooks;

    const pillarNotes =
      parsed.pillarNotes && typeof parsed.pillarNotes === 'object' ? parsed.pillarNotes : {};

    const pillars = baseline.pillars.map((p) => {
      const override = pillarNotes[p.id];
      return typeof override === 'string' && override.trim()
        ? { ...p, note: override.trim().slice(0, 200) }
        : p;
    });

    return {
      ...baseline,
      source: 'gemini',
      summary,
      pillars,
      strengths: strengths.length > 0 ? strengths : baseline.strengths,
      coachingTips: coachingTips.length > 0 ? coachingTips : baseline.coachingTips,
      suggestedHooks: suggestedHooks.length > 0 ? suggestedHooks : baseline.suggestedHooks,
    };
  } catch {
    return null;
  }
}

export function buildLockInCanonicalPayload(options: {
  targetName: string;
  platformVersion: string;
  readinessScore: number;
  planesOnline: number;
  planesTotal: number;
  servicesOnline: number;
  servicesTotal: number;
  routeGroups: number;
  onlineLinksCount: number;
  totalLinksCount: number;
  integrityVerified: number;
  integrityTotal: number;
  aiRiseIndex: number;
  mlGeneration: number;
  burnRiskScore: number;
  chainsValid: boolean;
  linkedYouTubeUrl: string | null;
  latestCheckId: string | null;
}): string {
  return JSON.stringify({
    schema: 'apex-build-one-vibecheck-lock-v1',
    targetName: options.targetName,
    platformVersion: options.platformVersion,
    readinessScore: options.readinessScore,
    planes: `${options.planesOnline}/${options.planesTotal}`,
    services: `${options.servicesOnline}/${options.servicesTotal}`,
    routeGroups: options.routeGroups,
    onlineLinks: `${options.onlineLinksCount}/${options.totalLinksCount}`,
    integrity: `${options.integrityVerified}/${options.integrityTotal}`,
    aiRiseIndex: options.aiRiseIndex,
    mlGeneration: options.mlGeneration,
    burnRiskScore: options.burnRiskScore,
    chainsValid: options.chainsValid,
    linkedYouTubeUrl: options.linkedYouTubeUrl || '',
    latestCheckId: options.latestCheckId || '',
  });
}

export function buildVibeCheckBuildOneSummary(
  lockState: VibeCheckBuildOneLockState | null | undefined
): VibeCheckBuildOneSummary | undefined {
  if (!lockState?.locked) return undefined;
  return {
    locked: true,
    lockId: lockState.lockId,
    digestShort: lockState.digestShort,
    targetName: lockState.targetName,
    platformVersion: lockState.platformVersion,
    readinessScore: lockState.readinessScore,
    servicesOnline: lockState.servicesOnline,
    servicesTotal: lockState.servicesTotal,
    aiRiseIndex: lockState.aiRiseIndex,
    mlGeneration: lockState.mlGeneration,
  };
}

export function attachBuildOneLockToResult(
  result: VibeCheckResult,
  lockState: VibeCheckBuildOneLockState | null | undefined
): VibeCheckResult {
  const buildOneLock = buildVibeCheckBuildOneSummary(lockState);
  if (!buildOneLock) return result;
  return { ...result, buildOneLock };
}

export function buildYouTubeDirectLinkUrls(options: {
  kind: 'video' | 'playlist' | 'channel';
  videoId?: string;
  playlistId?: string;
  channelId?: string;
  handle?: string;
  rawInput?: string;
}): {
  targetType: YouTubeDirectLink['targetType'];
  canonicalUrl: string;
  embedUrl?: string;
  studioUploadUrl: string;
  channelVideosUrl?: string;
  rssFeedUrl?: string;
  shortsUrl?: string;
} {
  const isShortInput =
    typeof options.rawInput === 'string' && /\/shorts\//i.test(options.rawInput);
  const safeVideoId =
    options.videoId && /^[a-zA-Z0-9_-]{11}$/.test(options.videoId) ? options.videoId : undefined;
  const safePlaylistId =
    options.playlistId && /^[a-zA-Z0-9_-]{12,64}$/.test(options.playlistId)
      ? options.playlistId
      : undefined;
  const safeChannelId =
    options.channelId && /^UC[a-zA-Z0-9_-]{22}$/.test(options.channelId)
      ? options.channelId
      : undefined;
  const safeHandle =
    options.handle && /^@[a-zA-Z0-9._-]{3,30}$/.test(options.handle) ? options.handle : undefined;

  if (options.kind === 'channel' && safeChannelId) {
    return {
      targetType: 'channel',
      canonicalUrl: `https://www.youtube.com/channel/${safeChannelId}`,
      channelVideosUrl: `https://www.youtube.com/channel/${safeChannelId}/videos`,
      rssFeedUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${safeChannelId}`,
      studioUploadUrl: `https://studio.youtube.com/channel/${safeChannelId}/videos/upload?d=ud`,
    };
  }

  if (options.kind === 'channel' && safeHandle) {
    return {
      targetType: 'channel',
      canonicalUrl: `https://www.youtube.com/${safeHandle}`,
      channelVideosUrl: `https://www.youtube.com/${safeHandle}/videos`,
      studioUploadUrl: 'https://studio.youtube.com/',
    };
  }

  if (options.kind === 'playlist' && safePlaylistId) {
    return {
      targetType: 'playlist',
      canonicalUrl: `https://www.youtube.com/playlist?list=${safePlaylistId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${safePlaylistId}&rel=0`,
      studioUploadUrl: 'https://studio.youtube.com/',
    };
  }

  const videoId = safeVideoId || '';
  return {
    targetType: isShortInput ? 'short' : 'video',
    canonicalUrl: videoId
      ? `https://www.youtube.com/watch?v=${videoId}`
      : 'https://www.youtube.com/',
    shortsUrl: videoId ? `https://www.youtube.com/shorts/${videoId}` : undefined,
    embedUrl: videoId
      ? `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`
      : undefined,
    studioUploadUrl: 'https://studio.youtube.com/',
  };
}

export function evaluateVibeCheckHubSnapshot(options: {
  history: VibeCheckResult[];
  geminiPowered: boolean;
  buildOneLock?: VibeCheckBuildOneLockState | null;
  youtubeDirectLink?: YouTubeDirectLink | null;
  nowIso?: string;
}): VibeCheckHubSnapshot {
  const history = [...options.history].slice(-12);
  const totalChecks = history.length;
  const shortsChecked = history.filter((h) => h.formatType === 'short').length;
  const videosChecked = history.filter((h) => h.formatType === 'video').length;
  const averageScore =
    totalChecks > 0
      ? Math.round(history.reduce((sum, h) => sum + h.overallScore, 0) / totalChecks)
      : 0;
  const bestScore =
    totalChecks > 0 ? Math.max(...history.map((h) => h.overallScore)) : 0;
  const oembedGroundedCount = history.filter((h) => h.metadataGrounded).length;
  const lastResult = totalChecks > 0 ? history[history.length - 1] : null;

  return {
    generatedAt: options.nowIso ?? new Date().toISOString(),
    experimentName: 'YouTube Labs · VibeCheck AI Coach',
    status: totalChecks > 0 || options.buildOneLock?.locked ? 'online' : 'ready',
    totalChecks,
    shortsChecked,
    videosChecked,
    averageScore,
    bestScore,
    oembedGroundedCount,
    geminiPowered: options.geminiPowered,
    buildOneLock: options.buildOneLock ?? null,
    youtubeDirectLink: options.youtubeDirectLink ?? null,
    lastResult,
    history,
  };
}

export function buildVibeCheckContextLine(snapshot: VibeCheckHubSnapshot): string {
  const lockPart = snapshot.buildOneLock?.locked
    ? ` locked=#${snapshot.buildOneLock.digestShort}`
    : '';
  const ytPart = snapshot.youtubeDirectLink?.connected
    ? ` ytLink=${snapshot.youtubeDirectLink.targetType}`
    : '';
  return `YouTubeVibeCheck: checks=${snapshot.totalChecks} shorts=${snapshot.shortsChecked} avgScore=${snapshot.averageScore}/100 best=${snapshot.bestScore}/100 oEmbed=${snapshot.oembedGroundedCount} gemini=${snapshot.geminiPowered ? 'live' : 'fallback'}${lockPart}${ytPart}.`;
}
