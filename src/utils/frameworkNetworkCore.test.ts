import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILD_NETWORK_LINKS,
  BUILD_NETWORK_NODES,
  FRAMEWORK_BOOT_STAGES,
  INTEGRITY_TARGETS,
  evaluateFrameworkReadiness,
  getLinksForNode,
  type IntegrityCheckResult,
} from './frameworkNetworkCore';

function makeVerifiedChecks(): IntegrityCheckResult[] {
  return INTEGRITY_TARGETS.map((t) => ({
    ...t,
    exists: true,
    bytes: 1024,
    sha256Short: 'abcdef123456',
    status: 'verified',
    readLatencyMs: 0.4,
  }));
}

test('network topology nodes and links are valid and connected with unique IDs', () => {
  const nodeIds = new Set(BUILD_NETWORK_NODES.map((n) => n.id));
  assert.equal(nodeIds.size, BUILD_NETWORK_NODES.length);
  assert.ok(BUILD_NETWORK_NODES.length >= 9);

  const linkIds = new Set(BUILD_NETWORK_LINKS.map((l) => l.id));
  assert.equal(linkIds.size, BUILD_NETWORK_LINKS.length);

  for (const link of BUILD_NETWORK_LINKS) {
    assert.ok(nodeIds.has(link.from), `Link ${link.id} missing source node ${link.from}`);
    assert.ok(nodeIds.has(link.to), `Link ${link.id} missing target node ${link.to}`);
  }

  const meshLinks = getLinksForNode('multi-agent-mesh');
  assert.ok(meshLinks.inbound.length >= 1);
  assert.ok(meshLinks.outbound.length >= 4);
});

test('boot stages are strictly ordered and evaluate 100/100 when verified', () => {
  const orders = FRAMEWORK_BOOT_STAGES.map((s) => s.order);
  assert.deepEqual(orders, [...orders].sort((a, b) => a - b));

  const snap = evaluateFrameworkReadiness({
    integrityChecks: makeVerifiedChecks(),
    geminiConfigured: true,
    persistentVaultKey: true,
    nodeUptimeSec: 120,
    nowIso: '2026-12-31T09:00:00.000Z',
  });

  assert.equal(snap.readinessScore, 100);
  assert.equal(snap.driftCount, 0);
  assert.equal(snap.missingCount, 0);
  assert.equal(snap.summary.criticalStagesReady, snap.summary.totalCriticalStages);
});

test('missing or drifted firmware files reduce readiness score and mark matching boot stages degraded', () => {
  const checks = makeVerifiedChecks();
  checks[2] = { ...checks[2], status: 'missing', exists: false, sha256Short: 'missing' }; // security layer
  checks[4] = { ...checks[4], status: 'changed' }; // orchestration layer

  const snap = evaluateFrameworkReadiness({
    integrityChecks: checks,
    geminiConfigured: false,
    persistentVaultKey: false,
    nodeUptimeSec: 30,
    nowIso: '2026-12-31T09:05:00.000Z',
  });

  assert.equal(snap.missingCount, 1);
  assert.equal(snap.driftCount, 1);
  assert.ok(snap.readinessScore < 80);
  const secStage = snap.bootStages.find((s) => s.id === 'boot-security');
  const aiStage = snap.bootStages.find((s) => s.id === 'boot-ai');
  assert.equal(secStage?.status, 'degraded');
  assert.equal(aiStage?.status, 'degraded');
});
