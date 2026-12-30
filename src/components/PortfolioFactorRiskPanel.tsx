import React, { useEffect, useMemo, useState } from 'react';
import { Scale, Shield, TrendingUp } from 'lucide-react';
import { saveState } from '../utils/buildPersistence';
import {
  PORTFOLIO_ASSETS,
  PORTFOLIO_PRESETS,
  PORTFOLIO_RISK_STORAGE_KEY,
  buildPortfolioRiskSnapshot,
  evaluatePortfolioRisk,
  optimizePortfolioWeights,
  type PortfolioPresetId,
  type PortfolioRiskSnapshot,
} from '../utils/portfolioRiskCore';

interface PortfolioFactorRiskPanelProps {
  onSnapshotChange?: (snapshot: PortfolioRiskSnapshot) => void;
}

export const PortfolioFactorRiskPanel: React.FC<PortfolioFactorRiskPanelProps> = ({
  onSnapshotChange,
}) => {
  const [presetId, setPresetId] = useState<PortfolioPresetId>('balanced');
  const [weights, setWeights] = useState<number[]>(() => [...PORTFOLIO_PRESETS[0].weights]);
  const [optLabel, setOptLabel] = useState<string | null>(null);

  const result = useMemo(() => evaluatePortfolioRisk(weights), [weights]);
  const snapshot = useMemo(
    () => buildPortfolioRiskSnapshot(presetId, result),
    [presetId, result]
  );

  useEffect(() => {
    saveState(PORTFOLIO_RISK_STORAGE_KEY, snapshot);
    onSnapshotChange?.(snapshot);
  }, [snapshot, onSnapshotChange]);

  const handleSelectPreset = (nextId: PortfolioPresetId) => {
    const spec = PORTFOLIO_PRESETS.find((p) => p.id === nextId) ?? PORTFOLIO_PRESETS[0];
    setPresetId(spec.id);
    setWeights([...spec.weights]);
    setOptLabel(null);
  };

  const handleOptimize = (mode: 'sharpe' | 'min-variance' | 'equal') => {
    if (mode === 'equal') {
      setWeights([17, 17, 17, 17, 16, 16]);
      setOptLabel('Equal Weight (1/N)');
      return;
    }
    const next = optimizePortfolioWeights(mode);
    setWeights(next);
    setOptLabel(mode === 'sharpe' ? 'Max Sharpe Optimized' : 'Minimum Variance');
  };

  return (
    <div data-testid="portfolio-risk-panel" className="space-y-5">
      {/* Presets + Optimizer Buttons */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1">
          {PORTFOLIO_PRESETS.map((preset) => {
            const active = preset.id === presetId && !optLabel;
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`portfolio-preset-${preset.id}`}
                onClick={() => handleSelectPreset(preset.id)}
                className={`text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-0.5 ${
                  active
                    ? 'bg-cyan-950/40 border-cyan-400/60 text-white'
                    : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-900'
                }`}
              >
                <div className="text-xs font-bold">{preset.label}</div>
                <div className="text-[10px] text-slate-400 leading-snug">{preset.tagline}</div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            data-testid="portfolio-opt-sharpe-btn"
            onClick={() => handleOptimize('sharpe')}
            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Optimize Sharpe</span>
          </button>
          <button
            type="button"
            data-testid="portfolio-opt-minvar-btn"
            onClick={() => handleOptimize('min-variance')}
            className="px-3 py-2 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Min Variance</span>
          </button>
          <button
            type="button"
            onClick={() => handleOptimize('equal')}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Equal Weight</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 tabular-nums">
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Expected Return</div>
          <div
            data-testid="portfolio-kpi-return"
            className="text-xl font-bold text-emerald-300 mt-0.5"
          >
            {result.expectedReturnPct.toFixed(2)}%
          </div>
          <div className="text-[10px] text-slate-500">Annualized synthetic</div>
        </div>
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Portfolio Vol (σ)</div>
          <div
            data-testid="portfolio-kpi-vol"
            className="text-xl font-bold text-cyan-300 mt-0.5"
          >
            {result.volatilityPct.toFixed(2)}%
          </div>
          <div className="text-[10px] text-slate-500">6×6 covariance</div>
        </div>
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Sharpe Ratio</div>
          <div
            data-testid="portfolio-kpi-sharpe"
            className="text-xl font-bold text-amber-300 mt-0.5"
          >
            {result.sharpeRatio.toFixed(2)}
          </div>
          <div className="text-[10px] text-slate-500">rf = {result.riskFreeRatePct.toFixed(1)}%</div>
        </div>
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
          <div className="text-[10px] uppercase text-slate-400">Diversification</div>
          <div className="text-xl font-bold text-indigo-300 mt-0.5">
            {result.diversificationRatio.toFixed(2)}×
          </div>
          <div className="text-[10px] text-slate-500">Weighted σ / Port σ</div>
        </div>
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 col-span-2 lg:col-span-1">
          <div className="text-[10px] uppercase text-slate-400">Parametric VaR 95%</div>
          <div className="text-xl font-bold text-rose-300 mt-0.5">
            {result.parametricVar95Pct.toFixed(2)}%
          </div>
          <div className="text-[10px] text-slate-500">
            CVaR {result.parametricCvar95Pct.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Main Split: Allocation Sliders vs Euler Risk Contribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">Asset Allocation Weights</span>
            {optLabel && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-bold text-emerald-300">
                {optLabel}
              </span>
            )}
          </div>
          <div className="space-y-2.5">
            {PORTFOLIO_ASSETS.map((asset, idx) => {
              const bd = result.breakdown[idx];
              return (
                <div key={asset.id} className="space-y-1">
                  <div className="flex justify-between text-[11px] tabular-nums">
                    <span className="text-slate-200 flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: asset.color }}
                      />
                      <span>{asset.name}</span>
                    </span>
                    <span className="font-bold text-cyan-300">{bd.weightPct.toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={weights[idx]}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setOptLabel(null);
                      setWeights((prev) => prev.map((w, i) => (i === idx ? val : w)));
                    }}
                    className="w-full accent-cyan-400"
                  />
                </div>
              );
            })}
          </div>
          <div className="text-[10px] text-slate-500 pt-1">
            Sliders auto-normalize to 100% total capital for matrix calculations.
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-white">
              Capital Weight vs. Euler Risk Contribution (%)
            </span>
            <span className="text-[10px] text-slate-400">
              Top risk driver:{' '}
              <strong className="text-rose-300">
                {snapshot.topRiskAsset} ({snapshot.topRiskSharePct.toFixed(1)}%)
              </strong>
            </span>
          </div>

          <div className="space-y-3 pt-1">
            {result.breakdown.map((row) => (
              <div key={row.id} className="space-y-1">
                <div className="flex justify-between text-[11px] tabular-nums">
                  <span className="text-slate-200 font-semibold">
                    {row.ticker} · <span className="text-slate-400 font-normal">{row.assetClass}</span>
                  </span>
                  <span className="text-slate-300">
                    Wt {row.weightPct.toFixed(1)}% ·{' '}
                    <strong className="text-amber-300">Risk {row.riskContributionPct.toFixed(1)}%</strong>
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                    <div
                      className="h-full rounded-full opacity-80"
                      style={{
                        width: `${Math.max(0.5, Math.min(100, row.weightPct))}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        row.riskContributionPct >= 35
                          ? 'bg-gradient-to-r from-amber-400 to-rose-500'
                          : 'bg-gradient-to-r from-amber-300 to-amber-500'
                      }`}
                      style={{
                        width: `${Math.max(0.5, Math.min(100, Math.abs(row.riskContributionPct)))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-4 text-[10px] text-slate-400 pt-1">
            <span>Top bar = Capital Allocation %</span>
            <span className="text-amber-300">Bottom bar = Share of Total Portfolio Volatility %</span>
          </div>
        </div>
      </div>

      {/* Stress Tests */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
        <div className="text-xs font-bold text-white">
          Institutional-Style Factor Stress Scenarios (Active Weights)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[520px]">
            <thead>
              <tr className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                <th className="py-2 pr-3">Scenario</th>
                <th className="py-2 pr-3">Factor Assumption</th>
                <th className="py-2 pr-3 text-right">Est. Impact</th>
                <th className="py-2 text-right">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 tabular-nums">
              {result.stressTests.map((st) => (
                <tr key={st.id} className="hover:bg-slate-950/60">
                  <td className="py-2.5 pr-3 font-semibold text-white">{st.label}</td>
                  <td className="py-2.5 pr-3 text-slate-400">{st.description}</td>
                  <td
                    className={`py-2.5 pr-3 text-right font-bold ${
                      st.impactPct < -10
                        ? 'text-rose-300'
                        : st.impactPct < -5
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {st.impactPct >= 0 ? `+${st.impactPct.toFixed(2)}%` : `${st.impactPct.toFixed(2)}%`}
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
  );
};
