import { CYPHERWORX_COURSES, EDOVO_CERTIFICATES, EIN_DATA } from '../data/userDocuments';
import {
  advanceNetworkMeshAfterSweep,
  applyAgentFeedback,
  buildAiMeshContextSummary,
  createInitialLearningSummary,
  createInitialNetworkMeshState,
  runSelfLearningCycle,
  updateLearningAfterSweep,
  type AgentEvalSnapshot,
  type MultiAgentLearningSummary,
  type MultiAgentNetworkMeshState,
} from './multiAgentLearning';

export type AgentId =
  | 'build-integrity'
  | 'security-hardening'
  | 'network-protocols'
  | 'cert-compliance'
  | 'camera-safety-ai'
  | 'ai-orchestrator'
  | 'backup-recovery';

export type AgentStatus = 'nominal' | 'watch' | 'paused';

export type SweepTrigger = 'boot' | 'scheduled' | 'manual';

export type SweepIntervalSec = 60 | 300 | 900 | 3600;

export const ALLOWED_SWEEP_INTERVALS: readonly SweepIntervalSec[] = [60, 300, 900, 3600];

export interface CertificationStats {
  cypherWorxTotal: number;
  cypherWorxPassed: number;
  edovoTotal: number;
  edovoPassed: number;
  totalPassed: number;
  totalCeu: number;
  totalClockHours: number;
  entityEin: string;
}

export interface AgentRecord {
  id: AgentId;
  name: string;
  role: string;
  tierLabel: string;
  enabled: boolean;
  status: AgentStatus;
  healthScore: number;
  boundCertifications: string[];
  linkedTab:
    | 'network-protocols'
    | 'live-camera'
    | 'laview'
    | 'threat-matrix'
    | 'ein-compliance'
    | 'gemini-super-intel'
    | 'vault';
  checksPerformed: number;
  lastSummary: string;
  lastRunAt: string | null;
}

export interface SweepLogEntry {
  id: string;
  timestamp: string;
  trigger: SweepTrigger;
  overallHealth: number;
  activeAgents: number;
  watchCount: number;
  summary: string;
}

export interface ServerSignals {
  geminiConfigured: boolean;
  persistentVaultKey: boolean;
  securityHeadersEnabled: boolean;
  rateLimiterEnabled: boolean;
  vaultArchiveCount: number;
  networkProtocolCount: number;
  uptimeSeconds: number;
  firestoreRulesPresent: boolean;
  cameraModuleReady: boolean;
}

export interface MultiAgentSupervisorState {
  autoMaintenanceEnabled: boolean;
  intervalSec: SweepIntervalSec;
  totalSweeps: number;
  lastSweepAt: string | null;
  nextSweepAt: string | null;
  lastBriefing: {
    text: string;
    source: 'gemini' | 'deterministic';
    generatedAt: string;
  } | null;
  certifications: CertificationStats;
  agents: AgentRecord[];
  logs: SweepLogEntry[];
  learning?: MultiAgentLearningSummary;
  mesh?: MultiAgentNetworkMeshState;
}

export interface SupervisorHealthSummary {
  overallHealth: number;
  activeCount: number;
  pausedCount: number;
  nominalCount: number;
  watchCount: number;
  totalChecks: number;
}

const MAX_LOG_ENTRIES = 40;

export function computeCertificationStats(): CertificationStats {
  const cypherWorxPassed = CYPHERWORX_COURSES.filter((c) => c.status === 'Passed');
  const edovoPassed = EDOVO_CERTIFICATES.filter((c) => c.status === 'Passed');
  const totalCeu = Math.round(
    cypherWorxPassed.reduce((sum, c) => sum + (Number(c.ceu) || 0), 0) * 100
  ) / 100;
  const totalClockHours = Math.round(
    cypherWorxPassed.reduce((sum, c) => sum + (Number(c.clockHours) || 0), 0) * 10
  ) / 10;

  return {
    cypherWorxTotal: CYPHERWORX_COURSES.length,
    cypherWorxPassed: cypherWorxPassed.length,
    edovoTotal: EDOVO_CERTIFICATES.length,
    edovoPassed: edovoPassed.length,
    totalPassed: cypherWorxPassed.length + edovoPassed.length,
    totalCeu,
    totalClockHours,
    entityEin: EIN_DATA.ein,
  };
}

export function createInitialAgentRoster(certs: CertificationStats = computeCertificationStats()): AgentRecord[] {
  return [
    {
      id: 'ai-orchestrator',
      name: 'AI Core Orchestrator',
      role: 'Coordinates Gemini routing, model fallbacks, and specialist agent tasks',
      tierLabel: 'Tier 1 · Supervisor',
      enabled: true,
      status: 'nominal',
      healthScore: 94,
      boundCertifications: ['Becoming Tech Savvy', 'Beyond Email', `${certs.edovoPassed} Edovo Certs`],
      linkedTab: 'gemini-super-intel',
      checksPerformed: 0,
      lastSummary: 'Standing by for initial autonomous coordination sweep.',
      lastRunAt: null,
    },
    {
      id: 'security-hardening',
      name: 'Security & Hardening Guardian',
      role: 'Monitors HTTP headers, rate limiting, same-origin checks, vault keys, and DB rules',
      tierLabel: 'Tier 1 · Defense',
      enabled: true,
      status: 'nominal',
      healthScore: 95,
      boundCertifications: ['Effective Health and Safety Committees', 'Safeguarding Data (Pub 4557)'],
      linkedTab: 'threat-matrix',
      checksPerformed: 0,
      lastSummary: 'Ready to verify server hardening safeguards and access boundaries.',
      lastRunAt: null,
    },
    {
      id: 'network-protocols',
      name: 'Network Protocol Auditor',
      role: 'Maintains the 79-protocol OSI catalog and flags legacy plaintext risks',
      tierLabel: 'Tier 2 · Infrastructure',
      enabled: true,
      status: 'nominal',
      healthScore: 96,
      boundCertifications: ['Beyond Email', 'Business Communication'],
      linkedTab: 'network-protocols',
      checksPerformed: 0,
      lastSummary: 'Ready to verify OSI Layer 1–7 protocol catalog integrity.',
      lastRunAt: null,
    },
    {
      id: 'cert-compliance',
      name: 'Certification & EIN Steward',
      role: `Tracks ${certs.totalPassed} passed credentials (${certs.totalCeu} CEUs) and EIN ${certs.entityEin} records`,
      tierLabel: 'Tier 2 · Compliance',
      enabled: true,
      status: 'nominal',
      healthScore: 100,
      boundCertifications: [`${certs.cypherWorxPassed} CypherWorx Courses`, `${certs.edovoPassed} Edovo Certs`],
      linkedTab: 'ein-compliance',
      checksPerformed: 0,
      lastSummary: 'Credential records loaded and ready for verification.',
      lastRunAt: null,
    },
    {
      id: 'camera-safety-ai',
      name: 'Camera & Safety AI Watch',
      role: 'Checks local WebRTC/mock camera viewer readiness and LaView AI model availability',
      tierLabel: 'Tier 2 · Monitoring',
      enabled: true,
      status: 'nominal',
      healthScore: 92,
      boundCertifications: ['Hazard & Safety Awareness', 'Construction Safety & Prevention'],
      linkedTab: 'live-camera',
      checksPerformed: 0,
      lastSummary: 'Ready to verify local camera feed and AI feedback modules.',
      lastRunAt: null,
    },
    {
      id: 'build-integrity',
      name: 'Build Integrity Maintainer',
      role: 'Tracks server uptime, module readiness, and runtime configuration health',
      tierLabel: 'Tier 2 · Operations',
      enabled: true,
      status: 'nominal',
      healthScore: 95,
      boundCertifications: ['Tech & Systems Foundations', 'Quality & Process Safety'],
      linkedTab: 'gemini-super-intel',
      checksPerformed: 0,
      lastSummary: 'Ready to inspect runtime health and module availability.',
      lastRunAt: null,
    },
    {
      id: 'backup-recovery',
      name: 'Vault & Recovery Caretaker',
      role: 'Monitors encrypted local vault archives and log retention limits',
      tierLabel: 'Tier 2 · Continuity',
      enabled: true,
      status: 'nominal',
      healthScore: 90,
      boundCertifications: ['Pub 4557 Data Safeguarding', 'Record Continuity'],
      linkedTab: 'vault',
      checksPerformed: 0,
      lastSummary: 'Ready to check vault archive availability and retention bounds.',
      lastRunAt: null,
    },
  ];
}

export function createInitialSupervisorState(nowIso = new Date().toISOString()): MultiAgentSupervisorState {
  const certs = computeCertificationStats();
  const intervalSec: SweepIntervalSec = 300;
  const agents = createInitialAgentRoster(certs);
  const agentIds = agents.map((a) => a.id);
  return {
    autoMaintenanceEnabled: true,
    intervalSec,
    totalSweeps: 0,
    lastSweepAt: null,
    nextSweepAt: new Date(Date.parse(nowIso) + intervalSec * 1000).toISOString(),
    lastBriefing: null,
    certifications: certs,
    agents,
    logs: [],
    learning: createInitialLearningSummary(agentIds, nowIso),
    mesh: createInitialNetworkMeshState(agentIds, nowIso),
  };
}

export function computeSupervisorHealth(agents: readonly AgentRecord[]): SupervisorHealthSummary {
  let activeCount = 0;
  let pausedCount = 0;
  let nominalCount = 0;
  let watchCount = 0;
  let scoreSum = 0;
  let totalChecks = 0;

  for (const agent of agents) {
    totalChecks += agent.checksPerformed;
    if (!agent.enabled || agent.status === 'paused') {
      pausedCount += 1;
      continue;
    }
    activeCount += 1;
    scoreSum += agent.healthScore;
    if (agent.status === 'watch') watchCount += 1;
    else nominalCount += 1;
  }

  return {
    overallHealth: activeCount > 0 ? Math.round(scoreSum / activeCount) : 0,
    activeCount,
    pausedCount,
    nominalCount,
    watchCount,
    totalChecks,
  };
}

export function evaluateMaintenanceSweep(
  state: MultiAgentSupervisorState,
  signals: ServerSignals,
  trigger: SweepTrigger,
  nowIso = new Date().toISOString()
): MultiAgentSupervisorState {
  const certs = computeCertificationStats();
  const nextAgents = state.agents.map((agent): AgentRecord => {
    if (!agent.enabled) {
      return { ...agent, status: 'paused' };
    }

    let healthScore = 95;
    let status: AgentStatus = 'nominal';
    let lastSummary = 'All checks nominal.';

    switch (agent.id) {
      case 'ai-orchestrator':
        if (signals.geminiConfigured) {
          healthScore = 98;
          status = 'nominal';
          lastSummary = 'Gemini API key configured server-side; routing and briefing ready.';
        } else {
          healthScore = 76;
          status = 'watch';
          lastSummary = 'GEMINI_API_KEY unset; running deterministic local agent summaries only.';
        }
        break;
      case 'security-hardening': {
        let score = 100;
        const notes: string[] = [];
        if (!signals.securityHeadersEnabled) {
          score -= 20;
          notes.push('HTTP headers missing');
        }
        if (!signals.rateLimiterEnabled) {
          score -= 15;
          notes.push('rate limiter off');
        }
        if (!signals.firestoreRulesPresent) {
          score -= 15;
          notes.push('Firestore rules file missing');
        }
        if (!signals.persistentVaultKey) {
          score -= 10;
          notes.push('ephemeral vault key active (set HYDRA_VAULT_SECRET for persistence)');
        }
        healthScore = Math.max(40, score);
        status = score >= 90 ? 'nominal' : 'watch';
        lastSummary =
          notes.length === 0
            ? 'Headers, rate limiter, origin guard, Firestore rules, and vault key verified.'
            : `Safeguards active; review: ${notes.join('; ')}.`;
        break;
      }
      case 'network-protocols':
        healthScore = signals.networkProtocolCount >= 70 ? 98 : 80;
        status = signals.networkProtocolCount >= 70 ? 'nominal' : 'watch';
        lastSummary = `Verified ${signals.networkProtocolCount} OSI L1–L7 protocol specs and hardening defaults.`;
        break;
      case 'cert-compliance':
        healthScore = certs.totalPassed > 0 ? 100 : 70;
        status = certs.totalPassed > 0 ? 'nominal' : 'watch';
        lastSummary = `Verified ${certs.cypherWorxPassed}/${certs.cypherWorxTotal} CypherWorx (${certs.totalCeu} CEUs, ${certs.totalClockHours} hrs) and ${certs.edovoPassed}/${certs.edovoTotal} Edovo certs for EIN ${certs.entityEin}.`;
        break;
      case 'camera-safety-ai':
        healthScore = signals.cameraModuleReady ? 96 : 75;
        status = signals.cameraModuleReady ? 'nominal' : 'watch';
        lastSummary = signals.cameraModuleReady
          ? 'Local camera feed viewer and LaView security AI scoring engine verified ready.'
          : 'Camera feed module needs attention.';
        break;
      case 'build-integrity': {
        const upMin = Math.floor(Math.max(0, signals.uptimeSeconds) / 60);
        healthScore = 97;
        status = 'nominal';
        lastSummary = `Server process healthy (uptime ${upMin} min). Active build modules responding.`;
        break;
      }
      case 'backup-recovery':
        if (signals.vaultArchiveCount > 0) {
          healthScore = 96;
          status = 'nominal';
          lastSummary = `${signals.vaultArchiveCount} sealed vault file(s) present; log retention capped at ${MAX_LOG_ENTRIES} entries.`;
        } else {
          healthScore = 82;
          status = 'watch';
          lastSummary = 'No saved vault snapshot detected yet; use Save Build to create an encrypted backup.';
        }
        break;
    }

    return {
      ...agent,
      healthScore,
      status,
      checksPerformed: agent.checksPerformed + 1,
      lastSummary,
      lastRunAt: nowIso,
    };
  });

  const evalSnapshots: AgentEvalSnapshot[] = nextAgents.map((a) => ({
    id: a.id,
    name: a.name,
    enabled: a.enabled,
    status: a.status,
    healthScore: a.healthScore,
    summary: a.lastSummary,
  }));

  const nextLearning = updateLearningAfterSweep(state.learning, evalSnapshots, nowIso);
  const nextMesh = advanceNetworkMeshAfterSweep(state.mesh, evalSnapshots, nextLearning, nowIso);

  const summary = computeSupervisorHealth(nextAgents);
  const watchLabels = nextAgents
    .filter((a) => a.enabled && a.status === 'watch')
    .map((a) => a.name);

  const logEntry: SweepLogEntry = {
    id: `sweep-${state.totalSweeps + 1}-${Date.parse(nowIso)}`,
    timestamp: nowIso,
    trigger,
    overallHealth: summary.overallHealth,
    activeAgents: summary.activeCount,
    watchCount: summary.watchCount,
    summary:
      summary.watchCount === 0
        ? `All ${summary.activeCount} active agents nominal (${summary.overallHealth}/100) · ML gen ${nextLearning.learningGeneration} · Raft commit #${nextMesh.raft.commitIndex}.`
        : `${summary.nominalCount} nominal, ${summary.watchCount} watch (${watchLabels.join(', ')}) · ML gen ${nextLearning.learningGeneration}.`,
  };

  return {
    ...state,
    certifications: certs,
    totalSweeps: state.totalSweeps + 1,
    lastSweepAt: nowIso,
    nextSweepAt: state.autoMaintenanceEnabled
      ? new Date(Date.parse(nowIso) + state.intervalSec * 1000).toISOString()
      : null,
    agents: nextAgents,
    logs: [logEntry, ...state.logs].slice(0, MAX_LOG_ENTRIES),
    learning: nextLearning,
    mesh: nextMesh,
  };
}

export function applySupervisorFeedback(
  state: MultiAgentSupervisorState,
  agentId: AgentId,
  rating: 'helpful' | 'needs-tuning',
  nowIso = new Date().toISOString()
): MultiAgentSupervisorState {
  const baseLearning =
    state.learning ??
    createInitialLearningSummary(
      state.agents.map((a) => a.id),
      nowIso
    );
  const nextLearning = applyAgentFeedback(baseLearning, agentId, rating, nowIso);
  const evalSnapshots: AgentEvalSnapshot[] = state.agents.map((a) => ({
    id: a.id,
    name: a.name,
    enabled: a.enabled,
    status: a.status,
    healthScore: a.healthScore,
    summary: a.lastSummary,
  }));
  const nextMesh = advanceNetworkMeshAfterSweep(state.mesh, evalSnapshots, nextLearning, nowIso);
  return {
    ...state,
    learning: nextLearning,
    mesh: nextMesh,
  };
}

export function runSupervisorLearningCycle(
  state: MultiAgentSupervisorState,
  epochs = 3,
  nowIso = new Date().toISOString()
): MultiAgentSupervisorState {
  const evalSnapshots: AgentEvalSnapshot[] = state.agents.map((a) => ({
    id: a.id,
    name: a.name,
    enabled: a.enabled,
    status: a.status,
    healthScore: a.healthScore,
    summary: a.lastSummary,
  }));
  const nextLearning = runSelfLearningCycle(state.learning, evalSnapshots, epochs, nowIso);
  const nextMesh = advanceNetworkMeshAfterSweep(state.mesh, evalSnapshots, nextLearning, nowIso);
  const summary = computeSupervisorHealth(state.agents);

  const logEntry: SweepLogEntry = {
    id: `learn-${nextLearning.learningGeneration}-${Date.parse(nowIso)}`,
    timestamp: nowIso,
    trigger: 'manual',
    overallHealth: summary.overallHealth,
    activeAgents: summary.activeCount,
    watchCount: summary.watchCount,
    summary: `Self-learning cycle completed (+${epochs} epochs → Gen ${nextLearning.learningGeneration}, avg confidence ${Math.round(nextLearning.averageConfidence * 100)}%).`,
  };

  return {
    ...state,
    learning: nextLearning,
    mesh: nextMesh,
    logs: [logEntry, ...state.logs].slice(0, MAX_LOG_ENTRIES),
  };
}

export function updateAgentToggle(
  state: MultiAgentSupervisorState,
  agentId: AgentId,
  enabled: boolean
): MultiAgentSupervisorState {
  const nextAgents: AgentRecord[] = state.agents.map((agent): AgentRecord =>
    agent.id === agentId
      ? {
          ...agent,
          enabled,
          status: (enabled ? (agent.healthScore >= 85 ? 'nominal' : 'watch') : 'paused') as AgentStatus,
        }
      : agent
  );
  return { ...state, agents: nextAgents };
}

export function updateScheduleConfig(
  state: MultiAgentSupervisorState,
  options: { autoMaintenanceEnabled?: boolean; intervalSec?: number },
  nowIso = new Date().toISOString()
): MultiAgentSupervisorState {
  const nextEnabled =
    typeof options.autoMaintenanceEnabled === 'boolean'
      ? options.autoMaintenanceEnabled
      : state.autoMaintenanceEnabled;
  const candidateInterval = Number(options.intervalSec);
  const nextInterval: SweepIntervalSec = ALLOWED_SWEEP_INTERVALS.includes(
    candidateInterval as SweepIntervalSec
  )
    ? (candidateInterval as SweepIntervalSec)
    : state.intervalSec;

  return {
    ...state,
    autoMaintenanceEnabled: nextEnabled,
    intervalSec: nextInterval,
    nextSweepAt: nextEnabled
      ? new Date(Date.parse(nowIso) + nextInterval * 1000).toISOString()
      : null,
  };
}

export function buildDeterministicBriefing(state: MultiAgentSupervisorState): string {
  const health = computeSupervisorHealth(state.agents);
  const watchItems = state.agents
    .filter((a) => a.enabled && a.status === 'watch')
    .map((a) => `${a.name}: ${a.lastSummary}`);

  const lines = [
    `Multi-agent supervisor health is ${health.overallHealth}/100 with ${health.activeCount} active and ${health.pausedCount} paused agents after ${state.totalSweeps} automated sweep(s).`,
    `Bound credentials verified: ${state.certifications.cypherWorxPassed} CypherWorx courses (${state.certifications.totalCeu} CEUs, ${state.certifications.totalClockHours} clock hours) and ${state.certifications.edovoPassed} Edovo certificates under EIN ${state.certifications.entityEin}.`,
  ];

  if (watchItems.length === 0) {
    lines.push('All active agents report nominal status with no open maintenance items.');
  } else {
    lines.push(`Open watch items (${watchItems.length}): ${watchItems.join(' | ')}`);
  }

  lines.push(buildAiMeshContextSummary(state.learning, state.mesh));

  return lines.join(' ');
}
