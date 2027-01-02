import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILT_IN_PHONE_AI_APPS,
  DEFAULT_LINKED_APP_IDS,
  buildAiLaunchUrlWithPrompt,
  buildPhoneAiHubContextLine,
  buildUnifiedAiPromptHandoff,
  evaluatePhoneAiHubSnapshot,
  filterHubApps,
  parseBulkAppList,
  sanitizeCustomHubApp,
  sanitizeSafeLaunchUrl,
} from './phoneAiHubCore';

describe('phoneAiHubCore', () => {
  it('contains unique built-in workspace AI, external AI, and phone app definitions', () => {
    const ids = new Set(BUILT_IN_PHONE_AI_APPS.map((a) => a.id));
    assert.equal(ids.size, BUILT_IN_PHONE_AI_APPS.length);
    assert.ok(BUILT_IN_PHONE_AI_APPS.some((a) => a.kind === 'workspace-ai'));
    assert.ok(BUILT_IN_PHONE_AI_APPS.some((a) => a.kind === 'ai' && a.id === 'ai-gemini'));
    assert.ok(BUILT_IN_PHONE_AI_APPS.some((a) => a.kind === 'phone' && a.id === 'ph-youtube'));
  });

  it('allows only safe public HTTPS launch URLs', () => {
    assert.equal(sanitizeSafeLaunchUrl('https://gemini.google.com/app'), 'https://gemini.google.com/app');
    assert.equal(sanitizeSafeLaunchUrl('javascript:alert(1)'), undefined);
    assert.equal(sanitizeSafeLaunchUrl('http://example.com'), undefined);
    assert.equal(sanitizeSafeLaunchUrl('https://127.0.0.1:3000/'), undefined);
    assert.equal(sanitizeSafeLaunchUrl('https://169.254.169.254/latest'), undefined);
    assert.equal(sanitizeSafeLaunchUrl('https://user:pw@example.com/'), undefined);
  });

  it('sanitizes custom phone and AI app entries cleanly', () => {
    const ok = sanitizeCustomHubApp({
      name: '  <b>My Scanner</b>  ',
      kind: 'phone',
      category: 'productivity',
      launchUrl: 'https://example.org/app',
      capabilities: ['OCR!!', 'PDF'],
    });
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.app.builtIn, false);
      assert.ok(!ok.app.name.includes('<'));
      assert.deepEqual(ok.app.capabilities, ['ocr', 'pdf']);
    }

    const bad = sanitizeCustomHubApp({
      name: 'Evil',
      kind: 'ai',
      launchUrl: 'javascript:void(0)',
    });
    assert.equal(bad.ok, false);
  });

  it('parses bulk comma/newline app lists and deduplicates', () => {
    const res = parseBulkAppList('Slack\nNotion, Slack\nLinear', 'phone');
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.apps.length, 3);
      assert.deepEqual(
        res.apps.map((a) => a.name),
        ['Slack', 'Notion', 'Linear']
      );
    }
  });

  it('builds unified prompt handoff, query launch URLs, and context line', () => {
    const snap = evaluatePhoneAiHubSnapshot({
      linkedBuiltInIds: DEFAULT_LINKED_APP_IDS,
      customApps: [],
      targetName: 'Jon William Brammer',
      nowIso: '2027-01-01T00:00:00Z',
    });
    assert.ok(snap.counts.workspaceAiLinked === snap.counts.workspaceAiTotal);
    assert.ok(snap.counts.aiLinked >= 4);
    assert.ok(snap.counts.phoneLinked >= 4);

    const handoff = buildUnifiedAiPromptHandoff({
      userPrompt: 'Review my launch plan.',
      targetName: snap.targetName,
      nexusSummaryLine: 'OmegaNexus: Peak 99/100',
      linkedPhoneNames: ['YouTube', 'Gmail'],
      linkedAiNames: ['Google Gemini', 'Claude'],
    });
    assert.match(handoff, /OMEGA PRIME 4\.5 NEXUS/);
    assert.match(handoff, /YouTube, Gmail/);
    assert.match(handoff, /Google Gemini, Claude/);

    const perplexity = snap.apps.find((a) => a.id === 'ai-perplexity')!;
    const launch = buildAiLaunchUrlWithPrompt(perplexity, 'Hello AI');
    assert.ok(launch && launch.startsWith('https://www.perplexity.ai/?q='));

    const line = buildPhoneAiHubContextLine(snap);
    assert.match(line, /PhoneAiHub: phone=/);
    assert.ok(snap.counts.aiTotal >= 100);
    assert.ok(snap.counts.aiVendorCount >= 60);
    assert.ok((snap.aiCategoryCounts['google-ai']?.total ?? 0) >= 10);
    assert.ok((snap.aiCategoryCounts['ai-builders']?.total ?? 0) >= 12);
  });

  it('filters apps cleanly by view, category, vendor, and search query', () => {
    const snap = evaluatePhoneAiHubSnapshot({
      linkedBuiltInIds: DEFAULT_LINKED_APP_IDS,
      customApps: [],
      targetName: 'Jon William Brammer',
      nowIso: '2027-01-01T00:00:00Z',
    });
    const builders = filterHubApps(snap.apps, { view: 'ai', category: 'ai-builders' });
    assert.ok(builders.length >= 12);
    assert.ok(builders.some((a) => a.id === 'ai-lovable'));
    assert.ok(builders.some((a) => a.id === 'ai-bolt-new'));
    assert.ok(builders.some((a) => a.id === 'ai-v0'));

    const googleHits = filterHubApps(snap.apps, { view: 'ai', query: 'antigravity' });
    assert.equal(googleHits.length, 1);
    assert.equal(googleHits[0].vendor, 'Google');

    const overflowHandoff = buildUnifiedAiPromptHandoff({
      userPrompt: 'Ship it.',
      targetName: snap.targetName,
      nexusSummaryLine: 'Nexus ready',
      linkedPhoneNames: ['YouTube'],
      linkedAiNames: Array.from({ length: 16 }, (_, i) => `AI-${i + 1}`),
    });
    assert.match(overflowHandoff, /\(\+4 more\)/);
  });
});
