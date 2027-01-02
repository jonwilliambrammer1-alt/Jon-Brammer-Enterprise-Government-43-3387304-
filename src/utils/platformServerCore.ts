import {
  DEFAULT_LAUNCH_TARGET_NAME,
  UNIFIED_ROUTE_GROUPS,
  sanitizeLaunchTargetName,
  type ServerLaunchState,
  type UnifiedRouteGroup,
  type UnifiedServerSnapshot,
  type UnifiedServiceEntry,
  type UnifiedServiceGroup,
} from './unifiedServerCore';

export type PlatformPlaneId =
  | 'runtime-gateway'
  | 'ai-intelligence'
  | 'security-trust'
  | 'records-ledgers'
  | 'media-connectivity';

export interface PlatformPlaneSummary {
  id: PlatformPlaneId;
  name: string;
  description: string;
  servicesOnline: number;
  servicesTotal: number;
  routeGroupCount: number;
  readinessPct: number;
  status: 'online' | 'degraded';
  primaryPrefix: string;
  linkedTab?: UnifiedServiceEntry['linkedTab'];
}

export interface PlatformRuntimeStats {
  nodeVersion: string;
  osPlatform: string;
  arch: string;
  uptimeSec: number;
  memoryRssMb: number;
  memoryHeapUsedMb: number;
  apiRequestsTotal: number;
  apiErrorsTotal: number;
  activeStreamWatchers: number;
  startedAt: string;
}

export interface PlatformActivationState {
  mode: 'active' | 'standby';
  targetName: string;
  activatedAt: string | null;
  activationCount: number;
  lastActivationSummary: string;
}

export interface PlatformEndpointRef {
  id: string;
  label: string;
  path: string;
  method: 'GET' | 'POST' | 'SSE';
  purpose: string;
}

export interface PlatformServerSnapshot {
  platformName: string;
  schemaVersion: string;
  generatedAt: string;
  posture: 'online' | 'degraded';
  readinessScore: number;
  publicOrigin: string | null;
  discoveryPath: string;
  openApiPath: string;
  healthPath: string;
  streamPath: string;
  activation: PlatformActivationState;
  launchState: ServerLaunchState;
  runtime: PlatformRuntimeStats;
  totals: {
    planesOnline: number;
    planesTotal: number;
    servicesOnline: number;
    servicesTotal: number;
    routeGroups: number;
    onlineLinksCount: number;
    totalLinksCount: number;
    integrityVerified: number;
    integrityTotal: number;
  };
  planes: PlatformPlaneSummary[];
  endpoints: PlatformEndpointRef[];
}

export const PLATFORM_NAME = 'APEX-SYNAPSE Platform Server';
export const PLATFORM_SCHEMA_VERSION = '2.0.0';
export const PLATFORM_DISCOVERY_PATH = '/.well-known/apex-platform.json';
export const PLATFORM_OPENAPI_PATH = '/api/platform/openapi.json';

export const PLATFORM_KEY_ENDPOINTS: readonly PlatformEndpointRef[] = [
  { id: 'ep-discovery', label: 'Discovery Document', path: PLATFORM_DISCOVERY_PATH, method: 'GET', purpose: 'Standard platform metadata & endpoints' },
  { id: 'ep-openapi', label: 'OpenAPI 3.1 Spec', path: PLATFORM_OPENAPI_PATH, method: 'GET', purpose: 'Machine-readable API contract' },
  { id: 'ep-status', label: 'Platform Status', path: '/api/platform/status', method: 'GET', purpose: 'Live service planes & runtime metrics' },
  { id: 'ep-activate', label: 'Activate Platform', path: '/api/platform/activate', method: 'POST', purpose: 'Apply & sync all services under target' },
  { id: 'ep-health', label: 'Health Probe', path: '/api/health', method: 'GET', purpose: 'Standard liveness & readiness JSON' },
  { id: 'ep-stream', label: 'Live Telemetry Bus', path: '/api/unified-server/stream', method: 'SSE', purpose: 'Real-time Server-Sent Events stream' },
  { id: 'ep-vibecheck-lockin', label: 'Lock In → VibeCheck', path: '/api/youtube/vibe-check/lock-in', method: 'POST', purpose: 'Seal Build One into VibeCheck AI & link YouTube' },
  { id: 'ep-omega-nexus', label: 'Omega Prime 4.5 Nexus', path: '/api/omega-nexus/status', method: 'GET', purpose: 'Unified projects, ML core engine & Nexus lock' },
  { id: 'ep-omega-evolve', label: 'Evolve & Lock Nexus', path: '/api/omega-nexus/evolve', method: 'POST', purpose: 'Advance ML core weights & seal all projects' },
  { id: 'ep-phone-ai-hub', label: 'Phone & AI Apps Hub', path: '/api/phone-ai-hub/status', method: 'GET', purpose: 'Linked phone apps, AI apps & prompt handoff' },
  { id: 'ep-master-trigger', label: 'Master Trigger Word', path: '/api/master-trigger/fire', method: 'POST', purpose: 'Fire "Apex vibe check" full orchestration' },
  { id: 'ep-talkie-radio', label: 'Talkie Radio Standby', path: '/api/talkie-radio/status', method: 'GET', purpose: 'PTT radio channels, standby gate & call/word wake' },
  { id: 'ep-safety-scanner', label: 'Public Safety Scanner', path: '/api/safety-scanner/status', method: 'GET', purpose: 'Public-safety bands, live feed links, equipment reference & field log' },
  { id: 'ep-device-profile', label: 'Device Profile (SM-A376U)', path: '/api/device-profile/status', method: 'GET', purpose: 'Configured Android device profile, linked subsystems & masked fingerprints' },
  { id: 'ep-gov-provisioning', label: 'B2G Cellular Provisioning', path: '/api/gov-provisioning/status', method: 'GET', purpose: 'Organization accounts, carrier adapter slots, activation request queue & CSV export' },
];

interface PlaneSpec {
  id: PlatformPlaneId;
  name: string;
  description: string;
  groups: readonly UnifiedServiceGroup[];
  primaryPrefix: string;
  linkedTab: NonNullable<UnifiedServiceEntry['linkedTab']>;
}

const PLANE_SPECS: readonly PlaneSpec[] = [
  {
    id: 'runtime-gateway',
    name: 'Runtime & Gateway',
    description: 'Single Express host, API gateway hardening, platform discovery, and SHA-256 baseline.',
    groups: ['gateway'],
    primaryPrefix: '/api/platform/*',
    linkedTab: 'framework-network',
  },
  {
    id: 'ai-intelligence',
    name: 'AI Intelligence Plane',
    description: 'Multi-agent ML mesh, Gemini proxy, AI Rise matrix, Burn Notice AI, Meta Core, and VibeCheck.',
    groups: ['intelligence'],
    primaryPrefix: '/api/multi-agents/*',
    linkedTab: 'multi-agents',
  },
  {
    id: 'security-trust',
    name: 'Security & Trust',
    description: 'AI Threat Matrix countermeasures, sealed beacon chain audit, and LaView auth vault.',
    groups: ['security'],
    primaryPrefix: '/api/threat-matrix/*',
    linkedTab: 'threat-matrix',
  },
  {
    id: 'records-ledgers',
    name: 'Records & Ledgers',
    description: 'Internal Burn Notice ledger, 48-desk All-Agency noticer, and NeuralGovCom local registry.',
    groups: ['ledgers'],
    primaryPrefix: '/api/burn-notice/live/*',
    linkedTab: 'burn-notice',
  },
  {
    id: 'media-connectivity',
    name: 'Media, Storage & Links',
    description: 'GitHub auto feed, YouTube proxy, 79-protocol OSI catalog, encrypted vault, and online probes.',
    groups: ['integrations', 'storage'],
    primaryPrefix: '/api/youtube/*',
    linkedTab: 'youtube',
  },
];

function isServiceHealthy(status: UnifiedServiceEntry['status']): boolean {
  return status === 'online' || status === 'configured';
}

export function buildPlatformPlanes(
  services: readonly UnifiedServiceEntry[],
  routeGroups: readonly UnifiedRouteGroup[] = UNIFIED_ROUTE_GROUPS
): PlatformPlaneSummary[] {
  return PLANE_SPECS.map((spec) => {
    const groupSet = new Set<UnifiedServiceGroup>(spec.groups);
    const matchingServices = services.filter((s) => groupSet.has(s.group));
    const servicesOnline = matchingServices.filter((s) => isServiceHealthy(s.status)).length;
    const servicesTotal = matchingServices.length;
    const routeGroupCount = routeGroups.filter((r) => groupSet.has(r.category)).length;
    const readinessPct =
      servicesTotal > 0 ? Math.round((servicesOnline / servicesTotal) * 100) : 100;
    return {
      id: spec.id,
      name: spec.name,
      description: spec.description,
      servicesOnline,
      servicesTotal,
      routeGroupCount,
      readinessPct,
      status: servicesOnline === servicesTotal ? 'online' : 'degraded',
      primaryPrefix: spec.primaryPrefix,
      linkedTab: spec.linkedTab,
    };
  });
}

export function evaluatePlatformServerSnapshot(options: {
  unifiedServer: UnifiedServerSnapshot;
  activation?: Partial<PlatformActivationState>;
  runtime: PlatformRuntimeStats;
  nowIso?: string;
}): PlatformServerSnapshot {
  const { unifiedServer, runtime } = options;
  const nowIso = options.nowIso ?? new Date().toISOString();
  const planes = buildPlatformPlanes(unifiedServer.services, unifiedServer.routeGroups);
  const planesOnline = planes.filter((p) => p.status === 'online').length;
  const targetName = sanitizeLaunchTargetName(
    options.activation?.targetName ?? unifiedServer.launchState?.targetName ?? DEFAULT_LAUNCH_TARGET_NAME
  );
  const activation: PlatformActivationState = {
    mode: options.activation?.mode === 'standby' ? 'standby' : 'active',
    targetName,
    activatedAt: options.activation?.activatedAt ?? unifiedServer.launchState?.launchedAt ?? nowIso,
    activationCount: Math.max(0, Math.floor(options.activation?.activationCount ?? 1)),
    lastActivationSummary:
      options.activation?.lastActivationSummary ??
      `Platform server active for "${targetName}" across ${planesOnline}/${planes.length} planes and ${unifiedServer.servicesOnline}/${unifiedServer.servicesTotal} subsystems.`,
  };

  return {
    platformName: PLATFORM_NAME,
    schemaVersion: PLATFORM_SCHEMA_VERSION,
    generatedAt: nowIso,
    posture: unifiedServer.posture,
    readinessScore: unifiedServer.readinessScore,
    publicOrigin: unifiedServer.publicOrigin,
    discoveryPath: PLATFORM_DISCOVERY_PATH,
    openApiPath: PLATFORM_OPENAPI_PATH,
    healthPath: '/api/health',
    streamPath: '/api/unified-server/stream',
    activation,
    launchState: unifiedServer.launchState,
    runtime: { ...runtime },
    totals: {
      planesOnline,
      planesTotal: planes.length,
      servicesOnline: unifiedServer.servicesOnline,
      servicesTotal: unifiedServer.servicesTotal,
      routeGroups: unifiedServer.routeGroupCount,
      onlineLinksCount: unifiedServer.onlineLinksCount,
      totalLinksCount: unifiedServer.totalLinksCount,
      integrityVerified: unifiedServer.integrityVerified,
      integrityTotal: unifiedServer.integrityTotal,
    },
    planes,
    endpoints: [...PLATFORM_KEY_ENDPOINTS],
  };
}

export function buildPlatformDiscoveryDocument(snapshot: PlatformServerSnapshot) {
  const baseUrl = snapshot.publicOrigin || 'http://localhost:3000';
  return {
    schemaVersion: snapshot.schemaVersion,
    platform: snapshot.platformName,
    status: snapshot.posture,
    mode: snapshot.activation.mode,
    targetName: snapshot.activation.targetName,
    launchMode: snapshot.launchState.mode,
    generatedAt: snapshot.generatedAt,
    baseUrl,
    links: {
      discovery: `${baseUrl}${snapshot.discoveryPath}`,
      openapi: `${baseUrl}${snapshot.openApiPath}`,
      status: `${baseUrl}/api/platform/status`,
      manifest: `${baseUrl}/api/platform/manifest`,
      health: `${baseUrl}${snapshot.healthPath}`,
      stream: `${baseUrl}${snapshot.streamPath}`,
    },
    totals: snapshot.totals,
    planes: snapshot.planes.map((p) => ({
      id: p.id,
      name: p.name,
      status: p.status,
      servicesOnline: p.servicesOnline,
      servicesTotal: p.servicesTotal,
      routeGroupCount: p.routeGroupCount,
      primaryPrefix: p.primaryPrefix,
    })),
    securityBoundary:
      'Same-origin mutation guards, sliding-window rate limits, server-side API key isolation, and fixed allowlisted read-only HTTPS probes only.',
  };
}

export function buildPlatformOpenApiSpec(snapshot: PlatformServerSnapshot) {
  const baseUrl = snapshot.publicOrigin || 'http://localhost:3000';
  return {
    openapi: '3.1.0',
    info: {
      title: PLATFORM_NAME,
      version: snapshot.schemaVersion,
      description: `Unified single-server platform API for "${snapshot.activation.targetName}" consolidating ${snapshot.totals.servicesTotal} subsystems across ${snapshot.totals.planesTotal} service planes.`,
    },
    servers: [{ url: baseUrl, description: 'Active APEX-SYNAPSE Platform Server host' }],
    paths: {
      '/.well-known/apex-platform.json': {
        get: { summary: 'Platform discovery document', responses: { '200': { description: 'OK' } } },
      },
      '/api/health': {
        get: { summary: 'Liveness & readiness probe', responses: { '200': { description: 'OK' } } },
      },
      '/api/platform/status': {
        get: { summary: 'Live platform server planes & runtime telemetry', responses: { '200': { description: 'OK' } } },
      },
      '/api/platform/manifest': {
        get: { summary: 'Full platform manifest JSON', responses: { '200': { description: 'OK' } } },
      },
      '/api/platform/activate': {
        post: { summary: 'Activate and synchronize platform server under target name', responses: { '200': { description: 'OK' } } },
      },
      '/api/platform/probe': {
        post: { summary: 'Run safe internal platform self-check probes', responses: { '200': { description: 'OK' } } },
      },
      '/api/unified-server/status': {
        get: { summary: 'Unified master server status', responses: { '200': { description: 'OK' } } },
      },
      '/api/unified-server/launch': {
        post: { summary: 'Execute full-on launch for target name', responses: { '200': { description: 'OK' } } },
      },
      '/api/unified-server/stream': {
        get: { summary: 'Real-time SSE platform telemetry stream', responses: { '200': { description: 'text/event-stream' } } },
      },
      '/api/ai-rise/status': {
        get: { summary: '6-era AI Rise evolution matrix', responses: { '200': { description: 'OK' } } },
      },
      '/api/youtube/vibe-check/analyze': {
        post: { summary: 'Run YouTube Labs VibeCheck pre-publish coaching', responses: { '200': { description: 'OK' } } },
      },
      '/api/youtube/vibe-check/lock-in': {
        post: { summary: 'Integrate, seal (SHA-256), and lock Build One into YouTube VibeCheck AI', responses: { '200': { description: 'OK' } } },
      },
      '/api/youtube/vibe-check/link-youtube': {
        post: { summary: 'Link locked VibeCheck AI directly to public YouTube video, Short, playlist, or channel RSS', responses: { '200': { description: 'OK' } } },
      },
      '/api/burn-notice-ai/status': {
        get: { summary: 'Unified Burn Notice & All-Agency AI supervisor status', responses: { '200': { description: 'OK' } } },
      },
      '/api/omega-nexus/status': {
        get: { summary: 'Omega Prime 4.5 Nexus unified project catalog, ML core state, and lock digest', responses: { '200': { description: 'OK' } } },
      },
      '/api/omega-nexus/projects/import': {
        post: { summary: 'Import external project via manual entry, manifest JSON, or public GitHub repo URL', responses: { '200': { description: 'OK' } } },
      },
      '/api/omega-nexus/evolve': {
        post: { summary: 'Run Omega Prime 4.5 Nexus ML Core evolution cycle and SHA-256 lock-in', responses: { '200': { description: 'OK' } } },
      },
      '/api/phone-ai-hub/status': {
        get: { summary: 'Mobile & Global AI Apps Integration Hub catalog, vendors, counts & combine digest', responses: { '200': { description: 'OK' } } },
      },
      '/api/phone-ai-hub/bulk-toggle': {
        post: { summary: 'Batch link or unlink all AI apps, a specific AI category, or all toggleable apps', responses: { '200': { description: 'OK' } } },
      },
      '/api/phone-ai-hub/combine': {
        post: { summary: 'Combine linked phone & global AI apps into Omega Prime 4.5 Nexus and seal with SHA-256', responses: { '200': { description: 'OK' } } },
      },
      '/api/master-trigger/status': {
        get: { summary: 'Master Trigger Word ("Apex vibe check") status and execution history', responses: { '200': { description: 'OK' } } },
      },
      '/api/master-trigger/fire': {
        post: { summary: 'Execute full 6-stage "Apex vibe check" pipeline across ML, Hubs, Nexus, VibeCheck & Probes', responses: { '200': { description: 'OK' } } },
      },
      '/api/talkie-radio/status': {
        get: { summary: 'Talkie Radio & Standby Gate status, channels, phone line, and transmission log', responses: { '200': { description: 'OK' } } },
      },
      '/api/talkie-radio/standby': {
        post: { summary: 'Put entire unified build into armed STANDBY awaiting trigger word or phone call wake', responses: { '200': { description: 'OK' } } },
      },
      '/api/talkie-radio/wake': {
        post: { summary: 'Wake build from STANDBY via trigger word, phone call, webhook, PTT, or manual action', responses: { '200': { description: 'OK' } } },
      },
      '/api/talkie-radio/transmit': {
        post: { summary: 'Send a PTT or typed Talkie Radio dispatch message (wakes automatically if trigger phrase matches)', responses: { '200': { description: 'OK' } } },
      },
      '/api/safety-scanner/status': {
        get: { summary: 'Public Safety Scanner bands, verified stream directories, equipment reference catalog & field log', responses: { '200': { description: 'OK' } } },
      },
      '/api/safety-scanner/config': {
        post: { summary: 'Update active band, held bands, squelch, audio mute, or custom public stream URL', responses: { '200': { description: 'OK' } } },
      },
      '/api/safety-scanner/log': {
        post: { summary: 'Record a user-verified equipment sighting, frequency note, or public stream bookmark', responses: { '200': { description: 'OK' } } },
      },
      '/api/safety-scanner/log/{id}': {
        delete: { summary: 'Delete a logged entry from the Public Safety Scanner field log', responses: { '200': { description: 'OK' } } },
      },
      '/api/device-profile/status': {
        get: { summary: 'Configured device profile (Samsung Galaxy A37 5G SM-A376U), linked subsystems & masked identifier status', responses: { '200': { description: 'OK' } } },
      },
      '/api/device-profile/save': {
        post: { summary: 'Update device profile, linked subsystems, or store masked + SHA-256 hashed serial/IMEI fingerprints locally', responses: { '200': { description: 'OK' } } },
      },
      '/api/device-profile/clear-identifiers': {
        post: { summary: 'Remove masked/hashed serial and IMEI fingerprints from local vault state', responses: { '200': { description: 'OK' } } },
      },
      '/api/gov-provisioning/status': {
        get: { summary: 'B2G & international provisioning server accounts, request queue, carrier adapters & hash-chained audit ledger', responses: { '200': { description: 'OK' } } },
      },
      '/api/gov-provisioning/accounts': {
        post: { summary: 'Create a domestic or international government/enterprise organization account', responses: { '200': { description: 'OK' } } },
      },
      '/api/gov-provisioning/requests': {
        post: { summary: 'Queue a cellular activation/provisioning request (masks & SHA-256 hashes IMEI)', responses: { '200': { description: 'OK' } } },
      },
      '/api/gov-provisioning/export.csv': {
        get: { summary: 'Export formula-safe CSV batch manifest for authorized carrier/MVNO handoff', responses: { '200': { description: 'text/csv' } } },
      },
    },
  };
}

export function buildPlatformContextLine(snapshot: PlatformServerSnapshot): string {
  return `PlatformServer: ${snapshot.activation.mode.toUpperCase()} v${snapshot.schemaVersion} target="${snapshot.activation.targetName}" planes=${snapshot.totals.planesOnline}/${snapshot.totals.planesTotal} services=${snapshot.totals.servicesOnline}/${snapshot.totals.servicesTotal} routes=${snapshot.totals.routeGroups} reqs=${snapshot.runtime.apiRequestsTotal}.`;
}
