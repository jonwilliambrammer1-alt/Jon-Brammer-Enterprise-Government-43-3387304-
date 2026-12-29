import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Brain,
  Compass,
  Play,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { loadSavedState, saveState } from '../utils/buildPersistence';
import {
  predictNaiveBayes,
  trainNaiveBayes,
  type TextTrainingSample,
} from '../utils/machineLearningEngine';
import {
  countDeepMlpParameters,
  createDeepMlpModel,
  evaluateDeepMlp,
  evaluateNaiveBayesLeaveOneOut,
  findSemanticMatches,
  generateClusterDataset,
  generateExtendedDataset,
  initKMeansPlusPlus,
  predictDeepMlp,
  runAutoHyperparameterSweep,
  splitStratifiedDataset,
  stepKMeans,
  trainDeepMlpBatch,
  type AutoTuneResult,
  type DeepActivation,
  type DeepMlpModel,
  type DeepTrainingPoint,
  type ExtendedDatasetId,
  type KMeansState,
  type MlOptimizerId,
} from '../utils/mlCoreEngine';
import type { NeonOmegaStageId } from '../utils/neonOmegaEvolutionCore';
import {
  NEON_OMEGA_ML_SAMPLES_KEY,
  NEON_OMEGA_ML_SNAPSHOT_KEY,
  createDefaultIntentSamples,
  formatArchitectureLabel,
  normalizeIntentSamples,
  normalizeMlContext,
  routeIntentToHydraHead,
  summarizeClusterAnomalies,
  type NeonOmegaMlContext,
  type NeonOmegaMlTabId,
} from '../utils/neonOmegaMlCore';
import {
  DeepDecisionCanvas,
  DualLearningCurveCanvas,
  NetworkTopologyCanvas,
  RocCurveCanvas,
} from './MlEvaluationCharts';

const CLUSTER_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#c084fc', '#fb7185', '#fb923c'];

const ARCH_PRESETS: Array<{ id: string; label: string; layers: number[] }> = [
  { id: '8', label: '[8] Shallow', layers: [8] },
  { id: '8-6', label: '[8, 6] Balanced', layers: [8, 6] },
  { id: '10-6', label: '[10, 6] Deep', layers: [10, 6] },
  { id: '10-8', label: '[10, 8] High Cap', layers: [10, 8] },
];

const ClusterScatterCanvas: React.FC<{ state: KMeansState }> = ({ state }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle coordinate grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const toX = (x: number) => ((x + 1) / 2) * w;
    const toY = (y: number) => ((1 - y) / 2) * h;
    const anomalySet = new Set(state.anomalyIndices);

    // Faint tether lines to assigned centroid
    state.points.forEach((pt, idx) => {
      const cIdx = state.assignments[idx] ?? 0;
      const centroid = state.centroids[cIdx];
      if (!centroid) return;
      ctx.beginPath();
      ctx.moveTo(toX(pt.x), toY(pt.y));
      ctx.lineTo(toX(centroid.x), toY(centroid.y));
      ctx.strokeStyle = anomalySet.has(idx)
        ? 'rgba(244, 63, 94, 0.45)'
        : 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = anomalySet.has(idx) ? 1.5 : 0.8;
      ctx.stroke();
    });

    // Points
    state.points.forEach((pt, idx) => {
      const cIdx = state.assignments[idx] ?? 0;
      const color = CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length];
      const cx = toX(pt.x);
      const cy = toY(pt.y);
      const isAnom = anomalySet.has(idx);

      if (isAnom) {
        ctx.beginPath();
        ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(cx, cy, isAnom ? 5 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = isAnom ? '#f43f5e' : color;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#020617';
      ctx.stroke();
    });

    // Centroids
    state.centroids.forEach((c, idx) => {
      const cx = toX(c.x);
      const cy = toY(c.y);
      const color = CLUSTER_COLORS[idx % CLUSTER_COLORS.length];
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 7);
      ctx.lineTo(cx + 7, cy + 7);
      ctx.moveTo(cx + 7, cy - 7);
      ctx.lineTo(cx - 7, cy + 7);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
    });
  }, [state]);

  return (
    <canvas
      ref={ref}
      width={420}
      height={340}
      data-testid="nexus-cluster-canvas"
      aria-label="K-Means++ telemetry cluster scatter plot with centroid markers and highlighted anomaly rings"
      className="w-full max-w-[460px] mx-auto aspect-[420/340] block rounded-xl bg-slate-950 border border-slate-800"
    />
  );
};

interface NeonOmegaMlPanelProps {
  stageId: NeonOmegaStageId;
  stageLabel: string;
  onMlContextChange: (ctx: NeonOmegaMlContext) => void;
  onRouteDirective: (directive: string) => void;
}

export const NeonOmegaMlPanel: React.FC<NeonOmegaMlPanelProps> = ({
  stageId,
  stageLabel,
  onMlContextChange,
  onRouteDirective,
}) => {
  const initialSaved = useMemo(
    () =>
      normalizeMlContext(
        loadSavedState<Partial<NeonOmegaMlContext> | null>(NEON_OMEGA_ML_SNAPSHOT_KEY, null)
      ),
    []
  );

  const [activeTab, setActiveTab] = useState<NeonOmegaMlTabId>('classifier');
  const [attachContext, setAttachContext] = useState<boolean>(initialSaved.enabled);

  // --- Tab 1: Deep MLP Classifier ---
  const [datasetId, setDatasetId] = useState<ExtendedDatasetId>(initialSaved.datasetId);
  const [archId, setArchId] = useState<string>('8-6');
  const [activation, setActivation] = useState<DeepActivation>(initialSaved.activation);
  const [optimizer, setOptimizer] = useState<MlOptimizerId>(initialSaved.optimizer);
  const [learningRate, setLearningRate] = useState<number>(0.06);
  const [seed, setSeed] = useState<number>(42);
  const [probeX1, setProbeX1] = useState<number>(0.25);
  const [probeX2, setProbeX2] = useState<number>(0.15);

  const dataSplit = useMemo(() => {
    const full = generateExtendedDataset(datasetId, 52, 0.08, 1337 + seed);
    return splitStratifiedDataset(full, 0.8, 2026);
  }, [datasetId, seed]);

  const activeLayers = useMemo(
    () => ARCH_PRESETS.find((p) => p.id === archId)?.layers ?? [8, 6],
    [archId]
  );

  const [model, setModel] = useState<DeepMlpModel>(() =>
    createDeepMlpModel([8, 6], initialSaved.activation, 42)
  );
  const [history, setHistory] = useState<DeepTrainingPoint[]>([]);
  const [autoTuneResults, setAutoTuneResults] = useState<AutoTuneResult[]>([]);
  const [isAutoTuning, setIsAutoTuning] = useState<boolean>(false);

  const trainMetrics = useMemo(() => evaluateDeepMlp(model, dataSplit.train), [model, dataSplit.train]);
  const valMetrics = useMemo(() => evaluateDeepMlp(model, dataSplit.val), [model, dataSplit.val]);
  const probeProb = useMemo(() => predictDeepMlp(model, probeX1, probeX2), [model, probeX1, probeX2]);
  const paramCount = useMemo(() => countDeepMlpParameters(model), [model]);

  const resetModel = (
    nextLayers: number[] = activeLayers,
    nextAct: DeepActivation = activation,
    nextSeed: number = seed
  ) => {
    setModel(createDeepMlpModel(nextLayers, nextAct, nextSeed));
    setHistory([]);
    setAutoTuneResults([]);
  };

  const handleTrainBatch = (epochs: number) => {
    const result = trainDeepMlpBatch(model, dataSplit.train, dataSplit.val, epochs, {
      optimizer,
      learningRate,
      l2Regularization: 0.001,
    });
    setModel(result.model);
    setHistory((prev) => [...prev, ...result.history].slice(-260));
  };

  const handleAutoTune = () => {
    setIsAutoTuning(true);
    setTimeout(() => {
      try {
        const results = runAutoHyperparameterSweep(dataSplit.train, dataSplit.val, 140);
        setAutoTuneResults(results);
        if (results[0]) {
          const best = results[0];
          setModel(best.model);
          setActivation(best.activation);
          setOptimizer(best.optimizer);
          setLearningRate(best.learningRate);
          const matchPreset = ARCH_PRESETS.find(
            (p) => p.layers.join(',') === best.hiddenLayers.join(',')
          );
          if (matchPreset) setArchId(matchPreset.id);
          const evalTrain = evaluateDeepMlp(best.model, dataSplit.train);
          const evalVal = evaluateDeepMlp(best.model, dataSplit.val);
          setHistory([
            {
              epoch: 1,
              trainLoss: 0.69,
              valLoss: 0.69,
              trainAcc: 0.5,
              valAcc: 0.5,
            },
            {
              epoch: best.model.epoch,
              trainLoss: evalTrain.loss,
              valLoss: evalVal.loss,
              trainAcc: evalTrain.accuracy,
              valAcc: evalVal.accuracy,
            },
          ]);
        }
      } finally {
        setIsAutoTuning(false);
      }
    }, 10);
  };

  // --- Tab 2: Naive Bayes Intent Classifier & Hydra Routing ---
  const [samples, setSamples] = useState<TextTrainingSample[]>(() =>
    normalizeIntentSamples(loadSavedState<unknown>(NEON_OMEGA_ML_SAMPLES_KEY, null))
  );
  const [probeDirective, setProbeDirective] = useState<string>(
    'Synchronize Prime 4.5 Sovereign Nexus Build One domains with AES-256 verification'
  );
  const [newSampleText, setNewSampleText] = useState<string>('');
  const [newSampleLabel, setNewSampleLabel] = useState<string>('orchestration');

  useEffect(() => {
    saveState(NEON_OMEGA_ML_SAMPLES_KEY, samples);
  }, [samples]);

  const nbModel = useMemo(() => trainNaiveBayes(samples), [samples]);
  const loocv = useMemo(
    () => evaluateNaiveBayesLeaveOneOut(samples, trainNaiveBayes, predictNaiveBayes),
    [samples]
  );
  const intentPrediction = useMemo(
    () => predictNaiveBayes(nbModel, probeDirective),
    [nbModel, probeDirective]
  );
  const semanticMatches = useMemo(
    () => findSemanticMatches(probeDirective, samples, 3),
    [probeDirective, samples]
  );
  const recommendedRoute = useMemo(
    () => routeIntentToHydraHead(intentPrediction.predictedClass),
    [intentPrediction.predictedClass]
  );
  const topIntentConf = intentPrediction.probabilities[0]?.probability ?? null;

  const handleAddSample = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSampleText.trim();
    const label = newSampleLabel.trim().toLowerCase();
    if (trimmed.length < 4 || label.length < 2) return;
    setSamples((prev) => [
      { id: `sn-custom-${Date.now()}`, text: trimmed, label },
      ...prev,
    ]);
    setNewSampleText('');
  };

  const handleResetSamples = () => {
    setSamples(createDefaultIntentSamples());
  };

  // --- Tab 3: K-Means++ Anomaly Clustering ---
  const [clusterK, setClusterK] = useState<number>(initialSaved.clusterK);
  const [clusterSeed, setClusterSeed] = useState<number>(77);
  const clusterPoints = useMemo(
    () => generateClusterDataset(22, 404 + clusterSeed),
    [clusterSeed]
  );
  const [kmeans, setKmeans] = useState<KMeansState>(() =>
    initKMeansPlusPlus(generateClusterDataset(22, 404 + 77), initialSaved.clusterK, 77)
  );

  const handleResetClusters = (nextK = clusterK, nextSeed = clusterSeed) => {
    const pts = generateClusterDataset(22, 404 + nextSeed);
    setKmeans(initKMeansPlusPlus(pts, nextK, nextSeed));
  };

  const handleStepCluster = () => {
    setKmeans((prev) => stepKMeans(prev));
  };

  const handleConvergeCluster = () => {
    setKmeans((prev) => {
      let cur = prev;
      for (let i = 0; i < 20 && !cur.converged; i++) {
        cur = stepKMeans(cur);
      }
      return cur;
    });
  };

  const anomalyList = useMemo(() => summarizeClusterAnomalies(kmeans), [kmeans]);

  // Sync live ML context snapshot to parent hub & localStorage
  useEffect(() => {
    const existing = loadSavedState<Partial<NeonOmegaMlContext> | null>(
      NEON_OMEGA_ML_SNAPSHOT_KEY,
      null
    );
    if (
      model.epoch === 0 &&
      kmeans.iteration === 0 &&
      typeof existing?.epoch === 'number' &&
      existing.epoch > 0
    ) {
      return;
    }
    const nextCtx: NeonOmegaMlContext = {
      enabled: attachContext,
      datasetId,
      architecture: formatArchitectureLabel(model.layerSizes),
      activation,
      optimizer,
      epoch: model.epoch,
      valAccuracy: valMetrics.accuracy,
      valLoss: valMetrics.loss,
      f1: valMetrics.f1,
      auc: valMetrics.auc,
      topIntentClass: intentPrediction.predictedClass !== 'unknown' ? intentPrediction.predictedClass : null,
      topIntentConfidence: topIntentConf,
      loocvAccuracy: loocv.accuracy,
      intentSampleCount: samples.length,
      clusterK: kmeans.k,
      clusterIteration: kmeans.iteration,
      clusterSilhouette: kmeans.silhouette,
      anomalyCount: kmeans.anomalyIndices.length,
      updatedAtIso: new Date().toISOString(),
    };
    saveState(NEON_OMEGA_ML_SNAPSHOT_KEY, nextCtx);
    onMlContextChange(nextCtx);
  }, [
    attachContext,
    datasetId,
    model.layerSizes,
    model.epoch,
    activation,
    optimizer,
    valMetrics.accuracy,
    valMetrics.loss,
    valMetrics.f1,
    valMetrics.auc,
    intentPrediction.predictedClass,
    topIntentConf,
    loocv.accuracy,
    samples.length,
    kmeans.k,
    kmeans.iteration,
    kmeans.silhouette,
    kmeans.anomalyIndices.length,
    onMlContextChange,
  ]);

  const isPrime45 = stageId === 'prime-4.5';

  return (
    <section
      id="sovereign-nexus-ml-engine"
      data-testid="sovereign-nexus-ml-panel"
      className={`rounded-3xl bg-slate-950 border p-6 space-y-5 ${
        isPrime45 ? 'border-amber-400/60 shadow-xl shadow-amber-500/10' : 'border-slate-800'
      }`}
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <Brain className="w-4 h-4 text-amber-400" />
            <h3 className="text-base sm:text-lg font-bold text-white">
              Sovereign Nexus Machine Learning Engine
            </h3>
            <span
              className={`px-2 py-0.5 rounded text-[10px] border ${
                isPrime45
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                  : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
              }`}
            >
              {isPrime45 ? 'PRIME 4.5 ACTIVE' : `LINKED · ${stageLabel.toUpperCase()}`}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real in-browser Deep MLP training, Laplace-smoothed Naive Bayes Hydra directive routing,
            and K-Means++ anomaly clustering. Telemetry attaches directly to your console directives.
          </p>
        </div>

        <label className="inline-flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none shrink-0 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2">
          <input
            type="checkbox"
            checked={attachContext}
            onChange={(e) => setAttachContext(e.target.checked)}
            className="w-4 h-4 accent-amber-400 rounded cursor-pointer"
          />
          <span>Attach ML context to console</span>
        </label>
      </div>

      {/* Live Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3">
          <div className="text-[10px] text-slate-400 uppercase">MLP Val Accuracy</div>
          <div className="text-base font-bold text-emerald-400 mt-0.5 tabular-nums">
            {(valMetrics.accuracy * 100).toFixed(1)}%
            {model.epoch === 0 && (
              <span className="text-[10px] font-normal text-slate-400 ml-1">init</span>
            )}
          </div>
          <div className="text-[10px] text-slate-500 tabular-nums">
            {model.epoch === 0
              ? `Epoch 0 · ${paramCount} params`
              : `Epoch ${model.epoch} · ${paramCount} params`}
          </div>
        </div>
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3">
          <div className="text-[10px] text-slate-400 uppercase">ROC AUC / F1</div>
          <div className="text-base font-bold text-cyan-300 mt-0.5 tabular-nums">
            {valMetrics.auc.toFixed(3)} / {valMetrics.f1.toFixed(3)}
          </div>
          <div className="text-[10px] text-slate-500">
            {optimizer.toUpperCase()} · {activation.toUpperCase()}
          </div>
        </div>
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3">
          <div className="text-[10px] text-slate-400 uppercase">Intent LOOCV</div>
          <div className="text-base font-bold text-amber-300 mt-0.5 tabular-nums">
            {(loocv.accuracy * 100).toFixed(1)}%
          </div>
          <div className="text-[10px] text-slate-500 tabular-nums">
            {loocv.correct}/{loocv.total} samples
          </div>
        </div>
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3">
          <div className="text-[10px] text-slate-400 uppercase">Cluster Anomalies</div>
          <div className="text-base font-bold text-rose-400 mt-0.5 tabular-nums">
            {kmeans.anomalyIndices.length} Flagged
          </div>
          <div className="text-[10px] text-slate-500 tabular-nums">
            k={kmeans.k} · sil {kmeans.silhouette.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Sovereign Nexus Machine Learning Modules"
        className="flex flex-wrap items-center gap-2"
      >
        {(
          [
            { id: 'classifier', label: 'Neural Classifier', icon: Zap },
            { id: 'routing', label: 'Intent & Routing', icon: Compass },
            { id: 'clustering', label: 'Anomaly Clustering', icon: Activity },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              data-testid={`nexus-ml-tab-${id}`}
              onClick={() => setActiveTab(id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer transition-colors ${
                selected
                  ? 'bg-gradient-to-r from-amber-500/25 to-cyan-500/25 border-amber-400/60 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Deep MLP Classifier */}
      {activeTab === 'classifier' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 uppercase block">Dataset</span>
              <select
                value={datasetId}
                onChange={(e) => {
                  const next = e.target.value as ExtendedDatasetId;
                  setDatasetId(next);
                  setHistory([]);
                  setAutoTuneResults([]);
                  setModel(createDeepMlpModel(activeLayers, activation, seed));
                }}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white outline-none focus:border-amber-400"
              >
                <option value="moons">Two Moons</option>
                <option value="circles">Concentric Circles</option>
                <option value="xor">XOR Quadrants</option>
                <option value="spiral">Twin Spiral</option>
                <option value="linear">Linear Split</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 uppercase block">Architecture</span>
              <select
                value={archId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setArchId(nextId);
                  const preset = ARCH_PRESETS.find((p) => p.id === nextId) ?? ARCH_PRESETS[1];
                  resetModel(preset.layers, activation, seed);
                }}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white outline-none focus:border-amber-400"
              >
                {ARCH_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 uppercase block">Activation</span>
              <select
                value={activation}
                onChange={(e) => {
                  const nextAct = e.target.value as DeepActivation;
                  setActivation(nextAct);
                  resetModel(activeLayers, nextAct, seed);
                }}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white outline-none focus:border-amber-400"
              >
                <option value="tanh">tanh</option>
                <option value="gelu">GELU</option>
                <option value="relu">Leaky ReLU</option>
                <option value="sigmoid">Sigmoid</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 uppercase block">Optimizer</span>
              <select
                value={optimizer}
                onChange={(e) => setOptimizer(e.target.value as MlOptimizerId)}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white outline-none focus:border-amber-400"
              >
                <option value="adam">Adam (lr {learningRate})</option>
                <option value="momentum">Momentum</option>
                <option value="sgd">SGD</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="nexus-ml-train-60"
              onClick={() => handleTrainBatch(60)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Train +60 Epochs</span>
            </button>
            <button
              type="button"
              data-testid="nexus-ml-train-150"
              onClick={() => handleTrainBatch(150)}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Train +150</span>
            </button>
            <button
              type="button"
              data-testid="nexus-ml-autotune"
              disabled={isAutoTuning}
              onClick={handleAutoTune}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAutoTuning ? 'Sweeping…' : 'Auto-Tune 6 Configs'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const nextSeed = seed + 1;
                setSeed(nextSeed);
                resetModel(activeLayers, activation, nextSeed);
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Seed</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Decision Boundary */}
            <div className="lg:col-span-5 space-y-2 flex flex-col">
              <div className="w-full max-w-[420px] mx-auto aspect-square rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
                <DeepDecisionCanvas
                  model={model}
                  trainSet={dataSplit.train}
                  valSet={dataSplit.val}
                  probeX1={probeX1}
                  probeX2={probeX2}
                  onCanvasClick={(x1, x2) => {
                    setProbeX1(Number(x1.toFixed(2)));
                    setProbeX2(Number(x2.toFixed(2)));
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-900/70 border border-slate-800 rounded-xl px-3 py-2">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-amber-400" />
                  Probe ({probeX1.toFixed(2)}, {probeX2.toFixed(2)})
                </span>
                <span
                  data-testid="nexus-ml-probe-output"
                  className={`font-bold tabular-nums ${
                    probeProb >= 0.5 ? 'text-emerald-400' : 'text-indigo-300'
                  }`}
                >
                  P(class 1) = {(probeProb * 100).toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Curves, ROC, Confusion Matrix, Topology */}
            <div className="lg:col-span-7 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400 uppercase">
                  <span>Train / Validation Loss &amp; Accuracy</span>
                  <span className="tabular-nums">
                    Train {(trainMetrics.accuracy * 100).toFixed(1)}% · Val{' '}
                    {(valMetrics.accuracy * 100).toFixed(1)}%
                  </span>
                </div>
                <DualLearningCurveCanvas history={history} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase">ROC Curve (Validation)</div>
                  <RocCurveCanvas rocCurve={valMetrics.rocCurve} auc={valMetrics.auc} />
                </div>
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 flex flex-col justify-between">
                  <div className="text-[10px] text-slate-400 uppercase">Validation Confusion</div>
                  <div className="grid grid-cols-2 gap-2 my-2 text-center text-xs tabular-nums">
                    <div className="rounded-lg bg-emerald-950/60 border border-emerald-500/30 p-2">
                      <div className="text-[10px] text-emerald-300">TP</div>
                      <div className="font-bold text-white">{valMetrics.confusion.tp}</div>
                    </div>
                    <div className="rounded-lg bg-rose-950/50 border border-rose-500/30 p-2">
                      <div className="text-[10px] text-rose-300">FP</div>
                      <div className="font-bold text-white">{valMetrics.confusion.fp}</div>
                    </div>
                    <div className="rounded-lg bg-amber-950/50 border border-amber-500/30 p-2">
                      <div className="text-[10px] text-amber-300">FN</div>
                      <div className="font-bold text-white">{valMetrics.confusion.fn}</div>
                    </div>
                    <div className="rounded-lg bg-indigo-950/60 border border-indigo-500/30 p-2">
                      <div className="text-[10px] text-indigo-300">TN</div>
                      <div className="font-bold text-white">{valMetrics.confusion.tn}</div>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-400 flex justify-between tabular-nums">
                    <span>Prec {(valMetrics.precision * 100).toFixed(0)}%</span>
                    <span>Rec {(valMetrics.recall * 100).toFixed(0)}%</span>
                    <span>Loss {valMetrics.loss.toFixed(3)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] text-slate-400 uppercase">
                  Network Topology ({formatArchitectureLabel(model.layerSizes)})
                </div>
                <NetworkTopologyCanvas model={model} />
              </div>
            </div>
          </div>

          {autoTuneResults.length > 0 && (
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 space-y-2">
              <div className="text-xs font-bold text-amber-300">
                Auto-Tune Leaderboard (Best config applied automatically)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px]">
                {autoTuneResults.slice(0, 6).map((res, idx) => (
                  <div
                    key={res.id}
                    className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                      idx === 0
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="truncate">{res.label}</span>
                    <span className="font-bold tabular-nums shrink-0">
                      {(res.valAccuracy * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Intent Classifier & Hydra Head Routing */}
      {activeTab === 'routing' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="nexus-intent-input" className="text-xs font-bold text-slate-300 block">
              Classify &amp; Route a Directive
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="nexus-intent-input"
                type="text"
                value={probeDirective}
                onChange={(e) => setProbeDirective(e.target.value)}
                placeholder="Type any command or directive to classify…"
                className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
              />
              <button
                type="button"
                data-testid="nexus-ml-route-btn"
                disabled={!probeDirective.trim()}
                onClick={() => onRouteDirective(probeDirective.trim())}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send to Console</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">Naive Bayes Probability Output</span>
                <span className="text-[11px] text-amber-300 tabular-nums">
                  LOOCV {(loocv.accuracy * 100).toFixed(1)}% ({loocv.correct}/{loocv.total})
                </span>
              </div>

              <div className="space-y-2">
                {intentPrediction.probabilities.map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span
                        className={
                          item.label === intentPrediction.predictedClass
                            ? 'text-white font-bold uppercase'
                            : 'text-slate-400 uppercase'
                        }
                      >
                        {item.label}
                      </span>
                      <span className="text-slate-300 tabular-nums">
                        {(item.probability * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          item.label === intentPrediction.predictedClass
                            ? 'bg-gradient-to-r from-amber-400 to-cyan-400'
                            : 'bg-slate-600'
                        }`}
                        style={{ width: `${Math.max(2, item.probability * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {intentPrediction.topTokens.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1.5 text-[10px]">
                  <span className="text-slate-500">Top tokens:</span>
                  {intentPrediction.topTokens.map((t) => (
                    <span
                      key={t.token}
                      className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-cyan-300"
                    >
                      {t.token}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div
                data-testid="nexus-ml-route-card"
                className={`rounded-2xl border p-4 space-y-1.5 ${recommendedRoute.accentClass}`}
              >
                <div className="text-[10px] uppercase opacity-80">Recommended Hydra Head</div>
                <div className="text-sm font-bold text-white">{recommendedRoute.headTitle}</div>
                <p className="text-xs opacity-90 leading-relaxed">{recommendedRoute.rationale}</p>
              </div>

              <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-2">
                <div className="text-xs font-bold text-white">Closest TF-IDF Matches</div>
                {semanticMatches.length === 0 ? (
                  <p className="text-xs text-slate-500">Type keywords to inspect semantic neighbors.</p>
                ) : (
                  <div className="space-y-2">
                    {semanticMatches.map((m) => (
                      <div
                        key={m.sample.id}
                        className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5 text-[11px] flex justify-between gap-3"
                      >
                        <span className="text-slate-300 line-clamp-2">{m.sample.text}</span>
                        <span className="text-cyan-300 font-bold shrink-0 tabular-nums">
                          {m.sample.label} · {(m.similarity * 100).toFixed(0)}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Add Custom Training Sample */}
          <form
            onSubmit={handleAddSample}
            className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white">
                Teach Classifier ({samples.length} labeled samples)
              </span>
              <button
                type="button"
                onClick={handleResetSamples}
                className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
              >
                Restore Defaults
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
              <input
                type="text"
                value={newSampleText}
                onChange={(e) => setNewSampleText(e.target.value)}
                placeholder="Add example directive phrase to retrain live…"
                aria-label="New training phrase"
                className="md:col-span-7 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400"
              />
              <select
                value={newSampleLabel}
                onChange={(e) => setNewSampleLabel(e.target.value)}
                aria-label="Training sample class label"
                className="md:col-span-3 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
              >
                <option value="orchestration">orchestration</option>
                <option value="security">security</option>
                <option value="governance">governance</option>
                <option value="machine-learning">machine-learning</option>
                <option value="automation">automation</option>
                <option value="culinary">culinary</option>
              </select>
              <button
                type="submit"
                data-testid="nexus-ml-add-sample"
                disabled={newSampleText.trim().length < 4}
                className="md:col-span-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: K-Means++ Anomaly Clustering */}
      {activeTab === 'clustering' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5">
              <span className="text-slate-400">Clusters k</span>
              <select
                value={clusterK}
                onChange={(e) => {
                  const nextK = Number(e.target.value);
                  setClusterK(nextK);
                  handleResetClusters(nextK, clusterSeed);
                }}
                className="bg-transparent text-white font-bold outline-none pr-1 cursor-pointer"
              >
                {[2, 3, 4, 5, 6].map((kVal) => (
                  <option key={kVal} value={kVal} className="bg-slate-900">
                    {kVal}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              data-testid="nexus-cluster-step"
              onClick={handleStepCluster}
              className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer"
            >
              Step Iteration
            </button>
            <button
              type="button"
              data-testid="nexus-cluster-converge"
              onClick={handleConvergeCluster}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
            >
              Converge K-Means++
            </button>
            <button
              type="button"
              onClick={() => {
                const nextSeed = clusterSeed + 1;
                setClusterSeed(nextSeed);
                handleResetClusters(clusterK, nextSeed);
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reseed ({clusterPoints.length} pts)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7">
              <ClusterScatterCanvas state={kmeans} />
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-400 uppercase">Iteration</div>
                  <div className="text-base font-bold text-white tabular-nums">
                    {kmeans.iteration}{' '}
                    <span className="text-[10px] text-emerald-400">
                      {kmeans.converged ? 'Converged' : 'Active'}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-400 uppercase">Silhouette / Inertia</div>
                  <div className="text-sm font-bold text-cyan-300 tabular-nums mt-0.5">
                    {kmeans.silhouette.toFixed(3)} / {kmeans.inertia.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-2 max-h-[225px] overflow-y-auto">
                <div className="text-xs font-bold text-rose-300">
                  Detected Outliers ({anomalyList.length})
                </div>
                {anomalyList.length === 0 ? (
                  <p className="text-xs text-slate-500">No points exceed distance threshold.</p>
                ) : (
                  anomalyList.map((a) => (
                    <div
                      key={a.index}
                      className="flex items-center justify-between text-[11px] bg-slate-950/70 border border-rose-500/25 rounded-lg px-2.5 py-1.5 tabular-nums"
                    >
                      <span className="text-slate-200">
                        Node #{a.index} ({a.x.toFixed(2)}, {a.y.toFixed(2)})
                      </span>
                      <span className="text-rose-400 font-bold">
                        c{a.cluster} · d={a.distance.toFixed(2)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
