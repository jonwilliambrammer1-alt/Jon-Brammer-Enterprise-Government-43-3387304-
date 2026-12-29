import {
  HYPER_ML_PRESETS,
  runHyperMlEngine,
  type HyperMlExperimentEntry,
} from './hyperMlEngineCore';
import {
  predictNaiveBayes,
  trainNaiveBayes,
  type TextTrainingSample,
} from './machineLearningEngine';
import {
  evaluateNaiveBayesLeaveOneOut,
  fitPolynomialRidge,
  generateClusterDataset,
  generateExtendedDataset,
  generateRegressionDataset,
  initKMeansPlusPlus,
  runAutoHyperparameterSweep,
  splitStratifiedDataset,
  stepKMeans,
  type ExtendedDatasetId,
  type RegressionDatasetId,
} from './mlCoreEngine';
import {
  createDefaultIntentSamples,
  formatArchitectureLabel,
  type NeonOmegaMlContext,
} from './neonOmegaMlCore';

export const UNIFIED_BUILD_LEDGER_KEY = 'apex_unified_build_ledger_v1';

export type EvolutionProfileId = 'balanced' | 'speed' | 'accuracy' | 'defense';

export interface EvolutionProfileSpec {
  id: EvolutionProfileId;
  label: string;
  tagline: string;
  mlpDataset: ExtendedDatasetId;
  mlpEpochs: number;
  regressionDataset: RegressionDatasetId;
  ridgeLambda: number;
  kNeighbors: number;
  anomalyZ: number;
  clusterK: number;
  weights: {
    mlp: number;
    tabular: number;
    regression: number;
    clustering: number;
    nlp: number;
    buildOne: number;
  };
}

export const EVOLUTION_PROFILES: ReadonlyArray<EvolutionProfileSpec> = [
  {
    id: 'balanced',
    label: 'Balanced Fusion',
    tagline: 'Unifies neural, tabular, regression, clustering, and NLP equally.',
    mlpDataset: 'moons',
    mlpEpochs: 90,
    regressionDataset: 'sine',
    ridgeLambda: 0.5,
    kNeighbors: 3,
    anomalyZ: 2.0,
    clusterK: 4,
    weights: { mlp: 0.22, tabular: 0.22, regression: 0.14, clustering: 0.12, nlp: 0.15, buildOne: 0.15 },
  },
  {
    id: 'speed',
    label: 'Fast Prediction',
    tagline: 'Prioritizes rapid linear/polynomial forecasting and crisp intent routing.',
    mlpDataset: 'linear',
    mlpEpochs: 60,
    regressionDataset: 'quadratic',
    ridgeLambda: 0.25,
    kNeighbors: 2,
    anomalyZ: 2.1,
    clusterK: 3,
    weights: { mlp: 0.16, tabular: 0.24, regression: 0.22, clustering: 0.1, nlp: 0.18, buildOne: 0.1 },
  },
  {
    id: 'accuracy',
    label: 'Deep Accuracy',
    tagline: 'Sweeps deeper neural nets on non-linear XOR/circles plus strict L2 tuning.',
    mlpDataset: 'xor',
    mlpEpochs: 150,
    regressionDataset: 'damped',
    ridgeLambda: 1.0,
    kNeighbors: 4,
    anomalyZ: 2.0,
    clusterK: 4,
    weights: { mlp: 0.28, tabular: 0.24, regression: 0.16, clustering: 0.1, nlp: 0.12, buildOne: 0.1 },
  },
  {
    id: 'defense',
    label: 'Anomaly & Defense',
    tagline: 'Hardens outlier consensus, clustering separation, and security routing.',
    mlpDataset: 'circles',
    mlpEpochs: 110,
    regressionDataset: 'step',
    ridgeLambda: 0.8,
    kNeighbors: 3,
    anomalyZ: 1.75,
    clusterK: 4,
    weights: { mlp: 0.18, tabular: 0.2, regression: 0.08, clustering: 0.24, nlp: 0.16, buildOne: 0.14 },
  },
];

export interface UnifiedEngineResult {
  id: 'mlp' | 'tabular' | 'regression' | 'clustering' | 'nlp' | 'build-one';
  name: string;
  family: string;
  score: number; // 0..100 normalized
  primaryMetric: string;
  secondaryMetric: string;
  detail: string;
}

export interface UnifiedBuildReport {
  id: string;
  buildNumber: number;
  profileId: EvolutionProfileId;
  profileLabel: string;
  compositeScore: number; // 0..100
  deltaFromPrevious: number | null;
  runtimeMs: number;
  createdAtIso: string;
  engines: UnifiedEngineResult[];
  hyperMlEntries: HyperMlExperimentEntry[];
  mlContext: NeonOmegaMlContext;
  recommendedNextProfile: EvolutionProfileId;
  evolutionIdeas: string[];
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function getEvolutionProfileSpec(profileId: EvolutionProfileId): EvolutionProfileSpec {
  return EVOLUTION_PROFILES.find((p) => p.id === profileId) || EVOLUTION_PROFILES[0];
}

export function runUnifiedIntelligenceBuild(params: {
  profileId: EvolutionProfileId;
  buildNumber: number;
  previousScore?: number | null;
  metaCoreReadiness?: number | null;
  metaCoreDomains?: number | null;
  metaCoreTotalDomains?: number | null;
  intentSamples?: ReadonlyArray<TextTrainingSample>;
  seedOffset?: number;
}): UnifiedBuildReport {
  const startedAt = Date.now();
  const profile = getEvolutionProfileSpec(params.profileId);
  const seed = 100 + params.buildNumber * 31 + (params.seedOffset ?? 0);

  // 1. Deep MLP 6-config hyperparameter sweep
  const mlpData = generateExtendedDataset(profile.mlpDataset, 48, 0.08, seed);
  const { train: mlpTrain, val: mlpVal } = splitStratifiedDataset(mlpData, 0.8, seed + 7);
  const sweep = runAutoHyperparameterSweep(mlpTrain, mlpVal, profile.mlpEpochs);
  const bestMlp = sweep[0];
  const mlpScore = round1(clamp01((bestMlp.valAccuracy + bestMlp.auc) * 0.5) * 100);

  // 2. Hyper-ML Prediction Tournament across all 3 real tabular presets
  const hyperMlEntries: HyperMlExperimentEntry[] = [];
  let regR2 = 0;
  let clfF1 = 0;
  let consensusAnoms = 0;
  let totalAnomRows = 0;
  const nowIso = new Date().toISOString();

  for (const preset of HYPER_ML_PRESETS) {
    const res = runHyperMlEngine(
      preset.csv,
      {
        task: preset.task,
        targetColumn: preset.targetColumn,
        testRatio: 0.25,
        ridgeLambda: profile.ridgeLambda,
        kNeighbors: profile.kNeighbors,
        anomalyZThreshold: profile.anomalyZ,
        seed,
      },
      preset.name
    );
    if (!res.ok) continue;
    const r = res.report;
    if (preset.task === 'regression') regR2 = clamp01(r.winner.primaryScore);
    if (preset.task === 'classification') clfF1 = clamp01(r.winner.primaryScore);
    if (preset.task === 'anomaly') {
      consensusAnoms = r.consensusAnomalyCount;
      totalAnomRows = r.totalRows;
    }
    hyperMlEntries.push({
      id: `ub-${params.buildNumber}-${preset.id}-${Date.now()}`,
      datasetName: preset.name,
      task: preset.task,
      winnerName: r.winner.name,
      primaryMetricLabel: r.winner.primaryMetricLabel,
      primaryDisplay: r.winner.primaryDisplay,
      secondaryDisplay: r.winner.secondaryDisplay,
      rowCount: r.totalRows,
      testRatio: 0.25,
      ridgeLambda: profile.ridgeLambda,
      kNeighbors: profile.kNeighbors,
      createdAt: nowIso,
    });
  }
  const tabularScore = round1(clamp01((regR2 + clfF1) * 0.5) * 100);

  // 3. Polynomial Ridge Regression sweep (degrees 1..7)
  const regPoints = generateRegressionDataset(profile.regressionDataset, 30, 0.1, seed + 19);
  let bestPoly = fitPolynomialRidge(regPoints, 1, profile.ridgeLambda * 0.05);
  for (let deg = 2; deg <= 7; deg++) {
    const candidate = fitPolynomialRidge(regPoints, deg, profile.ridgeLambda * 0.05);
    if (candidate.r2 > bestPoly.r2) bestPoly = candidate;
  }
  const regressionScore = round1(clamp01(bestPoly.r2) * 100);

  // 4. K-Means++ Clustering & Outlier Convergence
  const clusterPts = generateClusterDataset(22, seed + 53);
  let kmeans = initKMeansPlusPlus(clusterPts, profile.clusterK, seed + 71);
  for (let i = 0; i < 20 && !kmeans.converged; i++) {
    kmeans = stepKMeans(kmeans);
  }
  // Silhouette spans [-1, 1]; normalize to [0, 100] with healthy spread
  const clusteringScore = round1(clamp01((kmeans.silhouette + 1) * 0.5) * 100);

  // 5. Naive Bayes Intent Classifier + LOOCV
  const samples =
    params.intentSamples && params.intentSamples.length >= 4
      ? params.intentSamples
      : createDefaultIntentSamples();
  const nbModel = trainNaiveBayes(samples);
  const loocv = evaluateNaiveBayesLeaveOneOut(samples, trainNaiveBayes, predictNaiveBayes);
  const nlpScore = round1(clamp01(loocv.accuracy) * 100);

  // 6. Meta Core Build One readiness
  const buildOneScore =
    typeof params.metaCoreReadiness === 'number' && Number.isFinite(params.metaCoreReadiness)
      ? round1(Math.max(0, Math.min(100, params.metaCoreReadiness)))
      : 0;

  const w = profile.weights;
  const activeWeightSum =
    w.mlp +
    w.tabular +
    w.regression +
    w.clustering +
    w.nlp +
    (buildOneScore > 0 ? w.buildOne : 0);
  const weightedTotal =
    mlpScore * w.mlp +
    tabularScore * w.tabular +
    regressionScore * w.regression +
    clusteringScore * w.clustering +
    nlpScore * w.nlp +
    (buildOneScore > 0 ? buildOneScore * w.buildOne : 0);
  const compositeScore = round1(activeWeightSum > 0 ? weightedTotal / activeWeightSum : 0);

  const deltaFromPrevious =
    typeof params.previousScore === 'number' && Number.isFinite(params.previousScore)
      ? round1(compositeScore - params.previousScore)
      : null;

  const engines: UnifiedEngineResult[] = [
    {
      id: 'mlp',
      name: 'Deep MLP Sweep',
      family: 'Neural Classifier (6 Configs)',
      score: mlpScore,
      primaryMetric: `${(bestMlp.valAccuracy * 100).toFixed(1)}% Acc`,
      secondaryMetric: `AUC ${bestMlp.auc.toFixed(3)} · ${bestMlp.label}`,
      detail: `Best on ${profile.mlpDataset} after ${profile.mlpEpochs} epochs per candidate.`,
    },
    {
      id: 'tabular',
      name: 'Hyper-ML Tournament',
      family: 'Tabular AutoML (3 Presets)',
      score: tabularScore,
      primaryMetric: `R² ${regR2.toFixed(3)} · F1 ${clfF1.toFixed(3)}`,
      secondaryMetric: `${consensusAnoms}/${totalAnomRows} Anomalies`,
      detail: `Synced ${hyperMlEntries.length} winning runs into Hyper-ML Core ledger.`,
    },
    {
      id: 'regression',
      name: 'Ridge Poly Predictor',
      family: 'Exact Normal Equations',
      score: regressionScore,
      primaryMetric: `R² ${bestPoly.r2.toFixed(3)}`,
      secondaryMetric: `deg ${bestPoly.degree} · MSE ${bestPoly.mse.toFixed(3)}`,
      detail: `Closed-form fit on ${profile.regressionDataset} signal.`,
    },
    {
      id: 'clustering',
      name: 'K-Means++ Detector',
      family: 'Unsupervised Anomaly Core',
      score: clusteringScore,
      primaryMetric: `sil ${kmeans.silhouette.toFixed(3)}`,
      secondaryMetric: `${kmeans.anomalyIndices.length} outliers · ${kmeans.iteration} iters`,
      detail: `Converged k=${kmeans.k} centroids with inertia ${kmeans.inertia.toFixed(2)}.`,
    },
    {
      id: 'nlp',
      name: 'Intent Router (NLP)',
      family: 'Multinomial Naive Bayes',
      score: nlpScore,
      primaryMetric: `${(loocv.accuracy * 100).toFixed(1)}% LOOCV`,
      secondaryMetric: `${loocv.correct}/${loocv.total} correct`,
      detail: `${nbModel.classes.length} classes · ${nbModel.vocabulary.length} tokens indexed.`,
    },
    {
      id: 'build-one',
      name: 'Meta Core Build One',
      family: 'Live Domain & API Spine',
      score: buildOneScore,
      primaryMetric: buildOneScore > 0 ? `${buildOneScore}/100` : 'Scanning',
      secondaryMetric:
        typeof params.metaCoreDomains === 'number' && typeof params.metaCoreTotalDomains === 'number'
          ? `${params.metaCoreDomains}/${params.metaCoreTotalDomains} domains`
          : 'Connecting to backend',
      detail: 'Links ML outputs with live build readiness and Hydra AI.',
    },
  ];

  // Pick next evolution pathway targeting the lowest-scoring active ML engine
  const mlCandidates = [
    { id: 'accuracy' as const, score: Math.min(mlpScore, regressionScore) },
    { id: 'speed' as const, score: Math.min(tabularScore, nlpScore) },
    { id: 'defense' as const, score: clusteringScore },
  ].sort((a, b) => a.score - b.score);
  const recommendedNextProfile =
    mlCandidates[0]?.id === params.profileId
      ? mlCandidates[1]?.id || 'balanced'
      : mlCandidates[0]?.id || 'balanced';

  const evolutionIdeas: string[] = [];
  if (loocv.accuracy < 0.85) {
    evolutionIdeas.push(
      `Add 2–3 labeled phrases per weaker intent class to raise LOOCV above ${(loocv.accuracy * 100).toFixed(0)}%.`
    );
  }
  if (bestMlp.valAccuracy < 0.95) {
    evolutionIdeas.push(
      `Run the Deep Accuracy pathway to sweep higher-capacity neural layers on non-linear boundaries.`
    );
  }
  if (kmeans.anomalyIndices.length > 0) {
    evolutionIdeas.push(
      `Review ${kmeans.anomalyIndices.length} flagged cluster outliers alongside ${consensusAnoms} Hyper-ML consensus anomalies.`
    );
  }
  if (evolutionIdeas.length === 0) {
    evolutionIdeas.push(
      `All core ML engines are performing strongly — promote to the next evolution cycle and run a Hydra 4-Head audit.`
    );
  }

  const mlContext: NeonOmegaMlContext = {
    enabled: true,
    datasetId: profile.mlpDataset,
    architecture: formatArchitectureLabel(bestMlp.model.layerSizes),
    activation: bestMlp.activation,
    optimizer: bestMlp.optimizer,
    epoch: bestMlp.model.epoch,
    valAccuracy: bestMlp.valAccuracy,
    valLoss: bestMlp.valLoss,
    f1: bestMlp.f1,
    auc: bestMlp.auc,
    topIntentClass: nbModel.classes[0] || null,
    topIntentConfidence: null,
    loocvAccuracy: loocv.accuracy,
    intentSampleCount: samples.length,
    clusterK: kmeans.k,
    clusterIteration: kmeans.iteration,
    clusterSilhouette: kmeans.silhouette,
    anomalyCount: kmeans.anomalyIndices.length,
    updatedAtIso: nowIso,
  };

  return {
    id: `unified-build-${params.buildNumber}-${Date.now()}`,
    buildNumber: params.buildNumber,
    profileId: profile.id,
    profileLabel: profile.label,
    compositeScore,
    deltaFromPrevious,
    runtimeMs: Math.max(1, Date.now() - startedAt),
    createdAtIso: nowIso,
    engines,
    hyperMlEntries,
    mlContext,
    recommendedNextProfile,
    evolutionIdeas,
  };
}

export function buildHydraBriefFromUnifiedBuild(report: UnifiedBuildReport): string {
  const summary = report.engines
    .map((e) => `${e.name}=${e.score.toFixed(1)}(${e.primaryMetric})`)
    .join(' | ');
  const deltaText =
    report.deltaFromPrevious === null
      ? 'baseline'
      : report.deltaFromPrevious >= 0
      ? `+${report.deltaFromPrevious.toFixed(1)}`
      : `${report.deltaFromPrevious.toFixed(1)}`;
  return `Analyze Unified Intelligence Build #${report.buildNumber} (${report.profileLabel}) · Composite Score ${report.compositeScore.toFixed(1)}/100 (${deltaText}) · ${summary}. Recommend the fastest path to evolve prediction speed, accuracy, and security next.`;
}
