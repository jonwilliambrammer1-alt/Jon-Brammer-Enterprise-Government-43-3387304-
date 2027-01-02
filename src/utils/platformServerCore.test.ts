import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLATFORM_DISCOVERY_PATH,
  PLATFORM_OPENAPI_PATH,
  buildPlatformContextLine,
  buildPlatformDiscoveryDocument,
  buildPlatformOpenApiSpec,
  buildPlatformPlanes,
  evaluatePlatformServerSnapshot,
} from './platformServerCore';
import { evaluateUnifiedServerSnapshot, type UnifiedServiceEntry } from './unifiedServerCore';
import type { FrameworkSnapshot } from './frameworkNetworkCore';

const mockFramework: FrameworkSnapshot = {
  manifestVersion: '1.0.0',
  generatedAt: '2027-01-01T15:40:00.000Z',
  integrityBaselineLocked: true,
  driftCount: 0,
  missingCount: 0,
  verifiedCount: 14,
  totalFilesChecked: 14,
  readinessScore: 100,
  bootStages: [],
  integrityChecks: [],
  nodes: [],
  links: [],
  summary: {
    layerCount: 8,
    nodeCount: 14,
    linkCount: 31,
    criticalStagesReady: 11,
    totalCriticalStages: 11,
    nodeUptimeSec: 180,
    geminiConfigured: true,
    persistentVaultKey: true,
  },
};

const mockServices: UnifiedServiceEntry[] = [
  { id: 's1', name: 'Platform Server', group: 'gateway', apiPrefix: '/api/platform/*', protocol: 'REST', status: 'online', detail: 'Active' },
  { id: 's2', name: 'AI Rise', group: 'intelligence', apiPrefix: '/api/ai-rise/*', protocol: 'REST', status: 'online', detail: 'Active' },
  { id: 's3', name: 'Threat Matrix', group: 'security', apiPrefix: '/api/threat-matrix/*', protocol: 'SSE', status: 'online', detail: 'Active' },
  { id: 's4', name: 'Burn Ledger', group: 'ledgers', apiPrefix: '/api/burn-notice/live/*', protocol: 'SSE', status: 'online', detail: 'Active' },
  { id: 's5', name: 'YouTube Proxy', group: 'integrations', apiPrefix: '/api/youtube/*', protocol: 'REST', status: 'online', detail: 'Active' },
  { id: 's6', name: 'Local Vault', group: 'storage', apiPrefix: '/api/build-vault/*', protocol: 'AES', status: 'configured', detail: 'Ready' },
];

test('buildPlatformPlanes groups all services across 5 healthy platform planes', () => {
  const planes = buildPlatformPlanes(mockServices);
  assert.equal(planes.length, 5);
  assert.ok(planes.every((p) => p.status === 'online'));
  assert.equal(planes.find((p) => p.id === 'media-connectivity')?.servicesTotal, 2);
});

test('evaluatePlatformServerSnapshot generates valid discovery document, OpenAPI 3.1 spec, and context line', () => {
  const unified = evaluateUnifiedServerSnapshot({
    port: 3000,
    hostLabel: '0.0.0.0:3000',
    publicOrigin: 'https://platform.example.run.app',
    uptimeSec: 200,
    memoryRssMb: 180,
    memoryHeapUsedMb: 92,
    activeStreamWatchers: 2,
    services: mockServices,
    connectivity: null,
    framework: mockFramework,
    launchState: {
      targetName: 'Jon William Brammer',
      mode: 'full-launch',
      launchedAt: '2027-01-01T15:40:00.000Z',
      launchCount: 2,
      lastLaunchSummary: 'Full launch live',
    },
    lastSyncAt: '2027-01-01T15:40:00.000Z',
    lastSyncSummary: 'Synced',
  });

  const snap = evaluatePlatformServerSnapshot({
    unifiedServer: unified,
    activation: {
      mode: 'active',
      targetName: 'Jon William Brammer',
      activatedAt: '2027-01-01T15:41:00.000Z',
      activationCount: 1,
    },
    runtime: {
      nodeVersion: 'v22.0.0',
      osPlatform: 'linux',
      arch: 'x64',
      uptimeSec: 200,
      memoryRssMb: 180,
      memoryHeapUsedMb: 92,
      apiRequestsTotal: 42,
      apiErrorsTotal: 0,
      activeStreamWatchers: 2,
      startedAt: '2027-01-01T15:38:00.000Z',
    },
  });

  assert.equal(snap.totals.planesOnline, 5);
  assert.equal(snap.totals.planesTotal, 5);
  assert.equal(snap.activation.mode, 'active');

  const discovery = buildPlatformDiscoveryDocument(snap);
  assert.equal(discovery.links.discovery, `https://platform.example.run.app${PLATFORM_DISCOVERY_PATH}`);
  assert.equal(discovery.links.openapi, `https://platform.example.run.app${PLATFORM_OPENAPI_PATH}`);
  assert.equal(discovery.targetName, 'Jon William Brammer');

  const openapi = buildPlatformOpenApiSpec(snap);
  assert.equal(openapi.openapi, '3.1.0');
  assert.ok(openapi.paths['/api/platform/activate']);
  assert.ok(openapi.paths['/api/youtube/vibe-check/analyze']);

  const line = buildPlatformContextLine(snap);
  assert.match(line, /PlatformServer: ACTIVE v2\.0\.0/);
  assert.match(line, /target="Jon William Brammer"/);
  assert.match(line, /planes=5\/5/);
  assert.match(line, /reqs=42/);
});
