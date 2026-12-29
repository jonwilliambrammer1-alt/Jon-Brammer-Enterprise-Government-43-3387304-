import assert from 'node:assert/strict';
import test from 'node:test';
import {
  NEON_OMEGA_STAGES,
  advanceNeonOmegaEvolution,
  buildNeonOmegaHydraPayload,
  createDefaultNeonOmegaState,
  getNeonOmegaStageSpec,
  getNextNeonOmegaStageId,
  normalizeNeonOmegaState,
  summarizeNeonOmegaMetrics,
} from './neonOmegaEvolutionCore.ts';

test('default Neon Omega state starts evolved at Prime 4.0 Ascendant with 4-head parallel consensus', () => {
  const state = createDefaultNeonOmegaState();
  assert.equal(state.stageId, 'prime-4.0');
  assert.equal(state.executionMode, 'parallel-4-head');
  assert.equal(state.evolutionCycle, 2);
  assert.equal(NEON_OMEGA_STAGES.length, 3);
  assert.equal(getNeonOmegaStageSpec(state.stageId).version, '4.0');
});

test('normalizeNeonOmegaState sanitizes invalid values safely', () => {
  const safe = normalizeNeonOmegaState({
    stageId: 'invalid' as never,
    evolutionCycle: -5,
    executionMode: 'wrong' as never,
  });
  assert.equal(safe.stageId, 'prime-4.0');
  assert.equal(safe.evolutionCycle, 2);
  assert.equal(safe.executionMode, 'parallel-4-head');

  const baseline = normalizeNeonOmegaState({
    stageId: 'prime-3.5',
    evolutionCycle: 1,
    executionMode: 'unified-single',
  });
  assert.equal(baseline.stageId, 'prime-3.5');
  assert.equal(baseline.executionMode, 'unified-single');
});

test('advanceNeonOmegaEvolution promotes 3.5 -> 4.0 -> 4.5 and keeps advancing cycle counter', () => {
  assert.equal(getNextNeonOmegaStageId('prime-3.5'), 'prime-4.0');
  assert.equal(getNextNeonOmegaStageId('prime-4.0'), 'prime-4.5');
  assert.equal(getNextNeonOmegaStageId('prime-4.5'), 'prime-4.5');

  const s1 = normalizeNeonOmegaState({ stageId: 'prime-3.5', evolutionCycle: 1 });
  const s2 = advanceNeonOmegaEvolution(s1, '2026-12-28T16:00:00.000Z');
  assert.equal(s2.stageId, 'prime-4.0');
  assert.equal(s2.evolutionCycle, 2);
  assert.equal(s2.executionMode, 'parallel-4-head');

  const s3 = advanceNeonOmegaEvolution(s2, '2026-12-28T16:05:00.000Z');
  assert.equal(s3.stageId, 'prime-4.5');
  assert.equal(s3.evolutionCycle, 3);

  const s4 = advanceNeonOmegaEvolution(s3, '2026-12-28T16:10:00.000Z');
  assert.equal(s4.stageId, 'prime-4.5');
  assert.equal(s4.evolutionCycle, 4);
});

test('buildNeonOmegaHydraPayload attaches live Meta Core context and parallel flag accurately', () => {
  const parallelPayload = buildNeonOmegaHydraPayload({
    command: 'Evaluate full build posture',
    state: createDefaultNeonOmegaState(),
    metaCoreContext: {
      boundDomains: 8,
      totalDomains: 8,
      boundFiles: 200,
      boundApiRoutes: 135,
      readinessScore: 100,
      intelligenceTier: 'ultimate-intelligere',
    },
  });
  assert.equal(parallelPayload.multiHeadParallel, true);
  assert.equal(parallelPayload.headMode, 'MULTI_HEAD_PARALLEL');
  assert.match(parallelPayload.command, /PRIME 4\.0 ASCENDANT/);
  assert.match(parallelPayload.command, /8\/8 domains/);
  assert.match(parallelPayload.command, /ultimate-intelligere/);

  const singlePayload = buildNeonOmegaHydraPayload({
    command: 'Quick status',
    state: {
      stageId: 'prime-3.5',
      evolutionCycle: 1,
      executionMode: 'unified-single',
      lastEvolvedAtIso: null,
    },
  });
  assert.equal(singlePayload.multiHeadParallel, false);
  assert.equal(singlePayload.headMode, 'ALL_HEADS');
});

test('summarizeNeonOmegaMetrics computes real counts from log seals and Meta Core link', () => {
  const summary = summarizeNeonOmegaMetrics({
    logs: [
      { encryptionSeal: { verified: true }, heads: [{}, {}, {}, {}] },
      { encryptionSeal: { verified: false } },
      { encryptionSeal: { verified: true } },
    ],
    metaCoreReadiness: 100,
    boundDomains: 8,
    totalDomains: 8,
  });
  assert.equal(summary.totalDirectives, 3);
  assert.equal(summary.verifiedSeals, 2);
  assert.equal(summary.parallelRuns, 1);
  assert.equal(summary.buildLinked, true);
  assert.equal(summary.readinessLabel, '100/100');
});

test('Prime 4.5 Sovereign Nexus exposes Adaptive ML Engine and attaches live ML telemetry', () => {
  const prime45 = getNeonOmegaStageSpec('prime-4.5');
  assert.ok(prime45.capabilities.includes('Adaptive ML Engine'));

  const payload = buildNeonOmegaHydraPayload({
    command: 'Run Sovereign Nexus inference check',
    state: {
      stageId: 'prime-4.5',
      evolutionCycle: 3,
      executionMode: 'parallel-4-head',
      lastEvolvedAtIso: '2026-12-29T05:00:00.000Z',
    },
    mlContext: {
      enabled: true,
      datasetId: 'moons',
      architecture: '2→8→6→1',
      activation: 'tanh',
      optimizer: 'adam',
      epoch: 120,
      valAccuracy: 0.96,
      valLoss: 0.14,
      f1: 0.958,
      auc: 0.992,
      topIntentClass: 'orchestration',
      topIntentConfidence: 0.84,
      loocvAccuracy: 0.875,
      intentSampleCount: 24,
      clusterK: 4,
      clusterIteration: 4,
      clusterSilhouette: 0.71,
      anomalyCount: 3,
      updatedAtIso: '2026-12-29T05:00:00.000Z',
    },
  });
  assert.match(payload.command, /PRIME 4\.5 SOVEREIGN NEXUS/);
  assert.match(payload.command, /Sovereign Nexus ML:/);
  assert.match(payload.command, /valAcc=96\.0%/);
  assert.match(payload.command, /AUC=0\.992/);
  assert.match(payload.currentPower, /\+ ML$/);
});

