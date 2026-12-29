import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateClusterDataset,
  initKMeansPlusPlus,
  stepKMeans,
} from './mlCoreEngine';
import {
  createDefaultIntentSamples,
  createDefaultMlContext,
  formatArchitectureLabel,
  formatMlContextSummary,
  normalizeIntentSamples,
  normalizeMlContext,
  routeIntentToHydraHead,
  summarizeClusterAnomalies,
} from './neonOmegaMlCore';

test('default intent samples extend base samples with governance and orchestration labels', () => {
  const samples = createDefaultIntentSamples();
  const labels = new Set(samples.map((s) => s.label));
  assert.ok(samples.length >= 20);
  assert.ok(labels.has('security'));
  assert.ok(labels.has('machine-learning'));
  assert.ok(labels.has('governance'));
  assert.ok(labels.has('orchestration'));
});

test('normalizeIntentSamples strips malformed entries and falls back safely', () => {
  const fallback = normalizeIntentSamples('invalid');
  assert.ok(fallback.length >= 20);

  const tooSmall = normalizeIntentSamples([{ id: '1', text: 'short', label: 'a' }]);
  assert.ok(tooSmall.length >= 20);

  const valid = normalizeIntentSamples([
    { id: 'c1', text: 'Audit encryption policy rules', label: 'SECURITY' },
    { id: 'c2', text: 'Train neural network epochs', label: 'machine-learning' },
    { id: 'c3', text: 'Verify EIN 43-3387304 filings', label: 'governance' },
    { id: 'c4', text: 'Sync Prime 4.5 Build One routes', label: 'orchestration' },
    { id: 'bad', text: 'x', label: 'z' },
  ]);
  assert.equal(valid.length, 4);
  assert.equal(valid[0].label, 'security');
});

test('routeIntentToHydraHead maps intent classes to expected Sovereign Nexus heads', () => {
  assert.equal(routeIntentToHydraHead('security').headId, 'AES256_CYBER_SHIELD');
  assert.equal(routeIntentToHydraHead('governance').headId, 'ENTERPRISE_LEGAL');
  assert.equal(routeIntentToHydraHead('machine-learning').headId, 'PYTHON_CS_CORE');
  assert.equal(routeIntentToHydraHead('orchestration').headId, 'MULTIVERSE_ORCHESTRATOR');
});

test('normalizeMlContext clamps out-of-range values and preserves valid metrics', () => {
  const normalized = normalizeMlContext({
    enabled: true,
    datasetId: 'invalid' as never,
    activation: 'gelu',
    optimizer: 'adam',
    epoch: -10,
    valAccuracy: 1.8,
    valLoss: -0.5,
    f1: 0.91,
    auc: 0.97,
    clusterK: 99,
    clusterSilhouette: 0.72,
    anomalyCount: 3,
  });
  assert.equal(normalized.datasetId, 'moons');
  assert.equal(normalized.activation, 'gelu');
  assert.equal(normalized.epoch, 0);
  assert.equal(normalized.valAccuracy, 1);
  assert.equal(normalized.valLoss, 0);
  assert.equal(normalized.f1, 0.91);
  assert.equal(normalized.auc, 0.97);
  assert.equal(normalized.clusterK, 6);
  assert.equal(normalized.anomalyCount, 3);
});

test('formatMlContextSummary emits concise telemetry only when enabled', () => {
  const disabled = createDefaultMlContext();
  disabled.enabled = false;
  assert.equal(formatMlContextSummary(disabled), '');

  const active = normalizeMlContext({
    enabled: true,
    datasetId: 'xor',
    architecture: formatArchitectureLabel([2, 8, 6, 1]),
    activation: 'tanh',
    optimizer: 'adam',
    epoch: 60,
    valAccuracy: 0.95,
    auc: 0.985,
    f1: 0.947,
    topIntentClass: 'security',
    topIntentConfidence: 0.88,
    clusterK: 4,
    clusterIteration: 5,
    clusterSilhouette: 0.68,
    anomalyCount: 3,
  });
  const text = formatMlContextSummary(active);
  assert.match(text, /2→8→6→1/);
  assert.match(text, /@ep60/);
  assert.match(text, /valAcc=95\.0%/);
  assert.match(text, /AUC=0\.985/);
  assert.match(text, /intent=security 88%/);
  assert.match(text, /anomalies=3/);
});

test('summarizeClusterAnomalies ranks detected K-Means++ outliers by distance descending', () => {
  const points = generateClusterDataset(18, 404);
  let state = initKMeansPlusPlus(points, 4, 77);
  for (let i = 0; i < 6 && !state.converged; i++) {
    state = stepKMeans(state);
  }
  const anomalies = summarizeClusterAnomalies(state);
  assert.ok(anomalies.length >= 1);
  for (let i = 1; i < anomalies.length; i++) {
    assert.ok(anomalies[i - 1].distance >= anomalies[i].distance);
  }
});
