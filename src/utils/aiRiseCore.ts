import type { BuildNetworkNode } from './frameworkNetworkCore';

export type AiEraStatus = 'active' | 'ready' | 'evolving';

export type AiEraId =
  | 'symbolic-rules'
  | 'statistical-ml'
  | 'classical-automl'
  | 'multi-agent-systems'
  | 'foundation-gen-ai'
  | 'unified-ai-control';

export interface AiRiseLiveSignals {
  osiProtocolCount: number;
  osiHardenedPct: number;
  threatPostureScore: number;
  threatChainValid: boolean;
  mlGeneration: number;
  mlConfidencePct: number;
  agentCount: number;
  raftQuorumMet: boolean;
  burnRiskScore: number;
  burnChainsValid: boolean;
  geminiConfigured: boolean;
  pypiSklearnOnline: boolean;
  unifiedScore: number;
  servicesOnline: number;
  servicesTotal: number;
  onlineLinksCount: number;
  totalLinksCount: number;
  integrityVerified: number;
  integrityTotal: number;
  metaReadinessScore: number;
}

export interface AiRiseEra {
  id: AiEraId;
  order: number;
  period: string;
  title: string;
  shortTitle: string;
  breakthrough: string;
  workspaceIntegration: string;
  liveMetric: string;
  score: number; // 0..100
  status: AiEraStatus;
  linkedTab?: NonNullable<BuildNetworkNode['linkedTab']>;
  capabilities: string[];
}

export interface AiRiseBriefing {
  generatedAt: string;
  source: 'gemini' | 'deterministic';
  question: string | null;
  narrative: string;
  evolutionIndex: number;
  currentStageTitle: string;
  evolvedNow: boolean;
  mlGeneration: number;
}

export interface AiRiseHistoryEntry {
  at: string;
  evolutionIndex: number;
  mlGeneration: number;
  servicesOnline: number;
  onlineLinksCount: number;
  note: string;
}

export interface AiRiseSnapshot {
  generatedAt: string;
  evolutionIndex: number; // 0..100 weighted composite
  activeErasCount: number;
  totalErasCount: number;
  dominantEraId: AiEraId;
  dominantEraTitle: string;
  momentumLabel: 'accelerating' | 'steady' | 'calibrating';
  eras: AiRiseEra[];
  signals: AiRiseLiveSignals;
  lastBriefing: AiRiseBriefing | null;
  history: AiRiseHistoryEntry[];
  recommendations: string[];
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function toStatus(score: number): AiEraStatus {
  if (score >= 85) return 'active';
  if (score >= 60) return 'ready';
  return 'evolving';
}

export function evaluateAiRiseSnapshot(options: {
  signals: AiRiseLiveSignals;
  lastBriefing?: AiRiseBriefing | null;
  history?: AiRiseHistoryEntry[];
  nowIso?: string;
}): AiRiseSnapshot {
  const s = options.signals;
  const nowIso = options.nowIso ?? new Date().toISOString();

  // Era 1: Symbolic Rules & Deterministic Logic (1950s–1980s)
  const rulesScore = clampPct(
    (s.osiProtocolCount >= 70 ? 40 : 20) +
      Math.min(25, s.osiHardenedPct * 0.35) +
      (s.threatChainValid ? 20 : 0) +
      (s.burnChainsValid ? 15 : 0)
  );

  // Era 2: Statistical Learning & Adaptive Signal Modeling (1990s–2000s)
  const statMlScore = clampPct(
    Math.min(35, s.mlGeneration * 3.5) +
      s.mlConfidencePct * 0.45 +
      (s.pypiSklearnOnline ? 20 : 5)
  );

  // Era 3: Classical Supervised & AutoML Pipelines (2010s)
  const autoMlScore = clampPct(
    s.metaReadinessScore * 0.55 +
      (s.pypiSklearnOnline ? 25 : 10) +
      Math.min(20, s.mlConfidencePct * 0.2)
  );

  // Era 4: Autonomous Multi-Agent & Consensus Systems (2020s)
  const multiAgentScore = clampPct(
    (s.agentCount >= 7 ? 35 : Math.min(35, s.agentCount * 5)) +
      (s.raftQuorumMet ? 30 : 10) +
      Math.min(35, s.mlConfidencePct * 0.35)
  );

  // Era 5: Foundation Models & Generative AI (2022–Present)
  const genAiScore = clampPct(
    (s.geminiConfigured ? 55 : 20) +
      (s.onlineLinksCount >= 2 ? 25 : 10) +
      Math.min(20, s.unifiedScore * 0.2)
  );

  // Era 6: Unified Live AI Control Plane (Current Build Integration)
  const serviceRatio = s.servicesTotal > 0 ? s.servicesOnline / s.servicesTotal : 0;
  const linkRatio = s.totalLinksCount > 0 ? s.onlineLinksCount / s.totalLinksCount : 0;
  const integrityRatio = s.integrityTotal > 0 ? s.integrityVerified / s.integrityTotal : 0;
  const unifiedAiScore = clampPct(
    serviceRatio * 35 +
      linkRatio * 25 +
      integrityRatio * 25 +
      (s.threatPostureScore / 100) * 15
  );

  const eras: AiRiseEra[] = [
    {
      id: 'symbolic-rules',
      order: 1,
      period: '1950s–1980s',
      title: 'Symbolic Rules & Logic',
      shortTitle: 'Symbolic',
      breakthrough: 'Deterministic rule engines, explicit constraints, and verifiable audit chains.',
      workspaceIntegration: 'OSI 79-protocol policy catalog, Threat Matrix rules, and SHA-256 burn-notice audit chains.',
      liveMetric: `${s.osiProtocolCount} rules · chains ${s.threatChainValid && s.burnChainsValid ? 'valid' : 'check'}`,
      score: rulesScore,
      status: toStatus(rulesScore),
      linkedTab: 'network-protocols',
      capabilities: ['79-Protocol OSI Matrix', 'Same-Origin & Rate Rules', 'SHA-256 Chain Verification'],
    },
    {
      id: 'statistical-ml',
      order: 2,
      period: '1990s–2000s',
      title: 'Statistical & Adaptive ML',
      shortTitle: 'Stat ML',
      breakthrough: 'Online variance tracking, bandit exploration, and feedback-driven adaptation.',
      workspaceIntegration: 'Welford/EWMA anomaly baselines, UCB1 bandit tuning, and AIMD rate adaptation inside the supervisor.',
      liveMetric: `Gen ${s.mlGeneration} · ${clampPct(s.mlConfidencePct)}% conf`,
      score: statMlScore,
      status: toStatus(statMlScore),
      linkedTab: 'multi-agents',
      capabilities: ['Welford / EWMA Baselines', 'UCB1 Bandit Selection', 'AIMD Feedback Loop'],
    },
    {
      id: 'classical-automl',
      order: 3,
      period: '2010s',
      title: 'Deep & AutoML Pipelines',
      shortTitle: 'AutoML',
      breakthrough: 'Tabular model tournaments, feature importance, and reproducible evaluation.',
      workspaceIntegration: 'Hyper-ML Core, Aladdin ML, ML Studio, and live PyPI scikit-learn ecosystem verification.',
      liveMetric: `Meta ${clampPct(s.metaReadinessScore)}/100 · PyPI ${s.pypiSklearnOnline ? 'online' : 'standby'}`,
      score: autoMlScore,
      status: toStatus(autoMlScore),
      linkedTab: 'hyper-ml-core',
      capabilities: ['Model Tournament Engine', 'Meta Core Build One', 'PyPI Ecosystem Probe'],
    },
    {
      id: 'multi-agent-systems',
      order: 4,
      period: '2020–2024',
      title: 'Multi-Agent Systems',
      shortTitle: 'Agents',
      breakthrough: 'Autonomous specialist agents coordinating via structured protocols and consensus.',
      workspaceIntegration: '7-agent autonomous caretaker mesh with FIPA-ACL, Contract Net, Raft quorum, and SWIM gossip.',
      liveMetric: `${s.agentCount} agents · Raft ${s.raftQuorumMet ? 'quorum' : 'degraded'}`,
      score: multiAgentScore,
      status: toStatus(multiAgentScore),
      linkedTab: 'multi-agents',
      capabilities: ['7 Autonomous Caretakers', 'FIPA-ACL & Contract Net', 'Raft Consensus & Gossip'],
    },
    {
      id: 'foundation-gen-ai',
      order: 5,
      period: '2022–Present',
      title: 'Foundation & Generative AI',
      shortTitle: 'Gen AI',
      breakthrough: 'Large reasoning models grounding live telemetry into structured decisions and drafts.',
      workspaceIntegration: 'Server-side Gemini Interactions API proxy, Burn Notice AI triage, and Gemini Super-Intel reasoning.',
      liveMetric: s.geminiConfigured ? 'Gemini live · server key' : 'Fallback mode (key unset)',
      score: genAiScore,
      status: toStatus(genAiScore),
      linkedTab: 'gemini-super-intel',
      capabilities: ['Server-Side Gemini Proxy', 'Burn Notice AI Triage', 'Structured JSON Drafting'],
    },
    {
      id: 'unified-ai-control',
      order: 6,
      period: 'Live Build',
      title: 'Unified AI Control Plane',
      shortTitle: 'Unified AI',
      breakthrough: 'Full-stack orchestration tying rules, ML, agents, Gen AI, and live web probes into one server.',
      workspaceIntegration: 'Single Express host linking all backend subsystems, online advisory feeds, and real-time SSE telemetry.',
      liveMetric: `${s.servicesOnline}/${s.servicesTotal} svcs · ${s.onlineLinksCount}/${s.totalLinksCount} links`,
      score: unifiedAiScore,
      status: toStatus(unifiedAiScore),
      linkedTab: 'framework-network',
      capabilities: ['Single Express Master Host', 'CISA KEV & NIST NVD Links', 'Live SSE Telemetry Bus'],
    },
  ];

  // Weighted composite favoring modern multi-agent, Gen AI, and unified integration
  const evolutionIndex = clampPct(
    rulesScore * 0.1 +
      statMlScore * 0.14 +
      autoMlScore * 0.14 +
      multiAgentScore * 0.2 +
      genAiScore * 0.2 +
      unifiedAiScore * 0.22
  );

  const activeErasCount = eras.filter((e) => e.status === 'active').length;
  const highestEra = eras.reduce((best, cur) => (cur.score >= best.score ? cur : best), eras[0]);

  const momentumLabel: AiRiseSnapshot['momentumLabel'] =
    evolutionIndex >= 88 && s.onlineLinksCount >= 2 && s.raftQuorumMet
      ? 'accelerating'
      : evolutionIndex >= 70
      ? 'steady'
      : 'calibrating';

  const recommendations: string[] = [];
  if (!s.geminiConfigured) {
    recommendations.push('Configure GEMINI_API_KEY on the server to unlock live Foundation Model synthesis beyond deterministic fallbacks.');
  }
  if (!s.pypiSklearnOnline || s.onlineLinksCount < 2) {
    recommendations.push('Run "Advance AI Integration" to probe live online networks (PyPI, CISA KEV, NIST NVD, GitHub, Gemini, Firestore).');
  }
  if (s.burnRiskScore >= 30) {
    recommendations.push(`Review active burn notices (${s.burnRiskScore}/100 risk) in Burn Notice & All-Agency hubs to lower operational risk.`);
  }
  if (s.integrityVerified < s.integrityTotal) {
    recommendations.push(`Lock the updated SHA-256 baseline (${s.integrityVerified}/${s.integrityTotal} verified) in Framework & Network.`);
  }
  if (recommendations.length === 0) {
    recommendations.push('All 6 AI evolution eras are active and unified; run scheduled sweeps to keep ML confidence and advisory telemetry fresh.');
  }

  return {
    generatedAt: nowIso,
    evolutionIndex,
    activeErasCount,
    totalErasCount: eras.length,
    dominantEraId: highestEra.id,
    dominantEraTitle: highestEra.title,
    momentumLabel,
    eras,
    signals: { ...s },
    lastBriefing: options.lastBriefing ?? null,
    history: [...(options.history ?? [])].slice(-12),
    recommendations: recommendations.slice(0, 4),
  };
}

export function buildAiRiseContextLine(snapshot: AiRiseSnapshot): string {
  return `AIRise: index=${snapshot.evolutionIndex}/100 momentum=${snapshot.momentumLabel} activeEras=${snapshot.activeErasCount}/${snapshot.totalErasCount} dominant="${snapshot.dominantEraTitle}".`;
}

export function buildAiRiseFallbackBriefing(
  snapshot: AiRiseSnapshot,
  question: string | null
): string {
  const s = snapshot.signals;
  const focus = question ? ` Focusing on "${question}":` : '';
  return `AI Rise integration is ${snapshot.momentumLabel.toUpperCase()} with an Evolution Index of ${snapshot.evolutionIndex}/100 across ${snapshot.activeErasCount}/${snapshot.totalErasCount} active AI eras (strongest: ${snapshot.dominantEraTitle}).${focus} Live build signals report ML Gen ${s.mlGeneration} (${clampPct(s.mlConfidencePct)}% confidence), ${s.agentCount} autonomous agents (Raft ${s.raftQuorumMet ? 'quorum met' : 'degraded'}), ${s.servicesOnline}/${s.servicesTotal} backend services online, ${s.onlineLinksCount}/${s.totalLinksCount} online links ready, and ${s.integrityVerified}/${s.integrityTotal} SHA-256 core files verified. Next priority: ${snapshot.recommendations[0]}`;
}

export function buildAiRisePrompt(
  snapshot: AiRiseSnapshot,
  question: string | null
): string {
  const eraLines = snapshot.eras
    .map((e) => `- ${e.order}. ${e.title} (${e.period}): ${e.score}/100 [${e.status}] — ${e.liveMetric}`)
    .join('\n');
  return [
    'Write a crisp, factual 3–4 sentence executive summary describing how the rise of artificial intelligence is integrated inside this single-server build, grounded strictly in these real metrics. Do not invent external clearances, private network access, or unverified capabilities.',
    `AI Evolution Index: ${snapshot.evolutionIndex}/100 (${snapshot.momentumLabel})`,
    `Active eras: ${snapshot.activeErasCount}/${snapshot.totalErasCount}`,
    'Era breakdown:',
    eraLines,
    question ? `User question: ${question}` : 'Provide a clear synthesis and top actionable next step.',
  ].join('\n');
}
