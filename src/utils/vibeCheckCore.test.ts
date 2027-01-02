import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGeminiVibeCheckOverlay,
  attachBuildOneLockToResult,
  buildLockInCanonicalPayload,
  buildVibeCheckContextLine,
  buildVibeCheckPrompt,
  buildYouTubeDirectLinkUrls,
  evaluateDeterministicVibeCheck,
  evaluateVibeCheckHubSnapshot,
  sanitizeVibeCheckInput,
  type VibeCheckBuildOneLockState,
} from './vibeCheckCore';

test('deterministic VibeCheck scores a strong, well-prepared YouTube Short as Publish-Ready', () => {
  const input = sanitizeVibeCheckInput({
    url: 'https://www.youtube.com/shorts/tKTZoB2Vjuk',
    title: 'Why 90% of AI Shorts Fail in the First 3 Seconds',
    authorName: 'APEX Creator Lab',
    category: 'AI & Python',
    formatType: 'short',
    durationSec: 42,
    hookText: 'Stop wasting your first 3 seconds—here is the secret hook formula tested on 50 Shorts.',
    scriptNotes:
      'Start directly with the bold payoff. Next, show one side-by-side comparison beat with fast cuts. Then break down the exact 3-step structure in plain language. Finally, comment your niche below for part 2 and watch this loop back cleanly.',
    visualNotes: 'Natural key lighting, tight 9:16 vertical framing, crisp high-contrast captions and B-roll cuts.',
    audioNotes: 'Clear lav microphone voiceover, crisp tone, background beat ducked under vocal energy.',
  });

  const result = evaluateDeterministicVibeCheck({
    input,
    metadata: {
      title: input.title!,
      authorName: input.authorName!,
      canonicalUrl: 'https://www.youtube.com/watch?v=tKTZoB2Vjuk',
      videoId: 'tKTZoB2Vjuk',
      groundedVia: 'youtube-oembed',
    },
    nowIso: '2027-01-01T12:20:00.000Z',
    id: 'test-strong',
  });

  assert.equal(result.metadataGrounded, true);
  assert.equal(result.pillars.length, 6);
  assert.ok(result.overallScore >= 85, `Expected >=85, got ${result.overallScore}`);
  assert.equal(result.vibeBand, 'Publish-Ready');
  assert.equal(result.suggestedHooks.length, 3);
  assert.equal(result.source, 'deterministic');
});

test('sparse draft produces actionable coaching tips and lower VibeCheck score', () => {
  const input = sanitizeVibeCheckInput({
    title: 'Draft',
    formatType: 'short',
    durationSec: 120,
    hookText: '',
    scriptNotes: '',
    visualNotes: '',
    audioNotes: '',
  });

  const result = evaluateDeterministicVibeCheck({
    input,
    metadata: null,
    nowIso: '2027-01-01T12:21:00.000Z',
    id: 'test-sparse',
  });

  assert.equal(result.metadataGrounded, false);
  assert.ok(result.overallScore < 65, `Expected <65, got ${result.overallScore}`);
  assert.ok(result.coachingTips.length >= 3);
  assert.equal(result.coachingTips[0].priority, 'high');
});

test('Gemini JSON overlay applies cleanly and safely ignores malformed responses', () => {
  const input = sanitizeVibeCheckInput({
    title: 'Building a Unified Multi-Agent AI Hub',
    formatType: 'short',
    durationSec: 45,
    hookText: 'How I connected 17 AI services into one live server in 45 seconds.',
    scriptNotes: 'Show the live topology. Explain the unified hub. Ask viewers what they would add next.',
    visualNotes: 'Screen recording with captions.',
    audioNotes: 'Clear mic voiceover.',
  });
  const base = evaluateDeterministicVibeCheck({ input, id: 'base-1' });
  const prompt = buildVibeCheckPrompt({ input, baseline: base });
  assert.ok(prompt.includes('VibeCheck'));
  assert.ok(prompt.includes('Do NOT claim to have watched'));

  const overlaid = applyGeminiVibeCheckOverlay(
    base,
    JSON.stringify({
      summary: 'Crisp technical demo with strong authority.',
      strengths: ['Sharp opening payoff'],
      coachingTips: [
        { priority: 'high', pillar: 'visuals', action: 'Zoom in on node counts at 0:08.', impact: 'Higher readability.' },
      ],
      suggestedHooks: ['One server running 17 AI tools—watch this.'],
      pillarNotes: { hook: 'Specific numbers create instant curiosity.' },
    })
  );
  assert.ok(overlaid !== null);
  assert.equal(overlaid?.source, 'gemini');
  assert.equal(overlaid?.summary, 'Crisp technical demo with strong authority.');
  assert.equal(overlaid?.pillars.find((p) => p.id === 'hook')?.note, 'Specific numbers create instant curiosity.');

  // Malformed text returns null so caller keeps deterministic baseline
  assert.equal(applyGeminiVibeCheckOverlay(base, 'not json at all'), null);

  const hub = evaluateVibeCheckHubSnapshot({ history: [overlaid!], geminiPowered: true });
  assert.equal(hub.totalChecks, 1);
  assert.equal(hub.shortsChecked, 1);
  assert.equal(hub.bestScore, overlaid!.overallScore);
  assert.ok(buildVibeCheckContextLine(hub).includes('YouTubeVibeCheck: checks=1'));
});

test('Build-One lock-in payload is deterministic and enriches VibeCheck prompt, result, and context line', () => {
  const payloadA = buildLockInCanonicalPayload({
    targetName: 'Jon William Brammer',
    platformVersion: '2.0.0',
    readinessScore: 100,
    planesOnline: 5,
    planesTotal: 5,
    servicesOnline: 18,
    servicesTotal: 18,
    routeGroups: 22,
    onlineLinksCount: 8,
    totalLinksCount: 8,
    integrityVerified: 14,
    integrityTotal: 14,
    aiRiseIndex: 96,
    mlGeneration: 5,
    burnRiskScore: 18,
    chainsValid: true,
    linkedYouTubeUrl: 'https://www.youtube.com/watch?v=zjkBMFhNj_g',
    latestCheckId: 'vibe-1',
  });
  const payloadB = buildLockInCanonicalPayload({
    targetName: 'Jon William Brammer',
    platformVersion: '2.0.0',
    readinessScore: 100,
    planesOnline: 5,
    planesTotal: 5,
    servicesOnline: 18,
    servicesTotal: 18,
    routeGroups: 22,
    onlineLinksCount: 8,
    totalLinksCount: 8,
    integrityVerified: 14,
    integrityTotal: 14,
    aiRiseIndex: 96,
    mlGeneration: 5,
    burnRiskScore: 18,
    chainsValid: true,
    linkedYouTubeUrl: 'https://www.youtube.com/watch?v=zjkBMFhNj_g',
    latestCheckId: 'vibe-1',
  });
  assert.equal(payloadA, payloadB);

  const lockState: VibeCheckBuildOneLockState = {
    locked: true,
    lockId: 'lock-test-1',
    lockDigest: 'abcdef1234567890abcdef1234567890',
    digestShort: 'abcdef12',
    lockedAt: '2027-01-01T16:00:00.000Z',
    lockCount: 1,
    targetName: 'Jon William Brammer',
    platformVersion: '2.0.0',
    readinessScore: 100,
    planesOnline: 5,
    planesTotal: 5,
    servicesOnline: 18,
    servicesTotal: 18,
    routeGroups: 22,
    onlineLinksCount: 8,
    totalLinksCount: 8,
    integrityVerified: 14,
    integrityTotal: 14,
    aiRiseIndex: 96,
    mlGeneration: 5,
    burnRiskScore: 18,
    chainsValid: true,
    linkedYouTubeUrl: 'https://www.youtube.com/watch?v=zjkBMFhNj_g',
    summary: 'Build One locked into VibeCheck.',
  };

  const input = sanitizeVibeCheckInput({
    title: 'Unified Build-One AI Launch Short',
    formatType: 'short',
    durationSec: 40,
    hookText: 'Watch 18 AI services lock into one YouTube creator coach.',
    scriptNotes: 'Show lock-in digest. Link directly to YouTube. Comment your channel.',
    visualNotes: 'Clear lighting and captions.',
    audioNotes: 'Crisp lav mic.',
  });
  const base = evaluateDeterministicVibeCheck({ input, id: 'vibe-lock-1' });
  const sealed = attachBuildOneLockToResult(base, lockState);
  assert.equal(sealed.buildOneLock?.locked, true);
  assert.equal(sealed.buildOneLock?.digestShort, 'abcdef12');
  assert.equal(sealed.buildOneLock?.servicesOnline, 18);

  const prompt = buildVibeCheckPrompt({ input, baseline: base, buildOneLock: lockState });
  assert.ok(prompt.includes('Locked Build-One Context: target="Jon William Brammer"'));
  assert.ok(prompt.includes('lock=#abcdef12'));

  const hub = evaluateVibeCheckHubSnapshot({
    history: [sealed],
    geminiPowered: true,
    buildOneLock: lockState,
    youtubeDirectLink: {
      connected: true,
      targetType: 'video',
      canonicalUrl: 'https://www.youtube.com/watch?v=zjkBMFhNj_g',
      videoId: 'zjkBMFhNj_g',
      title: 'Intro to LLMs',
      authorName: 'Andrej Karpathy',
      studioUploadUrl: 'https://studio.youtube.com/',
      oembedVerified: true,
      feedVerified: false,
      feedEntriesCount: 0,
      latestFeedEntries: [],
      verificationNote: 'Verified',
      lastLinkedAt: '2027-01-01T16:00:00.000Z',
    },
  });
  assert.equal(hub.status, 'online');
  const line = buildVibeCheckContextLine(hub);
  assert.ok(line.includes('locked=#abcdef12'));
  assert.ok(line.includes('ytLink=video'));
});

test('buildYouTubeDirectLinkUrls creates safe direct YouTube URLs for videos, Shorts, playlists, and channels', () => {
  const shortLinks = buildYouTubeDirectLinkUrls({
    kind: 'video',
    videoId: 'tKTZoB2Vjuk',
    rawInput: 'https://www.youtube.com/shorts/tKTZoB2Vjuk',
  });
  assert.equal(shortLinks.targetType, 'short');
  assert.equal(shortLinks.canonicalUrl, 'https://www.youtube.com/watch?v=tKTZoB2Vjuk');
  assert.equal(shortLinks.shortsUrl, 'https://www.youtube.com/shorts/tKTZoB2Vjuk');
  assert.equal(shortLinks.embedUrl, 'https://www.youtube-nocookie.com/embed/tKTZoB2Vjuk?rel=0&modestbranding=1');

  const channelLinks = buildYouTubeDirectLinkUrls({
    kind: 'channel',
    channelId: 'UC_x5XG1OV2P6uZZ5FSM9Ttw',
  });
  assert.equal(channelLinks.targetType, 'channel');
  assert.equal(channelLinks.rssFeedUrl, 'https://www.youtube.com/feeds/videos.xml?channel_id=UC_x5XG1OV2P6uZZ5FSM9Ttw');
  assert.equal(
    channelLinks.studioUploadUrl,
    'https://studio.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw/videos/upload?d=ud'
  );

  const playlistLinks = buildYouTubeDirectLinkUrls({
    kind: 'playlist',
    playlistId: 'PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf',
  });
  assert.equal(playlistLinks.targetType, 'playlist');
  assert.ok(playlistLinks.embedUrl?.startsWith('https://www.youtube-nocookie.com/embed/videoseries?'));
});
