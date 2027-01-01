import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGeminiVibeCheckOverlay,
  buildVibeCheckContextLine,
  buildVibeCheckPrompt,
  evaluateDeterministicVibeCheck,
  evaluateVibeCheckHubSnapshot,
  sanitizeVibeCheckInput,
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
