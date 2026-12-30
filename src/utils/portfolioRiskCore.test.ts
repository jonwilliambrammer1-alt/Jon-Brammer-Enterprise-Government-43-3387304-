import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PORTFOLIO_ASSETS,
  PORTFOLIO_PRESETS,
  buildPortfolioRiskSnapshot,
  evaluatePortfolioRisk,
  normalizePortfolioRiskSnapshot,
  optimizePortfolioWeights,
} from './portfolioRiskCore';

test('evaluatePortfolioRisk computes coherent Euler risk contributions summing to ~100%', () => {
  const res = evaluatePortfolioRisk(PORTFOLIO_PRESETS[0].weights);
  assert.equal(res.breakdown.length, PORTFOLIO_ASSETS.length);
  const weightSum = res.breakdown.reduce((s, b) => s + b.weightPct, 0);
  const rcSum = res.breakdown.reduce((s, b) => s + b.riskContributionPct, 0);
  assert.ok(weightSum >= 99.5 && weightSum <= 100.5, `weight sum ${weightSum}`);
  assert.ok(rcSum >= 99.5 && rcSum <= 100.5, `risk contribution sum ${rcSum}`);
  assert.ok(res.diversificationRatio > 1.05, 'expected diversification benefit > 1.05');
  assert.ok(res.parametricVar95Pct <= res.parametricVar99Pct);
  assert.ok(res.parametricVar95Pct <= res.parametricCvar95Pct);
  assert.equal(res.stressTests.length, 5);
});

test('growth preset carries higher volatility and larger equity drawdown than defensive preset', () => {
  const def = evaluatePortfolioRisk(PORTFOLIO_PRESETS[1].weights);
  const grw = evaluatePortfolioRisk(PORTFOLIO_PRESETS[2].weights);
  assert.ok(grw.volatilityPct > def.volatilityPct);
  assert.ok(grw.expectedReturnPct > def.expectedReturnPct);
  const defEq = def.stressTests.find((s) => s.id === 'equity-drawdown')!;
  const grwEq = grw.stressTests.find((s) => s.id === 'equity-drawdown')!;
  assert.ok(grwEq.impactPct < defEq.impactPct);
});

test('optimizePortfolioWeights returns exact 100% simplex allocations improving target metric', () => {
  const equal = evaluatePortfolioRisk([1, 1, 1, 1, 1, 1]);
  const sharpeWeights = optimizePortfolioWeights('sharpe');
  const minVarWeights = optimizePortfolioWeights('min-variance');

  assert.equal(
    sharpeWeights.reduce((a, b) => a + b, 0),
    100
  );
  assert.equal(
    minVarWeights.reduce((a, b) => a + b, 0),
    100
  );
  const sharpeRes = evaluatePortfolioRisk(sharpeWeights);
  const minVarEval = evaluatePortfolioRisk(minVarWeights);
  assert.ok(
    sharpeRes.sharpeRatio >= equal.sharpeRatio,
    `expected optimized Sharpe (${sharpeRes.sharpeRatio}) >= equal (${equal.sharpeRatio})`
  );
  assert.ok(
    minVarEval.volatilityPct < equal.volatilityPct,
    `expected min-variance vol (${minVarEval.volatilityPct}) < equal (${equal.volatilityPct})`
  );
});

test('buildPortfolioRiskSnapshot and normalizePortfolioRiskSnapshot validate cleanly', () => {
  const res = evaluatePortfolioRisk(PORTFOLIO_PRESETS[0].weights);
  const snap = buildPortfolioRiskSnapshot('balanced', res);
  const norm = normalizePortfolioRiskSnapshot(snap);
  assert.ok(norm !== null);
  assert.equal(norm.presetId, 'balanced');
  assert.equal(norm.sharpeRatio, res.sharpeRatio);
  assert.equal(normalizePortfolioRiskSnapshot({ bad: true }), null);
});
