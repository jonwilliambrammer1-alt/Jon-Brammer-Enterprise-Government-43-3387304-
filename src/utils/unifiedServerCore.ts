import type { BuildNetworkNode, FrameworkSnapshot } from './frameworkNetworkCore';
import type { LiveConnectivitySnapshot } from './networkConnectorsCore';

export type UnifiedServiceStatus = 'online' | 'configured' | 'degraded' | 'offline';

export type UnifiedServiceGroup =
  | 'gateway'
  | 'intelligence'
  | 'security'
  | 'ledgers'
  | 'integrations'
  | 'storage';

export interface UnifiedServiceEntry {
  id: string;
  name: string;
  group: UnifiedServiceGroup;
  apiPrefix: string;
  protocol: string;
  status: UnifiedServiceStatus;
  detail: string;
  linkedTab?: NonNullable<BuildNetworkNode['linkedTab']>;
  realtimeStream?: string;
}

export interface UnifiedRouteGroup {
  prefix: string;
  label: string;
  category: UnifiedServiceGroup;
  transport: 'REST' | 'REST + SSE';
}

export interface OnlineNetworkEndpoint {
  id: string;
  name: string;
  zone: 'self-origin' | 'internet' | 'cloud-ai' | 'cloud-data' | 'ml-ecosystem' | 'advisory';
  endpointLabel: string;
  protocol: string;
  status: UnifiedServiceStatus;
  latencyMs: number;
  detail: string;
}

export type UnifiedLaunchMode = 'standby' | 'full-launch';

export interface ServerLaunchState {
  targetName: string;
  mode: UnifiedLaunchMode;
  launchedAt: string | null;
  launchCount: number;
  aiBuildsOnline: number;
  aiBuildsTotal: number;
  lastLaunchSummary: string;
}

export interface UnifiedServerSnapshot {
  serverName: string;
  version: string;
  port: number;
  mode: 'single-express-host';
  hostLabel: string;
  publicOrigin: string | null;
  healthEndpoint: string;
  streamEndpoint: string;
  manifestEndpoint: string;
  generatedAt: string;
  uptimeSec: number;
  memoryRssMb: number;
  memoryHeapUsedMb: number;
  activeStreamWatchers: number;
  posture: 'online' | 'degraded';
  readinessScore: number;
  servicesOnline: number;
  servicesTotal: number;
  onlineLinksCount: number;
  totalLinksCount: number;
  routeGroupCount: number;
  integrityVerified: number;
  integrityTotal: number;
  services: UnifiedServiceEntry[];
  onlineLinks: OnlineNetworkEndpoint[];
  routeGroups: UnifiedRouteGroup[];
  launchState: ServerLaunchState;
  lastSyncAt: string | null;
  lastSyncSummary: string;
}

export const UNIFIED_SERVER_NAME = 'APEX-SYNAPSE Unified Master Server';
export const UNIFIED_SERVER_VERSION = '1.0.0';
export const DEFAULT_LAUNCH_TARGET_NAME = 'Jon William Brammer';

export function sanitizeLaunchTargetName(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_LAUNCH_TARGET_NAME;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return cleaned.length > 0 ? cleaned : DEFAULT_LAUNCH_TARGET_NAME;
}

export const UNIFIED_ROUTE_GROUPS: readonly UnifiedRouteGroup[] = [
  { prefix: '/api/platform/*', label: 'Platform Server Discovery, OpenAPI & Telemetry', category: 'gateway', transport: 'REST + SSE' },
  { prefix: '/api/unified-server/*', label: 'Unified Master Server Hub', category: 'gateway', transport: 'REST + SSE' },
  { prefix: '/api/health', label: 'Standard Liveness & Readiness Probe', category: 'gateway', transport: 'REST' },
  { prefix: '/api/framework/*', label: 'Framework, SHA-256 Baseline & Probes', category: 'gateway', transport: 'REST' },
  { prefix: '/api/multi-agents/*', label: 'Multi-Agent ML & Raft Mesh', category: 'intelligence', transport: 'REST' },
  { prefix: '/api/gemini-super-intel/*', label: 'Gemini AI Reasoning & ML Advisor', category: 'intelligence', transport: 'REST' },
  { prefix: '/api/hyper-ml/*', label: 'Hyper-ML Tournament Synthesis', category: 'intelligence', transport: 'REST' },
  { prefix: '/api/meta-core/*', label: 'Meta Core & Engine Build One', category: 'intelligence', transport: 'REST + SSE' },
  { prefix: '/api/ai-rise/*', label: 'AI Rise & 6-Era Evolution Engine', category: 'intelligence', transport: 'REST' },
  { prefix: '/api/burn-notice/live/*', label: 'Internal Burn Notice Ledger', category: 'ledgers', transport: 'REST + SSE' },
  { prefix: '/api/agency-burn/*', label: 'All-Agency Burn Noticer (48 Desks)', category: 'ledgers', transport: 'REST + SSE' },
  { prefix: '/api/burn-notice-ai/*', label: 'Burn Notice & All-Agency AI Supervisor', category: 'intelligence', transport: 'REST' },
  { prefix: '/api/threat-matrix/*', label: 'AI Threat Matrix & Countermeasures', category: 'security', transport: 'REST + SSE' },
  { prefix: '/api/gov-tracker/*', label: 'Sealed Beacon Tracker & Chain Audit', category: 'security', transport: 'REST' },
  { prefix: '/api/neural-gov-com/*', label: 'NeuralGovCom Local Channel Registry', category: 'ledgers', transport: 'REST + SSE' },
  { prefix: '/api/github-feed/*', label: 'GitHub & Build Auto Feed', category: 'integrations', transport: 'REST + SSE' },
  { prefix: '/api/laview/*', label: 'LaView Camera Auth Vault', category: 'security', transport: 'REST' },
  { prefix: '/api/build-vault/*', label: 'Encrypted Local Snapshot Vault', category: 'storage', transport: 'REST' },
  { prefix: '/api/vpn/* & /api/rf/*', label: 'VPN Rotator & RF Local Services', category: 'integrations', transport: 'REST + SSE' },
  { prefix: '/api/chain-link/* & /api/ein-compliance/*', label: 'Identity Lock & Compliance Status', category: 'storage', transport: 'REST' },
  { prefix: '/api/youtube/*', label: 'YouTube Feed & oEmbed Proxy', category: 'integrations', transport: 'REST' },
  { prefix: '/api/youtube/vibe-check/*', label: 'YouTube Labs VibeCheck AI Coach', category: 'intelligence', transport: 'REST' },
  { prefix: '/api/omega-nexus/*', label: 'Omega Prime 4.5 Nexus & ML Core Engine', category: 'intelligence', transport: 'REST + SSE' },
  { prefix: '/api/phone-ai-hub/*', label: 'Mobile & AI Apps Integration Hub', category: 'integrations', transport: 'REST + SSE' },
  { prefix: '/api/master-trigger/*', label: 'Master Trigger Word (Apex vibe check)', category: 'gateway', transport: 'REST + SSE' },
  { prefix: '/api/talkie-radio/*', label: 'Talkie Radio & Standby Gate Bridge', category: 'integrations', transport: 'REST + SSE' },
  { prefix: '/api/safety-scanner/*', label: 'Public Safety Scanner & Equipment Reference', category: 'integrations', transport: 'REST + SSE' },
  { prefix: '/api/device-profile/*', label: 'Device Profile & Workspace Link (SM-A376U)', category: 'integrations', transport: 'REST + SSE' },
  { prefix: '/api/gov-provisioning/*', label: 'B2G & International Cellular Provisioning Server', category: 'ledgers', transport: 'REST + SSE' },
] as const;

export function sanitizePublicOrigin(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return null;
  }
}

export function buildOnlineNetworkLinks(options: {
  publicOrigin: string | null;
  connectivity: LiveConnectivitySnapshot | null;
  checkedAtIso?: string;
}): OnlineNetworkEndpoint[] {
  const selfOrigin = options.publicOrigin;
  const selfEntry: OnlineNetworkEndpoint = {
    id: 'self-unified-origin',
    name: 'This Unified Server (Self-Origin)',
    zone: 'self-origin',
    endpointLabel: selfOrigin ? `${selfOrigin}/api/unified-server/health` : 'localhost:3000/api/unified-server/health',
    protocol: selfOrigin?.startsWith('https://') ? 'HTTPS / Express + SSE' : 'HTTP / Express + SSE',
    status: 'online',
    latencyMs: 1,
    detail: selfOrigin
      ? 'Single Express process serving SPA, REST APIs, and live SSE streams'
      : 'Single Express process listening on port 3000 (APP_URL unset)',
  };

  const externalRows: OnlineNetworkEndpoint[] = (options.connectivity?.connectors ?? [])
    .filter((c) => c.zone !== 'local-build')
    .map((c) => ({
      id: c.id,
      name: c.name,
      zone: c.zone as OnlineNetworkEndpoint['zone'],
      endpointLabel: c.endpointLabel,
      protocol: c.protocol,
      status: c.status,
      latencyMs: c.latencyMs,
      detail: c.detail,
    }));

  return [selfEntry, ...externalRows];
}

export function evaluateUnifiedServerSnapshot(options: {
  port: number;
  hostLabel: string;
  publicOrigin: string | null;
  uptimeSec: number;
  memoryRssMb: number;
  memoryHeapUsedMb: number;
  activeStreamWatchers: number;
  services: UnifiedServiceEntry[];
  connectivity: LiveConnectivitySnapshot | null;
  framework: FrameworkSnapshot;
  launchState?: Partial<ServerLaunchState>;
  lastSyncAt: string | null;
  lastSyncSummary: string;
  nowIso?: string;
}): UnifiedServerSnapshot {
  const nowIso = options.nowIso ?? new Date().toISOString();
  const servicesOnline = options.services.filter(
    (s) => s.status === 'online' || s.status === 'configured'
  ).length;
  const servicesTotal = options.services.length;
  const degradedServices = options.services.filter(
    (s) => s.status === 'degraded' || s.status === 'offline'
  ).length;

  const onlineLinks = buildOnlineNetworkLinks({
    publicOrigin: options.publicOrigin,
    connectivity: options.connectivity,
    checkedAtIso: nowIso,
  });
  const onlineLinksCount = onlineLinks.filter(
    (l) => l.status === 'online' || l.status === 'configured'
  ).length;
  const totalLinksCount = onlineLinks.length;

  const serviceRatio = servicesTotal > 0 ? servicesOnline / servicesTotal : 0;
  const linkRatio = totalLinksCount > 0 ? onlineLinksCount / totalLinksCount : 0;
  const frameworkRatio = options.framework.readinessScore / 100;

  // Weighted composite readiness score (50% subsystems, 25% online links, 25% framework/integrity)
  const rawScore =
    serviceRatio * 50 +
    (options.connectivity ? linkRatio * 25 : 15) +
    frameworkRatio * 25;
  const readinessScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  const posture: UnifiedServerSnapshot['posture'] =
    degradedServices === 0 && options.framework.missingCount === 0 ? 'online' : 'degraded';

  const aiServices = options.services.filter((s) => s.group === 'intelligence');
  const aiBuildsOnline = aiServices.filter(
    (s) => s.status === 'online' || s.status === 'configured'
  ).length;
  const aiBuildsTotal = aiServices.length;
  const targetName = sanitizeLaunchTargetName(options.launchState?.targetName);
  const launchMode: UnifiedLaunchMode =
    options.launchState?.mode === 'full-launch' ? 'full-launch' : 'standby';
  const launchState: ServerLaunchState = {
    targetName,
    mode: launchMode,
    launchedAt: options.launchState?.launchedAt ?? null,
    launchCount: Math.max(0, Math.floor(options.launchState?.launchCount ?? 0)),
    aiBuildsOnline,
    aiBuildsTotal,
    lastLaunchSummary:
      options.launchState?.lastLaunchSummary ??
      `Target "${targetName}" ready for full launch across ${aiBuildsTotal} AI build services.`,
  };

  return {
    serverName: UNIFIED_SERVER_NAME,
    version: UNIFIED_SERVER_VERSION,
    port: options.port,
    mode: 'single-express-host',
    hostLabel: options.hostLabel,
    publicOrigin: options.publicOrigin,
    healthEndpoint: '/api/unified-server/health',
    streamEndpoint: '/api/unified-server/stream',
    manifestEndpoint: '/api/unified-server/manifest',
    generatedAt: nowIso,
    uptimeSec: Math.max(0, Math.floor(options.uptimeSec)),
    memoryRssMb: Math.max(0, Math.round(options.memoryRssMb * 10) / 10),
    memoryHeapUsedMb: Math.max(0, Math.round(options.memoryHeapUsedMb * 10) / 10),
    activeStreamWatchers: Math.max(0, Math.floor(options.activeStreamWatchers)),
    posture,
    readinessScore,
    servicesOnline,
    servicesTotal,
    onlineLinksCount,
    totalLinksCount,
    routeGroupCount: UNIFIED_ROUTE_GROUPS.length,
    integrityVerified: options.framework.verifiedCount,
    integrityTotal: options.framework.totalFilesChecked,
    services: [...options.services],
    onlineLinks,
    routeGroups: [...UNIFIED_ROUTE_GROUPS],
    launchState,
    lastSyncAt: options.lastSyncAt,
    lastSyncSummary: options.lastSyncSummary,
  };
}

export function buildUnifiedServerContextLine(snapshot: UnifiedServerSnapshot): string {
  return `UnifiedServer: ${snapshot.posture.toUpperCase()} target="${snapshot.launchState.targetName}" launchMode=${snapshot.launchState.mode} aiBuilds=${snapshot.launchState.aiBuildsOnline}/${snapshot.launchState.aiBuildsTotal} score=${snapshot.readinessScore}/100 services=${snapshot.servicesOnline}/${snapshot.servicesTotal} onlineLinks=${snapshot.onlineLinksCount}/${snapshot.totalLinksCount} routeGroups=${snapshot.routeGroupCount} integrity=${snapshot.integrityVerified}/${snapshot.integrityTotal}.`;
}
