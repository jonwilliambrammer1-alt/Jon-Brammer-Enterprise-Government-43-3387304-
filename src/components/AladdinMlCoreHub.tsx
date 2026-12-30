import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Download,
  Info,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Send,
  ShieldAlert,
  Sliders,
  Sparkles,
  Target,
} from 'lucide-react';
import { PortfolioFactorRiskPanel } from './PortfolioFactorRiskPanel';
import { saveState } from '../utils/buildPersistence';
import {
  ALADDIN_ML_STORAGE_KEY,
  ALADDIN_SCENARIOS,
  BAYESIAN_SIGNALS,
  buildAladdinBriefDirective,
  buildAladdinSnapshot,
  computeBayesianBeliefUpdate,
  createLogisticModel,
  evaluateLogisticModel,
  getAladdinScenario,
  predictLogisticProb,
  runAnomalyAttributionEngine,
  runMonteCarloRiskSimulation,
  trainLogisticSteps,
  type AladdinFactorWeight,
  type AladdinScenarioId,
  type AladdinTabId,
  type EntitySignalRow,
  type HistogramBin,
  type SignalObservation,
} from '../utils/aladdinMlCore';

interface AladdinMlCoreHubProps {
  onNavigateTab?: (tabId: 'neon-omniverse-prime-supreme' | 'hydra-fusion' | 'hyper-ml-core') => void;
  onSendBrief?: (brief: string) => void;
}

const HistogramChart: React.FC<{ bins: HistogramBin[]; var95: number; var99: number }> = ({
  bins,
  var95,
  var99,
}) => {
  const maxCount = Math.max(1, ...bins.map((b) => b.count));
  const width = 560;
  const height = 190;
  const padL = 28;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const barW = plotW / Math.max(1, bins.length);

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-h-[210px]"
        role="img"
        aria-label="Monte Carlo loss distribution histogram"
      >
        <line
          x1={padL}
          y1={padT + plotH}
          x2={width - padR}
          y2={padT + plotH}
          stroke="#334155"
          strokeWidth={1}
        />
        {bins.map((bin, idx) => {
          const barH = (bin.count / maxCount) * plotH;
          const x = padL + idx * barW + 1.5;
          const y = padT + plotH - barH;
          const fill = bin.isTail99
            ? '#fb7185'
            : bin.isTail95
            ? '#fbbf24'
            : '#22d3ee';
          return (
            <rect
              key={idx}
              x={x}
              y={y}
              width={Math.max(2, barW - 3)}
              height={Math.max(1, barH)}
              rx={2}
              fill={fill}
              fillOpacity={bin.isTail99 || bin.isTail95 ? 0.92 : 0.72}
            />
          );
        })}
        <text x={padL} y={height - 8} fill="#94a3b8" fontSize={10} fontFamily="monospace">
          {bins[0]?.from.toFixed(1)}%
        </text>
        <text
          x={width / 2}
          y={height - 8}
          fill="#fbbf24"
          fontSize={10}
          textAnchor="middle"
          fontFamily="monospace"
        >
          VaR95 {var95.toFixed(2)}% · VaR99 {var99.toFixed(2)}%
        </text>
        <text
          x={width - padR}
          y={height - 8}
          fill="#94a3b8"
          fontSize={10}
          textAnchor="end"
          fontFamily="monospace"
        >
          {bins[bins.length - 1]?.to.toFixed(1)}%
        </text>
      </svg>
    </div>
  );
};

const TrajectoryChart: React.FC<{
  prior: number;
  steps: Array<{ label: string; posteriorAfter: number }>;
}> = ({ prior, steps }) => {
  const width = 520;
  const height = 160;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const pts = [prior, ...steps.map((s) => s.posteriorAfter)];
  const toX = (i: number) => padL + (i / Math.max(1, pts.length - 1)) * plotW;
  const toY = (v: number) => padT + (1 - Math.max(0, Math.min(1, v))) * plotH;
  const d = pts
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto max-h-[180px]"
      role="img"
      aria-label="Bayesian posterior belief update trajectory"
    >
      {[0, 0.25, 0.5, 0.75, 1].map((g) => (
        <g key={g}>
          <line
            x1={padL}
            y1={toY(g)}
            x2={width - padR}
            y2={toY(g)}
            stroke="#1e293b"
            strokeDasharray={g === 0.5 ? '4 4' : undefined}
          />
          <text
            x={padL - 6}
            y={toY(g) + 3}
            fill="#64748b"
            fontSize={9}
            textAnchor="end"
            fontFamily="monospace"
          >
            {Math.round(g * 100)}%
          </text>
        </g>
      ))}
      <path d={d} fill="none" stroke="#34d399" strokeWidth={2.5} strokeLinejoin="round" />
      {pts.map((v, i) => (
        <circle
          key={i}
          cx={toX(i)}
          cy={toY(v)}
          r={4}
          fill={v >= 0.65 ? '#fb7185' : v >= 0.4 ? '#fbbf24' : '#34d399'}
          stroke="#020617"
          strokeWidth={1.5}
        />
      ))}
      <text x={padL} y={height - 6} fill="#94a3b8" fontSize={9} fontFamily="monospace">
        Prior
      </text>
      <text
        x={width - padR}
        y={height - 6}
        fill="#34d399"
        fontSize={9}
        textAnchor="end"
        fontFamily="monospace"
      >
        After {steps.length} signals
      </text>
    </svg>
  );
};

const LossCurveChart: React.FC<{ history: Array<{ step: number; loss: number; accuracy: number }> }> = ({
  history,
}) => {
  if (history.length === 0) {
    return (
      <div className="h-[140px] flex items-center justify-center text-xs text-slate-400">
        Click Train to record L2 logistic regression loss convergence.
      </div>
    );
  }
  const width = 460;
  const height = 150;
  const padL = 36;
  const padR = 14;
  const padT = 14;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxLoss = Math.max(0.8, ...history.map((h) => h.loss));
  const toX = (i: number) => padL + (i / Math.max(1, history.length - 1)) * plotW;
  const toYLoss = (v: number) => padT + (1 - Math.min(1, v / maxLoss)) * plotH;
  const toYAcc = (v: number) => padT + (1 - Math.max(0, Math.min(1, v))) * plotH;

  const lossPath = history
    .map((h, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYLoss(h.loss).toFixed(1)}`)
    .join(' ');
  const accPath = history
    .map((h, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYAcc(h.accuracy).toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto max-h-[165px]"
      role="img"
      aria-label="Logistic regression loss and accuracy curve"
    >
      <line x1={padL} y1={padT + plotH} x2={width - padR} y2={padT + plotH} stroke="#334155" />
      <path d={lossPath} fill="none" stroke="#fbbf24" strokeWidth={2.2} />
      <path d={accPath} fill="none" stroke="#34d399" strokeWidth={2.2} />
      <text x={padL} y={height - 6} fill="#94a3b8" fontSize={9} fontFamily="monospace">
        Step {history[0].step}
      </text>
      <text x={width / 2} y={height - 6} fill="#fbbf24" fontSize={9} textAnchor="middle" fontFamily="monospace">
        Loss (amber) · Accuracy (emerald)
      </text>
      <text x={width - padR} y={height - 6} fill="#94a3b8" fontSize={9} textAnchor="end" fontFamily="monospace">
        Step {history[history.length - 1].step}
      </text>
    </svg>
  );
};

export const AladdinMlCoreHub: React.FC<AladdinMlCoreHubProps> = ({
  onNavigateTab,
  onSendBrief,
}) => {
  const [activeTab, setActiveTab] = useState<AladdinTabId>('risk');
  const [scenarioId, setScenarioId] = useState<AladdinScenarioId>('global-logistics');
  const scenario = useMemo(() => getAladdinScenario(scenarioId), [scenarioId]);

  // Tab 1: Monte Carlo state
  const [factors, setFactors] = useState<AladdinFactorWeight[]>(() =>
    ALADDIN_SCENARIOS[0].factors.map((f) => ({ ...f }))
  );
  const [correlation, setCorrelation] = useState<number>(ALADDIN_SCENARIOS[0].defaultCorrelation);
  const [runs, setRuns] = useState<number>(1000);
  const [seed, setSeed] = useState<number>(2026);

  // Tab 2: Bayesian belief state
  const [prior, setPrior] = useState<number>(ALADDIN_SCENARIOS[0].defaultPrior);
  const [observations, setObservations] = useState<Record<string, SignalObservation>>(() =>
    Object.fromEntries(BAYESIAN_SIGNALS.map((s) => [s.id, s.defaultState]))
  );

  // Tab 3: Anomaly & attribution state
  const [customEntities, setCustomEntities] = useState<EntitySignalRow[]>([]);
  const [thresholdScore, setThresholdScore] = useState<number>(58);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [newEntityName, setNewEntityName] = useState<string>('');
  const [newEntitySector, setNewEntitySector] = useState<string>('Custom');
  const [newEntityScore, setNewEntityScore] = useState<number>(78);

  // Tab 4: Logistic Regression state
  const [l2Lambda, setL2Lambda] = useState<number>(0.08);
  const [logisticModel, setLogisticModel] = useState(() =>
    trainLogisticSteps(createLogisticModel(ALADDIN_SCENARIOS[0].entities, 0.28, 0.08), ALADDIN_SCENARIOS[0].entities, 60)
  );
  const [probeValues, setProbeValues] = useState<[number, number, number, number, number]>([68, 72, 61, 45, 52]);
  const [banner, setBanner] = useState<string | null>(null);

  const allEntities = useMemo(
    () => [...scenario.entities, ...customEntities],
    [scenario.entities, customEntities]
  );

  const handleSelectScenario = (nextId: AladdinScenarioId) => {
    const nextSpec = getAladdinScenario(nextId);
    setScenarioId(nextId);
    setFactors(nextSpec.factors.map((f) => ({ ...f })));
    setCorrelation(nextSpec.defaultCorrelation);
    setPrior(nextSpec.defaultPrior);
    setCustomEntities([]);
    setSelectedEntityId(null);
    const fresh = createLogisticModel(nextSpec.entities, 0.28, l2Lambda);
    setLogisticModel(trainLogisticSteps(fresh, nextSpec.entities, 60));
    setBanner(`Loaded scenario: ${nextSpec.label}.`);
    setTimeout(() => setBanner(null), 3000);
  };

  const monteCarlo = useMemo(
    () =>
      runMonteCarloRiskSimulation({
        scenarioId,
        runs,
        correlation,
        seed,
        factors,
      }),
    [scenarioId, runs, correlation, seed, factors]
  );

  const bayes = useMemo(
    () => computeBayesianBeliefUpdate(prior, BAYESIAN_SIGNALS, observations),
    [prior, observations]
  );

  const anomaly = useMemo(
    () => runAnomalyAttributionEngine(scenarioId, allEntities, thresholdScore),
    [scenarioId, allEntities, thresholdScore]
  );

  const selectedEntity =
    anomaly.entities.find((e) => e.id === selectedEntityId) ?? anomaly.entities[0] ?? null;

  const logisticEval = useMemo(
    () => evaluateLogisticModel(logisticModel, allEntities),
    [logisticModel, allEntities]
  );

  const probeProb = useMemo(
    () => predictLogisticProb(logisticModel, probeValues),
    [logisticModel, probeValues]
  );

  const snapshot = useMemo(
    () =>
      buildAladdinSnapshot({
        scenarioId,
        monteCarlo,
        bayes,
        anomaly,
        logisticEval,
        logisticSteps: logisticModel.steps,
      }),
    [scenarioId, monteCarlo, bayes, anomaly, logisticEval, logisticModel.steps]
  );

  useEffect(() => {
    saveState(ALADDIN_ML_STORAGE_KEY, snapshot);
  }, [snapshot]);

  const handleTrainLogistic = (steps: number) => {
    setLogisticModel((prev) => trainLogisticSteps({ ...prev, l2Lambda }, allEntities, steps));
  };

  const handleResetLogistic = () => {
    setLogisticModel(createLogisticModel(allEntities, 0.28, l2Lambda));
  };

  const handleAddEntity = () => {
    const cleanName = newEntityName.trim();
    if (!cleanName) return;
    const base = Math.max(5, Math.min(99, newEntityScore));
    const row: EntitySignalRow = {
      id: `custom-${Date.now()}`,
      name: cleanName,
      sector: newEntitySector.trim() || 'Custom',
      features: [
        Math.min(99, base),
        Math.min(99, Math.max(5, base - 6)),
        Math.min(99, base + 4),
        Math.min(99, Math.max(5, base - 14)),
        Math.min(99, Math.max(5, base - 8)),
      ],
      label: base >= 58 ? 1 : 0,
    };
    setCustomEntities((prev) => [...prev, row]);
    setSelectedEntityId(row.id);
    setNewEntityName('');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        format: 'apex-aladdin-ml-core-v1',
        disclaimer:
          'Conceptual in-browser intelligence & risk ML engine using synthetic deterministic data. Not connected to any real or classified agency system.',
        snapshot,
        stressTests: monteCarlo.stressTests,
        bayesSteps: bayes.steps,
        topAnomalies: anomaly.entities.slice(0, 5),
        logisticWeights: logisticModel.weights,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aladdin-ml-report-${scenarioId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendBrief = () => {
    const brief = buildAladdinBriefDirective(snapshot);
    onSendBrief?.(brief);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(brief).catch(() => undefined);
    }
    setBanner('Aladdin ML briefing copied and ready for Hydra AI synthesis.');
    setTimeout(() => setBanner(null), 3500);
  };

  const threatBadgeColor =
    bayes.threatLevel === 'critical'
      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
      : bayes.threatLevel === 'high'
      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
      : bayes.threatLevel === 'elevated'
      ? 'bg-yellow-500/20 text-yellow-200 border-yellow-500/40'
      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';

  return (
    <div
      data-testid="aladdin-ml-core-hub"
      className="scroll-mt-28 rounded-3xl bg-slate-950 text-slate-100 border border-emerald-500/35 p-5 sm:p-7 space-y-6 shadow-2xl"
    >
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Aladdin ML &amp; Portfolio Risk Core
            </h2>
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-bold text-emerald-300 uppercase">
              5 Live Analytics Engines
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Interactive multi-factor Monte Carlo Value-at-Risk, multi-asset portfolio covariance
            &amp; Sharpe optimization, exact Bayesian belief updating, isolation-style anomaly
            attribution, and online L2-regularized logistic regression running locally in your
            browser.
          </p>
          <div className="flex items-start gap-2 rounded-xl bg-amber-950/35 border border-amber-500/30 px-3 py-2 text-[11px] text-amber-200/90">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-400" />
            <span>
              Conceptual in-browser simulation using synthetic data only. In the real world,
              BlackRock&apos;s Aladdin is a private institutional asset-management platform (separate
              from the Central Intelligence Agency); this hub does not connect to any proprietary
              or classified system.
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="aladdin-export-btn"
            onClick={handleExportJson}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            data-testid="aladdin-brief-btn"
            onClick={handleSendBrief}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Copy ML Brief</span>
          </button>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('neon-omniverse-prime-supreme')}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/35 text-cyan-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span>Nexus Bridge</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-4 py-2 text-xs text-emerald-200 font-semibold">
          {banner}
        </div>
      )}

      {/* Scenario Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {ALADDIN_SCENARIOS.map((s) => {
          const active = s.id === scenarioId;
          return (
            <button
              key={s.id}
              type="button"
              data-testid={`aladdin-scenario-${s.id}`}
              onClick={() => handleSelectScenario(s.id)}
              className={`text-left rounded-2xl border p-3.5 transition-colors cursor-pointer space-y-1 ${
                active
                  ? 'bg-emerald-950/35 border-emerald-400/60 text-white'
                  : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span>{s.label}</span>
                {active && <span className="text-[10px] text-emerald-400 shrink-0">ACTIVE</span>}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">{s.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* 4 Live KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
          <div className="text-[10px] uppercase text-slate-400 font-semibold">Monte Carlo VaR 95%</div>
          <div
            data-testid="aladdin-kpi-var95"
            className="text-2xl font-bold text-amber-300 tabular-nums"
          >
            {monteCarlo.var95.toFixed(2)}%
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            VaR99 {monteCarlo.var99.toFixed(2)}% · CVaR {monteCarlo.cvar95.toFixed(2)}%
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
          <div className="text-[10px] uppercase text-slate-400 font-semibold">Bayesian Threat</div>
          <div className="flex items-baseline gap-2">
            <span
              data-testid="aladdin-kpi-posterior"
              className="text-2xl font-bold text-emerald-300 tabular-nums"
            >
              {(bayes.posterior * 100).toFixed(1)}%
            </span>
            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase ${threatBadgeColor}`}>
              {bayes.threatLevel}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            Prior {(prior * 100).toFixed(0)}% · LR {bayes.cumulativeLikelihoodRatio}×
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
          <div className="text-[10px] uppercase text-slate-400 font-semibold">Isolation Anomalies</div>
          <div
            data-testid="aladdin-kpi-anomalies"
            className="text-2xl font-bold text-rose-300 tabular-nums"
          >
            {anomaly.flaggedCount}
            <span className="text-sm text-slate-500 font-normal">/{anomaly.entities.length}</span>
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            Top driver: {anomaly.entities[0]?.topFactorLabel ?? '—'}
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
          <div className="text-[10px] uppercase text-slate-400 font-semibold">L2 Logistic Classifier</div>
          <div
            data-testid="aladdin-kpi-accuracy"
            className="text-2xl font-bold text-cyan-300 tabular-nums"
          >
            {(logisticEval.accuracy * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            F1 {logisticEval.f1.toFixed(2)} · {logisticModel.steps} steps
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'risk' as const, label: 'Monte Carlo & VaR', icon: BarChart3 },
          { id: 'portfolio' as const, label: 'Portfolio & Factor Risk', icon: Scale },
          { id: 'bayes' as const, label: 'Bayesian Beliefs', icon: Target },
          { id: 'anomaly' as const, label: 'Anomaly & Attribution', icon: AlertTriangle },
          { id: 'classifier' as const, label: 'Logistic Classifier', icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`aladdin-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-600 border-emerald-400/60 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1.5: Portfolio & Factor Risk */}
      {activeTab === 'portfolio' && <PortfolioFactorRiskPanel />}

      {/* Tab 1: Monte Carlo Risk & VaR */}
      {activeTab === 'risk' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Factor Weights &amp; Regime</span>
                </span>
                <button
                  type="button"
                  data-testid="aladdin-run-mc-btn"
                  onClick={() => setSeed((s) => s + 17)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>Re-Seed Run</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {factors.map((f, idx) => (
                  <div key={f.id} className="space-y-1">
                    <div className="flex justify-between text-[11px] tabular-nums">
                      <span className="text-slate-300">{f.label}</span>
                      <span className="text-cyan-300 font-semibold">
                        {monteCarlo.effectiveWeights[f.id]?.toFixed(1)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      value={f.weight}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setFactors((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, weight: val } : item))
                        );
                      }}
                      className="w-full accent-emerald-400"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="flex justify-between text-[11px] tabular-nums">
                  <span className="text-slate-300">Cross-Factor Correlation (ρ)</span>
                  <span className="text-amber-300 font-bold">{correlation.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.05}
                  value={correlation}
                  onChange={(e) => setCorrelation(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[250, 500, 1000, 2000].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRuns(r)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer tabular-nums ${
                        runs === r
                          ? 'bg-cyan-600 border-cyan-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {r} runs
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-white">
                  Simulated Loss Distribution ({monteCarlo.runs} paths · seed #{seed})
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  Mean {monteCarlo.meanLoss.toFixed(2)}% · σ {monteCarlo.stdDev.toFixed(2)}%
                </div>
              </div>
              <HistogramChart
                bins={monteCarlo.histogram}
                var95={monteCarlo.var95}
                var99={monteCarlo.var99}
              />
              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Tail Exceedances</div>
                  <div className="text-sm font-bold text-amber-300 tabular-nums">
                    {monteCarlo.tailExceedances}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Min / Max Loss</div>
                  <div className="text-sm font-bold text-slate-200 tabular-nums">
                    {monteCarlo.minLoss.toFixed(1)}% / {monteCarlo.maxLoss.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Expected Shortfall</div>
                  <div className="text-sm font-bold text-rose-300 tabular-nums">
                    {monteCarlo.cvar95.toFixed(2)}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stress Test Table */}
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
            <div className="text-xs font-bold text-white">5-Scenario Stress Test Matrix</div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[540px]">
                <thead>
                  <tr className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                    <th className="py-2 pr-3">Regime</th>
                    <th className="py-2 pr-3">Shock Assumption</th>
                    <th className="py-2 pr-3 text-right">Mean</th>
                    <th className="py-2 pr-3 text-right">VaR 95%</th>
                    <th className="py-2 pr-3 text-right">CVaR 95%</th>
                    <th className="py-2 text-right">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 tabular-nums">
                  {monteCarlo.stressTests.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-950/60">
                      <td className="py-2.5 pr-3 font-semibold text-white">{st.label}</td>
                      <td className="py-2.5 pr-3 text-slate-400">{st.description}</td>
                      <td className="py-2.5 pr-3 text-right text-slate-200">
                        {st.shockedMeanLoss.toFixed(2)}%
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold text-amber-300">
                        {st.shockedVar95.toFixed(2)}%
                      </td>
                      <td className="py-2.5 pr-3 text-right text-rose-300">
                        {st.shockedCvar95.toFixed(2)}%
                      </td>
                      <td className="py-2.5 text-right uppercase text-[10px] font-bold">
                        <span
                          className={
                            st.severity === 'critical'
                              ? 'text-rose-400'
                              : st.severity === 'elevated'
                              ? 'text-amber-300'
                              : st.severity === 'moderate'
                              ? 'text-yellow-200'
                              : 'text-emerald-400'
                          }
                        >
                          {st.severity}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Bayesian Belief Updater */}
      {activeTab === 'bayes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-white">Observed Intelligence Signals</span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                Prior P(H): <strong className="text-cyan-300">{(prior * 100).toFixed(0)}%</strong>
              </span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.85}
              step={0.01}
              value={prior}
              onChange={(e) => setPrior(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
            <div className="space-y-2 pt-1">
              {BAYESIAN_SIGNALS.map((sig) => {
                const state = observations[sig.id] ?? sig.defaultState;
                return (
                  <div
                    key={sig.id}
                    className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">{sig.label}</div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        {sig.domain} · P(E|H)={sig.pGivenThreat} · P(E|¬H)={sig.pGivenBenign}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {(['present', 'unobserved', 'absent'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          data-testid={`aladdin-sig-${sig.id}-${opt}`}
                          onClick={() =>
                            setObservations((prev) => ({ ...prev, [sig.id]: opt }))
                          }
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border capitalize cursor-pointer ${
                            state === opt
                              ? opt === 'present'
                                ? 'bg-rose-600/80 border-rose-400 text-white'
                                : opt === 'absent'
                                ? 'bg-emerald-600/80 border-emerald-400 text-white'
                                : 'bg-slate-700 border-slate-500 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Sequential Belief Trajectory</span>
              <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${threatBadgeColor}`}>
                {(bayes.posterior * 100).toFixed(1)}% {bayes.threatLevel}
              </span>
            </div>
            <TrajectoryChart prior={bayes.prior} steps={bayes.steps} />
            <div className="space-y-1.5 text-[11px] tabular-nums">
              {bayes.steps.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-1"
                >
                  <span className="text-slate-300 truncate">{st.label}</span>
                  <span className="text-slate-400 shrink-0">LR {st.likelihoodRatio}×</span>
                  <span className="font-bold text-emerald-300 shrink-0 w-12 text-right">
                    {(st.posteriorAfter * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Anomaly & Attribution */}
      {activeTab === 'anomaly' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-white">
                Ranked Entities (Z-Score + 24 Random Isolation Projections)
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                Threshold: <strong className="text-rose-300">{thresholdScore}</strong>
              </span>
            </div>
            <input
              type="range"
              min={40}
              max={85}
              value={thresholdScore}
              onChange={(e) => setThresholdScore(Number(e.target.value))}
              className="w-full accent-rose-400"
            />
            <div className="space-y-1.5">
              {anomaly.entities.map((ent) => {
                const isSelected = selectedEntity?.id === ent.id;
                return (
                  <button
                    key={ent.id}
                    type="button"
                    onClick={() => setSelectedEntityId(ent.id)}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-cyan-950/40 border-cyan-400/60'
                        : 'bg-slate-950/70 border-slate-800 hover:bg-slate-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate flex items-center gap-2">
                        <span>{ent.name}</span>
                        {ent.isFlagged && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[9px] font-bold">
                            FLAGGED
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {ent.sector} · Top factor: {ent.topFactorLabel}
                      </div>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <div
                        className={`text-sm font-bold ${
                          ent.isFlagged ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {ent.anomalyScore.toFixed(1)}
                      </div>
                      <div className="text-[10px] text-slate-500">z={ent.zNorm.toFixed(2)}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            {/* Add custom entity */}
            <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newEntityName}
                onChange={(e) => setNewEntityName(e.target.value)}
                placeholder="Add entity name (e.g. Node Omega-9)"
                className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white placeholder:text-slate-500"
              />
              <input
                type="text"
                value={newEntitySector}
                onChange={(e) => setNewEntitySector(e.target.value)}
                placeholder="Sector"
                className="sm:w-28 rounded-lg bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white placeholder:text-slate-500"
              />
              <input
                type="number"
                min={5}
                max={99}
                value={newEntityScore}
                onChange={(e) => setNewEntityScore(Number(e.target.value))}
                aria-label="Signal intensity"
                className="sm:w-20 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white tabular-nums"
              />
              <button
                type="button"
                onClick={handleAddEntity}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-4">
            {selectedEntity && (
              <>
                <div className="space-y-1">
                  <div className="text-[10px] text-cyan-300 uppercase font-bold">
                    Factor Attribution Breakdown
                  </div>
                  <div className="text-base font-bold text-white">{selectedEntity.name}</div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    Score {selectedEntity.anomalyScore.toFixed(1)} · Isolation{' '}
                    {selectedEntity.isolationScore.toFixed(1)} · Z-Norm{' '}
                    {selectedEntity.zNorm.toFixed(2)}
                  </div>
                </div>
                <div className="space-y-3">
                  {selectedEntity.attributions.map((attr) => (
                    <div key={attr.factorId} className="space-y-1">
                      <div className="flex justify-between text-[11px] tabular-nums">
                        <span className="text-slate-200 font-semibold">{attr.label}</span>
                        <span className="text-cyan-300">
                          {attr.sharePct.toFixed(1)}% (z={attr.zScore >= 0 ? '+' : ''}
                          {attr.zScore.toFixed(2)})
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            attr.sharePct >= 30
                              ? 'bg-gradient-to-r from-amber-400 to-rose-500'
                              : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                          }`}
                          style={{ width: `${Math.max(2, Math.min(100, attr.sharePct))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: L2 Logistic Classifier */}
      {activeTab === 'classifier' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>L2-Regularized Logistic Regression ({logisticModel.steps} steps)</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  data-testid="aladdin-train-btn"
                  onClick={() => handleTrainLogistic(40)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  +40 Steps
                </button>
                <button
                  type="button"
                  onClick={() => handleTrainLogistic(120)}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  +120 Steps
                </button>
                <button
                  type="button"
                  onClick={handleResetLogistic}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-300 text-[11px] flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <LossCurveChart history={logisticModel.history} />

            <div className="grid grid-cols-4 gap-2 text-center text-[11px] tabular-nums">
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">Loss</div>
                <div className="font-bold text-amber-300">{logisticEval.loss.toFixed(2)}</div>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">Precision</div>
                <div className="font-bold text-emerald-300">
                  {(logisticEval.precision * 100).toFixed(0)}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">Recall</div>
                <div className="font-bold text-cyan-300">
                  {(logisticEval.recall * 100).toFixed(0)}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">TP/FP/TN/FN</div>
                <div className="font-bold text-slate-200">
                  {logisticEval.tp}/{logisticEval.fp}/{logisticEval.tn}/{logisticEval.fn}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">L2 Regularization (λ)</span>
                <div className="flex gap-1.5">
                  {[0.01, 0.08, 0.25].map((lam) => (
                    <button
                      key={lam}
                      type="button"
                      onClick={() => setL2Lambda(lam)}
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer tabular-nums ${
                        l2Lambda === lam
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {lam}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Live Risk Probability Probe</span>
              <span
                className={`text-lg font-bold tabular-nums ${
                  probeProb >= 0.65
                    ? 'text-rose-300'
                    : probeProb >= 0.4
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {(probeProb * 100).toFixed(1)}%
              </span>
            </div>

            <div className="space-y-2.5">
              {scenario.factors.map((f, idx) => (
                <div key={f.id} className="space-y-1">
                  <div className="flex justify-between text-[11px] tabular-nums">
                    <span className="text-slate-300">{f.shortLabel}</span>
                    <span className="text-slate-400">
                      val {probeValues[idx]} · w={logisticModel.weights[idx].toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={probeValues[idx]}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setProbeValues((prev) => {
                        const next = [...prev] as [number, number, number, number, number];
                        next[idx] = val;
                        return next;
                      });
                    }}
                    className="w-full accent-cyan-400"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
