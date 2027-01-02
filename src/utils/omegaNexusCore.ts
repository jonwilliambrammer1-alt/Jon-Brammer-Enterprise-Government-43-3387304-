import {
  DEFAULT_LAUNCH_TARGET_NAME,
  sanitizeLaunchTargetName,
} from './unifiedServerCore';

export const OMEGA_NEXUS_NAME = 'Omega Prime 4.5 Nexus';
export const OMEGA_NEXUS_VERSION = '4.5.0';

export type NexusProjectOrigin = 'workspace' | 'external';
export type NexusExternalSourceType = 'manual' | 'github' | 'manifest-json';
export type NexusProjectCategory =
  | 'platform'
  | 'ml-ai'
  | 'security'
  | 'comms'
  | 'media'
  | 'enterprise-app'
  | 'recipes-workspace'
  | 'python-core';

export type NexusStageId =
  | 'prime-3.5'
  | 'prime-4.0'
  | 'prime-4.5-nexus'
  | 'prime-4.5-nexus-max';

export type OmegaMlFeatureKey =
  | 'projectCoverage'
  | 'serviceHealth'
  | 'linkConnectivity'
  | 'integrityTrust'
  | 'aiMeshMaturity'
  | 'lockAlignment';

export interface NexusProjectEntry {
  id: string;
  name: string;
  origin: NexusProjectOrigin;
  sourceType: 'built-in' | NexusExternalSourceType;
  category: NexusProjectCategory;
  description: string;
  capabilities: string[];
  status: 'linked' | 'verified' | 'locked';
  routePrefix?: string;
  entryFile?: string;
  repoUrl?: string;
  linkedTab?: string;
  addedAt: string;
  verifiedVia?: string;
  metadataSummary?: string;
}

export interface ExternalProjectImportInput {
  name: string;
  sourceType: NexusExternalSourceType;
  category?: NexusProjectCategory;
  description?: string;
  capabilities?: string[];
  repoUrl?: string;
  metadataSummary?: string;
  verifiedVia?: string;
  status?: 'linked' | 'verified' | 'locked';
}

export interface OmegaMlFeatureVector {
  projectCoverage: number;
  serviceHealth: number;
  linkConnectivity: number;
  integrityTrust: number;
  aiMeshMaturity: number;
  lockAlignment: number;
}

export interface OmegaMlHistoryPoint {
  epoch: number;
  at: string;
  mlCoreIndex: number;
  nexusReadiness: number;
  mseLoss: number;
  confidencePct: number;
  totalProjects: number;
  stageId: NexusStageId;
  summary: string;
}

export interface OmegaMlCoreState {
  epoch: number;
  learningRate: number;
  weights: OmegaMlFeatureVector;
  lastFeatures: OmegaMlFeatureVector;
  mlCoreIndex: number;
  mseLoss: number;
  confidencePct: number;
  lastEvolvedAt: string | null;
  history: OmegaMlHistoryPoint[];
}

export interface OmegaNexusLockState {
  locked: boolean;
  digestSha256: string;
  digestShort: string;
  lockedAt: string | null;
  lockCount: number;
  targetName: string;
  lockedProjectCount: number;
  stageId: NexusStageId;
  mlEpoch: number;
}

export interface OmegaNexusSynergyLink {
  id: string;
  fromCategory: NexusProjectCategory;
  toCategory: NexusProjectCategory;
  label: string;
  strengthPct: number;
  status: 'locked' | 'active';
}

export interface OmegaNexusSignals {
  servicesOnline: number;
  servicesTotal: number;
  onlineLinksCount: number;
  totalLinksCount: number;
  integrityVerified: number;
  integrityTotal: number;
  chainsValid: boolean;
  aiRiseIndex: number;
  mlGeneration: number;
  mlConfidencePct: number;
  vibeCheckLocked: boolean;
  youtubeDirectConnected: boolean;
  platformActive: boolean;
  routeGroups: number;
  targetName: string;
  vibeCheckDigestShort?: string | null;
}

export interface OmegaNexusBriefing {
  generatedAt: string;
  source: 'gemini' | 'deterministic';
  headline: string;
  summary: string;
  nextActions: string[];
}

export interface OmegaNexusStageMeta {
  id: NexusStageId;
  label: string;
  minScore: number;
  summary: string;
}

export interface OmegaNexusSnapshot {
  nexusName: string;
  version: string;
  generatedAt: string;
  targetName: string;
  stage: OmegaNexusStageMeta;
  nexusReadinessScore: number;
  mlCoreIndex: number;
  counts: {
    builtInProjects: number;
    externalProjects: number;
    totalProjects: number;
    verifiedProjects: number;
    lockedProjects: number;
    categoriesCovered: number;
    routeGroups: number;
  };
  mlState: OmegaMlCoreState;
  lockState: OmegaNexusLockState;
  synergyLinks: OmegaNexusSynergyLink[];
  projects: NexusProjectEntry[];
  lastBriefing: OmegaNexusBriefing | null;
  canonicalLockPayload: Record<string, unknown>;
}

export const OMEGA_NEXUS_STAGES: readonly OmegaNexusStageMeta[] = [
  {
    id: 'prime-3.5',
    label: 'Prime 3.5 Foundation',
    minScore: 0,
    summary: 'Core subsystems online and ready for full cross-project integration.',
  },
  {
    id: 'prime-4.0',
    label: 'Prime 4.0 Convergence',
    minScore: 68,
    summary: 'Platform server, ML mesh, security ledgers, and media links converged.',
  },
  {
    id: 'prime-4.5-nexus',
    label: 'Omega Prime 4.5 Nexus',
    minScore: 84,
    summary: 'Unified core engine, adaptive ML core, and cross-project SHA-256 lock active.',
  },
  {
    id: 'prime-4.5-nexus-max',
    label: 'Omega Prime 4.5 Nexus Peak',
    minScore: 95,
    summary: 'Peak verified readiness across workspace projects, ML core, integrity baseline, and live lock.',
  },
];

export const OMEGA_ML_FEATURE_KEYS: readonly OmegaMlFeatureKey[] = [
  'projectCoverage',
  'serviceHealth',
  'linkConnectivity',
  'integrityTrust',
  'aiMeshMaturity',
  'lockAlignment',
];

export const OMEGA_ML_FEATURE_LABELS: Record<OmegaMlFeatureKey, string> = {
  projectCoverage: 'Project Unification',
  serviceHealth: 'Subsystem Health',
  linkConnectivity: 'Live Connectivity',
  integrityTrust: 'SHA-256 & Chain Trust',
  aiMeshMaturity: 'AI Mesh & Rise Maturity',
  lockAlignment: 'Platform & VibeCheck Lock',
};

const VALID_CATEGORIES = new Set<NexusProjectCategory>([
  'platform',
  'ml-ai',
  'security',
  'comms',
  'media',
  'enterprise-app',
  'recipes-workspace',
  'python-core',
]);

const FORBIDDEN_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const BUILT_IN_PROJECTS: readonly NexusProjectEntry[] = [
  {
    id: 'ws-platform-server',
    name: 'APEX-SYNAPSE Platform Server v2.0',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'platform',
    description: 'Single Express platform host serving discovery JSON, OpenAPI 3.1.0, SSE telemetry, and self-probes.',
    capabilities: ['openapi-3.1', 'well-known-discovery', 'sse-bus', 'self-probes'],
    status: 'locked',
    routePrefix: '/api/platform/*',
    entryFile: 'src/utils/platformServerCore.ts',
    linkedTab: 'framework-network',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'SHA-256 baseline',
  },
  {
    id: 'ws-unified-server',
    name: 'Unified Master Server & Launch Control',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'platform',
    description: 'Master registry unifying every service plane, live online link, and launch target.',
    capabilities: ['service-registry', 'target-launch', 'health-probe'],
    status: 'locked',
    routePrefix: '/api/unified-server/*',
    entryFile: 'src/utils/unifiedServerCore.ts',
    linkedTab: 'framework-network',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'SHA-256 baseline',
  },
  {
    id: 'ws-framework-network',
    name: 'Framework & Internal Network Topology',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'platform',
    description: 'Ordered boot pipeline, 15-node service topology, and core file SHA-256 integrity verifier.',
    capabilities: ['topology-map', 'boot-pipeline', 'sha256-integrity'],
    status: 'locked',
    routePrefix: '/api/framework/*',
    entryFile: 'src/utils/frameworkNetworkCore.ts',
    linkedTab: 'framework-network',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'SHA-256 baseline',
  },
  {
    id: 'ws-meta-core-build-one',
    name: 'Meta Core & Engine Build One',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'ml-ai',
    description: 'Central build synthesis engine uniting domain blueprints and readiness scoring.',
    capabilities: ['build-one', 'domain-binding', 'sse-sync'],
    status: 'locked',
    routePrefix: '/api/meta-core/*',
    entryFile: 'src/utils/metaCoreEngineCore.ts',
    linkedTab: 'meta-core-build-one',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'Build One registry',
  },
  {
    id: 'ws-neon-omega-prime',
    name: 'Neon Omega Prime 4.5 Evolution Hub',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'ml-ai',
    description: 'Staged Prime 3.5 -> 4.0 -> 4.5 evolution orchestrator and Hydra fusion routing.',
    capabilities: ['evolution-stages', 'hydra-routing', 'ml-context'],
    status: 'locked',
    entryFile: 'src/utils/neonOmegaEvolutionCore.ts',
    linkedTab: 'hydra-fusion',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'Workspace module',
  },
  {
    id: 'ws-multi-agent-ml',
    name: 'Multi-Agent Supervisor & Raft ML Mesh',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'ml-ai',
    description: 'Autonomous agent mesh with continuous feedback learning and OSI alignment.',
    capabilities: ['raft-quorum', 'online-ml', 'protocol-alignment'],
    status: 'locked',
    routePrefix: '/api/multi-agents/*',
    entryFile: 'src/utils/multiAgentLearning.ts',
    linkedTab: 'multi-agents',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'SHA-256 baseline',
  },
  {
    id: 'ws-hyper-ml-core',
    name: 'Hyper-ML Tournament Core',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'ml-ai',
    description: 'Model comparison, tournament synthesis, and adaptive scoring engine.',
    capabilities: ['ml-tournament', 'feature-ranking', 'synthesis'],
    status: 'locked',
    routePrefix: '/api/hyper-ml/*',
    entryFile: 'src/utils/hyperMlEngineCore.ts',
    linkedTab: 'hyper-ml-core',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'Workspace module',
  },
  {
    id: 'ws-ml-studio',
    name: 'Machine Learning Studio & Aladdin ML',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'ml-ai',
    description: 'Interactive tabular training studio paired with portfolio risk & Aladdin ML scoring.',
    capabilities: ['tabular-training', 'risk-scoring', 'gemini-advisor'],
    status: 'verified',
    entryFile: 'src/utils/mlCoreEngine.ts',
    linkedTab: 'ml-studio',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'Workspace module',
  },
  {
    id: 'ws-ai-rise',
    name: 'AI Rise 6-Era Evolution Engine',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'ml-ai',
    description: 'Tracks live readiness across six eras of artificial intelligence against real server signals.',
    capabilities: ['era-matrix', 'momentum-index', 'briefing'],
    status: 'locked',
    routePrefix: '/api/ai-rise/*',
    entryFile: 'src/utils/aiRiseCore.ts',
    linkedTab: 'framework-network',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'SHA-256 baseline',
  },
  {
    id: 'ws-gemini-super-intel',
    name: 'Gemini Super-Intelligence Proxy',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'ml-ai',
    description: 'Server-side Gemini reasoning proxy enriched with live multi-agent mesh context.',
    capabilities: ['server-key-isolation', 'context-injection', 'reasoning'],
    status: 'verified',
    routePrefix: '/api/gemini-super-intel/*',
    entryFile: 'server.ts',
    linkedTab: 'gemini-super-intel',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'Express route',
  },
  {
    id: 'ws-youtube-vibecheck',
    name: 'YouTube Command Hub, VibeCheck & Direct Link',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'media',
    description: 'Build-One locked VibeCheck AI coach bridged directly to public YouTube oEmbed and RSS.',
    capabilities: ['vibecheck-ai', 'build-one-lock', 'youtube-oembed', 'rss-feed'],
    status: 'locked',
    routePrefix: '/api/youtube/vibe-check/*',
    entryFile: 'src/utils/vibeCheckCore.ts',
    linkedTab: 'youtube',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'SHA-256 baseline',
  },
  {
    id: 'ws-burn-notice-ai',
    name: 'Burn Notice & 48-Desk All-Agency AI',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'security',
    description: 'Hash-chained internal burn notice ledger, 48-desk agency noticer, and AI risk supervisor.',
    capabilities: ['hash-chain', '48-agency-desks', 'advisory-feeds'],
    status: 'locked',
    routePrefix: '/api/burn-notice-ai/*',
    entryFile: 'src/utils/burnNoticeAiCore.ts',
    linkedTab: 'agency-burn-noticer',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'SHA-256 baseline',
  },
  {
    id: 'ws-threat-matrix',
    name: 'AI Threat Matrix & Gov Tracker',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'security',
    description: 'Countermeasure posture scoring, sealed beacon audit, and encrypted snapshot vault.',
    capabilities: ['threat-posture', 'chain-audit', 'encrypted-vault'],
    status: 'locked',
    routePrefix: '/api/threat-matrix/*',
    entryFile: 'server.ts',
    linkedTab: 'threat-matrix',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'Express route',
  },
  {
    id: 'ws-osi-protocols',
    name: '79-Protocol OSI Matrix & VPN/RF Hub',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'comms',
    description: 'Layered protocol matrix, NeuralGovCom local channels, VPN rotator, and RF services.',
    capabilities: ['osi-79', 'neural-gov-com', 'vpn-rf'],
    status: 'verified',
    routePrefix: '/api/neural-gov-com/*',
    entryFile: 'src/utils/networkProtocolsCore.ts',
    linkedTab: 'network-protocols',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'SHA-256 baseline',
  },
  {
    id: 'ws-laview-camera',
    name: 'LaView Camera AI & Live Feed Engine',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'media',
    description: 'Camera authentication vault and live video safety pipeline.',
    capabilities: ['camera-vault', 'live-feed', 'safety-monitor'],
    status: 'verified',
    routePrefix: '/api/laview/*',
    entryFile: 'src/utils/cameraFeedEngine.ts',
    linkedTab: 'laview',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'SHA-256 baseline',
  },
  {
    id: 'ws-github-crypto-apps',
    name: 'GitHub Build Feed & Crypto Collector',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'enterprise-app',
    description: 'Automated repository build feed and crypto telemetry collector modules.',
    capabilities: ['github-feed', 'crypto-collector', 'sse-updates'],
    status: 'verified',
    routePrefix: '/api/github-feed/*',
    entryFile: 'server.ts',
    linkedTab: 'github-build-feed',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'Express route',
  },
  {
    id: 'ws-recipes-workspace',
    name: 'Recipes, Meal Planner, Grocery & AI Chef',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'recipes-workspace',
    description: 'Integrated starter workspace suite with Firestore owner-verified recipe rules.',
    capabilities: ['recipes', 'meal-planner', 'grocery-list', 'firestore-rules'],
    status: 'verified',
    entryFile: 'firestore.rules',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'SHA-256 baseline',
  },
  {
    id: 'ws-python-core',
    name: 'Python Apex Core & Master Nexus Scripts',
    origin: 'workspace',
    sourceType: 'built-in',
    category: 'python-core',
    description: 'Companion Python modules (apex_core.py, master_apex_nexus.py) included in the repo.',
    capabilities: ['python-core', 'nexus-script', 'companion-runtime'],
    status: 'verified',
    entryFile: 'master_apex_nexus.py',
    addedAt: '2026-01-01T00:00:00.000Z',
    verifiedVia: 'Repository file',
  },
];

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function normalizeWeights(weights: OmegaMlFeatureVector): OmegaMlFeatureVector {
  let sum = 0;
  const clamped: OmegaMlFeatureVector = {
    projectCoverage: Math.max(0.05, Number.isFinite(weights.projectCoverage) ? weights.projectCoverage : 0.16),
    serviceHealth: Math.max(0.05, Number.isFinite(weights.serviceHealth) ? weights.serviceHealth : 0.2),
    linkConnectivity: Math.max(0.05, Number.isFinite(weights.linkConnectivity) ? weights.linkConnectivity : 0.15),
    integrityTrust: Math.max(0.05, Number.isFinite(weights.integrityTrust) ? weights.integrityTrust : 0.19),
    aiMeshMaturity: Math.max(0.05, Number.isFinite(weights.aiMeshMaturity) ? weights.aiMeshMaturity : 0.18),
    lockAlignment: Math.max(0.05, Number.isFinite(weights.lockAlignment) ? weights.lockAlignment : 0.12),
  };
  for (const key of OMEGA_ML_FEATURE_KEYS) {
    sum += clamped[key];
  }
  const out = { ...clamped };
  for (const key of OMEGA_ML_FEATURE_KEYS) {
    out[key] = round3(clamped[key] / sum);
  }
  // Adjust last key slightly so exact sum equals 1.0
  const drift =
    1 -
    (out.projectCoverage +
      out.serviceHealth +
      out.linkConnectivity +
      out.integrityTrust +
      out.aiMeshMaturity +
      out.lockAlignment);
  out.lockAlignment = round3(out.lockAlignment + drift);
  return out;
}

export function createInitialOmegaMlState(): OmegaMlCoreState {
  return {
    epoch: 0,
    learningRate: 0.08,
    weights: normalizeWeights({
      projectCoverage: 0.16,
      serviceHealth: 0.2,
      linkConnectivity: 0.15,
      integrityTrust: 0.19,
      aiMeshMaturity: 0.18,
      lockAlignment: 0.12,
    }),
    lastFeatures: {
      projectCoverage: 0.85,
      serviceHealth: 0.9,
      linkConnectivity: 0.85,
      integrityTrust: 0.9,
      aiMeshMaturity: 0.88,
      lockAlignment: 0.85,
    },
    mlCoreIndex: 0,
    mseLoss: 0.05,
    confidencePct: 75,
    lastEvolvedAt: null,
    history: [],
  };
}

export interface ParsedGitHubRepo {
  owner: string;
  repo: string;
  canonicalUrl: string;
}

export function parseGitHubRepoUrl(raw: unknown): ParsedGitHubRepo | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 260) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.hostname.toLowerCase() !== 'github.com' && parsed.hostname.toLowerCase() !== 'www.github.com') {
    return null;
  }
  if (parsed.search || parsed.hash) return null;
  const parts = parsed.pathname.split('/').filter(Boolean);
  if (parts.length !== 2) return null;
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');
  const validSegment = /^[A-Za-z0-9._-]{1,100}$/;
  if (!validSegment.test(owner) || !validSegment.test(repo)) return null;
  if (owner === '.' || owner === '..' || repo === '.' || repo === '..') return null;
  return {
    owner,
    repo,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
  };
}

function hasForbiddenKeysDeep(value: unknown, depth = 0): boolean {
  if (depth > 6 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKeysDeep(item, depth + 1));
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (FORBIDDEN_JSON_KEYS.has(key)) return true;
    if (hasForbiddenKeysDeep((value as Record<string, unknown>)[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

export function sanitizeExternalProjectInput(
  input: Partial<ExternalProjectImportInput>,
  nowIso: string = new Date().toISOString(),
  idOverride?: string
): { ok: true; entry: NexusProjectEntry } | { ok: false; error: string } {
  const name = cleanText(input.name, 90);
  if (!name || name.length < 2) {
    return { ok: false, error: 'Project name must be at least 2 characters.' };
  }

  const sourceType: NexusExternalSourceType =
    input.sourceType === 'github' || input.sourceType === 'manifest-json'
      ? input.sourceType
      : 'manual';

  let repoUrl: string | undefined;
  if (input.repoUrl && String(input.repoUrl).trim().length > 0) {
    const parsed = parseGitHubRepoUrl(input.repoUrl);
    if (!parsed) {
      return {
        ok: false,
        error: 'Repository URL must be a public https://github.com/<owner>/<repo> link.',
      };
    }
    repoUrl = parsed.canonicalUrl;
  }

  const category: NexusProjectCategory =
    input.category && VALID_CATEGORIES.has(input.category)
      ? input.category
      : 'enterprise-app';

  const rawCaps = Array.isArray(input.capabilities) ? input.capabilities : [];
  const capabilities = rawCaps
    .map((c) => cleanText(c, 36).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, ''))
    .filter((c) => c.length > 0)
    .slice(0, 8);

  const description =
    cleanText(input.description, 260) ||
    'User-imported external project unified inside Omega Prime 4.5 Nexus.';

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  const id =
    idOverride && /^[a-z0-9-]+$/i.test(idOverride)
      ? idOverride.slice(0, 64)
      : `ext-${slug || 'project'}-${Math.abs(hashString32(name + (repoUrl || '') + sourceType)).toString(36).slice(0, 6)}`;

  const status: NexusProjectEntry['status'] =
    input.status === 'locked' || input.status === 'verified' ? input.status : 'linked';

  return {
    ok: true,
    entry: {
      id,
      name,
      origin: 'external',
      sourceType,
      category,
      description,
      capabilities: capabilities.length > 0 ? capabilities : ['external-project'],
      status,
      repoUrl,
      addedAt: nowIso,
      verifiedVia: cleanText(input.verifiedVia, 80) || (sourceType === 'github' ? 'Public GitHub API' : sourceType === 'manifest-json' ? 'Manifest JSON' : 'Manual import'),
      metadataSummary: cleanText(input.metadataSummary, 160) || undefined,
    },
  };
}

export function parseProjectManifestJson(
  rawText: unknown,
  nowIso: string = new Date().toISOString()
): { ok: true; entries: NexusProjectEntry[] } | { ok: false; error: string } {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Paste a valid JSON project manifest.' };
  }
  if (rawText.length > 25_000) {
    return { ok: false, error: 'Manifest JSON exceeds the 25 KB safety limit.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Manifest is not valid JSON.' };
  }
  if (hasForbiddenKeysDeep(parsed)) {
    return { ok: false, error: 'Manifest JSON contains disallowed keys.' };
  }
  const items: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as any).projects)
    ? (parsed as any).projects
    : parsed && typeof parsed === 'object'
    ? [parsed]
    : [];

  if (items.length === 0) {
    return { ok: false, error: 'No project entries found in manifest JSON.' };
  }
  if (items.length > 10) {
    return { ok: false, error: 'Import up to 10 projects per manifest batch.' };
  }

  const entries: NexusProjectEntry[] = [];
  for (const rawItem of items) {
    if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
      return { ok: false, error: 'Each project in manifest JSON must be an object.' };
    }
    const obj = rawItem as Record<string, unknown>;
    const res = sanitizeExternalProjectInput(
      {
        name: typeof obj.name === 'string' ? obj.name : typeof obj.title === 'string' ? obj.title : '',
        sourceType: 'manifest-json',
        category: VALID_CATEGORIES.has(obj.category as NexusProjectCategory)
          ? (obj.category as NexusProjectCategory)
          : 'enterprise-app',
        description: typeof obj.description === 'string' ? obj.description : '',
        capabilities: Array.isArray(obj.capabilities)
          ? obj.capabilities.filter((x): x is string => typeof x === 'string')
          : [],
        repoUrl: typeof obj.repoUrl === 'string' ? obj.repoUrl : undefined,
        metadataSummary: typeof obj.version === 'string' ? `v${cleanText(obj.version, 24)}` : undefined,
        verifiedVia: 'Manifest JSON',
        status: 'verified',
      },
      nowIso
    );
    if (!res.ok) return res;
    entries.push(res.entry);
  }
  return { ok: true, entries };
}

function hashString32(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

export function extractOmegaFeatureVector(
  projects: readonly NexusProjectEntry[],
  signals: OmegaNexusSignals
): OmegaMlFeatureVector {
  const verifiedOrLocked = projects.filter(
    (p) => p.status === 'verified' || p.status === 'locked'
  ).length;
  const projectCoverage = clamp01(
    projects.length > 0 ? Math.min(1, verifiedOrLocked / Math.max(12, projects.length)) : 0
  );
  const serviceHealth = clamp01(
    signals.servicesTotal > 0 ? signals.servicesOnline / signals.servicesTotal : 0
  );
  const linkConnectivity = clamp01(
    signals.totalLinksCount > 0 ? signals.onlineLinksCount / signals.totalLinksCount : 0
  );
  const integrityRatio =
    signals.integrityTotal > 0 ? signals.integrityVerified / signals.integrityTotal : 0;
  const integrityTrust = clamp01(integrityRatio * 0.78 + (signals.chainsValid ? 0.22 : 0));
  const aiMeshMaturity = clamp01(
    (clamp01(signals.aiRiseIndex / 100) * 0.5) +
      (clamp01(signals.mlGeneration / 20) * 0.25) +
      (clamp01(signals.mlConfidencePct / 100) * 0.25)
  );
  const lockAlignment = clamp01(
    (signals.platformActive ? 0.4 : 0) +
      (signals.vibeCheckLocked ? 0.35 : 0) +
      (signals.youtubeDirectConnected ? 0.25 : 0)
  );
  return {
    projectCoverage: round3(projectCoverage),
    serviceHealth: round3(serviceHealth),
    linkConnectivity: round3(linkConnectivity),
    integrityTrust: round3(integrityTrust),
    aiMeshMaturity: round3(aiMeshMaturity),
    lockAlignment: round3(lockAlignment),
  };
}

export function resolveNexusStage(score: number): OmegaNexusStageMeta {
  let current = OMEGA_NEXUS_STAGES[0];
  for (const stage of OMEGA_NEXUS_STAGES) {
    if (score >= stage.minScore) {
      current = stage;
    }
  }
  return current;
}

function dotProduct(weights: OmegaMlFeatureVector, features: OmegaMlFeatureVector): number {
  let sum = 0;
  for (const key of OMEGA_ML_FEATURE_KEYS) {
    sum += weights[key] * features[key];
  }
  return clamp01(sum);
}

export function runOmegaMlEvolutionStep(
  currentState: OmegaMlCoreState,
  projects: readonly NexusProjectEntry[],
  signals: OmegaNexusSignals,
  nowIso: string = new Date().toISOString()
): OmegaMlCoreState {
  const features = extractOmegaFeatureVector(projects, signals);
  const prediction = dotProduct(currentState.weights, features);
  // Target combines raw mean health with bonus stability from zero drift and active lock
  const meanFeature =
    OMEGA_ML_FEATURE_KEYS.reduce((acc, k) => acc + features[k], 0) / OMEGA_ML_FEATURE_KEYS.length;
  const stabilityBonus = signals.chainsValid && signals.platformActive ? 0.03 : 0;
  const target = clamp01(meanFeature * 0.94 + prediction * 0.06 + stabilityBonus);
  const error = target - prediction;
  const mseLoss = round3(Math.max(0.0001, error * error));

  const epoch = currentState.epoch + 1;
  const lr = Math.max(0.02, round3(0.09 / (1 + epoch * 0.08)));

  // Online gradient step nudging weights toward higher-signal features while staying normalized
  const updatedWeights: OmegaMlFeatureVector = { ...currentState.weights };
  for (const key of OMEGA_ML_FEATURE_KEYS) {
    const grad = error * features[key];
    updatedWeights[key] = updatedWeights[key] + lr * grad;
  }
  const normalizedWeights = normalizeWeights(updatedWeights);
  const updatedPred = dotProduct(normalizedWeights, features);
  const mlCoreIndex = Math.max(0, Math.min(100, Math.round(updatedPred * 100)));
  const confidencePct = Math.max(
    55,
    Math.min(99, Math.round((1 - Math.sqrt(mseLoss)) * 96 + Math.min(3, epoch * 0.3)))
  );

  const stage = resolveNexusStage(mlCoreIndex);
  const point: OmegaMlHistoryPoint = {
    epoch,
    at: nowIso,
    mlCoreIndex,
    nexusReadiness: mlCoreIndex,
    mseLoss,
    confidencePct,
    totalProjects: projects.length,
    stageId: stage.id,
    summary: `Epoch ${epoch}: ${stage.label} · ML ${mlCoreIndex}/100 · loss ${mseLoss.toFixed(4)}`,
  };

  return {
    epoch,
    learningRate: lr,
    weights: normalizedWeights,
    lastFeatures: features,
    mlCoreIndex,
    mseLoss,
    confidencePct,
    lastEvolvedAt: nowIso,
    history: [...currentState.history.slice(-15), point],
  };
}

export function buildOmegaSynergyLinks(
  projects: readonly NexusProjectEntry[],
  signals: OmegaNexusSignals
): OmegaNexusSynergyLink[] {
  const countByCat = (cat: NexusProjectCategory) =>
    projects.filter((p) => p.category === cat).length;

  const baseStrength = (active: boolean, countBoost: number) =>
    Math.max(40, Math.min(100, Math.round((active ? 86 : 62) + Math.min(14, countBoost * 3))));

  return [
    {
      id: 'syn-platform-ml',
      fromCategory: 'platform',
      toCategory: 'ml-ai',
      label: 'Platform Server <-> ML Core Engine',
      strengthPct: baseStrength(signals.platformActive, countByCat('ml-ai')),
      status: signals.platformActive ? 'locked' : 'active',
    },
    {
      id: 'syn-ml-media',
      fromCategory: 'ml-ai',
      toCategory: 'media',
      label: 'Build One <-> VibeCheck & YouTube Direct',
      strengthPct: baseStrength(signals.vibeCheckLocked && signals.youtubeDirectConnected, countByCat('media')),
      status: signals.vibeCheckLocked ? 'locked' : 'active',
    },
    {
      id: 'syn-security-platform',
      fromCategory: 'security',
      toCategory: 'platform',
      label: 'Burn Notice & Threat Matrix <-> Gateway',
      strengthPct: baseStrength(signals.chainsValid, countByCat('security')),
      status: signals.chainsValid ? 'locked' : 'active',
    },
    {
      id: 'syn-comms-ml',
      fromCategory: 'comms',
      toCategory: 'ml-ai',
      label: '79-Protocol OSI & GovCom <-> Multi-Agent Mesh',
      strengthPct: baseStrength(signals.onlineLinksCount > 0, countByCat('comms')),
      status: signals.onlineLinksCount > 0 ? 'locked' : 'active',
    },
    {
      id: 'syn-apps-platform',
      fromCategory: 'enterprise-app',
      toCategory: 'platform',
      label: 'GitHub Feed & Apps <-> Platform API',
      strengthPct: baseStrength(signals.servicesOnline === signals.servicesTotal, countByCat('enterprise-app')),
      status: 'active',
    },
    {
      id: 'syn-recipes-python',
      fromCategory: 'recipes-workspace',
      toCategory: 'python-core',
      label: 'Workspace Suite & Python Core <-> Unified Vault',
      strengthPct: baseStrength(signals.integrityVerified === signals.integrityTotal, countByCat('python-core')),
      status: signals.integrityVerified === signals.integrityTotal ? 'locked' : 'active',
    },
  ];
}

export function evaluateOmegaNexusSnapshot(options: {
  externalProjects: readonly NexusProjectEntry[];
  signals: OmegaNexusSignals;
  mlState: OmegaMlCoreState;
  lockState?: Partial<OmegaNexusLockState> | null;
  lastBriefing?: OmegaNexusBriefing | null;
  nowIso?: string;
}): OmegaNexusSnapshot {
  const nowIso = options.nowIso ?? new Date().toISOString();
  const targetName = sanitizeLaunchTargetName(options.signals.targetName || DEFAULT_LAUNCH_TARGET_NAME);
  const allProjects: NexusProjectEntry[] = [
    ...BUILT_IN_PROJECTS,
    ...options.externalProjects.map((p) => ({ ...p, origin: 'external' as const })),
  ];
  const verifiedProjects = allProjects.filter(
    (p) => p.status === 'verified' || p.status === 'locked'
  ).length;
  const lockedProjects = allProjects.filter((p) => p.status === 'locked').length;
  const categoriesCovered = new Set(allProjects.map((p) => p.category)).size;

  const features = extractOmegaFeatureVector(allProjects, options.signals);
  const liveScore = Math.max(
    0,
    Math.min(100, Math.round(dotProduct(options.mlState.weights, features) * 100))
  );
  const mlCoreIndex =
    options.mlState.epoch > 0 ? options.mlState.mlCoreIndex : liveScore;
  const nexusReadinessScore = Math.max(
    0,
    Math.min(100, Math.round(liveScore * 0.65 + mlCoreIndex * 0.35))
  );
  const stage = resolveNexusStage(nexusReadinessScore);

  const canonicalLockPayload = {
    nexusName: OMEGA_NEXUS_NAME,
    version: OMEGA_NEXUS_VERSION,
    targetName,
    stageId: stage.id,
    projectIds: allProjects.map((p) => p.id).sort(),
    mlEpoch: options.mlState.epoch,
    mlWeights: options.mlState.weights,
    integrityVerified: options.signals.integrityVerified,
    integrityTotal: options.signals.integrityTotal,
    servicesOnline: options.signals.servicesOnline,
    servicesTotal: options.signals.servicesTotal,
    vibeCheckDigestShort: options.signals.vibeCheckDigestShort ?? null,
    chainsValid: options.signals.chainsValid,
  };

  const lockState: OmegaNexusLockState = {
    locked: Boolean(options.lockState?.locked),
    digestSha256: options.lockState?.digestSha256 ?? '',
    digestShort: options.lockState?.digestShort ?? '',
    lockedAt: options.lockState?.lockedAt ?? null,
    lockCount: Math.max(0, Math.floor(options.lockState?.lockCount ?? 0)),
    targetName: sanitizeLaunchTargetName(options.lockState?.targetName ?? targetName),
    lockedProjectCount: options.lockState?.lockedProjectCount ?? allProjects.length,
    stageId: options.lockState?.stageId ?? stage.id,
    mlEpoch: options.lockState?.mlEpoch ?? options.mlState.epoch,
  };

  return {
    nexusName: OMEGA_NEXUS_NAME,
    version: OMEGA_NEXUS_VERSION,
    generatedAt: nowIso,
    targetName,
    stage,
    nexusReadinessScore,
    mlCoreIndex,
    counts: {
      builtInProjects: BUILT_IN_PROJECTS.length,
      externalProjects: options.externalProjects.length,
      totalProjects: allProjects.length,
      verifiedProjects,
      lockedProjects,
      categoriesCovered,
      routeGroups: options.signals.routeGroups,
    },
    mlState: options.mlState,
    lockState,
    synergyLinks: buildOmegaSynergyLinks(allProjects, options.signals),
    projects: allProjects,
    lastBriefing: options.lastBriefing ?? null,
    canonicalLockPayload,
  };
}

export function buildOmegaNexusContextLine(snapshot: OmegaNexusSnapshot): string {
  const lockPart = snapshot.lockState.locked
    ? `LOCKED#${snapshot.lockState.digestShort}`
    : 'UNLOCKED';
  return `OmegaNexus: ${snapshot.stage.label} v${snapshot.version} target="${snapshot.targetName}" score=${snapshot.nexusReadinessScore}/100 ml=${snapshot.mlCoreIndex}/100 epoch=${snapshot.mlState.epoch} projects=${snapshot.counts.totalProjects} (${snapshot.counts.builtInProjects}ws+${snapshot.counts.externalProjects}ext) ${lockPart}.`;
}

export function buildOmegaNexusExportManifest(snapshot: OmegaNexusSnapshot) {
  return {
    schema: 'omega-prime-4.5-nexus-manifest/v1',
    exportedAt: new Date().toISOString(),
    nexusName: snapshot.nexusName,
    version: snapshot.version,
    targetName: snapshot.targetName,
    stage: snapshot.stage,
    readinessScore: snapshot.nexusReadinessScore,
    mlCoreIndex: snapshot.mlCoreIndex,
    lockState: snapshot.lockState,
    counts: snapshot.counts,
    mlState: snapshot.mlState,
    synergyLinks: snapshot.synergyLinks,
    projects: snapshot.projects,
    lastBriefing: snapshot.lastBriefing,
  };
}
