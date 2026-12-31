import {
  NETWORK_PROTOCOLS,
  computeProtocolSummary,
  createPolicyForPreset,
} from './networkProtocolsCore';

export type LearningStrategy = 'deep-audit' | 'balanced-sweep' | 'fast-heartbeat';

export const LEARNING_STRATEGIES: readonly LearningStrategy[] = [
  'deep-audit',
  'balanced-sweep',
  'fast-heartbeat',
];

export type TrendDirection = 'improving' | 'stable' | 'degrading';

export type MeshProtocolId =
  | 'fipa-acl'
  | 'contract-net'
  | 'mcp-jsonrpc'
  | 'a2a-task'
  | 'grpc-http2'
  | 'mqtt-v5'
  | 'swim-gossip'
  | 'raft-consensus'
  | 'vector-clocks'
  | 'mtls-13'
  | 'tcp-aimd'
  | 'snmpv3-otel';

export type FipaPerformative =
  | 'CFP'
  | 'PROPOSE'
  | 'ACCEPT-PROPOSAL'
  | 'INFORM'
  | 'QUERY-REF'
  | 'SUBSCRIBE';

export interface MultiAgentNetworkProtocolSpec {
  id: MeshProtocolId;
  name: string;
  osiLayer: string;
  transport: string;
  security: 'mTLS 1.3' | 'TLS 1.3' | 'AEAD' | 'Signed Envelope';
  role: string;
  status: 'active' | 'enforced';
}

export const MULTI_AGENT_NETWORK_PROTOCOLS: readonly MultiAgentNetworkProtocolSpec[] = [
  {
    id: 'fipa-acl',
    name: 'FIPA-ACL',
    osiLayer: 'L7 Application',
    transport: 'In-Process / TLS 1.3',
    security: 'Signed Envelope',
    role: 'Standardizes agent speech-acts (CFP, PROPOSE, ACCEPT-PROPOSAL, INFORM, QUERY-REF)',
    status: 'active',
  },
  {
    id: 'contract-net',
    name: 'Contract Net (CNP)',
    osiLayer: 'L7 Application',
    transport: 'FIPA-ACL Envelope',
    security: 'Signed Envelope',
    role: 'Distributes maintenance tasks via supervisor Call-For-Proposals and utility-ranked bids',
    status: 'active',
  },
  {
    id: 'a2a-task',
    name: 'A2A Task Protocol',
    osiLayer: 'L7 Application',
    transport: 'HTTPS / JSON-RPC',
    security: 'TLS 1.3',
    role: 'Structures cross-agent delegation contracts, task states, and artifact handoffs',
    status: 'active',
  },
  {
    id: 'mcp-jsonrpc',
    name: 'MCP (JSON-RPC 2.0)',
    osiLayer: 'L7 Application',
    transport: 'stdio / Streamable HTTP',
    security: 'TLS 1.3',
    role: 'Connects agents and Gemini AI models to typed, read-only local tool schemas',
    status: 'active',
  },
  {
    id: 'grpc-http2',
    name: 'gRPC / HTTP/2',
    osiLayer: 'L7 / L4 Transport',
    transport: 'TCP Multiplexed',
    security: 'mTLS 1.3',
    role: 'Models typed unary and streaming RPC envelopes between supervisor and specialists',
    status: 'enforced',
  },
  {
    id: 'mqtt-v5',
    name: 'MQTT v5 Pub/Sub',
    osiLayer: 'L7 Application',
    transport: 'TCP / TLS',
    security: 'TLS 1.3',
    role: 'Publishes QoS-1 agent telemetry topics (mesh/agents/+/health, mesh/ml/updates)',
    status: 'active',
  },
  {
    id: 'swim-gossip',
    name: 'SWIM Gossip Protocol',
    osiLayer: 'L7 / L4 Discovery',
    transport: 'UDP/TCP Model',
    security: 'AEAD',
    role: 'Decentralized membership & failure detection (alive / suspect / paused states)',
    status: 'active',
  },
  {
    id: 'raft-consensus',
    name: 'Raft Consensus',
    osiLayer: 'L5 Session / L7',
    transport: 'RPC Log Replication',
    security: 'mTLS 1.3',
    role: 'Maintains leader election (term), quorum voting, and ordered sweep commit index',
    status: 'active',
  },
  {
    id: 'vector-clocks',
    name: 'Vector Clocks (Lamport)',
    osiLayer: 'L5 Session',
    transport: 'Header Metadata',
    security: 'Signed Envelope',
    role: 'Establishes causal event ordering across all agents without relying on wall-clock drift',
    status: 'active',
  },
  {
    id: 'mtls-13',
    name: 'mTLS 1.3 (X.509)',
    osiLayer: 'L6 Presentation / L4',
    transport: 'TLS 1.3 / AEAD',
    security: 'mTLS 1.3',
    role: 'Enforces mutual authentication posture and encrypted-first policy alignment across layers',
    status: 'enforced',
  },
  {
    id: 'tcp-aimd',
    name: 'TCP AIMD Backpressure',
    osiLayer: 'L4 Transport',
    transport: 'Congestion Window',
    security: 'AEAD',
    role: 'Adapts agent sweep concurrency via Additive-Increase / Multiplicative-Decrease (cwnd)',
    status: 'active',
  },
  {
    id: 'snmpv3-otel',
    name: 'SNMPv3 / OpenTelemetry',
    osiLayer: 'L7 Observability',
    transport: 'Structured Traces',
    security: 'TLS 1.3',
    role: 'Tracks per-agent latency-free health baselines, z-scores, and audit counters',
    status: 'active',
  },
];

export interface StrategyStats {
  pulls: number;
  meanReward: number;
}

export interface AgentLearningState {
  agentId: string;
  sampleCount: number;
  meanScore: number;
  m2: number; // Welford sum of squared deviations
  ewmaScore: number;
  stdDev: number;
  lastZScore: number;
  anomalyFlag: boolean;
  trend: TrendDirection;
  confidence: number; // 0..1 calibrated by sampleCount and stability
  attentionWeight: number; // normalized across active agents, sum = 1
  selectedStrategy: LearningStrategy;
  strategies: Record<LearningStrategy, StrategyStats>;
  qValue: number; // adaptive utility estimate 0..1
  positiveFeedback: number;
  negativeFeedback: number;
  lastReward: number;
  lastUpdatedAt: string | null;
}

export interface MeshMessageEnvelope {
  id: string;
  timestamp: string;
  protocol: MeshProtocolId;
  performative: FipaPerformative;
  from: string;
  to: string;
  osiLayer: string;
  lamportTick: number;
  topic: string;
  payload: string;
  bidUtility?: number;
}

export interface RaftConsensusState {
  term: number;
  leaderId: string;
  commitIndex: number;
  quorumSize: number;
  quorumMet: boolean;
  lastElectionAt: string;
}

export interface AimdCongestionState {
  cwnd: number;
  ssthresh: number;
  mode: 'slow-start' | 'congestion-avoidance' | 'recovery';
  packetLossEvents: number;
}

export interface OsiCatalogAlignment {
  totalCatalogProtocols: number;
  encryptedCount: number;
  authenticatedCount: number;
  plaintextCount: number;
  legacyCount: number;
  hardenedCoveragePct: number;
}

export interface MultiAgentLearningSummary {
  learningGeneration: number;
  averageConfidence: number;
  anomaliesDetected: number;
  totalFeedbackEvents: number;
  recommendedIntervalSec: 60 | 300 | 900 | 3600;
  lastTrainedAt: string | null;
  topAttentionAgentId: string;
  agents: Record<string, AgentLearningState>;
}

export interface MultiAgentNetworkMeshState {
  raft: RaftConsensusState;
  vectorClock: Record<string, number>;
  lamportClock: number;
  gossipMembership: Record<string, 'alive' | 'suspect' | 'paused'>;
  aimd: AimdCongestionState;
  protocolCount: number;
  osiAlignment: OsiCatalogAlignment;
  totalMessages: number;
  messages: MeshMessageEnvelope[];
}

export interface AgentEvalSnapshot {
  id: string;
  name: string;
  enabled: boolean;
  status: 'nominal' | 'watch' | 'paused';
  healthScore: number;
  summary: string;
}

const MAX_MESH_MESSAGES = 50;
const EWMA_ALPHA = 0.35;
const UCB_EXPLORATION = 0.45;
const Q_LEARNING_ALPHA = 0.25;
const Q_DISCOUNT = 0.85;
const ANOMALY_Z_THRESHOLD = 1.8;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round(value: number, digits = 3): number {
  const factor = Math.pow(10, digits);
  return Math.round(value * factor) / factor;
}

export function computeOsiCatalogAlignment(): OsiCatalogAlignment {
  const policy = createPolicyForPreset('hardened');
  const summary = computeProtocolSummary(NETWORK_PROTOCOLS, policy);
  const total = summary.total || 1;
  const covered = NETWORK_PROTOCOLS.filter(
    (p) =>
      p.securityStatus === 'encrypted' ||
      p.securityStatus === 'authenticated' ||
      policy[p.id] === 'block'
  ).length;
  return {
    totalCatalogProtocols: summary.total,
    encryptedCount: summary.encryptedCount,
    authenticatedCount: summary.authenticatedCount,
    plaintextCount: summary.plaintextCount,
    legacyCount: summary.legacyCount,
    hardenedCoveragePct: Math.round((covered / total) * 100),
  };
}

export function createInitialAgentLearningState(
  agentId: string,
  initialScore = 95,
  agentCount = 7
): AgentLearningState {
  return {
    agentId,
    sampleCount: 0,
    meanScore: initialScore,
    m2: 0,
    ewmaScore: initialScore,
    stdDev: 0,
    lastZScore: 0,
    anomalyFlag: false,
    trend: 'stable',
    confidence: 0.25,
    attentionWeight: round(1 / Math.max(1, agentCount), 3),
    selectedStrategy: 'balanced-sweep',
    strategies: {
      'deep-audit': { pulls: 0, meanReward: 0.5 },
      'balanced-sweep': { pulls: 0, meanReward: 0.55 },
      'fast-heartbeat': { pulls: 0, meanReward: 0.45 },
    },
    qValue: 0.5,
    positiveFeedback: 0,
    negativeFeedback: 0,
    lastReward: 0,
    lastUpdatedAt: null,
  };
}

export function createInitialLearningSummary(
  agentIds: readonly string[],
  nowIso = new Date().toISOString()
): MultiAgentLearningSummary {
  const agents: Record<string, AgentLearningState> = {};
  for (const id of agentIds) {
    agents[id] = createInitialAgentLearningState(id, 95, agentIds.length);
  }
  return {
    learningGeneration: 0,
    averageConfidence: 0.25,
    anomaliesDetected: 0,
    totalFeedbackEvents: 0,
    recommendedIntervalSec: 300,
    lastTrainedAt: nowIso,
    topAttentionAgentId: agentIds[0] ?? 'ai-orchestrator',
    agents,
  };
}

export function createInitialNetworkMeshState(
  agentIds: readonly string[],
  nowIso = new Date().toISOString()
): MultiAgentNetworkMeshState {
  const vectorClock: Record<string, number> = {};
  const gossipMembership: Record<string, 'alive' | 'suspect' | 'paused'> = {};
  for (const id of agentIds) {
    vectorClock[id] = 0;
    gossipMembership[id] = 'alive';
  }
  const quorumSize = Math.floor(agentIds.length / 2) + 1;

  return {
    raft: {
      term: 1,
      leaderId: agentIds.includes('ai-orchestrator') ? 'ai-orchestrator' : agentIds[0] ?? 'leader',
      commitIndex: 0,
      quorumSize,
      quorumMet: agentIds.length >= quorumSize,
      lastElectionAt: nowIso,
    },
    vectorClock,
    lamportClock: 0,
    gossipMembership,
    aimd: {
      cwnd: 2,
      ssthresh: 8,
      mode: 'slow-start',
      packetLossEvents: 0,
    },
    protocolCount: MULTI_AGENT_NETWORK_PROTOCOLS.length,
    osiAlignment: computeOsiCatalogAlignment(),
    totalMessages: 0,
    messages: [],
  };
}

/**
 * Upper Confidence Bound (UCB1) bandit strategy selector.
 * Prioritizes unexplored strategies first, then balances reward vs uncertainty.
 */
export function selectStrategyUcb1(
  state: AgentLearningState,
  anomalyOrWatch: boolean
): LearningStrategy {
  if (anomalyOrWatch) {
    return 'deep-audit';
  }
  const totalPulls = LEARNING_STRATEGIES.reduce(
    (sum, s) => sum + state.strategies[s].pulls,
    0
  );
  // Ensure each arm is sampled at least once
  for (const strategy of LEARNING_STRATEGIES) {
    if (state.strategies[strategy].pulls === 0) {
      return strategy;
    }
  }
  let best: LearningStrategy = 'balanced-sweep';
  let bestUcb = -Infinity;
  for (const strategy of LEARNING_STRATEGIES) {
    const stats = state.strategies[strategy];
    const exploration = UCB_EXPLORATION * Math.sqrt(Math.log(Math.max(1, totalPulls)) / stats.pulls);
    const score = stats.meanReward + exploration;
    if (score > bestUcb) {
      bestUcb = score;
      best = strategy;
    }
  }
  return best;
}

function normalizeAttentionWeights(agentsMap: Record<string, AgentLearningState>): string {
  const entries = Object.values(agentsMap);
  if (entries.length === 0) return 'ai-orchestrator';

  const rawWeights = entries.map((a) => {
    const deficit = Math.max(0, 100 - a.ewmaScore) / 100;
    const anomalyBoost = a.anomalyFlag ? 0.45 : 0;
    const feedbackTension = a.negativeFeedback > a.positiveFeedback ? 0.2 : 0;
    const baseline = 0.15;
    return Math.max(0.05, baseline + deficit * 1.4 + anomalyBoost + feedbackTension + (1 - a.qValue) * 0.25);
  });

  const sum = rawWeights.reduce((acc, w) => acc + w, 0) || 1;
  let topId = entries[0].agentId;
  let topWeight = -1;

  entries.forEach((agent, idx) => {
    const normalized = round(rawWeights[idx] / sum, 3);
    agent.attentionWeight = normalized;
    if (normalized > topWeight) {
      topWeight = normalized;
      topId = agent.agentId;
    }
  });

  return topId;
}

function recommendInterval(
  anomaliesDetected: number,
  watchCount: number,
  averageConfidence: number
): 60 | 300 | 900 | 3600 {
  if (anomaliesDetected > 0 || watchCount >= 2) return 60;
  if (watchCount === 1) return 300;
  if (averageConfidence >= 0.78) return 900;
  return 300;
}

/**
 * Updates online ML baselines (Welford + EWMA + Z-score), UCB1 bandit rewards,
 * Q-value estimates, and normalized attention weights after a maintenance sweep.
 */
export function updateLearningAfterSweep(
  prev: MultiAgentLearningSummary | undefined,
  agents: readonly AgentEvalSnapshot[],
  nowIso = new Date().toISOString()
): MultiAgentLearningSummary {
  const base =
    prev && prev.agents && Object.keys(prev.agents).length > 0
      ? prev
      : createInitialLearningSummary(
          agents.map((a) => a.id),
          nowIso
        );

  const nextAgents: Record<string, AgentLearningState> = {};
  let watchCount = 0;

  for (const agent of agents) {
    const current =
      base.agents[agent.id] ?? createInitialAgentLearningState(agent.id, agent.healthScore, agents.length);

    if (!agent.enabled || agent.status === 'paused') {
      nextAgents[agent.id] = { ...current };
      continue;
    }
    if (agent.status === 'watch') watchCount += 1;

    const score = clamp(agent.healthScore, 0, 100);
    const n = current.sampleCount + 1;
    const prevMean = current.sampleCount === 0 ? score : current.meanScore;
    const delta = score - prevMean;
    const nextMean = prevMean + delta / n;
    const delta2 = score - nextMean;
    const nextM2 = current.sampleCount === 0 ? 0 : current.m2 + delta * delta2;
    const variance = n > 1 ? nextM2 / (n - 1) : 0;
    const nextStdDev = Math.sqrt(Math.max(0, variance));

    // Z-score against prior baseline to detect sudden health drops
    const priorStd = Math.max(2.5, current.stdDev);
    const zScore = current.sampleCount >= 2 ? (score - prevMean) / priorStd : 0;
    const anomalyFlag =
      current.sampleCount >= 2 && (zScore <= -ANOMALY_Z_THRESHOLD || score < 72);

    const prevEwma = current.sampleCount === 0 ? score : current.ewmaScore;
    const nextEwma = round(EWMA_ALPHA * score + (1 - EWMA_ALPHA) * prevEwma, 2);

    const trend: TrendDirection =
      nextEwma - prevEwma > 0.6
        ? 'improving'
        : nextEwma - prevEwma < -0.6
        ? 'degrading'
        : 'stable';

    // Reward in [0, 1]: high nominal stability + bonus for no anomaly
    const strategy = selectStrategyUcb1(current, anomalyFlag || agent.status === 'watch');
    const strategyBonus = strategy === 'deep-audit' && agent.status === 'watch' ? 0.08 : 0;
    const reward = clamp(score / 100 - (anomalyFlag ? 0.25 : 0) + strategyBonus, 0, 1);

    const prevStrat = current.strategies[strategy];
    const nextPulls = prevStrat.pulls + 1;
    const nextStratMean = round(
      prevStrat.meanReward + (reward - prevStrat.meanReward) / nextPulls,
      4
    );

    const nextStrategies: Record<LearningStrategy, StrategyStats> = {
      ...current.strategies,
      [strategy]: { pulls: nextPulls, meanReward: nextStratMean },
    };

    // TD / Q-learning style update
    const maxFutureQ = Math.max(
      nextStrategies['deep-audit'].meanReward,
      nextStrategies['balanced-sweep'].meanReward,
      nextStrategies['fast-heartbeat'].meanReward
    );
    const nextQ = round(
      clamp(
        current.qValue + Q_LEARNING_ALPHA * (reward + Q_DISCOUNT * maxFutureQ - current.qValue - 0.5),
        0.05,
        1
      ),
      3
    );

    const sampleFactor = 1 - Math.exp(-n / 6);
    const stabilityFactor = clamp(1 - nextStdDev / 40, 0.35, 1);
    const confidence = round(clamp(0.2 + sampleFactor * 0.6 * stabilityFactor + (nextQ * 0.2), 0.2, 0.99), 2);

    nextAgents[agent.id] = {
      ...current,
      sampleCount: n,
      meanScore: round(nextMean, 2),
      m2: round(nextM2, 3),
      ewmaScore: nextEwma,
      stdDev: round(nextStdDev, 2),
      lastZScore: round(zScore, 2),
      anomalyFlag,
      trend,
      confidence,
      selectedStrategy: strategy,
      strategies: nextStrategies,
      qValue: nextQ,
      lastReward: round(reward, 3),
      lastUpdatedAt: nowIso,
    };
  }

  const topAttentionAgentId = normalizeAttentionWeights(nextAgents);
  const activeRecords = Object.values(nextAgents);
  const anomaliesDetected = activeRecords.filter((a) => a.anomalyFlag).length;
  const averageConfidence =
    activeRecords.length > 0
      ? round(
          activeRecords.reduce((sum, a) => sum + a.confidence, 0) / activeRecords.length,
          2
        )
      : 0.25;

  return {
    learningGeneration: base.learningGeneration + 1,
    averageConfidence,
    anomaliesDetected,
    totalFeedbackEvents: base.totalFeedbackEvents,
    recommendedIntervalSec: recommendInterval(anomaliesDetected, watchCount, averageConfidence),
    lastTrainedAt: nowIso,
    topAttentionAgentId,
    agents: nextAgents,
  };
}

/**
 * Applies explicit owner feedback (+1 helpful, -1 needs tuning) directly to
 * an agent's bandit reward, Q-value, and supervisor attention weight.
 */
export function applyAgentFeedback(
  prev: MultiAgentLearningSummary,
  agentId: string,
  rating: 'helpful' | 'needs-tuning',
  nowIso = new Date().toISOString()
): MultiAgentLearningSummary {
  const current = prev.agents[agentId];
  if (!current) return prev;

  const reward = rating === 'helpful' ? 1.0 : 0.15;
  const strategy = current.selectedStrategy;
  const prevStrat = current.strategies[strategy];
  const nextPulls = prevStrat.pulls + 1;
  const nextStratMean = round(
    prevStrat.meanReward + (reward - prevStrat.meanReward) / nextPulls,
    4
  );

  const nextAgent: AgentLearningState = {
    ...current,
    strategies: {
      ...current.strategies,
      [strategy]: { pulls: nextPulls, meanReward: nextStratMean },
    },
    positiveFeedback: current.positiveFeedback + (rating === 'helpful' ? 1 : 0),
    negativeFeedback: current.negativeFeedback + (rating === 'needs-tuning' ? 1 : 0),
    qValue: round(clamp(current.qValue + (rating === 'helpful' ? 0.08 : -0.1), 0.05, 1), 3),
    lastReward: reward,
    lastUpdatedAt: nowIso,
  };

  const nextAgents = {
    ...prev.agents,
    [agentId]: nextAgent,
  };

  const topAttentionAgentId = normalizeAttentionWeights(nextAgents);
  const activeRecords = Object.values(nextAgents);
  const averageConfidence =
    activeRecords.length > 0
      ? round(activeRecords.reduce((sum, a) => sum + a.confidence, 0) / activeRecords.length, 2)
      : 0.25;

  return {
    ...prev,
    learningGeneration: prev.learningGeneration + 1,
    totalFeedbackEvents: prev.totalFeedbackEvents + 1,
    averageConfidence,
    topAttentionAgentId,
    lastTrainedAt: nowIso,
    agents: nextAgents,
  };
}

/**
 * Runs a multi-epoch online self-learning calibration cycle across all agents
 * using the current live snapshot, updating bandit rewards, Q-values, and attention.
 */
export function runSelfLearningCycle(
  prev: MultiAgentLearningSummary | undefined,
  agents: readonly AgentEvalSnapshot[],
  epochs = 3,
  nowIso = new Date().toISOString()
): MultiAgentLearningSummary {
  const safeEpochs = clamp(Math.floor(epochs), 1, 5);
  let next = prev;
  for (let i = 0; i < safeEpochs; i += 1) {
    next = updateLearningAfterSweep(next, agents, nowIso);
  }
  return next ?? createInitialLearningSummary(agents.map((a) => a.id), nowIso);
}

/**
 * Advances the computer-network multi-agent mesh state for a sweep:
 * - Raft leader heartbeat / commitIndex / quorum verification
 * - Lamport & Vector Clock causal tick advancement
 * - SWIM Gossip membership states
 * - TCP AIMD congestion window control (cwnd / ssthresh)
 * - Contract Net Protocol (CFP -> PROPOSE -> ACCEPT-PROPOSAL -> INFORM) + FIPA-ACL envelopes
 */
export function advanceNetworkMeshAfterSweep(
  prev: MultiAgentNetworkMeshState | undefined,
  agents: readonly AgentEvalSnapshot[],
  learning: MultiAgentLearningSummary,
  nowIso = new Date().toISOString()
): MultiAgentNetworkMeshState {
  const base =
    prev && prev.raft && prev.vectorClock
      ? prev
      : createInitialNetworkMeshState(
          agents.map((a) => a.id),
          nowIso
        );

  const activeAgents = agents.filter((a) => a.enabled && a.status !== 'paused');
  const watchOrAnomalyAgents = activeAgents.filter(
    (a) => a.status === 'watch' || learning.agents[a.id]?.anomalyFlag
  );

  // Raft consensus progression
  const quorumSize = Math.floor(agents.length / 2) + 1;
  const quorumMet = activeAgents.length >= quorumSize;
  const leaderCandidate = activeAgents.find((a) => a.id === 'ai-orchestrator') ?? activeAgents[0];
  const leaderId = leaderCandidate?.id ?? base.raft.leaderId;
  const termChanged = leaderId !== base.raft.leaderId;

  const nextRaft: RaftConsensusState = {
    term: base.raft.term + (termChanged || !quorumMet ? 1 : 0),
    leaderId,
    commitIndex: base.raft.commitIndex + 1,
    quorumSize,
    quorumMet,
    lastElectionAt: termChanged ? nowIso : base.raft.lastElectionAt,
  };

  // Vector Clock & SWIM Gossip membership
  const nextVectorClock: Record<string, number> = { ...base.vectorClock };
  const nextGossip: Record<string, 'alive' | 'suspect' | 'paused'> = {};
  let nextLamport = base.lamportClock;

  for (const agent of agents) {
    if (!agent.enabled || agent.status === 'paused') {
      nextGossip[agent.id] = 'paused';
      continue;
    }
    nextLamport += 1;
    nextVectorClock[agent.id] = (nextVectorClock[agent.id] ?? 0) + 1;
    const anomaly = learning.agents[agent.id]?.anomalyFlag ?? false;
    nextGossip[agent.id] = agent.status === 'watch' || anomaly ? 'suspect' : 'alive';
  }

  // TCP AIMD flow/congestion control
  let { cwnd, ssthresh, packetLossEvents } = base.aimd;
  let mode: AimdCongestionState['mode'] = base.aimd.mode;
  if (watchOrAnomalyAgents.length > 0 || !quorumMet) {
    ssthresh = Math.max(2, Math.floor(cwnd / 2));
    cwnd = Math.max(1, ssthresh);
    packetLossEvents += 1;
    mode = 'recovery';
  } else if (cwnd < ssthresh) {
    cwnd = Math.min(ssthresh, cwnd * 2);
    mode = 'slow-start';
  } else {
    cwnd = Math.min(16, round(cwnd + 1 / Math.max(1, cwnd), 2));
    mode = 'congestion-avoidance';
  }

  // Emit structured FIPA-ACL / Contract Net / Gossip / Raft envelopes
  const emitted: MeshMessageEnvelope[] = [];
  const seqPrefix = `${base.totalMessages + 1}-${Date.parse(nowIso)}`;

  // 1. Broadcast Call-For-Proposals (CNP) from leader
  emitted.push({
    id: `msg-cfp-${seqPrefix}`,
    timestamp: nowIso,
    protocol: 'contract-net',
    performative: 'CFP',
    from: leaderId,
    to: 'broadcast:all-agents',
    osiLayer: 'L7 Application',
    lamportTick: ++nextLamport,
    topic: 'mesh/cnp/sweep',
    payload: `Sweep commit #${nextRaft.commitIndex} CFP · Raft term ${nextRaft.term} · cwnd ${cwnd}`,
  });

  // 2. Highest-attention active specialist submits PROPOSE bid
  const specialistCandidates = activeAgents
    .filter((a) => a.id !== leaderId)
    .sort((a, b) => (learning.agents[b.id]?.attentionWeight ?? 0) - (learning.agents[a.id]?.attentionWeight ?? 0));

  const topSpecialist = specialistCandidates[0];
  if (topSpecialist) {
    const ml = learning.agents[topSpecialist.id];
    const utility = round((topSpecialist.healthScore / 100) * 0.6 + (ml?.qValue ?? 0.5) * 0.4, 2);
    emitted.push({
      id: `msg-prop-${seqPrefix}`,
      timestamp: nowIso,
      protocol: 'fipa-acl',
      performative: 'PROPOSE',
      from: topSpecialist.id,
      to: leaderId,
      osiLayer: 'L7 Application',
      lamportTick: ++nextLamport,
      topic: `mesh/agents/${topSpecialist.id}/bid`,
      payload: `Strategy=${ml?.selectedStrategy ?? 'balanced-sweep'} · attn=${Math.round((ml?.attentionWeight ?? 0.14) * 100)}%`,
      bidUtility: utility,
    });
    emitted.push({
      id: `msg-acc-${seqPrefix}`,
      timestamp: nowIso,
      protocol: 'a2a-task',
      performative: 'ACCEPT-PROPOSAL',
      from: leaderId,
      to: topSpecialist.id,
      osiLayer: 'L7 Application',
      lamportTick: ++nextLamport,
      topic: `mesh/a2a/${topSpecialist.id}/assign`,
      payload: `Assigned priority audit (utility ${utility}, status ${topSpecialist.status}).`,
      bidUtility: utility,
    });
  }

  // 3. MQTT/SWIM gossip telemetry summary
  emitted.push({
    id: `msg-gossip-${seqPrefix}`,
    timestamp: nowIso,
    protocol: 'swim-gossip',
    performative: 'INFORM',
    from: leaderId,
    to: 'mesh/gossip/ring',
    osiLayer: 'L7 / L4 Discovery',
    lamportTick: ++nextLamport,
    topic: 'mesh/agents/gossip/digest',
    payload: `${activeAgents.length - watchOrAnomalyAgents.length} alive · ${watchOrAnomalyAgents.length} suspect · quorum=${quorumMet ? 'met' : 'degraded'}`,
  });

  // Keep newest first, capped at MAX_MESH_MESSAGES
  const nextMessages = [...emitted.reverse(), ...base.messages].slice(0, MAX_MESH_MESSAGES);

  return {
    raft: nextRaft,
    vectorClock: nextVectorClock,
    lamportClock: nextLamport,
    gossipMembership: nextGossip,
    aimd: {
      cwnd,
      ssthresh,
      mode,
      packetLossEvents,
    },
    protocolCount: MULTI_AGENT_NETWORK_PROTOCOLS.length,
    osiAlignment: computeOsiCatalogAlignment(),
    totalMessages: base.totalMessages + emitted.length,
    messages: nextMessages,
  };
}

/**
 * Compact factual context injected into server-side Gemini AI endpoints
 * so the AI core actively reasons over live learned agent state and mesh protocols.
 */
export function buildAiMeshContextSummary(
  learning: MultiAgentLearningSummary | undefined,
  mesh: MultiAgentNetworkMeshState | undefined
): string {
  if (!learning || !mesh) {
    return 'Multi-agent ML and networking mesh initializing.';
  }
  const topAgent = learning.agents[learning.topAttentionAgentId];
  return [
    `ML Generation: ${learning.learningGeneration} (avg confidence ${Math.round(learning.averageConfidence * 100)}%, anomalies: ${learning.anomaliesDetected}, feedback events: ${learning.totalFeedbackEvents}, recommended sweep interval: ${learning.recommendedIntervalSec}s).`,
    `Top-attention agent: ${learning.topAttentionAgentId} (strategy: ${topAgent?.selectedStrategy ?? 'balanced-sweep'}, attention: ${Math.round((topAgent?.attentionWeight ?? 0) * 100)}%, Q-value: ${topAgent?.qValue ?? 0.5}).`,
    `Networking mesh: ${mesh.protocolCount} active multi-agent protocols (FIPA-ACL, CNP, A2A, MCP, gRPC, MQTT v5, SWIM Gossip, Raft, Vector Clocks, mTLS 1.3, TCP AIMD, SNMPv3/OTel).`,
    `Raft consensus: term ${mesh.raft.term}, leader=${mesh.raft.leaderId}, commitIndex=${mesh.raft.commitIndex}, quorum=${mesh.raft.quorumMet ? 'met' : 'degraded'} (${mesh.raft.quorumSize} needed).`,
    `Causal & flow control: Lamport tick ${mesh.lamportClock}, TCP AIMD cwnd=${mesh.aimd.cwnd} (${mesh.aimd.mode}), OSI hardened coverage ${mesh.osiAlignment.hardenedCoveragePct}% of ${mesh.osiAlignment.totalCatalogProtocols} catalog protocols.`,
  ].join(' ');
}
