/**
 * Backtest simulator with explicit execution timing and costs.
 *
 * Timing: weights decided at the close of t (PastView ≤ t) earn the return
 * from t to t+1. Costs are charged on every weight change:
 *   cost_a = |Δw_a| · (fee + half-spread_a,t + impact_a,t)
 *   impact = k · σ_daily · √(trade_usd / ADV)   (square-root impact model)
 * Missing next-period prices are marked flat and counted, never hidden.
 */
import { makePastView, type Panel } from './panel';
import type { Strategy } from './strategies';

export interface CostModel {
  readonly feeBps: number;
  readonly impactCoef: number;
  readonly aumUsd: number;
  /** Max share of average daily volume one trade may take (capacity estimate). */
  readonly participationLimit: number;
  /** Multiplier applied to all costs (sensitivity analysis). */
  readonly multiplier: number;
}

export const DEFAULT_COSTS: CostModel = { feeBps: 10, impactCoef: 0.7, aumUsd: 1_000_000, participationLimit: 0.01, multiplier: 1 };

export interface SimulationResult {
  readonly strategyId: string;
  readonly strategyName: string;
  readonly start: number;
  readonly end: number;
  /** Timestamps of each return (t+1). */
  readonly dates: number[];
  readonly gross: number[];
  readonly net: number[];
  readonly costs: number[];
  readonly turnover: number[];
  readonly exposure: number[];
  /** Index of the decision time for each period. */
  readonly decisionT: number[];
  readonly weights: number[][];
  readonly missingMarks: number;
  readonly capacityUsd: number;
  readonly refits: number;
}

function validateWeights(w: readonly number[], n: number, strategyId: string): void {
  if (w.length !== n) throw new Error(`${strategyId}: ${w.length} pesos para ${n} activos.`);
  if (w.some((x) => !Number.isFinite(x) || x < -1e-12)) throw new Error(`${strategyId}: pesos inválidos o cortos (solo long).`);
  const gross = w.reduce((s, x) => s + Math.abs(x), 0);
  if (gross > 1 + 1e-9) throw new Error(`${strategyId}: exposición ${gross.toFixed(3)} > 1 (sin apalancamiento).`);
}

const ADV_WINDOW = 20;

function averageVolume(panel: Panel, a: number, t: number): number {
  let s = 0;
  let n = 0;
  for (let k = Math.max(0, t - ADV_WINDOW + 1); k <= t; k++) {
    const v = panel.volumeUsd[a][k];
    if (Number.isFinite(v)) {
      s += v;
      n++;
    }
  }
  return n ? s / n : Number.NaN;
}

function tradeCost(panel: Panel, a: number, t: number, dw: number, costs: CostModel): number {
  if (dw === 0) return 0;
  const spread = panel.spreadBps[a][t];
  const halfSpread = Number.isFinite(spread) ? spread / 2 / 1e4 : 10 / 1e4; // conservative fallback 10 bps
  const sigmaDaily = Number.isFinite(panel.vol20[a][t]) ? panel.vol20[a][t] / Math.sqrt(365) : 0.05;
  const adv = averageVolume(panel, a, t);
  const impact = Number.isFinite(adv) && adv > 0 ? costs.impactCoef * sigmaDaily * Math.sqrt((dw * costs.aumUsd) / adv) : 0.01;
  return dw * (costs.feeBps / 1e4 + halfSpread + impact) * costs.multiplier;
}

export function simulate(panel: Panel, strategy: Strategy, start: number, end: number, costs: CostModel = DEFAULT_COSTS): SimulationResult {
  const n = panel.assets.length;
  if (start < 1 || end >= panel.times.length || start >= end) throw new Error(`Rango de simulación inválido [${start}, ${end}).`);
  let held = new Array<number>(n).fill(0);
  const out: SimulationResult = {
    strategyId: strategy.id,
    strategyName: strategy.name,
    start,
    end,
    dates: [],
    gross: [],
    net: [],
    costs: [],
    turnover: [],
    exposure: [],
    decisionT: [],
    weights: [],
    missingMarks: 0,
    capacityUsd: Number.POSITIVE_INFINITY,
    refits: 0,
  };
  const capacities: number[] = [];
  let missing = 0;
  for (let t = start; t < end; t++) {
    const rebalance = (t - start) % strategy.rebalanceEvery === 0;
    const target = rebalance ? strategy.decide(makePastView(panel, t)) : held;
    validateWeights(target, n, strategy.id);
    let turnover = 0;
    let cost = 0;
    let cap = Number.POSITIVE_INFINITY;
    for (let a = 0; a < n; a++) {
      const dw = Math.abs(target[a] - held[a]);
      if (dw < 1e-12) continue;
      turnover += dw;
      cost += tradeCost(panel, a, t, dw, costs);
      const adv = averageVolume(panel, a, t);
      if (Number.isFinite(adv)) cap = Math.min(cap, (costs.participationLimit * adv) / dw);
    }
    if (Number.isFinite(cap)) capacities.push(cap);
    let gross = 0;
    const r = target.map((w, a) => {
      const x = panel.ret[a][t + 1];
      if (!Number.isFinite(x)) {
        if (w > 0) missing++;
        return 0;
      }
      return x;
    });
    for (let a = 0; a < n; a++) gross += target[a] * r[a];
    held = target.map((w, a) => (1 + gross === 0 ? 0 : (w * (1 + r[a])) / (1 + gross)));
    out.dates.push(panel.times[t + 1]);
    out.gross.push(gross);
    out.net.push(gross - cost);
    out.costs.push(cost);
    out.turnover.push(turnover);
    out.exposure.push(target.reduce((s, w) => s + w, 0));
    out.decisionT.push(t);
    out.weights.push([...target]);
  }
  capacities.sort((x, y) => x - y);
  return {
    ...out,
    missingMarks: missing,
    capacityUsd: capacities.length ? capacities[Math.floor(capacities.length / 2)] : Number.POSITIVE_INFINITY,
    refits: strategy.refits(),
  };
}
