import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAFE_PROBE_ALLOWLIST,
  buildConnectivityContextLine,
  deriveMlActivationFeatures,
  summarizeConnectivity,
  type ConnectorResult,
} from './networkConnectorsCore';

test('probe allowlist contains only safe HTTPS endpoints with unique IDs', () => {
  const ids = new Set(SAFE_PROBE_ALLOWLIST.map((p) => p.id));
  assert.equal(ids.size, SAFE_PROBE_ALLOWLIST.length);
  for (const probe of SAFE_PROBE_ALLOWLIST) {
    assert.ok(probe.url.startsWith('https://'), `Probe ${probe.id} must use HTTPS`);
  }
  assert.ok(SAFE_PROBE_ALLOWLIST.some((p) => p.id === 'cisa-kev-advisory'));
  assert.ok(SAFE_PROBE_ALLOWLIST.some((p) => p.id === 'nist-nvd-advisory'));
});

test('deriveMlActivationFeatures adjusts epochs and AIMD hint based on real reachability and latency', () => {
  const healthy: ConnectorResult[] = [
    { id: 'a', name: 'Internet', zone: 'internet', endpointLabel: 'g', protocol: 'HTTPS', status: 'online', latencyMs: 120, detail: 'ok', checkedAt: '2026-12-31T09:00:00.000Z' },
    { id: 'b', name: 'ML', zone: 'ml-ecosystem', endpointLabel: 'p', protocol: 'HTTPS', status: 'online', latencyMs: 180, detail: 'ok', checkedAt: '2026-12-31T09:00:00.000Z' },
    { id: 'c', name: 'Advisory', zone: 'advisory', endpointLabel: 'cisa', protocol: 'HTTPS HEAD', status: 'online', latencyMs: 90, detail: 'ok', checkedAt: '2026-12-31T09:00:00.000Z' },
    { id: 'd', name: 'Local', zone: 'local-build', endpointLabel: 'l', protocol: 'IPC', status: 'configured', latencyMs: 1, detail: 'ok', checkedAt: '2026-12-31T09:00:00.000Z' },
  ];
  const featHealthy = deriveMlActivationFeatures(healthy, 4);
  assert.equal(featHealthy.internetAvailable, true);
  assert.equal(featHealthy.advisoryAvailable, true);
  assert.equal(featHealthy.recommendedEpochs, 4);
  assert.equal(featHealthy.aimdHint, 'increase');

  const offline: ConnectorResult[] = [
    { id: 'a', name: 'Internet', zone: 'internet', endpointLabel: 'g', protocol: 'HTTPS', status: 'offline', latencyMs: 0, detail: 'down', checkedAt: '2026-12-31T09:00:00.000Z' },
    { id: 'b', name: 'Local', zone: 'local-build', endpointLabel: 'l', protocol: 'IPC', status: 'offline', latencyMs: 0, detail: 'down', checkedAt: '2026-12-31T09:00:00.000Z' },
  ];
  const featOffline = deriveMlActivationFeatures(offline);
  assert.equal(featOffline.internetAvailable, false);
  assert.equal(featOffline.advisoryAvailable, false);
  assert.equal(featOffline.recommendedEpochs, 1);
  assert.equal(featOffline.aimdHint, 'backoff');
});

test('summarizeConnectivity counts statuses accurately and builds concise AI context', () => {
  const results: ConnectorResult[] = [
    { id: '1', name: 'One', zone: 'internet', endpointLabel: 'e1', protocol: 'HTTPS', status: 'online', latencyMs: 100, detail: 'ok', checkedAt: '2026-12-31T09:00:00.000Z' },
    { id: '2', name: 'Two', zone: 'local-build', endpointLabel: 'e2', protocol: 'IPC', status: 'configured', latencyMs: 2, detail: 'ok', checkedAt: '2026-12-31T09:00:00.000Z' },
    { id: '3', name: 'Three', zone: 'cloud-ai', endpointLabel: 'e3', protocol: 'HTTPS', status: 'degraded', latencyMs: 240, detail: 'slow', checkedAt: '2026-12-31T09:00:00.000Z' },
    { id: '4', name: 'Four', zone: 'cloud-data', endpointLabel: 'e4', protocol: 'HTTPS', status: 'offline', latencyMs: 0, detail: 'timeout', checkedAt: '2026-12-31T09:00:00.000Z' },
  ];

  const summary = summarizeConnectivity(results, { mlActivated: true });
  assert.equal(summary.onlineCount, 1);
  assert.equal(summary.configuredCount, 1);
  assert.equal(summary.degradedCount, 1);
  assert.equal(summary.offlineCount, 1);
  assert.equal(summary.reachabilityPct, 50);
  assert.equal(summary.mlActivated, true);
  assert.ok(buildConnectivityContextLine(summary).includes('50% reachable'));
});
