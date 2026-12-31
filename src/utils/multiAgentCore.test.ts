import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCertificationStats,
  computeSupervisorHealth,
  createInitialSupervisorState,
  evaluateMaintenanceSweep,
  updateAgentToggle,
  updateScheduleConfig,
  type ServerSignals,
} from './multiAgentCore';

const NOMINAL_SIGNALS: ServerSignals = {
  geminiConfigured: true,
  persistentVaultKey: true,
  securityHeadersEnabled: true,
  rateLimiterEnabled: true,
  vaultArchiveCount: 2,
  networkProtocolCount: 79,
  uptimeSeconds: 360,
  firestoreRulesPresent: true,
  cameraModuleReady: true,
};

test('initial supervisor roster binds real certification statistics', () => {
  const certs = computeCertificationStats();
  assert.ok(certs.cypherWorxPassed > 0);
  assert.ok(certs.edovoPassed > 0);
  assert.equal(certs.totalPassed, certs.cypherWorxPassed + certs.edovoPassed);

  const state = createInitialSupervisorState('2026-12-31T09:00:00.000Z');
  assert.equal(state.agents.length, 7);
  assert.equal(state.certifications.totalPassed, certs.totalPassed);
  assert.equal(state.autoMaintenanceEnabled, true);
});

test('maintenance sweep reports nominal health with healthy signals and watch with missing items', () => {
  const base = createInitialSupervisorState('2026-12-31T09:00:00.000Z');
  const afterNominal = evaluateMaintenanceSweep(base, NOMINAL_SIGNALS, 'manual', '2026-12-31T09:01:00.000Z');
  const nominalSummary = computeSupervisorHealth(afterNominal.agents);

  assert.equal(afterNominal.totalSweeps, 1);
  assert.equal(afterNominal.logs.length, 1);
  assert.equal(nominalSummary.watchCount, 0);
  assert.ok(nominalSummary.overallHealth >= 95);

  const degradedSignals: ServerSignals = {
    ...NOMINAL_SIGNALS,
    geminiConfigured: false,
    persistentVaultKey: false,
    vaultArchiveCount: 0,
  };
  const afterDegraded = evaluateMaintenanceSweep(afterNominal, degradedSignals, 'scheduled', '2026-12-31T09:06:00.000Z');
  const degradedSummary = computeSupervisorHealth(afterDegraded.agents);

  assert.equal(afterDegraded.totalSweeps, 2);
  assert.ok(degradedSummary.watchCount >= 2);
});

test('toggling agents and schedule updates nextSweepAt and paused count accurately', () => {
  const state = createInitialSupervisorState('2026-12-31T09:00:00.000Z');
  const paused = updateAgentToggle(state, 'camera-safety-ai', false);
  const summary = computeSupervisorHealth(paused.agents);
  assert.equal(summary.pausedCount, 1);
  assert.equal(summary.activeCount, 6);

  const manualOnly = updateScheduleConfig(
    paused,
    { autoMaintenanceEnabled: false, intervalSec: 900 },
    '2026-12-31T09:05:00.000Z'
  );
  assert.equal(manualOnly.autoMaintenanceEnabled, false);
  assert.equal(manualOnly.intervalSec, 900);
  assert.equal(manualOnly.nextSweepAt, null);
});

test('online ML self-learning updates baselines, detects anomalies, adapts bandit strategies, and responds to feedback', async () => {
  const {
    applySupervisorFeedback,
    runSupervisorLearningCycle,
  } = await import('./multiAgentCore');

  let state = createInitialSupervisorState('2026-12-31T09:00:00.000Z');
  // Run 4 nominal sweeps to establish baseline
  for (let i = 1; i <= 4; i += 1) {
    state = evaluateMaintenanceSweep(state, NOMINAL_SIGNALS, 'scheduled', `2026-12-31T09:0${i}:00.000Z`);
  }
  assert.ok(state.learning);
  assert.equal(state.learning.learningGeneration, 4);
  const baseWeight = state.learning.agents['security-hardening'].attentionWeight;

  // Trigger degraded drop on security hardening + gemini
  state = evaluateMaintenanceSweep(
    state,
    {
      ...NOMINAL_SIGNALS,
      geminiConfigured: false,
      securityHeadersEnabled: false,
      rateLimiterEnabled: false,
      persistentVaultKey: false,
    },
    'scheduled',
    '2026-12-31T09:10:00.000Z'
  );
  assert.ok(state.learning);
  assert.ok(state.learning.anomaliesDetected >= 1, 'Expected anomaly detection on sudden score drop');
  assert.ok(
    state.learning.agents['security-hardening'].attentionWeight > baseWeight,
    'Expected attention weight to shift toward degraded security agent'
  );
  assert.equal(
    state.learning.agents['security-hardening'].selectedStrategy,
    'deep-audit',
    'Expected degraded agent to switch to deep-audit strategy'
  );

  // Feedback loop adjusts Q-value and feedback count
  const prevQ = state.learning.agents['security-hardening'].qValue;
  state = applySupervisorFeedback(state, 'security-hardening', 'needs-tuning', '2026-12-31T09:11:00.000Z');
  assert.equal(state.learning?.totalFeedbackEvents, 1);
  assert.ok((state.learning?.agents['security-hardening'].qValue ?? 1) < prevQ);

  // Multi-epoch self-learning calibration advances learningGeneration
  const genBefore = state.learning?.learningGeneration ?? 0;
  state = runSupervisorLearningCycle(state, 3, '2026-12-31T09:12:00.000Z');
  assert.equal(state.learning?.learningGeneration, genBefore + 3);
});

test('computer-network multi-agent protocols advance Raft, vector clocks, gossip, AIMD cwnd, and FIPA-ACL envelopes', async () => {
  const { MULTI_AGENT_NETWORK_PROTOCOLS, buildAiMeshContextSummary } = await import('./multiAgentLearning');
  assert.ok(MULTI_AGENT_NETWORK_PROTOCOLS.length >= 12);

  let state = createInitialSupervisorState('2026-12-31T09:00:00.000Z');
  state = evaluateMaintenanceSweep(state, NOMINAL_SIGNALS, 'boot', '2026-12-31T09:01:00.000Z');
  assert.ok(state.mesh);
  assert.equal(state.mesh.raft.commitIndex, 1);
  assert.equal(state.mesh.raft.quorumMet, true);
  assert.equal(state.mesh.raft.leaderId, 'ai-orchestrator');
  assert.ok(state.mesh.lamportClock > 0);
  assert.equal(state.mesh.vectorClock['network-protocols'], 1);
  assert.ok(state.mesh.messages.some((m) => m.performative === 'CFP'));
  assert.ok(state.mesh.messages.some((m) => m.performative === 'PROPOSE'));
  assert.ok(state.mesh.messages.some((m) => m.performative === 'ACCEPT-PROPOSAL'));
  assert.ok(state.mesh.messages.some((m) => m.protocol === 'swim-gossip'));
  assert.ok(state.mesh.osiAlignment.totalCatalogProtocols >= 70);

  const cwndNominal = state.mesh.aimd.cwnd;
  // Degraded sweep triggers AIMD backoff
  state = evaluateMaintenanceSweep(
    state,
    { ...NOMINAL_SIGNALS, geminiConfigured: false },
    'scheduled',
    '2026-12-31T09:06:00.000Z'
  );
  assert.ok(state.mesh);
  assert.equal(state.mesh.aimd.mode, 'recovery');
  assert.ok(state.mesh.aimd.cwnd <= cwndNominal);
  assert.equal(state.mesh.gossipMembership['ai-orchestrator'], 'suspect');

  const ctx = buildAiMeshContextSummary(state.learning, state.mesh);
  assert.ok(ctx.includes('Raft consensus'));
  assert.ok(ctx.includes('ML Generation'));
});
