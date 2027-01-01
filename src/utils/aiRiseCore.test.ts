import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAiRiseContextLine,
  buildAiRiseFallbackBriefing,
  buildAiRisePrompt,
  evaluateAiRiseSnapshot,
  type AiRiseLiveSignals,
} from './aiRiseCore';

const healthySignals: AiRiseLiveSignals = {
  osiProtocolCount: 79,
  osiHardenedPct: 72,
  threatPostureScore: 92,
  threatChainValid: true,
  mlGeneration: 14,
  mlConfidencePct: 95,
  agentCount: 7,
  raftQuorumMet: true,
  burnRiskScore: 12,
  burnChainsValid: true,
  geminiConfigured: true,
  pypiSklearnOnline: true,
  unifiedScore: 100,
  servicesOnline: 16,
  servicesTotal: 16,
  onlineLinksCount: 8,
  totalLinksCount: 8,
  integrityVerified: 12,
  integrityTotal: 12,
  metaReadinessScore: 100,
};

test('evaluateAiRiseSnapshot scores all 6 eras active and accelerating when healthy', () => {
  const snap = evaluateAiRiseSnapshot({
    signals: healthySignals,
    nowIso: '2027-01-01T12:00:00.000Z',
  });

  assert.equal(snap.eras.length, 6);
  assert.equal(snap.activeErasCount, 6);
  assert.equal(snap.momentumLabel, 'accelerating');
  assert.ok(snap.evolutionIndex >= 90);
  assert.match(buildAiRiseContextLine(snap), /AIRise: index=\d+\/100 momentum=accelerating/);
});

test('evaluateAiRiseSnapshot surfaces actionable recommendations when degraded or unset', () => {
  const snap = evaluateAiRiseSnapshot({
    signals: {
      ...healthySignals,
      geminiConfigured: false,
      pypiSklearnOnline: false,
      onlineLinksCount: 1,
      burnRiskScore: 48,
      integrityVerified: 10,
      raftQuorumMet: false,
    },
  });

  assert.ok(snap.evolutionIndex < 80);
  assert.ok(snap.recommendations.some((r) => r.includes('GEMINI_API_KEY')));
  assert.ok(snap.recommendations.some((r) => r.includes('Advance AI Integration')));
  assert.ok(snap.recommendations.some((r) => r.includes('burn notices')));
  assert.ok(snap.recommendations.some((r) => r.includes('SHA-256 baseline')));
});

test('fallback briefing and prompt stay factual and include user question', () => {
  const snap = evaluateAiRiseSnapshot({ signals: healthySignals });
  const briefing = buildAiRiseFallbackBriefing(snap, 'How are agents connected?');
  assert.match(briefing, /How are agents connected\?/);
  assert.match(briefing, /ML Gen 14/);
  assert.match(briefing, /16\/16 backend services/);

  const prompt = buildAiRisePrompt(snap, 'Next milestone?');
  assert.match(prompt, /Symbolic Rules & Logic/);
  assert.match(prompt, /Unified AI Control Plane/);
  assert.match(prompt, /Next milestone\?/);
});
