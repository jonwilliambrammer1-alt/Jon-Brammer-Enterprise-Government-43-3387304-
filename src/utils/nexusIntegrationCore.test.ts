import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCombinedSynthesisDirective,
  buildLinkedModuleCards,
  buildUnifiedNexusContextLine,
  buildUnifiedNexusManifest,
  summarizeHyperMlLedger,
  summarizeSuperIntelHistory,
} from './nexusIntegrationCore';
import { createDefaultMlContext } from './neonOmegaMlCore';

test('summarizeHyperMlLedger extracts count and latest winner safely', () => {
  assert.deepEqual(summarizeHyperMlLedger(null), {
    experimentCount: 0,
    latestWinner: null,
    latestDataset: null,
    latestMetric: null,
  });

  const summary = summarizeHyperMlLedger([
    {
      winnerName: 'Polynomial Degree-2 Ridge',
      datasetName: 'Cloud Latency',
      primaryMetricLabel: 'Test R²',
      primaryDisplay: '0.942',
    },
    { winnerName: 'k-NN' },
  ]);
  assert.equal(summary.experimentCount, 2);
  assert.equal(summary.latestWinner, 'Polynomial Degree-2 Ridge');
  assert.equal(summary.latestMetric, 'Test R²: 0.942');
});

test('summarizeSuperIntelHistory counts valid entries and extracts latest mode', () => {
  assert.deepEqual(summarizeSuperIntelHistory('bad'), {
    historyCount: 0,
    latestMode: null,
  });
  const summary = summarizeSuperIntelHistory([
    { mode: 'classification' },
    { mode: 'regression' },
    null,
  ]);
  assert.equal(summary.historyCount, 2);
  assert.equal(summary.latestMode, 'classification');
});

test('buildLinkedModuleCards, context line, directive, and manifest stay coherent', () => {
  const ml = createDefaultMlContext();
  ml.epoch = 60;
  ml.valAccuracy = 0.95;
  ml.auc = 0.99;

  const state = {
    stageLabel: 'Prime 4.5 Sovereign Nexus',
    evolutionCycle: 3,
    metaCore: {
      boundDomains: 8,
      totalDomains: 8,
      boundFiles: 220,
      boundApiRoutes: 135,
      readinessScore: 100,
      intelligenceTier: 'ultimate-intelligere',
    },
    hyperMl: {
      experimentCount: 3,
      latestWinner: 'Ridge Linear',
      latestDataset: 'Cloud Throughput',
      latestMetric: 'Test R²: 0.961',
    },
    superIntel: {
      historyCount: 4,
      latestMode: 'anomaly',
    },
    sovereignMl: ml,
  };

  const cards = buildLinkedModuleCards(state);
  assert.equal(cards.length, 6);
  assert.equal(cards[0].statusLabel, '100/100');
  assert.equal(cards[1].statusLabel, '3 Runs');
  assert.equal(cards[2].statusLabel, '4 Saved');

  const line = buildUnifiedNexusContextLine(state);
  assert.match(line, /BuildOne=8\/8\(100\/100\)/);
  assert.match(line, /HyperML=3runs/);
  assert.match(line, /SuperIntel=4saved/);
  assert.match(line, /valAcc=95\.0%/);

  const directive = buildCombinedSynthesisDirective(state);
  assert.match(directive, /Prime 4\.5 Sovereign Nexus/);
  assert.match(directive, /Cycle 3/);

  const manifest = JSON.parse(buildUnifiedNexusManifest(state));
  assert.equal(manifest.format, 'apex-sovereign-nexus-manifest-v1');
  assert.equal(manifest.links.length, 6);
});
