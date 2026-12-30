export const ALADDIN_ML_STORAGE_KEY = 'apex_aladdin_ml_snapshot_v1';

export type AladdinTabId = 'risk' | 'portfolio' | 'bayes' | 'anomaly' | 'classifier';

export type AladdinScenarioId = 'global-logistics' | 'cyber-telemetry' | 'macro-risk-grid';

export type SignalObservation = 'present' | 'absent' | 'unobserved';

export interface AladdinFactorWeight {
  id: 'geo' | 'supply' | 'cyber' | 'rates' | 'liquidity';
  label: string;
  shortLabel: string;
  weight: number; // 0..100 relative weight
  baseVol: number; // baseline sigma per factor in loss %
}

export interface MonteCarloConfig {
  scenarioId: AladdinScenarioId;
  runs: number;
  correlation: number; // 0..0.85
  seed: number;
  factors: ReadonlyArray<AladdinFactorWeight>;
}

export interface HistogramBin {
  from: number;
  to: number;
  midpoint: number;
  count: number;
  isTail95: boolean;
  isTail99: boolean;
}

export interface StressTestResult {
  id: string;
  label: string;
  description: string;
  shockedMeanLoss: number;
  shockedVar95: number;
  shockedCvar95: number;
  deltaVsBaseVar95: number;
  severity: 'low' | 'moderate' | 'elevated' | 'critical';
}

export interface MonteCarloResult {
  runs: number;
  meanLoss: number;
  stdDev: number;
  var95: number;
  var99: number;
  cvar95: number;
  maxLoss: number;
  minLoss: number;
  tailExceedances: number;
  histogram: HistogramBin[];
  stressTests: StressTestResult[];
  effectiveWeights: Record<string, number>;
}

export interface BayesianSignalSpec {
  id: string;
  label: string;
  domain: string;
  pGivenThreat: number; // P(E|H)
  pGivenBenign: number; // P(E|~H)
  defaultState: SignalObservation;
}

export interface BayesianStep {
  id: string;
  label: string;
  state: SignalObservation;
  likelihoodRatio: number;
  posteriorAfter: number; // 0..1
}

export interface BayesianUpdateResult {
  prior: number;
  posterior: number;
  cumulativeLikelihoodRatio: number;
  odds: number;
  threatLevel: 'low' | 'guarded' | 'elevated' | 'high' | 'critical';
  steps: BayesianStep[];
}

export interface EntitySignalRow {
  id: string;
  name: string;
  sector: string;
  features: [number, number, number, number, number]; // [geo, supply, cyber, rates, liquidity] in 0..100
  label?: 0 | 1; // 1 = elevated/high risk training label
}

export interface ScoredEntityAnomaly {
  id: string;
  name: string;
  sector: string;
  features: [number, number, number, number, number];
  anomalyScore: number; // 0..100
  zNorm: number;
  isolationScore: number; // 0..100
  isFlagged: boolean;
  topFactorLabel: string;
  attributions: Array<{
    factorId: AladdinFactorWeight['id'];
    label: string;
    sharePct: number; // sums to ~100
    zScore: number;
  }>;
}

export interface AnomalyEngineResult {
  scenarioId: AladdinScenarioId;
  thresholdScore: number;
  flaggedCount: number;
  entities: ScoredEntityAnomaly[];
  featureMeans: [number, number, number, number, number];
  featureStds: [number, number, number, number, number];
}

export interface LogisticTrainingPoint {
  step: number;
  loss: number;
  accuracy: number;
}

export interface LogisticModelState {
  weights: [number, number, number, number, number];
  bias: number;
  means: [number, number, number, number, number];
  stds: [number, number, number, number, number];
  steps: number;
  learningRate: number;
  l2Lambda: number;
  history: LogisticTrainingPoint[];
}

export interface LogisticEvalMetrics {
  loss: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

export interface AladdinMlSnapshot {
  scenarioId: AladdinScenarioId;
  scenarioLabel: string;
  var95: number;
  var99: number;
  cvar95: number;
  posteriorThreatPct: number;
  threatLevel: BayesianUpdateResult['threatLevel'];
  flaggedAnomalies: number;
  totalEntities: number;
  logisticAccuracy: number;
  logisticF1: number;
  logisticSteps: number;
  updatedAtIso: string;
}

export interface AladdinScenarioSpec {
  id: AladdinScenarioId;
  label: string;
  subtitle: string;
  baseLossDrift: number;
  defaultCorrelation: number;
  defaultPrior: number;
  factors: AladdinFactorWeight[];
  entities: EntitySignalRow[];
}

export const ALADDIN_SCENARIOS: ReadonlyArray<AladdinScenarioSpec> = [
  {
    id: 'global-logistics',
    label: 'Global Logistics & Corridor Risk',
    subtitle: 'Synthetic port, freight, energy, and macro stress factors',
    baseLossDrift: 2.1,
    defaultCorrelation: 0.42,
    defaultPrior: 0.22,
    factors: [
      { id: 'geo', label: 'Geopolitical Volatility', shortLabel: 'Geo Vol', weight: 28, baseVol: 4.8 },
      { id: 'supply', label: 'Supply-Chain Disruption', shortLabel: 'Supply', weight: 24, baseVol: 4.2 },
      { id: 'cyber', label: 'Cyber Intrusion Exposure', shortLabel: 'Cyber', weight: 18, baseVol: 3.9 },
      { id: 'rates', label: 'Macro Rate Shock', shortLabel: 'Rates', weight: 16, baseVol: 3.1 },
      { id: 'liquidity', label: 'Liquidity & FX Stress', shortLabel: 'FX/Liq', weight: 14, baseVol: 3.5 },
    ],
    entities: [
      { id: 'e1', name: 'Corridor North-04', sector: 'Maritime', features: [42, 46, 28, 35, 31], label: 0 },
      { id: 'e2', name: 'Port Relay West', sector: 'Freight', features: [38, 41, 33, 39, 29], label: 0 },
      { id: 'e3', name: 'Pacific Gate 11', sector: 'Energy', features: [45, 52, 26, 40, 34], label: 0 },
      { id: 'e4', name: 'Strait Node Bravo', sector: 'Maritime', features: [89, 84, 52, 48, 63], label: 1 },
      { id: 'e5', name: 'Continental Rail 7', sector: 'Rail', features: [34, 37, 30, 32, 28], label: 0 },
      { id: 'e6', name: 'Air Cargo Hub Delta', sector: 'Aviation', features: [48, 49, 44, 38, 36], label: 0 },
      { id: 'e7', name: 'Pipeline Sector C9', sector: 'Energy', features: [78, 72, 86, 51, 58], label: 1 },
      { id: 'e8', name: 'Clearing Bridge 02', sector: 'Finance', features: [40, 35, 39, 76, 82], label: 1 },
    ],
  },
  {
    id: 'cyber-telemetry',
    label: 'Cyber Telemetry & Perimeter Grid',
    subtitle: 'Synthetic network anomaly, credential, and outage indicators',
    baseLossDrift: 2.6,
    defaultCorrelation: 0.54,
    defaultPrior: 0.28,
    factors: [
      { id: 'geo', label: 'Escalation Tempo', shortLabel: 'Tempo', weight: 18, baseVol: 4.1 },
      { id: 'supply', label: 'Vendor Dependency', shortLabel: 'Vendor', weight: 20, baseVol: 4.4 },
      { id: 'cyber', label: 'Intrusion Signal Rate', shortLabel: 'Intrusion', weight: 36, baseVol: 6.0 },
      { id: 'rates', label: 'Infra Capacity Load', shortLabel: 'Load', weight: 12, baseVol: 2.9 },
      { id: 'liquidity', label: 'Recovery Friction', shortLabel: 'Recovery', weight: 14, baseVol: 3.4 },
    ],
    entities: [
      { id: 'c1', name: 'Gateway East-1', sector: 'Edge', features: [28, 34, 32, 40, 29], label: 0 },
      { id: 'c2', name: 'Identity Vault Core', sector: 'Auth', features: [35, 31, 41, 36, 33], label: 0 },
      { id: 'c3', name: 'Telemetry Cluster B', sector: 'Logs', features: [31, 29, 36, 44, 30], label: 0 },
      { id: 'c4', name: 'Build Runner Pool 9', sector: 'CI/CD', features: [61, 88, 92, 74, 67], label: 1 },
      { id: 'c5', name: 'Partner API Mesh', sector: 'Gateway', features: [42, 45, 38, 42, 35], label: 0 },
      { id: 'c6', name: 'DNS Resolver Ring', sector: 'Network', features: [58, 49, 87, 81, 69], label: 1 },
      { id: 'c7', name: 'Archive Store 03', sector: 'Storage', features: [29, 33, 27, 31, 34], label: 0 },
      { id: 'c8', name: 'Key Exchange Node', sector: 'Crypto', features: [72, 68, 79, 53, 77], label: 1 },
    ],
  },
  {
    id: 'macro-risk-grid',
    label: 'Macro Sovereign Risk Grid',
    subtitle: 'Synthetic cross-asset contagion, rates, and liquidity stress',
    baseLossDrift: 1.8,
    defaultCorrelation: 0.48,
    defaultPrior: 0.19,
    factors: [
      { id: 'geo', label: 'Regional Stability', shortLabel: 'Region', weight: 22, baseVol: 4.3 },
      { id: 'supply', label: 'Commodity Pass-Through', shortLabel: 'Commod', weight: 18, baseVol: 3.8 },
      { id: 'cyber', label: 'Settlement Disruption', shortLabel: 'Settle', weight: 12, baseVol: 3.1 },
      { id: 'rates', label: 'Rate Curve Volatility', shortLabel: 'Rates', weight: 26, baseVol: 5.0 },
      { id: 'liquidity', label: 'Funding Spread Stress', shortLabel: 'Funding', weight: 22, baseVol: 4.9 },
    ],
    entities: [
      { id: 'm1', name: 'Treasury Desk A', sector: 'Sovereign', features: [30, 28, 22, 38, 34], label: 0 },
      { id: 'm2', name: 'Reserve Pool EU-2', sector: 'FX', features: [35, 32, 24, 41, 37], label: 0 },
      { id: 'm3', name: 'Trade Credit Line 5', sector: 'Credit', features: [39, 44, 28, 46, 40], label: 0 },
      { id: 'm4', name: 'Offshore Clearing X', sector: 'Clearing', features: [68, 54, 49, 88, 91], label: 1 },
      { id: 'm5', name: 'Commodity Swap Book', sector: 'Energy', features: [64, 86, 36, 71, 69], label: 1 },
      { id: 'm6', name: 'Index Basket Core', sector: 'Equities', features: [33, 35, 25, 39, 32], label: 0 },
      { id: 'm7', name: 'Liquidity Facility 8', sector: 'Repo', features: [41, 38, 30, 74, 83], label: 1 },
      { id: 'm8', name: 'Insurance Float 1', sector: 'Long-Term', features: [28, 31, 23, 35, 30], label: 0 },
    ],
  },
];

export const BAYESIAN_SIGNALS: ReadonlyArray<BayesianSignalSpec> = [
  {
    id: 'sig-anomaly-burst',
    label: 'Multi-sector anomaly burst',
    domain: 'Anomaly',
    pGivenThreat: 0.82,
    pGivenBenign: 0.14,
    defaultState: 'present',
  },
  {
    id: 'sig-corr-spike',
    label: 'Cross-factor correlation spike (>0.65)',
    domain: 'Risk',
    pGivenThreat: 0.76,
    pGivenBenign: 0.18,
    defaultState: 'present',
  },
  {
    id: 'sig-supply-lag',
    label: 'Corridor transit delay > 2σ',
    domain: 'Logistics',
    pGivenThreat: 0.69,
    pGivenBenign: 0.24,
    defaultState: 'unobserved',
  },
  {
    id: 'sig-auth-probe',
    label: 'Coordinated credential/API probing',
    domain: 'Cyber',
    pGivenThreat: 0.85,
    pGivenBenign: 0.11,
    defaultState: 'unobserved',
  },
  {
    id: 'sig-fx-spread',
    label: 'Liquidity spread widening (>140 bps)',
    domain: 'Macro',
    pGivenThreat: 0.64,
    pGivenBenign: 0.22,
    defaultState: 'absent',
  },
  {
    id: 'sig-comms-drift',
    label: 'Unscheduled telemetry blackout window',
    domain: 'Signals',
    pGivenThreat: 0.79,
    pGivenBenign: 0.09,
    defaultState: 'unobserved',
  },
];

export function getAladdinScenario(scenarioId: AladdinScenarioId): AladdinScenarioSpec {
  return ALADDIN_SCENARIOS.find((s) => s.id === scenarioId) ?? ALADDIN_SCENARIOS[0];
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianFromRng(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function percentile(sorted: ReadonlyArray<number>, p: number): number {
  if (sorted.length === 0) return 0;
  const idx = clamp(p, 0, 1) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

function simulateLossDistribution(
  drift: number,
  effectiveVols: ReadonlyArray<number>,
  normWeights: ReadonlyArray<number>,
  correlation: number,
  runs: number,
  seed: number,
  tailMultiplier = 1
): number[] {
  const rng = createMulberry32(seed);
  const rho = clamp(correlation, 0, 0.92);
  const sqrtRho = Math.sqrt(rho);
  const sqrtOneMinusRho = Math.sqrt(1 - rho);
  const losses: number[] = new Array(runs);

  for (let i = 0; i < runs; i++) {
    const zCommon = gaussianFromRng(rng);
    let total = drift;
    for (let k = 0; k < normWeights.length; k++) {
      const zInd = gaussianFromRng(rng);
      const shock = sqrtRho * zCommon + sqrtOneMinusRho * zInd;
      const tailBoost = shock > 1.65 ? tailMultiplier : 1;
      total += normWeights[k] * effectiveVols[k] * shock * tailBoost;
    }
    losses[i] = Math.max(-5, total);
  }
  return losses.sort((a, b) => a - b);
}

export function runMonteCarloRiskSimulation(config: MonteCarloConfig): MonteCarloResult {
  const scenario = getAladdinScenario(config.scenarioId);
  const runs = Math.round(clamp(config.runs, 100, 4000));
  const correlation = clamp(config.correlation, 0, 0.85);
  const totalWeight = config.factors.reduce((sum, f) => sum + Math.max(0, f.weight), 0) || 1;
  const normWeights = config.factors.map((f) => Math.max(0, f.weight) / totalWeight);
  const baseVols = config.factors.map((f) => Math.max(0.5, f.baseVol));
  const effectiveWeights: Record<string, number> = {};
  config.factors.forEach((f, idx) => {
    effectiveWeights[f.id] = round2(normWeights[idx] * 100);
  });

  const sorted = simulateLossDistribution(
    scenario.baseLossDrift,
    baseVols,
    normWeights,
    correlation,
    runs,
    config.seed,
    1.15
  );

  const meanLoss = sorted.reduce((acc, v) => acc + v, 0) / sorted.length;
  const variance =
    sorted.reduce((acc, v) => acc + (v - meanLoss) * (v - meanLoss), 0) / sorted.length;
  const stdDev = Math.sqrt(Math.max(0, variance));
  const var95 = percentile(sorted, 0.95);
  const var99 = percentile(sorted, 0.99);
  const tailSlice = sorted.filter((v) => v >= var95);
  const cvar95 =
    tailSlice.length > 0 ? tailSlice.reduce((a, b) => a + b, 0) / tailSlice.length : var95;

  const minLoss = sorted[0] ?? 0;
  const maxLoss = sorted[sorted.length - 1] ?? 0;
  const binCount = 20;
  const span = Math.max(0.5, maxLoss - minLoss);
  const binWidth = span / binCount;
  const histogram: HistogramBin[] = Array.from({ length: binCount }, (_, i) => {
    const from = minLoss + i * binWidth;
    const to = from + binWidth;
    const midpoint = (from + to) / 2;
    return {
      from: round2(from),
      to: round2(to),
      midpoint: round2(midpoint),
      count: 0,
      isTail95: to >= var95,
      isTail99: to >= var99,
    };
  });
  for (const val of sorted) {
    const idx = Math.min(binCount - 1, Math.max(0, Math.floor((val - minLoss) / binWidth)));
    histogram[idx].count += 1;
  }

  const stressDefs: Array<{
    id: string;
    label: string;
    description: string;
    driftAdd: number;
    volMult: number[];
    corrOverride: number;
    tailMult: number;
  }> = [
    {
      id: 'baseline',
      label: 'Baseline Regime',
      description: 'Current factor weights & correlation',
      driftAdd: 0,
      volMult: [1, 1, 1, 1, 1],
      corrOverride: correlation,
      tailMult: 1.15,
    },
    {
      id: 'escalation',
      label: 'Geopolitical Escalation',
      description: 'Geo +70%, Supply +50%, ρ +0.18',
      driftAdd: 1.8,
      volMult: [1.7, 1.5, 1.25, 1.1, 1.2],
      corrOverride: Math.min(0.85, correlation + 0.18),
      tailMult: 1.25,
    },
    {
      id: 'cyber-blackout',
      label: 'Cyber Blackout Shock',
      description: 'Cyber +110%, Supply +40%, elevated tail',
      driftAdd: 1.4,
      volMult: [1.1, 1.4, 2.1, 1.05, 1.3],
      corrOverride: Math.min(0.85, correlation + 0.15),
      tailMult: 1.35,
    },
    {
      id: 'liquidity-freeze',
      label: 'Rates & Liquidity Freeze',
      description: 'Rates +80%, FX/Liq +95%, ρ = 0.72',
      driftAdd: 2.1,
      volMult: [1.15, 1.2, 1.1, 1.8, 1.95],
      corrOverride: Math.max(correlation, 0.72),
      tailMult: 1.3,
    },
    {
      id: 'cascade',
      label: 'Multi-Domain Cascade',
      description: 'Synchronized shock across all 5 factors',
      driftAdd: 3.1,
      volMult: [1.6, 1.65, 1.75, 1.55, 1.7],
      corrOverride: Math.max(correlation, 0.8),
      tailMult: 1.45,
    },
  ];

  const stressTests: StressTestResult[] = stressDefs.map((s, idx) => {
    const vols = baseVols.map((v, k) => v * (s.volMult[k] ?? 1));
    const sample = simulateLossDistribution(
      scenario.baseLossDrift + s.driftAdd,
      vols,
      normWeights,
      s.corrOverride,
      Math.max(400, Math.round(runs * 0.6)),
      config.seed + 101 * (idx + 1),
      s.tailMult
    );
    const sMean = sample.reduce((a, b) => a + b, 0) / sample.length;
    const sVar95 = percentile(sample, 0.95);
    const sTail = sample.filter((v) => v >= sVar95);
    const sCvar95 = sTail.length > 0 ? sTail.reduce((a, b) => a + b, 0) / sTail.length : sVar95;
    const severity: StressTestResult['severity'] =
      sVar95 >= 18 ? 'critical' : sVar95 >= 13 ? 'elevated' : sVar95 >= 9 ? 'moderate' : 'low';
    return {
      id: s.id,
      label: s.label,
      description: s.description,
      shockedMeanLoss: round2(sMean),
      shockedVar95: round2(sVar95),
      shockedCvar95: round2(sCvar95),
      deltaVsBaseVar95: round2(sVar95 - var95),
      severity,
    };
  });

  return {
    runs,
    meanLoss: round2(meanLoss),
    stdDev: round2(stdDev),
    var95: round2(var95),
    var99: round2(var99),
    cvar95: round2(cvar95),
    maxLoss: round2(maxLoss),
    minLoss: round2(minLoss),
    tailExceedances: tailSlice.length,
    histogram,
    stressTests,
    effectiveWeights,
  };
}

export function computeBayesianBeliefUpdate(
  priorInput: number,
  signals: ReadonlyArray<BayesianSignalSpec>,
  observations: Record<string, SignalObservation>
): BayesianUpdateResult {
  const prior = clamp(priorInput, 0.01, 0.99);
  let odds = prior / (1 - prior);
  let cumulativeLikelihoodRatio = 1;
  const steps: BayesianStep[] = [];

  for (const sig of signals) {
    const state = observations[sig.id] ?? sig.defaultState;
    const pT = clamp(sig.pGivenThreat, 0.01, 0.99);
    const pB = clamp(sig.pGivenBenign, 0.01, 0.99);
    let lr = 1;
    if (state === 'present') {
      lr = pT / pB;
    } else if (state === 'absent') {
      lr = (1 - pT) / (1 - pB);
    }
    odds *= lr;
    cumulativeLikelihoodRatio *= lr;
    const posteriorAfter = clamp(odds / (1 + odds), 0.001, 0.999);
    steps.push({
      id: sig.id,
      label: sig.label,
      state,
      likelihoodRatio: round2(lr),
      posteriorAfter,
    });
  }

  const posterior = clamp(odds / (1 + odds), 0.001, 0.999);
  const threatLevel: BayesianUpdateResult['threatLevel'] =
    posterior >= 0.85
      ? 'critical'
      : posterior >= 0.65
      ? 'high'
      : posterior >= 0.45
      ? 'elevated'
      : posterior >= 0.25
      ? 'guarded'
      : 'low';

  return {
    prior,
    posterior,
    cumulativeLikelihoodRatio: round2(Math.min(9999, cumulativeLikelihoodRatio)),
    odds: round2(Math.min(9999, odds)),
    threatLevel,
    steps,
  };
}

function computeFeatureStats(
  entities: ReadonlyArray<EntitySignalRow>
): { means: [number, number, number, number, number]; stds: [number, number, number, number, number] } {
  const n = Math.max(1, entities.length);
  const means: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  const stds: [number, number, number, number, number] = [1, 1, 1, 1, 1];
  for (let k = 0; k < 5; k++) {
    const m = entities.reduce((sum, e) => sum + e.features[k], 0) / n;
    means[k] = m;
    const v = entities.reduce((sum, e) => sum + (e.features[k] - m) ** 2, 0) / n;
    stds[k] = Math.max(1e-3, Math.sqrt(v));
  }
  return { means, stds };
}

export function runAnomalyAttributionEngine(
  scenarioId: AladdinScenarioId,
  entities: ReadonlyArray<EntitySignalRow>,
  thresholdScore = 62
): AnomalyEngineResult {
  const scenario = getAladdinScenario(scenarioId);
  const safeEntities = entities.length > 0 ? entities : scenario.entities;
  const { means, stds } = computeFeatureStats(safeEntities);

  const standardized = safeEntities.map((e) =>
    e.features.map((val, k) => (val - means[k]) / stds[k])
  );

  // 24 deterministic random-subspace 1D projections to approximate isolation depth/extremity
  const rng = createMulberry32(9001 + scenarioId.length * 73);
  const numProjections = 24;
  const projections: number[][] = [];
  for (let p = 0; p < numProjections; p++) {
    const raw = [0, 1, 2, 3, 4].map(() => gaussianFromRng(rng));
    const norm = Math.sqrt(raw.reduce((s, v) => s + v * v, 0)) || 1;
    projections.push(raw.map((v) => v / norm));
  }

  const isolationAccum = safeEntities.map(() => 0);
  for (const dir of projections) {
    const vals = standardized.map((z) => z.reduce((s, v, k) => s + v * dir[k], 0));
    const sortedVals = [...vals].sort((a, b) => a - b);
    const med = percentile(sortedVals, 0.5);
    const q1 = percentile(sortedVals, 0.25);
    const q3 = percentile(sortedVals, 0.75);
    const iqr = Math.max(0.25, q3 - q1);
    vals.forEach((v, idx) => {
      const dist = Math.abs(v - med) / iqr;
      // Map extreme normalized distance into [0, 1] isolation extremity
      isolationAccum[idx] += 1 - Math.exp(-dist * 0.75);
    });
  }

  const scored: ScoredEntityAnomaly[] = safeEntities.map((entity, idx) => {
    const zs = standardized[idx];
    const sqSum = zs.reduce((s, z) => s + z * z, 0) || 1e-6;
    const zNorm = Math.sqrt(sqSum);
    const isoRaw = (isolationAccum[idx] / numProjections) * 100;
    const zScaled = (1 - Math.exp(-zNorm * 0.55)) * 100;
    const anomalyScore = clamp(0.55 * zScaled + 0.45 * isoRaw, 0, 100);

    const attributions = scenario.factors
      .map((f, k) => ({
        factorId: f.id,
        label: f.shortLabel,
        sharePct: round2((zs[k] * zs[k] / sqSum) * 100),
        zScore: round2(zs[k]),
      }))
      .sort((a, b) => b.sharePct - a.sharePct);

    return {
      id: entity.id,
      name: entity.name,
      sector: entity.sector,
      features: entity.features,
      anomalyScore: round2(anomalyScore),
      zNorm: round2(zNorm),
      isolationScore: round2(isoRaw),
      isFlagged: anomalyScore >= thresholdScore,
      topFactorLabel: attributions[0]?.label ?? '—',
      attributions,
    };
  });

  scored.sort((a, b) => b.anomalyScore - a.anomalyScore);

  return {
    scenarioId,
    thresholdScore,
    flaggedCount: scored.filter((s) => s.isFlagged).length,
    entities: scored,
    featureMeans: means.map(round2) as [number, number, number, number, number],
    featureStds: stds.map(round2) as [number, number, number, number, number],
  };
}

function sigmoid(z: number): number {
  const cz = clamp(z, -30, 30);
  return 1 / (1 + Math.exp(-cz));
}

function inferLabel(e: EntitySignalRow): 0 | 1 {
  if (e.label === 0 || e.label === 1) return e.label;
  const avg = e.features.reduce((s, v) => s + v, 0) / 5;
  return avg >= 58 ? 1 : 0;
}

export function createLogisticModel(
  entities: ReadonlyArray<EntitySignalRow>,
  learningRate = 0.25,
  l2Lambda = 0.08
): LogisticModelState {
  const { means, stds } = computeFeatureStats(entities);
  return {
    weights: [0, 0, 0, 0, 0],
    bias: 0,
    means,
    stds,
    steps: 0,
    learningRate,
    l2Lambda,
    history: [],
  };
}

export function predictLogisticProb(
  model: LogisticModelState,
  features: ReadonlyArray<number>
): number {
  let z = model.bias;
  for (let k = 0; k < 5; k++) {
    const xStd = (features[k] - model.means[k]) / model.stds[k];
    z += model.weights[k] * xStd;
  }
  return sigmoid(z);
}

export function evaluateLogisticModel(
  model: LogisticModelState,
  entities: ReadonlyArray<EntitySignalRow>
): LogisticEvalMetrics {
  if (entities.length === 0) {
    return { loss: 0, accuracy: 0, precision: 0, recall: 0, f1: 0, tp: 0, fp: 0, tn: 0, fn: 0 };
  }
  let lossSum = 0;
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  for (const e of entities) {
    const y = inferLabel(e);
    const p = clamp(predictLogisticProb(model, e.features), 1e-6, 1 - 1e-6);
    lossSum += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
    const pred = p >= 0.5 ? 1 : 0;
    if (pred === 1 && y === 1) tp++;
    else if (pred === 1 && y === 0) fp++;
    else if (pred === 0 && y === 0) tn++;
    else fn++;
  }
  const l2Penalty =
    0.5 * model.l2Lambda * model.weights.reduce((s, w) => s + w * w, 0) / entities.length;
  const accuracy = (tp + tn) / entities.length;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return {
    loss: round2(lossSum / entities.length + l2Penalty),
    accuracy: round2(accuracy),
    precision: round2(precision),
    recall: round2(recall),
    f1: round2(f1),
    tp,
    fp,
    tn,
    fn,
  };
}

export function trainLogisticSteps(
  model: LogisticModelState,
  entities: ReadonlyArray<EntitySignalRow>,
  numSteps: number
): LogisticModelState {
  if (entities.length === 0 || numSteps <= 0) return model;
  const weights: [number, number, number, number, number] = [...model.weights];
  let bias = model.bias;
  let steps = model.steps;
  const history = [...model.history];
  const n = entities.length;

  for (let s = 0; s < numSteps; s++) {
    const gradW: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    let gradB = 0;
    for (const e of entities) {
      const y = inferLabel(e);
      let z = bias;
      const xStd = [0, 1, 2, 3, 4].map((k) => (e.features[k] - model.means[k]) / model.stds[k]);
      for (let k = 0; k < 5; k++) z += weights[k] * xStd[k];
      const err = sigmoid(z) - y;
      for (let k = 0; k < 5; k++) gradW[k] += err * xStd[k];
      gradB += err;
    }
    for (let k = 0; k < 5; k++) {
      weights[k] -= model.learningRate * (gradW[k] / n + model.l2Lambda * weights[k]);
    }
    bias -= model.learningRate * (gradB / n);
    steps += 1;

    if (steps === 1 || steps % 5 === 0 || s === numSteps - 1) {
      const evalRes = evaluateLogisticModel(
        { ...model, weights, bias, steps, history: [] },
        entities
      );
      history.push({ step: steps, loss: evalRes.loss, accuracy: evalRes.accuracy });
    }
  }

  return {
    ...model,
    weights: weights.map((w) => Math.round(w * 1000) / 1000) as [number, number, number, number, number],
    bias: Math.round(bias * 1000) / 1000,
    steps,
    history: history.slice(-60),
  };
}

export function buildAladdinSnapshot(params: {
  scenarioId: AladdinScenarioId;
  monteCarlo: MonteCarloResult;
  bayes: BayesianUpdateResult;
  anomaly: AnomalyEngineResult;
  logisticEval: LogisticEvalMetrics;
  logisticSteps: number;
}): AladdinMlSnapshot {
  const scenario = getAladdinScenario(params.scenarioId);
  return {
    scenarioId: params.scenarioId,
    scenarioLabel: scenario.label,
    var95: params.monteCarlo.var95,
    var99: params.monteCarlo.var99,
    cvar95: params.monteCarlo.cvar95,
    posteriorThreatPct: round2(params.bayes.posterior * 100),
    threatLevel: params.bayes.threatLevel,
    flaggedAnomalies: params.anomaly.flaggedCount,
    totalEntities: params.anomaly.entities.length,
    logisticAccuracy: round2(params.logisticEval.accuracy * 100),
    logisticF1: params.logisticEval.f1,
    logisticSteps: params.logisticSteps,
    updatedAtIso: new Date().toISOString(),
  };
}

export function normalizeAladdinSnapshot(raw: unknown): AladdinMlSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<AladdinMlSnapshot>;
  if (typeof obj.var95 !== 'number' || typeof obj.posteriorThreatPct !== 'number') {
    return null;
  }
  const scenario = getAladdinScenario(
    obj.scenarioId === 'cyber-telemetry' || obj.scenarioId === 'macro-risk-grid'
      ? obj.scenarioId
      : 'global-logistics'
  );
  return {
    scenarioId: scenario.id,
    scenarioLabel: typeof obj.scenarioLabel === 'string' ? obj.scenarioLabel : scenario.label,
    var95: round2(clamp(obj.var95, -50, 200)),
    var99: round2(clamp(typeof obj.var99 === 'number' ? obj.var99 : obj.var95, -50, 250)),
    cvar95: round2(clamp(typeof obj.cvar95 === 'number' ? obj.cvar95 : obj.var95, -50, 250)),
    posteriorThreatPct: round2(clamp(obj.posteriorThreatPct, 0, 100)),
    threatLevel:
      obj.threatLevel === 'low' ||
      obj.threatLevel === 'guarded' ||
      obj.threatLevel === 'elevated' ||
      obj.threatLevel === 'high' ||
      obj.threatLevel === 'critical'
        ? obj.threatLevel
        : 'guarded',
    flaggedAnomalies: Math.max(0, Math.round(typeof obj.flaggedAnomalies === 'number' ? obj.flaggedAnomalies : 0)),
    totalEntities: Math.max(0, Math.round(typeof obj.totalEntities === 'number' ? obj.totalEntities : 0)),
    logisticAccuracy: round2(clamp(typeof obj.logisticAccuracy === 'number' ? obj.logisticAccuracy : 0, 0, 100)),
    logisticF1: round2(clamp(typeof obj.logisticF1 === 'number' ? obj.logisticF1 : 0, 0, 1)),
    logisticSteps: Math.max(0, Math.round(typeof obj.logisticSteps === 'number' ? obj.logisticSteps : 0)),
    updatedAtIso: typeof obj.updatedAtIso === 'string' ? obj.updatedAtIso : new Date().toISOString(),
  };
}

export function buildAladdinBriefDirective(snapshot: AladdinMlSnapshot): string {
  return `Review Aladdin Risk & Intelligence ML Engine (conceptual synthetic model) briefing for "${snapshot.scenarioLabel}": VaR95=${snapshot.var95.toFixed(2)}%, VaR99=${snapshot.var99.toFixed(2)}%, CVaR95=${snapshot.cvar95.toFixed(2)}%, Bayesian Posterior Threat=${snapshot.posteriorThreatPct.toFixed(1)}% (${snapshot.threatLevel.toUpperCase()}), Isolation Anomalies=${snapshot.flaggedAnomalies}/${snapshot.totalEntities}, L2 Logistic Classifier=${snapshot.logisticAccuracy.toFixed(1)}% Acc (F1 ${snapshot.logisticF1.toFixed(2)} at ${snapshot.logisticSteps} steps). Synthesize mitigation priorities and sensitivity checks.`;
}
