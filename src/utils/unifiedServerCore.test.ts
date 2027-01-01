import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LAUNCH_TARGET_NAME,
  buildOnlineNetworkLinks,
  buildUnifiedServerContextLine,
  evaluateUnifiedServerSnapshot,
  sanitizeLaunchTargetName,
  sanitizePublicOrigin,
  UNIFIED_ROUTE_GROUPS,
  type UnifiedServiceEntry,
} from './unifiedServerCore';
import type { FrameworkSnapshot } from './frameworkNetworkCore';
import type { LiveConnectivitySnapshot } from './networkConnectorsCore';

const mockFramework: FrameworkSnapshot = {
  manifestVersion: '1.0.0',
  generatedAt: '2027-01-01T00:00:00.000Z',
  integrityBaselineLocked: true,
  driftCount: 0,
  missingCount: 0,
  verifiedCount: 11,
  totalFilesChecked: 11,
  readinessScore: 100,
  bootStages: [],
  integrityChecks: [],
  nodes: [],
  links: [],
  summary: {
    layerCount: 8,
    nodeCount: 11,
    linkCount: 22,
    criticalStagesReady: 8,
    totalCriticalStages: 8,
    nodeUptimeSec: 120,
    geminiConfigured: true,
    persistentVaultKey: true,
  },
};

const mockServices: UnifiedServiceEntry[] = [
  {
    id: 'gateway',
    name: 'Express Gateway',
    group: 'gateway',
    apiPrefix: '/api/*',
    protocol: 'HTTP/2',
    status: 'online',
    detail: 'Healthy',
  },
  {
    id: 'agents',
    name: 'Multi-Agent Mesh',
    group: 'intelligence',
    apiPrefix: '/api/multi-agents/*',
    protocol: 'Raft',
    status: 'online',
    detail: 'Quorum met',
  },
];

test('sanitizePublicOrigin allows only http/https origins and strips paths', () => {
  assert.equal(
    sanitizePublicOrigin('https://example.run.app/some/path?x=1'),
    'https://example.run.app'
  );
  assert.equal(sanitizePublicOrigin('javascript:alert(1)'), null);
  assert.equal(sanitizePublicOrigin('not-a-url'), null);
  assert.equal(sanitizePublicOrigin(''), null);
});

test('buildOnlineNetworkLinks prepends self origin and excludes local-build connectors', () => {
  const connectivity: LiveConnectivitySnapshot = {
    checkedAt: '2027-01-01T00:00:00.000Z',
    onlineCount: 2,
    configuredCount: 0,
    degradedCount: 0,
    offlineCount: 0,
    totalConnectors: 2,
    reachabilityPct: 100,
    averageLatencyMs: 25,
    mlActivated: true,
    mlActivationSummary: 'Active',
    connectors: [
      {
        id: 'internet-https',
        name: 'Public Internet',
        zone: 'internet',
        endpointLabel: 'google.com/generate_204',
        protocol: 'HTTPS',
        status: 'online',
        latencyMs: 20,
        detail: '204 OK',
        checkedAt: '2027-01-01T00:00:00.000Z',
      },
      {
        id: 'local-api',
        name: 'Local API',
        zone: 'local-build',
        endpointLabel: 'localhost:3000',
        protocol: 'HTTP',
        status: 'online',
        latencyMs: 1,
        detail: 'Local',
        checkedAt: '2027-01-01T00:00:00.000Z',
      },
    ],
  };

  const links = buildOnlineNetworkLinks({
    publicOrigin: 'https://my-app.run.app',
    connectivity,
  });

  assert.equal(links.length, 2);
  assert.equal(links[0].id, 'self-unified-origin');
  assert.equal(links[0].endpointLabel, 'https://my-app.run.app/api/unified-server/health');
  assert.equal(links[1].id, 'internet-https');
});

test('evaluateUnifiedServerSnapshot calculates online posture, score, and context line', () => {
  const snap = evaluateUnifiedServerSnapshot({
    port: 3000,
    hostLabel: '0.0.0.0:3000',
    publicOrigin: 'https://my-app.run.app',
    uptimeSec: 300,
    memoryRssMb: 120.4,
    memoryHeapUsedMb: 54.2,
    activeStreamWatchers: 2,
    services: mockServices,
    connectivity: {
      checkedAt: '2027-01-01T00:00:00.000Z',
      onlineCount: 1,
      configuredCount: 0,
      degradedCount: 0,
      offlineCount: 0,
      totalConnectors: 1,
      reachabilityPct: 100,
      averageLatencyMs: 30,
      mlActivated: true,
      mlActivationSummary: 'OK',
      connectors: [
        {
          id: 'cisa-kev-advisory',
          name: 'CISA KEV',
          zone: 'advisory',
          endpointLabel: 'cisa.gov',
          protocol: 'HTTPS HEAD',
          status: 'online',
          latencyMs: 30,
          detail: 'HTTP 200',
          checkedAt: '2027-01-01T00:00:00.000Z',
        },
      ],
    },
    framework: mockFramework,
    lastSyncAt: '2027-01-01T00:00:00.000Z',
    lastSyncSummary: 'All synced',
  });

  assert.equal(snap.posture, 'online');
  assert.equal(snap.readinessScore, 100);
  assert.equal(snap.servicesOnline, 2);
  assert.equal(snap.onlineLinksCount, 2);
  assert.equal(snap.routeGroupCount, UNIFIED_ROUTE_GROUPS.length);

  const line = buildUnifiedServerContextLine(snap);
  assert.match(line, /UnifiedServer: ONLINE/);
  assert.match(line, /score=100\/100/);
  assert.match(line, /services=2\/2/);
});

test('evaluateUnifiedServerSnapshot flags degraded posture when a service is degraded', () => {
  const snap = evaluateUnifiedServerSnapshot({
    port: 3000,
    hostLabel: '0.0.0.0:3000',
    publicOrigin: null,
    uptimeSec: 10,
    memoryRssMb: 90,
    memoryHeapUsedMb: 40,
    activeStreamWatchers: 0,
    services: [
      mockServices[0],
      { ...mockServices[1], status: 'degraded', detail: 'Quorum lost' },
    ],
    connectivity: null,
    framework: mockFramework,
    lastSyncAt: null,
    lastSyncSummary: 'Not yet synced',
  });

  assert.equal(snap.posture, 'degraded');
  assert.ok(snap.readinessScore < 100);
  assert.equal(snap.servicesOnline, 1);
});

test('launch target sanitization and full-launch state bind cleanly across AI builds', () => {
  assert.equal(sanitizeLaunchTargetName(''), DEFAULT_LAUNCH_TARGET_NAME);
  assert.equal(sanitizeLaunchTargetName('  Jon   William <Brammer>\n'), 'Jon William Brammer');
  assert.equal(sanitizeLaunchTargetName(null), DEFAULT_LAUNCH_TARGET_NAME);

  const snap = evaluateUnifiedServerSnapshot({
    port: 3000,
    hostLabel: '0.0.0.0:3000',
    publicOrigin: 'https://my-app.run.app',
    uptimeSec: 60,
    memoryRssMb: 100,
    memoryHeapUsedMb: 45,
    activeStreamWatchers: 1,
    services: mockServices,
    connectivity: null,
    framework: mockFramework,
    launchState: {
      targetName: 'Jon William Brammer',
      mode: 'full-launch',
      launchedAt: '2027-01-01T12:28:00.000Z',
      launchCount: 1,
      lastLaunchSummary: 'Full launch active for Jon William Brammer.',
    },
    lastSyncAt: '2027-01-01T12:28:00.000Z',
    lastSyncSummary: 'Synced',
  });

  assert.equal(snap.launchState.targetName, 'Jon William Brammer');
  assert.equal(snap.launchState.mode, 'full-launch');
  assert.equal(snap.launchState.aiBuildsOnline, 1);
  assert.equal(snap.launchState.aiBuildsTotal, 1);
  const ctx = buildUnifiedServerContextLine(snap);
  assert.match(ctx, /target="Jon William Brammer"/);
  assert.match(ctx, /launchMode=full-launch/);
  assert.match(ctx, /aiBuilds=1\/1/);
});
