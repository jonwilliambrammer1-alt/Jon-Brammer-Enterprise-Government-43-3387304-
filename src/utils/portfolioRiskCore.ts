export const PORTFOLIO_RISK_STORAGE_KEY = 'apex_portfolio_risk_snapshot_v1';

export type PortfolioPresetId = 'balanced' | 'defensive' | 'growth';

export interface PortfolioAssetSpec {
  id: 'us-eq' | 'intl-eq' | 'treasury' | 'ig-credit' | 'commodities' | 'cash';
  name: string;
  ticker: string;
  assetClass: string;
  expectedReturn: number; // annual decimal e.g. 0.085
  volatility: number; // annual sigma decimal e.g. 0.16
  color: string;
}

export interface PortfolioPresetSpec {
  id: PortfolioPresetId;
  label: string;
  tagline: string;
  weights: number[]; // sums to 100
}

export interface AssetRiskBreakdown {
  id: PortfolioAssetSpec['id'];
  name: string;
  ticker: string;
  assetClass: string;
  color: string;
  weightPct: number; // 0..100
  expectedReturnPct: number;
  volatilityPct: number;
  marginalRiskPct: number; // annual sigma contribution rate
  riskContributionPct: number; // share of total portfolio volatility, sums to 100
}

export interface PortfolioStressScenario {
  id: string;
  label: string;
  description: string;
  impactPct: number; // e.g. -14.2 means -14.2% loss
  severity: 'low' | 'moderate' | 'elevated' | 'critical';
}

export interface PortfolioRiskResult {
  riskFreeRatePct: number;
  expectedReturnPct: number;
  volatilityPct: number;
  sharpeRatio: number;
  diversificationRatio: number;
  parametricVar95Pct: number; // 1-month or annual horizon, labeled clearly as annual
  parametricVar99Pct: number;
  parametricCvar95Pct: number;
  breakdown: AssetRiskBreakdown[];
  stressTests: PortfolioStressScenario[];
}

export interface PortfolioRiskSnapshot {
  presetId: PortfolioPresetId;
  presetLabel: string;
  expectedReturnPct: number;
  volatilityPct: number;
  sharpeRatio: number;
  diversificationRatio: number;
  parametricVar95Pct: number;
  topRiskAsset: string;
  topRiskSharePct: number;
  updatedAtIso: string;
}

export const RISK_FREE_RATE = 0.04;

export const PORTFOLIO_ASSETS: ReadonlyArray<PortfolioAssetSpec> = [
  {
    id: 'us-eq',
    name: 'US Large-Cap Equity',
    ticker: 'EQ-US',
    assetClass: 'Equities',
    expectedReturn: 0.092,
    volatility: 0.165,
    color: '#22d3ee',
  },
  {
    id: 'intl-eq',
    name: 'Global Ex-US Equity',
    ticker: 'EQ-GL',
    assetClass: 'Equities',
    expectedReturn: 0.084,
    volatility: 0.18,
    color: '#818cf8',
  },
  {
    id: 'treasury',
    name: 'US Sovereign Treasuries',
    ticker: 'FI-UST',
    assetClass: 'Rates',
    expectedReturn: 0.045,
    volatility: 0.072,
    color: '#34d399',
  },
  {
    id: 'ig-credit',
    name: 'Investment-Grade Credit',
    ticker: 'FI-IG',
    assetClass: 'Credit',
    expectedReturn: 0.056,
    volatility: 0.095,
    color: '#fbbf24',
  },
  {
    id: 'commodities',
    name: 'Real Assets & Energy',
    ticker: 'CM-RA',
    assetClass: 'Commodities',
    expectedReturn: 0.071,
    volatility: 0.21,
    color: '#fb7185',
  },
  {
    id: 'cash',
    name: 'Short-Duration T-Bills',
    ticker: 'CASH',
    assetClass: 'Liquidity',
    expectedReturn: 0.042,
    volatility: 0.012,
    color: '#94a3b8',
  },
];

// Symmetric positive-semidefinite correlation matrix matching PORTFOLIO_ASSETS order
export const ASSET_CORRELATION_MATRIX: ReadonlyArray<ReadonlyArray<number>> = [
  [1.0, 0.82, -0.22, 0.38, 0.26, 0.02],
  [0.82, 1.0, -0.18, 0.35, 0.31, 0.01],
  [-0.22, -0.18, 1.0, 0.56, -0.14, 0.15],
  [0.38, 0.35, 0.56, 1.0, 0.18, 0.08],
  [0.26, 0.31, -0.14, 0.18, 1.0, 0.04],
  [0.02, 0.01, 0.15, 0.08, 0.04, 1.0],
];

export const PORTFOLIO_PRESETS: ReadonlyArray<PortfolioPresetSpec> = [
  {
    id: 'balanced',
    label: 'Balanced 60/40 Multi-Asset',
    tagline: 'Diversified institutional core mixing equities, rates, credit, and real assets.',
    weights: [35, 18, 22, 13, 7, 5],
  },
  {
    id: 'defensive',
    label: 'Defensive Treasury Shield',
    tagline: 'Capital preservation tilt emphasizing sovereign duration, IG credit, and liquidity.',
    weights: [14, 6, 40, 20, 4, 16],
  },
  {
    id: 'growth',
    label: 'Global Growth & Real Assets',
    tagline: 'Higher expected return envelope accepting elevated equity and commodity volatility.',
    weights: [46, 26, 8, 6, 11, 3],
  },
];

const STRESS_SHOCK_VECTORS: ReadonlyArray<{
  id: string;
  label: string;
  description: string;
  shocks: ReadonlyArray<number>; // decimals per asset in PORTFOLIO_ASSETS order
}> = [
  {
    id: 'equity-drawdown',
    label: 'Equity Drawdown (-25%)',
    description: 'Sharp global equity selloff with Treasury flight-to-quality bid',
    shocks: [-0.25, -0.27, 0.06, -0.07, -0.12, 0.005],
  },
  {
    id: 'rate-shock',
    label: 'Rate Shock (+200 bps)',
    description: 'Aggressive central-bank tightening repricing duration & multiples',
    shocks: [-0.14, -0.12, -0.13, -0.1, -0.05, 0.015],
  },
  {
    id: 'stagflation',
    label: 'Stagflation Pulse',
    description: 'Sticky inflation hurting stocks & bonds while lifting real assets',
    shocks: [-0.18, -0.2, -0.11, -0.09, 0.22, 0.01],
  },
  {
    id: 'credit-widening',
    label: 'Credit Spread Widening',
    description: 'Corporate spread blowout and funding stress across IG credit',
    shocks: [-0.12, -0.14, 0.04, -0.15, -0.08, 0.008],
  },
  {
    id: 'liquidity-crunch',
    label: 'Cross-Asset Liquidity Crunch',
    description: 'Forced deleveraging across equities, credit, and commodities',
    shocks: [-0.21, -0.23, -0.03, -0.13, -0.19, 0.004],
  },
];

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function normalizeWeights(rawWeights: ReadonlyArray<number>): number[] {
  const n = PORTFOLIO_ASSETS.length;
  const clamped = Array.from({ length: n }, (_, i) => {
    const v = rawWeights[i];
    return Number.isFinite(v) && v > 0 ? v : 0;
  });
  const sum = clamped.reduce((a, b) => a + b, 0);
  if (sum <= 1e-8) {
    return Array.from({ length: n }, () => 1 / n);
  }
  return clamped.map((w) => w / sum);
}

export function buildCovarianceMatrix(): number[][] {
  const n = PORTFOLIO_ASSETS.length;
  const cov: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      cov[i][j] =
        PORTFOLIO_ASSETS[i].volatility *
        PORTFOLIO_ASSETS[j].volatility *
        ASSET_CORRELATION_MATRIX[i][j];
    }
  }
  return cov;
}

export function evaluatePortfolioRisk(
  rawWeights: ReadonlyArray<number>,
  riskFreeRate = RISK_FREE_RATE
): PortfolioRiskResult {
  const w = normalizeWeights(rawWeights);
  const cov = buildCovarianceMatrix();
  const n = PORTFOLIO_ASSETS.length;

  const expectedReturn = w.reduce((sum, wi, i) => sum + wi * PORTFOLIO_ASSETS[i].expectedReturn, 0);

  // Sigma * w
  const sigmaW = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let j = 0; j < n; j++) {
      acc += cov[i][j] * w[j];
    }
    sigmaW[i] = acc;
  }

  const variance = Math.max(1e-10, w.reduce((sum, wi, i) => sum + wi * sigmaW[i], 0));
  const volatility = Math.sqrt(variance);
  const weightedVol = w.reduce((sum, wi, i) => sum + wi * PORTFOLIO_ASSETS[i].volatility, 0);
  const diversificationRatio = weightedVol / volatility;
  const sharpeRatio = (expectedReturn - riskFreeRate) / volatility;

  // Annual parametric Gaussian VaR & CVaR (left tail loss reported as positive %)
  const z95 = 1.64485;
  const z99 = 2.32635;
  const phiZ95 = 0.103135; // standard normal PDF at 1.64485
  const parametricVar95 = Math.max(0, z95 * volatility - expectedReturn);
  const parametricVar99 = Math.max(0, z99 * volatility - expectedReturn);
  const parametricCvar95 = Math.max(0, (phiZ95 / 0.05) * volatility - expectedReturn);

  const breakdown: AssetRiskBreakdown[] = PORTFOLIO_ASSETS.map((asset, i) => {
    const marginal = sigmaW[i] / volatility;
    const rcAbs = w[i] * marginal;
    const rcShare = (rcAbs / volatility) * 100;
    return {
      id: asset.id,
      name: asset.name,
      ticker: asset.ticker,
      assetClass: asset.assetClass,
      color: asset.color,
      weightPct: round2(w[i] * 100),
      expectedReturnPct: round2(asset.expectedReturn * 100),
      volatilityPct: round2(asset.volatility * 100),
      marginalRiskPct: round2(marginal * 100),
      riskContributionPct: round2(rcShare),
    };
  });

  const stressTests: PortfolioStressScenario[] = STRESS_SHOCK_VECTORS.map((sc) => {
    const impact = w.reduce((sum, wi, i) => sum + wi * sc.shocks[i], 0) * 100;
    const absLoss = Math.max(0, -impact);
    const severity: PortfolioStressScenario['severity'] =
      absLoss >= 14 ? 'critical' : absLoss >= 9 ? 'elevated' : absLoss >= 5 ? 'moderate' : 'low';
    return {
      id: sc.id,
      label: sc.label,
      description: sc.description,
      impactPct: round2(impact),
      severity,
    };
  });

  return {
    riskFreeRatePct: round2(riskFreeRate * 100),
    expectedReturnPct: round2(expectedReturn * 100),
    volatilityPct: round2(volatility * 100),
    sharpeRatio: round2(sharpeRatio),
    diversificationRatio: round2(diversificationRatio),
    parametricVar95Pct: round2(parametricVar95 * 100),
    parametricVar99Pct: round2(parametricVar99 * 100),
    parametricCvar95Pct: round2(parametricCvar95 * 100),
    breakdown,
    stressTests,
  };
}

function projectOntoSimplex(v: ReadonlyArray<number>): number[] {
  const n = v.length;
  const u = [...v].sort((a, b) => b - a);
  let cssv = 0;
  let rho = 0;
  for (let i = 0; i < n; i++) {
    cssv += u[i];
    const t = (cssv - 1) / (i + 1);
    if (u[i] - t > 0) rho = i + 1;
  }
  const theta = (u.slice(0, rho).reduce((a, b) => a + b, 0) - 1) / rho;
  return v.map((val) => Math.max(0, val - theta));
}

export function optimizePortfolioWeights(
  objective: 'sharpe' | 'min-variance',
  riskFreeRate = RISK_FREE_RATE,
  minCashWeight = 0.02
): number[] {
  const cov = buildCovarianceMatrix();
  const n = PORTFOLIO_ASSETS.length;
  let w = Array.from({ length: n }, () => 1 / n);

  const stepSize = objective === 'sharpe' ? 0.4 : 2.5;
  for (let iter = 0; iter < 350; iter++) {
    const sigmaW = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let j = 0; j < n; j++) acc += cov[i][j] * w[j];
      sigmaW[i] = acc;
    }
    const variance = Math.max(1e-10, w.reduce((s, wi, i) => s + wi * sigmaW[i], 0));
    const vol = Math.sqrt(variance);
    const excessRet = w.reduce(
      (s, wi, i) => s + wi * (PORTFOLIO_ASSETS[i].expectedReturn - riskFreeRate),
      0
    );

    const lr = stepSize / Math.sqrt(iter + 12);
    const next = w.map((wi, i) => {
      if (objective === 'min-variance') {
        // Gradient descent on variance, cap pure cash domination at 35% so allocation stays diversified
        const cashPenalty = i === 5 && wi > 0.35 ? 0.06 : 0;
        return wi - lr * (2 * sigmaW[i] + cashPenalty);
      }
      // Gradient ascent on Sharpe ratio: (mu_i - r_f)/vol - excessRet * (Sigma*w)_i / vol^3
      const gradSharpe =
        (PORTFOLIO_ASSETS[i].expectedReturn - riskFreeRate) / vol -
        (excessRet * sigmaW[i]) / (variance * vol);
      // Small diversification cap on any single asset for practical institutional weights
      const concPenalty = wi > 0.42 ? (wi - 0.42) * 0.4 : 0;
      return wi + lr * (gradSharpe - concPenalty);
    });

    w = projectOntoSimplex(next);
    if (w[5] < minCashWeight) {
      w[5] = minCashWeight;
      w = normalizeWeights(w);
    }
  }

  // Round to whole percentages summing exactly to 100
  const scaled = w.map((wi) => Math.floor(wi * 100));
  let remainder = 100 - scaled.reduce((a, b) => a + b, 0);
  const fracs = w
    .map((wi, idx) => ({ idx, frac: wi * 100 - Math.floor(wi * 100) }))
    .sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < remainder; i++) {
    scaled[fracs[i % n].idx] += 1;
  }
  return scaled;
}

export function buildPortfolioRiskSnapshot(
  presetId: PortfolioPresetId,
  result: PortfolioRiskResult
): PortfolioRiskSnapshot {
  const preset = PORTFOLIO_PRESETS.find((p) => p.id === presetId) ?? PORTFOLIO_PRESETS[0];
  const topAsset = [...result.breakdown].sort(
    (a, b) => b.riskContributionPct - a.riskContributionPct
  )[0];
  return {
    presetId: preset.id,
    presetLabel: preset.label,
    expectedReturnPct: result.expectedReturnPct,
    volatilityPct: result.volatilityPct,
    sharpeRatio: result.sharpeRatio,
    diversificationRatio: result.diversificationRatio,
    parametricVar95Pct: result.parametricVar95Pct,
    topRiskAsset: topAsset?.ticker ?? '—',
    topRiskSharePct: topAsset?.riskContributionPct ?? 0,
    updatedAtIso: new Date().toISOString(),
  };
}

export function normalizePortfolioRiskSnapshot(raw: unknown): PortfolioRiskSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<PortfolioRiskSnapshot>;
  if (typeof obj.volatilityPct !== 'number' || typeof obj.sharpeRatio !== 'number') return null;
  const presetId: PortfolioPresetId =
    obj.presetId === 'defensive' || obj.presetId === 'growth' ? obj.presetId : 'balanced';
  const preset = PORTFOLIO_PRESETS.find((p) => p.id === presetId) ?? PORTFOLIO_PRESETS[0];
  return {
    presetId,
    presetLabel: typeof obj.presetLabel === 'string' ? obj.presetLabel : preset.label,
    expectedReturnPct: round2(typeof obj.expectedReturnPct === 'number' ? obj.expectedReturnPct : 0),
    volatilityPct: round2(Math.max(0, obj.volatilityPct)),
    sharpeRatio: round2(obj.sharpeRatio),
    diversificationRatio: round2(typeof obj.diversificationRatio === 'number' ? obj.diversificationRatio : 1),
    parametricVar95Pct: round2(Math.max(0, typeof obj.parametricVar95Pct === 'number' ? obj.parametricVar95Pct : 0)),
    topRiskAsset: typeof obj.topRiskAsset === 'string' ? obj.topRiskAsset : '—',
    topRiskSharePct: round2(typeof obj.topRiskSharePct === 'number' ? obj.topRiskSharePct : 0),
    updatedAtIso: typeof obj.updatedAtIso === 'string' ? obj.updatedAtIso : new Date().toISOString(),
  };
}
