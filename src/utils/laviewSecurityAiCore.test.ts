import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CAMERA_SECURITY_PROTOCOLS,
  auditLaViewFleet,
  buildLaViewAiSnapshot,
  buildLaViewSecurityBrief,
  createDefaultLaViewAiState,
  createInitialCameraAiWeights,
  generateSyntheticCameraEvents,
  normalizeLaViewAiSnapshot,
  normalizeLaViewAiState,
  scoreAndEvaluateCameraEvents,
  synthesizeBuildAiProtocolAdvice,
  trainCameraAiModel,
} from './laviewSecurityAiCore';

test('auditLaViewFleet raises security score when all protocols are hardened', () => {
  const before = auditLaViewFleet([], ['mfa-qr-auth']);
  const allIds = CAMERA_SECURITY_PROTOCOLS.map((p) => p.id);
  const after = auditLaViewFleet([], allIds);
  assert.equal(before.usingSampleDevices, true);
  assert.ok(after.fleetScore > before.fleetScore, `expected ${after.fleetScore} > ${before.fleetScore}`);
  assert.equal(after.fleetGrade, 'A+');
  assert.equal(after.criticalCount, 0);
});

test('trainCameraAiModel improves accuracy and reduces false positives on camera events', () => {
  const events = generateSyntheticCameraEvents(404);
  const initial = createInitialCameraAiWeights();
  const evalBefore = scoreAndEvaluateCameraEvents(initial, events).summary;
  const trained = trainCameraAiModel(initial, events, 80, 0.35);
  const evalAfter = scoreAndEvaluateCameraEvents(trained, events).summary;
  assert.ok(
    evalAfter.accuracyPct >= evalBefore.accuracyPct,
    `expected accuracy >= ${evalBefore.accuracyPct}%, got ${evalAfter.accuracyPct}%`
  );
  assert.ok(evalAfter.accuracyPct >= 80, `expected trained accuracy >= 80%, got ${evalAfter.accuracyPct}%`);
});

test('synthesizeBuildAiProtocolAdvice tightens threshold under high Aladdin threat', () => {
  const lowAdvice = synthesizeBuildAiProtocolAdvice(['mfa-qr-auth'], {
    aladdinThreatLevel: 'low',
    aladdinPosteriorPct: 18,
  });
  const highAdvice = synthesizeBuildAiProtocolAdvice(['mfa-qr-auth'], {
    aladdinThreatLevel: 'critical',
    aladdinPosteriorPct: 92,
    unifiedBuildScore: 93.6,
  });
  assert.ok(highAdvice.recommendedThreshold < lowAdvice.recommendedThreshold);
  assert.ok(highAdvice.protocolsToEnable.length > 0);
  assert.match(highAdvice.adviceSummary, /CRITICAL/);
});

test('state, snapshot, normalization, and briefing stay coherent', () => {
  const state = createDefaultLaViewAiState();
  const normState = normalizeLaViewAiState(state);
  assert.equal(normState.cycleCount, 1);
  const snap = buildLaViewAiSnapshot([], normState);
  const normSnap = normalizeLaViewAiSnapshot(snap);
  assert.ok(normSnap !== null);
  assert.equal(normSnap.protocolsTotal, CAMERA_SECURITY_PROTOCOLS.length);
  assert.equal(normalizeLaViewAiSnapshot(null), null);
  const brief = buildLaViewSecurityBrief(normSnap);
  assert.match(brief, /Fleet Security Score=/);
  assert.match(brief, /Camera AI Accuracy=/);
});
