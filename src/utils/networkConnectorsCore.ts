export type ConnectorZone = 'internet' | 'cloud-ai' | 'cloud-data' | 'ml-ecosystem' | 'advisory' | 'local-build';

export type ConnectorStatus = 'online' | 'degraded' | 'offline' | 'configured';

export interface ConnectorResult {
  id: string;
  name: string;
  zone: ConnectorZone;
  endpointLabel: string;
  protocol: string;
  status: ConnectorStatus;
  latencyMs: number;
  httpStatus?: number;
  detail: string;
  checkedAt: string;
}

export interface LiveConnectivitySnapshot {
  checkedAt: string;
  onlineCount: number;
  configuredCount: number;
  degradedCount: number;
  offlineCount: number;
  totalConnectors: number;
  reachabilityPct: number;
  averageLatencyMs: number;
  mlActivated: boolean;
  mlActivationSummary: string;
  connectors: ConnectorResult[];
}

export interface MlActivationFeatureVector {
  reachabilityRatio: number; // 0..1
  normalizedLatencyScore: number; // 0..1 (higher is faster)
  internetAvailable: boolean;
  advisoryAvailable: boolean;
  recommendedEpochs: number;
  aimdHint: 'increase' | 'hold' | 'backoff';
}

export const SAFE_PROBE_ALLOWLIST = [
  {
    id: 'internet-https',
    name: 'Public Internet (HTTPS)',
    zone: 'internet' as ConnectorZone,
    url: 'https://www.google.com/generate_204',
    endpointLabel: 'google.com/generate_204',
    protocol: 'HTTPS / TLS 1.3',
    method: 'GET' as const,
  },
  {
    id: 'github-status',
    name: 'GitHub Platform Status',
    zone: 'internet' as ConnectorZone,
    url: 'https://www.githubstatus.com/api/v2/status.json',
    endpointLabel: 'githubstatus.com/api/v2/status.json',
    protocol: 'HTTPS JSON',
    method: 'GET' as const,
  },
  {
    id: 'pypi-ml-sklearn',
    name: 'ML Ecosystem (PyPI / scikit-learn)',
    zone: 'ml-ecosystem' as ConnectorZone,
    url: 'https://pypi.org/pypi/scikit-learn/json',
    endpointLabel: 'pypi.org/pypi/scikit-learn/json',
    protocol: 'HTTPS JSON',
    method: 'GET' as const,
  },
  {
    id: 'cisa-kev-advisory',
    name: 'CISA KEV Advisory Feed',
    zone: 'advisory' as ConnectorZone,
    url: 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
    endpointLabel: 'cisa.gov KEV catalog',
    protocol: 'HTTPS HEAD',
    method: 'HEAD' as const,
  },
  {
    id: 'nist-nvd-advisory',
    name: 'NIST NVD CVE Feed',
    zone: 'advisory' as ConnectorZone,
    url: 'https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=1',
    endpointLabel: 'services.nvd.nist.gov',
    protocol: 'HTTPS JSON',
    method: 'GET' as const,
  },
  {
    id: 'gemini-endpoint',
    name: 'Gemini API Endpoint',
    zone: 'cloud-ai' as ConnectorZone,
    url: 'https://generativelanguage.googleapis.com/$discovery/rest?version=v1beta',
    endpointLabel: 'generativelanguage.googleapis.com',
    protocol: 'HTTPS / REST Discovery',
    method: 'GET' as const,
  },
  {
    id: 'firestore-endpoint',
    name: 'Firebase / Firestore Edge',
    zone: 'cloud-data' as ConnectorZone,
    url: 'https://firestore.googleapis.com/$discovery/rest?version=v1',
    endpointLabel: 'firestore.googleapis.com',
    protocol: 'HTTPS / Discovery',
    method: 'GET' as const,
  },
] as const;

export function deriveMlActivationFeatures(
  connectors: readonly ConnectorResult[],
  burnRiskRecommendedEpochs?: number
): MlActivationFeatureVector {
  if (connectors.length === 0) {
    return {
      reachabilityRatio: 0,
      normalizedLatencyScore: 0,
      internetAvailable: false,
      advisoryAvailable: false,
      recommendedEpochs: 1,
      aimdHint: 'backoff',
    };
  }

  const healthy = connectors.filter((c) => c.status === 'online' || c.status === 'configured');
  const reachabilityRatio = Math.round((healthy.length / connectors.length) * 1000) / 1000;

  const measured = connectors.filter((c) => c.latencyMs > 0 && (c.status === 'online' || c.status === 'degraded'));
  const avgLatency =
    measured.length > 0
      ? measured.reduce((sum, c) => sum + c.latencyMs, 0) / measured.length
      : 0;
  // 0ms -> 1.0, 2000ms+ -> 0.1
  const normalizedLatencyScore =
    measured.length > 0
      ? Math.max(0.1, Math.min(1, Math.round((1 - avgLatency / 2200) * 1000) / 1000))
      : 0.5;

  const internetAvailable = connectors.some(
    (c) => (c.zone === 'internet' || c.zone === 'ml-ecosystem') && c.status === 'online'
  );
  const advisoryAvailable = connectors.some(
    (c) => c.zone === 'advisory' && c.status === 'online'
  );

  const baseEpochs = reachabilityRatio >= 0.85 ? 3 : reachabilityRatio >= 0.5 ? 2 : 1;
  const recommendedEpochs = Math.min(
    5,
    Math.max(baseEpochs, burnRiskRecommendedEpochs ?? baseEpochs)
  );
  const aimdHint: MlActivationFeatureVector['aimdHint'] =
    reachabilityRatio >= 0.85 && normalizedLatencyScore >= 0.6
      ? 'increase'
      : reachabilityRatio >= 0.55
      ? 'hold'
      : 'backoff';

  return {
    reachabilityRatio,
    normalizedLatencyScore,
    internetAvailable,
    advisoryAvailable,
    recommendedEpochs,
    aimdHint,
  };
}

export function summarizeConnectivity(
  connectors: readonly ConnectorResult[],
  options: { mlActivated?: boolean; mlActivationSummary?: string; checkedAt?: string } = {}
): LiveConnectivitySnapshot {
  const checkedAt = options.checkedAt ?? new Date().toISOString();
  const onlineCount = connectors.filter((c) => c.status === 'online').length;
  const configuredCount = connectors.filter((c) => c.status === 'configured').length;
  const degradedCount = connectors.filter((c) => c.status === 'degraded').length;
  const offlineCount = connectors.filter((c) => c.status === 'offline').length;
  const totalConnectors = connectors.length;
  const reachabilityPct =
    totalConnectors > 0
      ? Math.round(((onlineCount + configuredCount) / totalConnectors) * 100)
      : 0;

  const measured = connectors.filter((c) => c.latencyMs > 0);
  const averageLatencyMs =
    measured.length > 0
      ? Math.round(measured.reduce((sum, c) => sum + c.latencyMs, 0) / measured.length)
      : 0;

  return {
    checkedAt,
    onlineCount,
    configuredCount,
    degradedCount,
    offlineCount,
    totalConnectors,
    reachabilityPct,
    averageLatencyMs,
    mlActivated: Boolean(options.mlActivated),
    mlActivationSummary:
      options.mlActivationSummary ??
      `${onlineCount + configuredCount}/${totalConnectors} verified connections active (${reachabilityPct}% reachability).`,
    connectors: [...connectors],
  };
}

export function buildConnectivityContextLine(snapshot: LiveConnectivitySnapshot | null): string {
  if (!snapshot) return 'External connectivity probes not yet run.';
  return `Connectivity: ${snapshot.onlineCount} online, ${snapshot.configuredCount} configured, ${snapshot.degradedCount} degraded, ${snapshot.offlineCount} offline (${snapshot.reachabilityPct}% reachable, avg ${snapshot.averageLatencyMs}ms).`;
}
