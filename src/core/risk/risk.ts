/**
 * Risk Engine: volatility, drawdown, changing correlations, concentration,
 * venue exposure, liquidity / slippage, tail risk and stress scenarios.
 *
 * Historical scenarios are windows found IN THE DATASET (DEMO if the dataset
 * is DEMO). Synthetic scenarios are hypothetical shocks with stated
 * assumptions and are never presented as events that happened.
 */
import { cellIndex, type TensorDataset } from '../engine/builder';
import { pearson } from '../features/compute';
import { drawdownSeries, meanOf, stdOf } from '../backtest/metrics';

export interface Position {
  readonly asset: string;
  readonly weight: number;
}

export interface RiskConfig {
  readonly positions: readonly Position[];
  /** Share of the portfolio held at each venue (sums to 1). */
  readonly venueAllocation: Readonly<Record<string, number>>;
  readonly portfolioUsd: number;
  readonly windowDays: number;
  readonly participationLimit: number;
  readonly maxVenueShare: number;
  readonly maxAssetWeight: number;
}

export interface AssetRisk {
  readonly asset: string;
  readonly annVol: number;
  readonly maxDrawdown: number;
  readonly var95: number;
  readonly es95: number;
  readonly beta: number;
  readonly advUsd: number;
  readonly daysToLiquidate: number;
  readonly liquidationSlippageBps: number;
}

export interface Scenario {
  readonly id: string;
  readonly kind: 'historical' | 'synthetic';
  readonly label: string;
  readonly assumptions: string;
  readonly pnlPct: number;
  readonly period?: readonly [number, number];
}

export interface RiskReport {
  readonly asOf: number;
  readonly window: readonly [number, number];
  readonly dataStatus: string;
  readonly assets: readonly AssetRisk[];
  readonly portfolio: {
    readonly annVol: number;
    readonly var95: number;
    readonly es95: number;
    readonly var99: number;
    readonly es99: number;
    readonly parametricVar95: number;
    readonly skew: number;
    readonly excessKurtosis: number;
    readonly maxDrawdown: number;
    readonly hhi: number;
    readonly effectiveN: number;
  };
  readonly correlationEarly: number[][];
  readonly correlationLate: number[][];
  readonly venueExposure: readonly { venue: string; share: number; breach: boolean }[];
  readonly scenarios: readonly Scenario[];
  readonly alerts: readonly string[];
}

export const Z95 = 1.6449;
const IMPACT_COEF = 0.7;

export function historicalVaR(returns: readonly number[], level: number): { var: number; es: number } {
  const finite = returns.filter(Number.isFinite).sort((a, b) => a - b);
  if (finite.length < 20) return { var: Number.NaN, es: Number.NaN };
  const k = Math.max(1, Math.floor((1 - level) * finite.length));
  return { var: -finite[k - 1], es: -meanOf(finite.slice(0, k)) };
}

function moments(xs: readonly number[]): { skew: number; kurt: number } {
  const m = meanOf(xs);
  const s = stdOf(xs);
  if (!(s > 0)) return { skew: 0, kurt: 0 };
  const n = xs.length;
  return { skew: xs.reduce((a, x) => a + ((x - m) / s) ** 3, 0) / n, kurt: xs.reduce((a, x) => a + ((x - m) / s) ** 4, 0) / n - 3 };
}

/** Venue-averaged raw values of a feature over time indices [t0, t1]. */
export function venueAverage(ds: TensorDataset, a: number, feature: string, t0: number, t1: number): number[] {
  const f = (ds.labels.features as readonly string[]).indexOf(feature);
  const V = ds.tensor.shape[3];
  const out: number[] = [];
  for (let t = t0; t <= t1; t++) {
    let s = 0;
    let n = 0;
    for (let v = 0; f >= 0 && v < V; v++) {
      const i = cellIndex(ds, a, f, t, v);
      if (ds.tensor.mask[i]) {
        s += ds.tensor.data[i];
        n++;
      }
    }
    out.push(n ? s / n : Number.NaN);
  }
  return out;
}

/** Simple returns on [t0, t1] from venue-averaged close; NaN where a price is missing. */
export function assetReturns(ds: TensorDataset, a: number, t0: number, t1: number): number[] {
  const c = venueAverage(ds, a, 'close', t0 - 1, t1);
  return c.slice(1).map((x, i) => (c[i] > 0 && Number.isFinite(x) ? x / c[i] - 1 : Number.NaN));
}

export function correlationMatrix(series: readonly (readonly number[])[]): number[][] {
  return series.map((x) =>
    series.map((y) => {
      const a: number[] = [];
      const b: number[] = [];
      x.forEach((v, i) => {
        if (Number.isFinite(v) && Number.isFinite(y[i])) {
          a.push(v);
          b.push(y[i]);
        }
      });
      return a.length > 10 ? pearson(a, b) : Number.NaN;
    }),
  );
}

function assetRisk(ds: TensorDataset, a: number, r: readonly number[], index: readonly number[], cfg: RiskConfig, weight: number): AssetRisk {
  const t1 = ds.labels.times.length - 1;
  const finite = r.filter(Number.isFinite);
  const pairs = r.map((x, i) => [x, index[i]] as const).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const mx = meanOf(pairs.map((p) => p[0]));
  const my = meanOf(pairs.map((p) => p[1]));
  const cov = pairs.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0) / Math.max(1, pairs.length - 1);
  const varIdx = stdOf(pairs.map((p) => p[1])) ** 2;
  const vol = stdOf(finite);
  const advs = venueAverage(ds, a, 'volume_usd', Math.max(0, t1 - 19), t1).filter(Number.isFinite);
  const adv = advs.length ? meanOf(advs) : Number.NaN;
  const positionUsd = Math.abs(weight) * cfg.portfolioUsd;
  const spread = venueAverage(ds, a, 'spread_bps', t1, t1)[0];
  const impactBps = Number.isFinite(adv) && adv > 0 ? IMPACT_COEF * vol * Math.sqrt(positionUsd / adv) * 1e4 : Number.NaN;
  const tail = historicalVaR(finite, 0.95);
  return {
    asset: ds.labels.assets[a],
    annVol: vol * Math.sqrt(365),
    maxDrawdown: Math.min(0, ...drawdownSeries(finite)),
    var95: tail.var,
    es95: tail.es,
    beta: varIdx > 0 ? cov / varIdx : Number.NaN,
    advUsd: adv,
    daysToLiquidate: Number.isFinite(adv) && adv > 0 ? positionUsd / (cfg.participationLimit * adv) : Number.NaN,
    liquidationSlippageBps: (Number.isFinite(spread) ? spread / 2 : 0) + impactBps,
  };
}

export function computeRisk(ds: TensorDataset, cfg: RiskConfig): RiskReport {
  const T = ds.labels.times.length;
  const t1 = T - 1;
  const t0 = Math.max(1, T - cfg.windowDays);
  const assets = ds.labels.assets;
  const weightOf = (asset: string): number => cfg.positions.find((p) => p.asset === asset)?.weight ?? 0;
  const rets = assets.map((_, a) => assetReturns(ds, a, t0, t1));
  const index = rets[0].map((_, i) => meanOf(rets.map((r) => r[i]).filter(Number.isFinite)));
  const portfolio = rets[0].map((_, i) => assets.reduce((s, asset, a) => s + weightOf(asset) * (Number.isFinite(rets[a][i]) ? rets[a][i] : 0), 0));
  const risks = assets.map((asset, a) => assetRisk(ds, a, rets[a], index, cfg, weightOf(asset)));

  const half = Math.floor(rets[0].length / 2);
  const hhi = cfg.positions.reduce((s, p) => s + p.weight * p.weight, 0);
  const pv95 = historicalVaR(portfolio, 0.95);
  const pv99 = historicalVaR(portfolio, 0.99);
  const mom = moments(portfolio);
  const venueExposure = Object.entries(cfg.venueAllocation).map(([venue, share]) => ({ venue, share, breach: share > cfg.maxVenueShare }));
  const early = correlationMatrix(rets.map((r) => r.slice(0, half)));
  const late = correlationMatrix(rets.map((r) => r.slice(half)));

  return {
    asOf: ds.labels.times[t1],
    window: [ds.labels.times[t0], ds.labels.times[t1]],
    dataStatus: ds.dataStatus,
    assets: risks,
    portfolio: {
      annVol: stdOf(portfolio) * Math.sqrt(365),
      var95: pv95.var,
      es95: pv95.es,
      var99: pv99.var,
      es99: pv99.es,
      parametricVar95: Z95 * stdOf(portfolio) - meanOf(portfolio),
      skew: mom.skew,
      excessKurtosis: mom.kurt,
      maxDrawdown: Math.min(0, ...drawdownSeries(portfolio)),
      hhi,
      effectiveN: hhi > 0 ? 1 / hhi : 0,
    },
    correlationEarly: early,
    correlationLate: late,
    venueExposure,
    scenarios: [...historicalScenarios(ds, portfolio, t0), ...syntheticScenarios(assets, weightOf, risks)],
    alerts: riskAlerts(cfg, risks, venueExposure, early, late),
  };
}

const meanOffDiagonal = (m: number[][]): number => meanOf(m.flatMap((row, i) => row.filter((v, j) => j > i && Number.isFinite(v))));

function riskAlerts(cfg: RiskConfig, risks: readonly AssetRisk[], venues: RiskReport['venueExposure'], early: number[][], late: number[][]): string[] {
  const alerts: string[] = [];
  for (const p of cfg.positions) {
    if (p.weight > cfg.maxAssetWeight) alerts.push(`Concentración: ${p.asset} ${(p.weight * 100).toFixed(1)}% > límite ${(cfg.maxAssetWeight * 100).toFixed(0)}%.`);
  }
  for (const v of venues) if (v.breach) alerts.push(`Exposición a ${v.venue} ${(v.share * 100).toFixed(0)}% > límite ${(cfg.maxVenueShare * 100).toFixed(0)}%.`);
  for (const r of risks) {
    if (r.daysToLiquidate > 1) alerts.push(`Liquidez: ${r.asset} requiere ${r.daysToLiquidate.toFixed(1)} días al ${(cfg.participationLimit * 100).toFixed(0)}% del ADV.`);
  }
  const e = meanOffDiagonal(early);
  const l = meanOffDiagonal(late);
  if (l - e > 0.15) alerts.push(`Correlaciones al alza: media ${e.toFixed(2)} → ${l.toFixed(2)}; menor diversificación.`);
  return alerts;
}

function worstWindow(portfolio: readonly number[], len: number): { from: number; pnl: number } {
  let worst = { from: 0, pnl: Number.POSITIVE_INFINITY };
  for (let i = 0; i + len <= portfolio.length; i++) {
    const pnl = portfolio.slice(i, i + len).reduce((e, r) => e * (1 + r), 1) - 1;
    if (pnl < worst.pnl) worst = { from: i, pnl };
  }
  return worst;
}

function historicalScenarios(ds: TensorDataset, portfolio: readonly number[], t0: number): Scenario[] {
  const tag = ds.dataStatus === 'DEMO' ? ' (dataset SIMULACIÓN DEMO)' : '';
  return [1, 5, 20].map((len) => {
    const w = worstWindow(portfolio, len);
    const last = ds.labels.times.length - 1;
    return {
      id: `hist-worst-${len}`,
      kind: 'historical' as const,
      label: `Peor ventana de ${len} día(s) observada${tag}`,
      assumptions: 'Pesos actuales aplicados a retornos observados en el dataset; sin rebalanceo.',
      pnlPct: Number.isFinite(w.pnl) ? w.pnl : Number.NaN,
      period: [ds.labels.times[Math.min(last, t0 + w.from)], ds.labels.times[Math.min(last, t0 + w.from + len - 1)]] as const,
    };
  });
}

function syntheticScenarios(assets: readonly string[], w: (a: string) => number, risks: readonly AssetRisk[]): Scenario[] {
  const btcIdx = assets.indexOf('BTC');
  const btcBeta = btcIdx >= 0 && Number.isFinite(risks[btcIdx].beta) && risks[btcIdx].beta !== 0 ? risks[btcIdx].beta : 1;
  const betaPnl = assets.reduce((s, a, i) => s + w(a) * -0.3 * ((Number.isFinite(risks[i].beta) ? risks[i].beta : 1) / btcBeta), 0);
  const liquidityCost = risks.reduce((s, r) => s + (Math.abs(w(r.asset)) * (Number.isFinite(r.liquidationSlippageBps) ? r.liquidationSlippageBps : 50) * 5) / 1e4, 0);
  const corrOneLoss = Z95 * assets.reduce((s, a, i) => s + Math.abs(w(a)) * (risks[i].annVol / Math.sqrt(365)) * 2, 0);
  return [
    { id: 'syn-btc-30', kind: 'synthetic', label: 'SINTÉTICO: BTC −30% en un día, propagado por beta', assumptions: 'Choque hipotético; cada activo se mueve β_i/β_BTC × (−30%). No ocurrió.', pnlPct: betaPnl },
    { id: 'syn-liquidity', kind: 'synthetic', label: 'SINTÉTICO: crisis de liquidez — coste de liquidar ×5', assumptions: 'Spread e impacto de liquidación multiplicados por 5 respecto al estimado actual. No ocurrió.', pnlPct: -liquidityCost },
    { id: 'syn-corr-one', kind: 'synthetic', label: 'SINTÉTICO: correlaciones → 1 y volatilidad ×2 (VaR 95% 1d)', assumptions: 'Diversificación nula y volatilidades duplicadas; pérdida a 1 día con 95% de confianza normal. No ocurrió.', pnlPct: -corrOneLoss },
  ];
}
