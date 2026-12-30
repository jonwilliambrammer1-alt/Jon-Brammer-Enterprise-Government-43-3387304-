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
    aladdinMl: {
      scenarioId: 'global-logistics' as const,
      scenarioLabel: 'Global Logistics & Corridor Risk',
      var95: 9.4,
      var99: 12.8,
      cvar95: 11.2,
      posteriorThreatPct: 72.5,
      threatLevel: 'high' as const,
      flaggedAnomalies: 3,
      totalEntities: 8,
      logisticAccuracy: 100,
      logisticF1: 1,
      logisticSteps: 60,
      updatedAtIso: new Date().toISOString(),
    },
    laviewAi: {
      fleetScore: 91,
      fleetGrade: 'A' as const,
      auditedDeviceCount: 3,
      protocolsEnabled: 7,
      protocolsTotal: 8,
      aiAccuracyPct: 90.0,
      falsePositiveRatePct: 12.5,
      cycleCount: 3,
      feedbackCount: 2,
      activeThreshold: 0.48,
      flaggedEvents: 4,
      updatedAtIso: new Date().toISOString(),
    },
  };

  const cards = buildLinkedModuleCards(state);
  assert.equal(cards.length, 8);
  assert.equal(cards[0].statusLabel, '100/100');
  assert.equal(cards[1].statusLabel, '3 Runs');
  assert.equal(cards[2].statusLabel, '4 Saved');
  assert.equal(cards[6].id, 'aladdin-ml-core');
  assert.equal(cards[6].statusLabel, 'VaR 9.4%');
  assert.equal(cards[7].id, 'laview');
  assert.equal(cards[7].statusLabel, '91/100 (A)');

  const line = buildUnifiedNexusContextLine(state);
  assert.match(line, /BuildOne=8\/8\(100\/100\)/);
  assert.match(line, /HyperML=3runs/);
  assert.match(line, /SuperIntel=4saved/);
  assert.match(line, /valAcc=95\.0%/);
  assert.match(line, /AladdinML=\[VaR95:9\.4%/);
  assert.match(line, /LaViewAI=\[Score:91\/100\(A\)/);

  const directive = buildCombinedSynthesisDirective(state);
  assert.match(directive, /Prime 4\.5 Sovereign Nexus/);
  assert.match(directive, /Cycle 3/);
  assert.match(directive, /Aladdin ML & Portfolio Risk/);
  assert.match(directive, /LaView Camera AI/);

  const manifest = JSON.parse(buildUnifiedNexusManifest(state));
  assert.equal(manifest.format, 'apex-sovereign-nexus-manifest-v1');
  assert.equal(manifest.links.length, 8);
  assert.equal(manifest.telemetry.aladdinMl.var95, 9.4);
  assert.equal(manifest.telemetry.laviewAi.fleetScore, 91);
});
