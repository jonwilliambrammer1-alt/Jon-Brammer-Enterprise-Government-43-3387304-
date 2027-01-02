export type FrameworkLayerId =
  | 'presentation'
  | 'gateway'
  | 'security'
  | 'intelligence'
  | 'orchestration'
  | 'networking'
  | 'monitoring'
  | 'storage';

export type NodeZone = 'client' | 'edge' | 'server' | 'ai-mesh' | 'data';

export interface FrameworkBootStage {
  order: number;
  id: string;
  name: string;
  layer: FrameworkLayerId;
  nodeId: string;
  responsibility: string;
  critical: boolean;
}

export interface IntegrityTargetSpec {
  id: string;
  label: string;
  relativePath: string;
  layer: FrameworkLayerId;
}

export interface IntegrityCheckResult {
  id: string;
  label: string;
  relativePath: string;
  layer: FrameworkLayerId;
  exists: boolean;
  bytes: number;
  sha256Short: string;
  status: 'verified' | 'changed' | 'missing';
  readLatencyMs: number;
}

export interface BuildNetworkNode {
  id: string;
  name: string;
  shortName: string;
  layer: FrameworkLayerId;
  zone: NodeZone;
  role: string;
  protocols: string[];
  linkedTab?:
    | 'multi-agents'
    | 'network-protocols'
    | 'live-camera'
    | 'laview'
    | 'threat-matrix'
    | 'ein-compliance'
    | 'gemini-super-intel'
    | 'vault'
    | 'firmware'
    | 'burn-notice'
    | 'agency-burn-noticer'
    | 'hyper-ml-core'
    | 'framework-network'
    | 'youtube';
}

export interface BuildNetworkLink {
  id: string;
  from: string;
  to: string;
  protocol: string;
  osiLayer: string;
  encryption: string;
  authBoundary: string;
  purpose: string;
}

export interface FrameworkSnapshot {
  manifestVersion: string;
  generatedAt: string;
  integrityBaselineLocked: boolean;
  driftCount: number;
  missingCount: number;
  verifiedCount: number;
  totalFilesChecked: number;
  readinessScore: number;
  bootStages: Array<FrameworkBootStage & { status: 'ready' | 'degraded' }>;
  integrityChecks: IntegrityCheckResult[];
  nodes: BuildNetworkNode[];
  links: BuildNetworkLink[];
  summary: {
    layerCount: number;
    nodeCount: number;
    linkCount: number;
    criticalStagesReady: number;
    totalCriticalStages: number;
    nodeUptimeSec: number;
    geminiConfigured: boolean;
    persistentVaultKey: boolean;
  };
}

export const INTEGRITY_TARGETS: readonly IntegrityTargetSpec[] = [
  { id: 'pkg', label: 'Package Manifest', relativePath: 'package.json', layer: 'gateway' },
  { id: 'server', label: 'Express API Server', relativePath: 'server.ts', layer: 'gateway' },
  { id: 'hardening', label: 'HTTP & Origin Hardening', relativePath: 'src/utils/serverHardening.ts', layer: 'security' },
  { id: 'rules', label: 'Firestore Security Rules', relativePath: 'firestore.rules', layer: 'security' },
  { id: 'ma-core', label: 'Multi-Agent Supervisor Core', relativePath: 'src/utils/multiAgentCore.ts', layer: 'orchestration' },
  { id: 'ma-ml', label: 'ML & Mesh Protocol Engine', relativePath: 'src/utils/multiAgentLearning.ts', layer: 'intelligence' },
  { id: 'net-osi', label: '79-Protocol OSI Matrix', relativePath: 'src/utils/networkProtocolsCore.ts', layer: 'networking' },
  { id: 'camera', label: 'Camera Feed Engine', relativePath: 'src/utils/cameraFeedEngine.ts', layer: 'monitoring' },
  { id: 'burn-ai', label: 'Burn Notice & Agency AI Core', relativePath: 'src/utils/burnNoticeAiCore.ts', layer: 'intelligence' },
  { id: 'unified-srv', label: 'Unified Master Server Core', relativePath: 'src/utils/unifiedServerCore.ts', layer: 'orchestration' },
  { id: 'ai-rise', label: 'AI Rise & Evolution Core', relativePath: 'src/utils/aiRiseCore.ts', layer: 'intelligence' },
  { id: 'yt-vibecheck', label: 'YouTube Labs VibeCheck Core', relativePath: 'src/utils/vibeCheckCore.ts', layer: 'intelligence' },
  { id: 'platform-srv', label: 'Platform Server & OpenAPI Core', relativePath: 'src/utils/platformServerCore.ts', layer: 'gateway' },
  { id: 'omega-nexus', label: 'Omega Prime 4.5 Nexus & ML Core', relativePath: 'src/utils/omegaNexusCore.ts', layer: 'intelligence' },
  { id: 'phone-ai-hub', label: 'Mobile & AI Apps Integration Hub Core', relativePath: 'src/utils/phoneAiHubCore.ts', layer: 'networking' },
  { id: 'ai-apps-catalog', label: 'Global AI Apps Ecosystem Catalog', relativePath: 'src/utils/aiAppsCatalog.ts', layer: 'intelligence' },
  { id: 'master-trigger', label: 'Master Trigger Word Engine', relativePath: 'src/utils/masterTriggerCore.ts', layer: 'orchestration' },
  { id: 'talkie-radio', label: 'Talkie Radio & Standby Gate Core', relativePath: 'src/utils/talkieRadioCore.ts', layer: 'networking' },
  { id: 'public-safety-scanner', label: 'Public Safety Scanner & Equipment Core', relativePath: 'src/utils/publicSafetyScannerCore.ts', layer: 'networking' },
  { id: 'device-profile', label: 'Device Profile & Workspace Link Core', relativePath: 'src/utils/deviceProfileCore.ts', layer: 'networking' },
  { id: 'gov-provisioning', label: 'B2G Cellular Provisioning Server Core', relativePath: 'src/utils/govProvisioningCore.ts', layer: 'orchestration' },
  { id: 'certs', label: 'Certification & EIN Store', relativePath: 'src/data/userDocuments.ts', layer: 'storage' },
];

export const BUILD_NETWORK_NODES: readonly BuildNetworkNode[] = [
  {
    id: 'spa-pwa',
    name: 'React SPA & PWA Shell',
    shortName: 'SPA / PWA',
    layer: 'presentation',
    zone: 'client',
    role: 'Serves Vite React interface, service worker caching, and responsive dark-slate dashboards',
    protocols: ['HTTPS/TLS 1.3', 'HTTP/2', 'Service Worker'],
    linkedTab: 'firmware',
  },
  {
    id: 'api-gateway',
    name: 'Hardened Express API Gateway',
    shortName: 'API Gateway',
    layer: 'gateway',
    zone: 'edge',
    role: 'Enforces iframe-safe security headers, rate limiting, same-origin checks, and JSON sanitization',
    protocols: ['HTTP/1.1–2', 'Same-Origin Guard', 'CSP / HSTS'],
    linkedTab: 'threat-matrix',
  },
  {
    id: 'security-shield',
    name: 'Security & Hardening Layer',
    shortName: 'Hardening',
    layer: 'security',
    zone: 'server',
    role: 'Validates inputs, blocks cross-origin mutations, strips prototype keys, and tracks audit logs',
    protocols: ['HMAC / AES-256-GCM', 'Sliding-Window RL', 'Firestore Rules'],
    linkedTab: 'threat-matrix',
  },
  {
    id: 'gemini-proxy',
    name: 'Gemini AI Service Proxy',
    shortName: 'Gemini AI',
    layer: 'intelligence',
    zone: 'server',
    role: 'Keeps GEMINI_API_KEY server-side, routes Interactions API calls, and injects live mesh context',
    protocols: ['TLS 1.3', 'JSON-RPC / MCP', 'Timeout Guard'],
    linkedTab: 'gemini-super-intel',
  },
  {
    id: 'multi-agent-mesh',
    name: 'Multi-Agent ML & Raft Mesh',
    shortName: 'Agent Mesh',
    layer: 'orchestration',
    zone: 'ai-mesh',
    role: 'Coordinates 7 autonomous agents with Welford/EWMA anomaly detection, UCB1 bandit learning, and Raft',
    protocols: ['FIPA-ACL', 'Contract Net', 'A2A', 'Raft', 'SWIM Gossip', 'Vector Clocks'],
    linkedTab: 'multi-agents',
  },
  {
    id: 'osi-policy-core',
    name: '79-Protocol OSI Policy Engine',
    shortName: 'OSI Engine',
    layer: 'networking',
    zone: 'server',
    role: 'Classifies Layer 1–7 protocols, enforces hardened presets, and flags legacy plaintext risks',
    protocols: ['OSI L1–L7', 'TCP AIMD', 'mTLS 1.3', 'MQTT v5'],
    linkedTab: 'network-protocols',
  },
  {
    id: 'camera-safety',
    name: 'Local Camera & Safety AI',
    shortName: 'Camera AI',
    layer: 'monitoring',
    zone: 'client',
    role: 'Runs local WebRTC/mock camera feed viewer with bounding boxes and LaView AI security scoring',
    protocols: ['WebRTC Local', 'DTLS / SRTP'],
    linkedTab: 'live-camera',
  },
  {
    id: 'local-vault',
    name: 'Encrypted Local Vault & State',
    shortName: 'Local Vault',
    layer: 'storage',
    zone: 'data',
    role: 'Stores encrypted build snapshots (.enc.json) and supervisor ML/mesh state under .apex-vault',
    protocols: ['AES-256-GCM', 'Local FS', 'SHA-256 Digest'],
    linkedTab: 'vault',
  },
  {
    id: 'cert-store',
    name: 'Certification & EIN Data Core',
    shortName: 'Cert Store',
    layer: 'storage',
    zone: 'data',
    role: 'Binds 77 passed CypherWorx courses (6.11 CEUs), 9 Edovo certs, and EIN 43-3387304',
    protocols: ['Static Typed Module', 'Read-Only Binding'],
    linkedTab: 'ein-compliance',
  },
  {
    id: 'burn-notice-ai',
    name: 'Burn Notice & All-Agency AI',
    shortName: 'Burn AI',
    layer: 'intelligence',
    zone: 'ai-mesh',
    role: 'Unifies internal Burn Notices, 48 local agency desks, CISA/NVD advisory probes, Gemini triage, and ML risk weights',
    protocols: ['SSE Live Stream', 'SHA-256 Chain', 'HTTPS Advisory'],
    linkedTab: 'burn-notice',
  },
  {
    id: 'unified-server',
    name: 'Unified Master Server Hub',
    shortName: 'Master Server',
    layer: 'orchestration',
    zone: 'server',
    role: 'Aggregates all 18 backend subsystems, 22 route groups, live SSE stream, and allowlisted online network links inside one Express host',
    protocols: ['HTTP/2 REST', 'SSE Stream', 'SHA-256 Digest', 'HTTPS Probes'],
    linkedTab: 'multi-agents',
  },
  {
    id: 'platform-server',
    name: 'APEX-SYNAPSE Platform Server',
    shortName: 'Platform Srv',
    layer: 'gateway',
    zone: 'server',
    role: 'Turns the entire build into a unified multi-plane platform server with /.well-known discovery, OpenAPI 3.1.0 spec, runtime metrics, and self-checks',
    protocols: ['OpenAPI 3.1', 'Well-Known JSON', 'SSE Bus', 'Self-Probe'],
    linkedTab: 'framework-network',
  },
  {
    id: 'ai-rise-core',
    name: 'AI Rise & Evolution Engine',
    shortName: 'AI Rise',
    layer: 'intelligence',
    zone: 'ai-mesh',
    role: 'Synthesizes all 6 eras of AI—rules, statistical ML, AutoML, multi-agent mesh, Gen AI, and unified live orchestration—into one index',
    protocols: ['Evolution Index', 'Context Feed', 'Gemini Proxy'],
    linkedTab: 'gemini-super-intel',
  },
  {
    id: 'youtube-vibecheck',
    name: 'YouTube Labs VibeCheck AI',
    shortName: 'VibeCheck',
    layer: 'intelligence',
    zone: 'ai-mesh',
    role: 'Receives the SHA-256 locked Build-One snapshot across all 5 planes and coaches YouTube Shorts & videos before publishing',
    protocols: ['Build-One Lock', 'YouTube oEmbed', 'Gemini Proxy'],
    linkedTab: 'youtube',
  },
  {
    id: 'youtube-direct',
    name: 'Direct YouTube Link Bridge',
    shortName: 'YouTube Live',
    layer: 'networking',
    zone: 'edge',
    role: 'Links locked-in VibeCheck AI directly to public YouTube videos, Shorts, playlists, channel RSS feeds, and YouTube Studio launch URLs',
    protocols: ['YouTube oEmbed', 'YouTube RSS', 'Studio Launch'],
    linkedTab: 'youtube',
  },
  {
    id: 'omega-nexus-core',
    name: 'Omega Prime 4.5 Nexus Engine',
    shortName: 'Omega 4.5',
    layer: 'intelligence',
    zone: 'ai-mesh',
    role: 'Unifies built-in workspace projects and user-imported external projects under an adaptive ML Core Engine and SHA-256 Nexus seal',
    protocols: ['Adaptive ML Core', 'SHA-256 Nexus Lock', 'GitHub API Allowlist'],
    linkedTab: 'framework-network',
  },
];

export const BUILD_NETWORK_LINKS: readonly BuildNetworkLink[] = [
  {
    id: 'l-spa-gw',
    from: 'spa-pwa',
    to: 'api-gateway',
    protocol: 'HTTPS / JSON REST',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3',
    authBoundary: 'Same-Origin Header',
    purpose: 'Sends UI commands, sweeps, training triggers, and briefings to the Express backend',
  },
  {
    id: 'l-gw-sec',
    from: 'api-gateway',
    to: 'security-shield',
    protocol: 'Middleware Pipeline',
    osiLayer: 'L7 / L6',
    encryption: 'In-Process',
    authBoundary: 'Origin + Rate Limit',
    purpose: 'Sanitizes payloads, applies iframe-safe headers, and blocks malformed or abusive traffic',
  },
  {
    id: 'l-gw-ai',
    from: 'api-gateway',
    to: 'gemini-proxy',
    protocol: 'HTTP/2 Proxy',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3',
    authBoundary: 'Server Env Key Only',
    purpose: 'Dispatches ML advisor, reasoning, and executive briefing prompts without exposing API keys',
  },
  {
    id: 'l-gw-mesh',
    from: 'api-gateway',
    to: 'multi-agent-mesh',
    protocol: 'MCP / JSON-RPC',
    osiLayer: 'L7 Application',
    encryption: 'In-Process',
    authBoundary: 'Validated Schema',
    purpose: 'Exposes status, sweep, learning cycle, feedback, and protocol inspection endpoints',
  },
  {
    id: 'l-mesh-ai',
    from: 'multi-agent-mesh',
    to: 'gemini-proxy',
    protocol: 'A2A Context Feed',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3',
    authBoundary: 'Read-Only Summary',
    purpose: 'Injects live ML generation, bandit strategies, Raft term, and AIMD cwnd into Gemini prompts',
  },
  {
    id: 'l-mesh-osi',
    from: 'multi-agent-mesh',
    to: 'osi-policy-core',
    protocol: 'FIPA-ACL / Contract Net',
    osiLayer: 'L7 / L5',
    encryption: 'Signed Envelope',
    authBoundary: 'Policy Read-Only',
    purpose: 'Aligns multi-agent mesh coverage against the 79-protocol OSI catalog and hardened presets',
  },
  {
    id: 'l-mesh-sec',
    from: 'multi-agent-mesh',
    to: 'security-shield',
    protocol: 'SWIM Gossip / OTel',
    osiLayer: 'L7 / L4',
    encryption: 'AEAD Model',
    authBoundary: 'Health Probe Only',
    purpose: 'Audits headers, rate limiter, vault key persistence, and Firestore rules presence',
  },
  {
    id: 'l-mesh-vault',
    from: 'multi-agent-mesh',
    to: 'local-vault',
    protocol: 'AES-256-GCM File I/O',
    osiLayer: 'L6 / Storage',
    encryption: 'AES-256-GCM',
    authBoundary: 'Path Containment',
    purpose: 'Persists multi-agent ML state, sweep history, and Raft commit index locally',
  },
  {
    id: 'l-mesh-certs',
    from: 'multi-agent-mesh',
    to: 'cert-store',
    protocol: 'Typed Import',
    osiLayer: 'L7 Data Binding',
    encryption: 'Integrity Hashed',
    authBoundary: 'Read-Only',
    purpose: 'Verifies live CypherWorx, Edovo, and EIN compliance counts on every sweep',
  },
  {
    id: 'l-spa-cam',
    from: 'spa-pwa',
    to: 'camera-safety',
    protocol: 'WebRTC Local / Mock',
    osiLayer: 'L7 / L4',
    encryption: 'DTLS / SRTP',
    authBoundary: 'Browser Permission',
    purpose: 'Streams local camera or mock feeds with client-side AI bounding boxes and scoring',
  },
  {
    id: 'l-mesh-cam',
    from: 'multi-agent-mesh',
    to: 'camera-safety',
    protocol: 'MQTT v5 Health Topic',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3 Model',
    authBoundary: 'Module Readiness',
    purpose: 'Monitors presence and readiness of the local camera safety AI modules',
  },
  {
    id: 'l-gw-vault',
    from: 'api-gateway',
    to: 'local-vault',
    protocol: 'Vault Write / Verify',
    osiLayer: 'L6 / Storage',
    encryption: 'AES-256-GCM',
    authBoundary: 'Same-Origin + Key',
    purpose: 'Creates and validates encrypted build backup archives inside .apex-vault',
  },
  {
    id: 'l-osi-sec',
    from: 'osi-policy-core',
    to: 'security-shield',
    protocol: 'TCP AIMD / mTLS Policy',
    osiLayer: 'L4 Transport',
    encryption: 'mTLS 1.3 Model',
    authBoundary: 'Hardened Preset',
    purpose: 'Feeds legacy/plaintext protocol risk flags back into the build security posture',
  },
  {
    id: 'l-gw-burnai',
    from: 'api-gateway',
    to: 'burn-notice-ai',
    protocol: 'SSE + REST Triage',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3',
    authBoundary: 'Validated Schema',
    purpose: 'Serves unified Burn Notice & All-Agency AI status, triage, and draft recommendations',
  },
  {
    id: 'l-burnai-mesh',
    from: 'burn-notice-ai',
    to: 'multi-agent-mesh',
    protocol: 'Risk Feature Vector',
    osiLayer: 'L7 Orchestration',
    encryption: 'In-Process',
    authBoundary: 'Bounded Metrics',
    purpose: 'Feeds live burn-notice risk, blocked receipts, and chain validity into ML epoch calibration',
  },
  {
    id: 'l-burnai-gemini',
    from: 'burn-notice-ai',
    to: 'gemini-proxy',
    protocol: 'Grounded AI Prompt',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3',
    authBoundary: 'Server Env Key Only',
    purpose: 'Routes defensive burn-notice triage and drafting requests through server-side Gemini AI',
  },
  {
    id: 'l-burnai-vault',
    from: 'burn-notice-ai',
    to: 'local-vault',
    protocol: 'SHA-256 Chain Read',
    osiLayer: 'L6 / Storage',
    encryption: 'Local FS',
    authBoundary: 'Path Containment',
    purpose: 'Audits both hash-chained burn-notice ledgers persisted under .apex-vault',
  },
  {
    id: 'l-gw-unified',
    from: 'api-gateway',
    to: 'unified-server',
    protocol: 'Unified REST + SSE',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3',
    authBoundary: 'Same-Origin + Rate Limit',
    purpose: 'Routes /api/health, /api/unified-server/*, and one-click sync-all orchestration',
  },
  {
    id: 'l-unified-mesh',
    from: 'unified-server',
    to: 'multi-agent-mesh',
    protocol: 'Sync & Epoch Trigger',
    osiLayer: 'L7 Orchestration',
    encryption: 'In-Process',
    authBoundary: 'Validated Schema',
    purpose: 'Drives live maintenance sweeps and ML calibration cycles during unified sync',
  },
  {
    id: 'l-unified-burnai',
    from: 'unified-server',
    to: 'burn-notice-ai',
    protocol: 'Chain & Risk Read',
    osiLayer: 'L7 Intelligence',
    encryption: 'In-Process',
    authBoundary: 'Read-Only Metrics',
    purpose: 'Aggregates internal and 48-desk burn-notice health alongside advisory probe status',
  },
  {
    id: 'l-unified-osi',
    from: 'unified-server',
    to: 'osi-policy-core',
    protocol: 'Protocol Catalog Sync',
    osiLayer: 'L4–L7',
    encryption: 'In-Process',
    authBoundary: 'Policy Read-Only',
    purpose: 'Reports live 79-protocol OSI hardening metrics in the master server manifest',
  },
  {
    id: 'l-unified-vault',
    from: 'unified-server',
    to: 'local-vault',
    protocol: 'Integrity & Snapshot Read',
    osiLayer: 'L6 / Storage',
    encryption: 'AES-256-GCM',
    authBoundary: 'Path Containment',
    purpose: 'Reads vault archive count, key hygiene state, and SHA-256 baseline status',
  },
  {
    id: 'l-unified-airise',
    from: 'unified-server',
    to: 'ai-rise-core',
    protocol: 'Live Signals Bus',
    osiLayer: 'L7 Intelligence',
    encryption: 'In-Process',
    authBoundary: 'Read-Only Metrics',
    purpose: 'Feeds real-time service, ML, protocol, and online link telemetry into the 6-era AI Rise index',
  },
  {
    id: 'l-airise-mesh',
    from: 'ai-rise-core',
    to: 'multi-agent-mesh',
    protocol: 'Evolution Trigger',
    osiLayer: 'L7 Orchestration',
    encryption: 'In-Process',
    authBoundary: 'Validated Schema',
    purpose: 'Links AI Rise advancement actions to live multi-agent sweeps and ML training cycles',
  },
  {
    id: 'l-airise-gemini',
    from: 'ai-rise-core',
    to: 'gemini-proxy',
    protocol: 'Executive Briefing Prompt',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3',
    authBoundary: 'Server Env Key Only',
    purpose: 'Generates grounded AI Rise executive briefings using live build telemetry',
  },
  {
    id: 'l-unified-vibecheck',
    from: 'unified-server',
    to: 'youtube-vibecheck',
    protocol: 'REST / Creator Coaching Bus',
    osiLayer: 'L7 Intelligence',
    encryption: 'In-Process',
    authBoundary: 'Allowlisted YouTube URLs',
    purpose: 'Registers VibeCheck session metrics and oEmbed readiness inside the unified master server',
  },
  {
    id: 'l-vibecheck-gemini',
    from: 'youtube-vibecheck',
    to: 'gemini-proxy',
    protocol: 'Structured Coach Prompt',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3',
    authBoundary: 'Server Env Key Only',
    purpose: 'Enhances pre-publish Shorts/video coaching notes via server-side Gemini with deterministic fallback',
  },
  {
    id: 'l-vibecheck-airise',
    from: 'youtube-vibecheck',
    to: 'ai-rise-core',
    protocol: 'Gen-AI Signal Feed',
    osiLayer: 'L7 Intelligence',
    encryption: 'In-Process',
    authBoundary: 'Read-Only Metrics',
    purpose: 'Connects creator AI experimentation into the unified 6-era AI evolution context',
  },
  {
    id: 'l-gw-platform',
    from: 'api-gateway',
    to: 'platform-server',
    protocol: 'REST / Discovery + OpenAPI',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3',
    authBoundary: 'Public Metadata / Same-Origin Mutate',
    purpose: 'Serves /.well-known/apex-platform.json, /api/platform/openapi.json, status, self-probe, and activation',
  },
  {
    id: 'l-platform-unified',
    from: 'platform-server',
    to: 'unified-server',
    protocol: '5-Plane Orchestrator',
    osiLayer: 'L7 Orchestration',
    encryption: 'In-Process',
    authBoundary: 'Validated Target Binding',
    purpose: 'Groups all 18 backend subsystems into 5 platform service planes and triggers full launch synchronization',
  },
  {
    id: 'l-platform-vault',
    from: 'platform-server',
    to: 'local-vault',
    protocol: 'Atomic JSON State',
    osiLayer: 'L6 / Storage',
    encryption: 'Local FS',
    authBoundary: 'Path Containment',
    purpose: 'Persists platform activation state and target owner safely under .apex-vault',
  },
  {
    id: 'l-platform-vibecheck',
    from: 'platform-server',
    to: 'youtube-vibecheck',
    protocol: 'SHA-256 Lock-In Bus',
    osiLayer: 'L7 Orchestration',
    encryption: 'In-Process',
    authBoundary: 'Cryptographic Digest',
    purpose: 'Seals the entire 5-plane Build-One platform state into YouTube VibeCheck AI and persists it atomically',
  },
  {
    id: 'l-vibecheck-youtube-direct',
    from: 'youtube-vibecheck',
    to: 'youtube-direct',
    protocol: 'Direct oEmbed / RSS / Studio',
    osiLayer: 'L7 Application',
    encryption: 'TLS 1.3',
    authBoundary: 'Strict YouTube Host Allowlist',
    purpose: 'Connects locked-in VibeCheck AI directly to public YouTube video, Short, channel RSS, and Studio URLs',
  },
  {
    id: 'l-platform-omega',
    from: 'platform-server',
    to: 'omega-nexus-core',
    protocol: 'Nexus Core Sync Bus',
    osiLayer: 'L7 Orchestration',
    encryption: 'In-Process',
    authBoundary: 'Same-Origin & Vault Containment',
    purpose: 'Feeds platform telemetry, subsystems, and target binding into Omega Prime 4.5 Nexus',
  },
  {
    id: 'l-omega-ml',
    from: 'omega-nexus-core',
    to: 'multi-agent-mesh',
    protocol: 'Online Weight Calibration',
    osiLayer: 'L7 Intelligence',
    encryption: 'In-Process',
    authBoundary: 'Bounded Simplex Weights',
    purpose: 'Runs adaptive ML Core gradient cycles across unified project coverage and mesh signals',
  },
  {
    id: 'l-omega-vibecheck',
    from: 'omega-nexus-core',
    to: 'youtube-vibecheck',
    protocol: 'Digest Propagation',
    osiLayer: 'L7 Orchestration',
    encryption: 'In-Process',
    authBoundary: 'SHA-256 Seal',
    purpose: 'Propagates unified Nexus context and seal digest into VibeCheck AI and YouTube direct link',
  },
];

export const FRAMEWORK_BOOT_STAGES: readonly FrameworkBootStage[] = [
  {
    order: 1,
    id: 'boot-certs',
    name: 'Credential & Data Core Load',
    layer: 'storage',
    nodeId: 'cert-store',
    responsibility: 'Loads typed CypherWorx, Edovo, and EIN 43-3387304 records',
    critical: true,
  },
  {
    order: 2,
    id: 'boot-security',
    name: 'Security & Hardening Init',
    layer: 'security',
    nodeId: 'security-shield',
    responsibility: 'Binds headers, rate limiter, origin guard, and JSON key sanitizer',
    critical: true,
  },
  {
    order: 3,
    id: 'boot-osi',
    name: 'OSI Protocol Catalog Mount',
    layer: 'networking',
    nodeId: 'osi-policy-core',
    responsibility: 'Indexes 79 OSI L1–L7 protocols and hardened policy defaults',
    critical: true,
  },
  {
    order: 4,
    id: 'boot-vault',
    name: 'Local Vault & Key Hygiene',
    layer: 'storage',
    nodeId: 'local-vault',
    responsibility: 'Resolves encryption key source and prepares .apex-vault directory',
    critical: true,
  },
  {
    order: 5,
    id: 'boot-mesh',
    name: 'Multi-Agent ML & Raft Boot',
    layer: 'orchestration',
    nodeId: 'multi-agent-mesh',
    responsibility: 'Runs boot sweep, initializes UCB1 bandit/EWMA baselines, elects Raft leader',
    critical: true,
  },
  {
    order: 6,
    id: 'boot-ai',
    name: 'Gemini AI Service Proxy',
    layer: 'intelligence',
    nodeId: 'gemini-proxy',
    responsibility: 'Checks GEMINI_API_KEY availability and binds live mesh context summary',
    critical: false,
  },
  {
    order: 7,
    id: 'boot-gateway',
    name: 'Express API & Vite Shell',
    layer: 'gateway',
    nodeId: 'api-gateway',
    responsibility: 'Starts HTTP listener on port 3000 with SPA shell and PWA manifest routes',
    critical: true,
  },
  {
    order: 8,
    id: 'boot-camera',
    name: 'Local Camera Safety AI',
    layer: 'monitoring',
    nodeId: 'camera-safety',
    responsibility: 'Readies browser-side WebRTC/mock feeds and LaView AI model interface',
    critical: false,
  },
  {
    order: 9,
    id: 'boot-burn-ai',
    name: 'Burn Notice & All-Agency AI',
    layer: 'intelligence',
    nodeId: 'burn-notice-ai',
    responsibility: 'Binds both SHA-256 burn-notice ledgers, advisory probes, Gemini triage, and ML risk signals',
    critical: true,
  },
  {
    order: 10,
    id: 'boot-unified-server',
    name: 'Unified Master Server Hub',
    layer: 'orchestration',
    nodeId: 'unified-server',
    responsibility: 'Aggregates all 18 subsystems, 22 route groups, live SSE stream, and allowlisted online network probes',
    critical: true,
  },
  {
    order: 11,
    id: 'boot-ai-rise',
    name: 'AI Rise & Evolution Integration',
    layer: 'intelligence',
    nodeId: 'ai-rise-core',
    responsibility: 'Correlates all 6 eras of AI with live rules, ML, agent mesh, Gemini proxy, and unified online connectivity',
    critical: true,
  },
  {
    order: 12,
    id: 'boot-youtube-vibecheck',
    name: 'YouTube Labs VibeCheck AI Coach',
    layer: 'intelligence',
    nodeId: 'youtube-vibecheck',
    responsibility: 'Mounts pre-publish Shorts/video coaching engine with allowlisted YouTube oEmbed lookup and server-side Gemini fallback',
    critical: true,
  },
  {
    order: 13,
    id: 'boot-platform-server',
    name: 'Platform Server & Discovery API',
    layer: 'gateway',
    nodeId: 'platform-server',
    responsibility: 'Exposes 5-plane platform registry, /.well-known discovery, OpenAPI 3.1.0 spec, runtime metrics, and self-checks',
    critical: true,
  },
  {
    order: 14,
    id: 'boot-youtube-direct',
    name: 'Direct YouTube Link Bridge',
    layer: 'networking',
    nodeId: 'youtube-direct',
    responsibility: 'Links locked-in Build-One VibeCheck state directly to public YouTube videos, Shorts, channel RSS feeds, and Studio launch URLs',
    critical: true,
  },
];

export function getLinksForNode(
  nodeId: string,
  links: readonly BuildNetworkLink[] = BUILD_NETWORK_LINKS
): { inbound: BuildNetworkLink[]; outbound: BuildNetworkLink[] } {
  return {
    inbound: links.filter((l) => l.to === nodeId),
    outbound: links.filter((l) => l.from === nodeId),
  };
}

export function evaluateFrameworkReadiness(options: {
  integrityChecks: IntegrityCheckResult[];
  geminiConfigured: boolean;
  persistentVaultKey: boolean;
  nodeUptimeSec: number;
  baselineLocked?: boolean;
  nowIso?: string;
}): FrameworkSnapshot {
  const {
    integrityChecks,
    geminiConfigured,
    persistentVaultKey,
    nodeUptimeSec,
    baselineLocked = true,
    nowIso = new Date().toISOString(),
  } = options;

  const missingCount = integrityChecks.filter((c) => c.status === 'missing').length;
  const driftCount = integrityChecks.filter((c) => c.status === 'changed').length;
  const verifiedCount = integrityChecks.filter((c) => c.status === 'verified').length;

  const checksByLayer = new Map<FrameworkLayerId, IntegrityCheckResult[]>();
  for (const check of integrityChecks) {
    const arr = checksByLayer.get(check.layer) ?? [];
    arr.push(check);
    checksByLayer.set(check.layer, arr);
  }

  const bootStages = FRAMEWORK_BOOT_STAGES.map((stage) => {
    const layerChecks = checksByLayer.get(stage.layer) ?? [];
    const hasMissing = layerChecks.some((c) => c.status === 'missing');
    const aiDegraded = stage.id === 'boot-ai' && !geminiConfigured;
    const status: 'ready' | 'degraded' = hasMissing || aiDegraded ? 'degraded' : 'ready';
    return { ...stage, status };
  });

  const criticalStages = bootStages.filter((s) => s.critical);
  const criticalStagesReady = criticalStages.filter((s) => s.status === 'ready').length;

  let score = 100;
  score -= missingCount * 15;
  score -= driftCount * 6;
  if (!geminiConfigured) score -= 5;
  if (!persistentVaultKey) score -= 5;
  const readinessScore = Math.max(0, Math.min(100, score));

  const distinctLayers = new Set(BUILD_NETWORK_NODES.map((n) => n.layer));

  return {
    manifestVersion: '1.0.0',
    generatedAt: nowIso,
    integrityBaselineLocked: baselineLocked,
    driftCount,
    missingCount,
    verifiedCount,
    totalFilesChecked: integrityChecks.length,
    readinessScore,
    bootStages,
    integrityChecks,
    nodes: [...BUILD_NETWORK_NODES],
    links: [...BUILD_NETWORK_LINKS],
    summary: {
      layerCount: distinctLayers.size,
      nodeCount: BUILD_NETWORK_NODES.length,
      linkCount: BUILD_NETWORK_LINKS.length,
      criticalStagesReady,
      totalCriticalStages: criticalStages.length,
      nodeUptimeSec: Math.max(0, Math.floor(nodeUptimeSec)),
      geminiConfigured,
      persistentVaultKey,
    },
  };
}
