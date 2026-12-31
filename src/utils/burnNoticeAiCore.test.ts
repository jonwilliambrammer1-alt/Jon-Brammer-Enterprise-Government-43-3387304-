import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBurnNoticeAiContextLine,
  buildBurnNoticeAiFallbackBriefing,
  buildBurnNoticeAiPrompt,
  buildDeterministicDraftSuggestion,
  evaluateBurnNoticeAiMetrics,
} from './burnNoticeAiCore';
import {
  createEmptyBurnNoticeState,
  issueBurnNotice,
} from './burnNoticeCore';
import {
  createEmptyAgencyBurnState,
  issueAgencyBurnNotice,
  updateAgencyDeliveryReceipt,
} from './agencyBurnNoticerCore';
import { summarizeConnectivity } from './networkConnectorsCore';

test('nominal empty ledgers evaluate calm posture with valid hash chains', () => {
  const internal = createEmptyBurnNoticeState();
  const agency = createEmptyAgencyBurnState();
  const metrics = evaluateBurnNoticeAiMetrics(internal, agency, Date.parse('2026-12-31T10:00:00.000Z'));

  assert.equal(metrics.posture, 'nominal');
  assert.equal(metrics.burnRiskScore, 0);
  assert.equal(metrics.chainIntegrityAllValid, true);
  assert.equal(metrics.mlRiskFeatures.severitySignal, 'calm');
  assert.equal(metrics.mlRiskFeatures.recommendedEpochs, 2);
  assert.ok(buildBurnNoticeAiContextLine(metrics).includes('posture=nominal'));
});

test('critical open notices, blocked receipts, and overdue windows raise risk score and drive ML epochs', () => {
  const nowIso = '2026-12-31T10:00:00.000Z';
  const earlierIso = '2026-12-31T01:00:00.000Z';

  let internal = createEmptyBurnNoticeState();
  const iRes = issueBurnNotice(
    internal,
    {
      target: 'TOKEN-KEY-01',
      category: 'compromised-key',
      severity: 'critical',
      reason: 'Key exposed in staging log',
      ttlHours: 2,
    },
    earlierIso
  );
  assert.equal(iRes.ok, true);
  internal = iRes.nextState;

  let agency = createEmptyAgencyBurnState();
  const aRes = issueAgencyBurnNotice(
    agency,
    {
      target: 'VENDOR-RELAY-99',
      primaryDesk: 'cyber-defense',
      recipientDesks: ['cyber-defense', 'cisa', 'key-custody'],
      category: 'endpoint-quarantine',
      severity: 'high',
      reason: 'Repeated anomalous callbacks',
      ttlHours: 4,
    },
    earlierIso
  );
  assert.equal(aRes.ok, true);
  agency = aRes.nextState;
  const uRes = updateAgencyDeliveryReceipt(
    agency,
    aRes.notice!.id,
    'cisa',
    'blocked',
    'Queue blocked pending retry',
    'Tester',
    nowIso
  );
  assert.equal(uRes.ok, true);
  agency = uRes.nextState;

  const metrics = evaluateBurnNoticeAiMetrics(internal, agency, Date.parse(nowIso));
  assert.equal(metrics.posture, 'critical');
  assert.equal(metrics.internal.criticalOpen, 1);
  assert.equal(metrics.internal.overdueCount, 1);
  assert.equal(metrics.agency.blockedReceipts, 1);
  assert.equal(metrics.agency.queuedReceipts, 1);
  assert.ok(metrics.burnRiskScore >= 35);
  assert.equal(metrics.mlRiskFeatures.recommendedEpochs, 4);
  assert.equal(metrics.mlRiskFeatures.severitySignal, 'urgent');
  assert.ok(metrics.recommendedActions.some((a) => a.includes('critical')));
  assert.ok(metrics.recommendedActions.some((a) => a.includes('blocked')));
});

test('fallback briefing, prompt grounding, and deterministic draft suggestions remain factual and safe', () => {
  const internal = createEmptyBurnNoticeState();
  const agency = createEmptyAgencyBurnState();
  const metrics = evaluateBurnNoticeAiMetrics(internal, agency, Date.parse('2026-12-31T10:00:00.000Z'));
  const connectivity = summarizeConnectivity([
    {
      id: 'cisa-kev-advisory',
      name: 'CISA KEV Advisory Feed',
      zone: 'advisory',
      endpointLabel: 'cisa.gov',
      protocol: 'HTTPS HEAD',
      status: 'online',
      latencyMs: 85,
      detail: 'HTTP 200 reachable',
      checkedAt: '2026-12-31T10:00:00.000Z',
    },
    {
      id: 'nist-nvd-advisory',
      name: 'NIST NVD CVE Feed',
      zone: 'advisory',
      endpointLabel: 'services.nvd.nist.gov',
      protocol: 'HTTPS JSON',
      status: 'online',
      latencyMs: 140,
      detail: '456,739 CVEs indexed',
      checkedAt: '2026-12-31T10:00:00.000Z',
    },
  ]);

  const fallback = buildBurnNoticeAiFallbackBriefing(metrics, connectivity, 'status check');
  assert.ok(fallback.includes('CISA KEV online'));
  assert.ok(fallback.includes('NIST NVD online'));

  const prompt = buildBurnNoticeAiPrompt(metrics, connectivity, 'Gen 25', 'summarize risk');
  assert.ok(prompt.includes('local workspace tracking desks'));
  assert.ok(prompt.includes('456,739 CVEs indexed'));

  const draft = buildDeterministicDraftSuggestion('Leaked API signing token in test relay');
  assert.equal(draft.category, 'compromised-key');
  assert.equal(draft.severity, 'critical');
  assert.ok(draft.recommendedDeskIds.includes('key-custody'));
});
