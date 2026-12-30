import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALADDIN_SCENARIOS,
  BAYESIAN_SIGNALS,
  buildAladdinBriefDirective,
  buildAladdinSnapshot,
  computeBayesianBeliefUpdate,
  createLogisticModel,
  evaluateLogisticModel,
  getAladdinScenario,
  normalizeAladdinSnapshot,
  predictLogisticProb,
  runAnomalyAttributionEngine,
  runMonteCarloRiskSimulation,
  trainLogisticSteps,
} from './aladdinMlCore';

test('runMonteCarloRiskSimulation is deterministic and orders VaR95 <= VaR99 and VaR95 <= CVaR95', () => {
  const scenario = ALADDIN_SCENARIOS[0];
  const cfg = {
    scenarioId: scenario.id,
    runs: 800,
    correlation: 0.42,
    seed: 1337,
    factors: scenario.factors,
  };
  const r1 = runMonteCarloRiskSimulation(cfg);
  const r2 = runMonteCarloRiskSimulation(cfg);
  assert.equal(r1.var95, r2.var95);
  assert.equal(r1.cvar95, r2.cvar95);
  assert.ok(r1.var95 <= r1.var99, `expected VaR95 (${r1.var95}) <= VaR99 (${r1.var99})`);
  assert.ok(r1.var95 <= r1.cvar95, `expected VaR95 (${r1.var95}) <= CVaR95 (${r1.cvar95})`);
  assert.equal(r1.histogram.length, 20);
  assert.equal(r1.stressTests.length, 5);
  const totalCount = r1.histogram.reduce((s, b) => s + b.count, 0);
  assert.equal(totalCount, 800);
});

test('higher correlation increases tail risk (CVaR95) under identical weights and seed', () => {
  const scenario = ALADDIN_SCENARIOS[1];
  const lowCorr = runMonteCarloRiskSimulation({
    scenarioId: scenario.id,
    runs: 1200,
    correlation: 0.05,
    seed: 2026,
    factors: scenario.factors,
  });
  const highCorr = runMonteCarloRiskSimulation({
    scenarioId: scenario.id,
    runs: 1200,
    correlation: 0.8,
    seed: 2026,
    factors: scenario.factors,
  });
  assert.ok(
    highCorr.cvar95 > lowCorr.cvar95,
    `expected high correlation CVaR95 (${highCorr.cvar95}) > low (${lowCorr.cvar95})`
  );
});

test('computeBayesianBeliefUpdate increases posterior when risk indicators are present and lowers when absent', () => {
  const allAbsent = Object.fromEntries(BAYESIAN_SIGNALS.map((s) => [s.id, 'absent' as const]));
  const allPresent = Object.fromEntries(BAYESIAN_SIGNALS.map((s) => [s.id, 'present' as const]));
  const lowRes = computeBayesianBeliefUpdate(0.25, BAYESIAN_SIGNALS, allAbsent);
  const highRes = computeBayesianBeliefUpdate(0.25, BAYESIAN_SIGNALS, allPresent);
  assert.ok(lowRes.posterior < 0.25, `expected posterior < prior, got ${lowRes.posterior}`);
  assert.ok(highRes.posterior > 0.9, `expected posterior > 0.9, got ${highRes.posterior}`);
  assert.equal(highRes.threatLevel, 'critical');
  assert.equal(highRes.steps.length, BAYESIAN_SIGNALS.length);
});

test('runAnomalyAttributionEngine flags extreme entities and normalizes attributions to ~100%', () => {
  const scenario = getAladdinScenario('cyber-telemetry');
  const res = runAnomalyAttributionEngine(scenario.id, scenario.entities, 55);
  assert.ok(res.flaggedCount >= 1, 'expected at least 1 flagged anomaly');
  const top = res.entities[0];
  assert.ok(top.anomalyScore >= res.entities[res.entities.length - 1].anomalyScore);
  const sumShare = top.attributions.reduce((s, a) => s + a.sharePct, 0);
  assert.ok(sumShare >= 99 && sumShare <= 101, `expected attribution sum ~100%, got ${sumShare}`);
});

test('L2 logistic regression reduces loss and reaches strong accuracy on scenario entities', () => {
  const scenario = getAladdinScenario('global-logistics');
  const initial = createLogisticModel(scenario.entities, 0.3, 0.05);
  const before = evaluateLogisticModel(initial, scenario.entities);
  const trained = trainLogisticSteps(initial, scenario.entities, 80);
  const after = evaluateLogisticModel(trained, scenario.entities);
  assert.ok(after.loss < before.loss, `expected loss to drop (${before.loss} -> ${after.loss})`);
  assert.ok(after.accuracy >= 0.85, `expected accuracy >= 0.85, got ${after.accuracy}`);
  const highRiskProb = predictLogisticProb(trained, [90, 88, 80, 60, 72]);
  const lowRiskProb = predictLogisticProb(trained, [20, 22, 18, 25, 20]);
  assert.ok(highRiskProb > lowRiskProb);
});

test('buildAladdinSnapshot, normalizeAladdinSnapshot, and briefing format stay valid', () => {
  const scenario = ALADDIN_SCENARIOS[0];
  const mc = runMonteCarloRiskSimulation({
    scenarioId: scenario.id,
    runs: 400,
    correlation: 0.4,
    seed: 77,
    factors: scenario.factors,
  });
  const bayes = computeBayesianBeliefUpdate(0.22, BAYESIAN_SIGNALS, {});
  const anom = runAnomalyAttributionEngine(scenario.id, scenario.entities, 60);
  const trained = trainLogisticSteps(createLogisticModel(scenario.entities), scenario.entities, 40);
  const ev = evaluateLogisticModel(trained, scenario.entities);

  const snap = buildAladdinSnapshot({
    scenarioId: scenario.id,
    monteCarlo: mc,
    bayes,
    anomaly: anom,
    logisticEval: ev,
    logisticSteps: trained.steps,
  });
  const norm = normalizeAladdinSnapshot(snap);
  assert.ok(norm !== null);
  assert.equal(norm.scenarioId, scenario.id);
  assert.equal(normalizeAladdinSnapshot(null), null);
  const brief = buildAladdinBriefDirective(norm);
  assert.ok(brief.includes('VaR95='));
  assert.ok(brief.includes('conceptual synthetic model'));
});
