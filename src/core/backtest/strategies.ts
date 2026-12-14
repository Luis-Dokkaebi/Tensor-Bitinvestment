/**
 * Strategies under test. Each decides target weights at time `now` from a
 * PastView only. Long-only, gross exposure ≤ 1, no leverage.
 *
 * - buy_and_hold        : benchmark, equal weight, never rebalanced.
 * - momentum_20         : non-tensor baseline, top-K by 20-period momentum.
 * - tensor_cp_regression: EXPERIMENTAL. CP decomposition of the trailing
 *                         asset × feature × time tensor; feature factors define
 *                         R latent scores; a ridge regression of next-period
 *                         returns on those scores (fitted on past data only)
 *                         ranks assets.
 */
import { choleskySolve, cholesky, type Matrix } from '../linalg';
import { cpAls } from '../research/cp';
import type { DenseTensor } from '../engine/dense';
import type { PastView } from './panel';

export interface Strategy {
  readonly id: string;
  readonly name: string;
  readonly entryRule: string;
  readonly exitRule: string;
  readonly rebalanceEvery: number;
  decide(view: PastView): number[];
  /** Number of model refits performed (tensor strategy only). */
  refits(): number;
}

export function buyAndHold(nAssets: number): Strategy {
  return {
    id: 'buy_and_hold',
    name: 'Buy & hold equiponderado (benchmark)',
    entryRule: 'Al inicio del periodo de prueba: 1/N en cada activo con precio.',
    exitRule: 'Sin salida ni rebalanceo; los pesos derivan con el precio.',
    rebalanceEvery: Number.POSITIVE_INFINITY,
    decide: (view) => {
      const avail = Array.from({ length: nAssets }, (_, a) => Number.isFinite(view.close(a, view.now)));
      const n = avail.filter(Boolean).length;
      return avail.map((ok) => (ok && n ? 1 / n : 0));
    },
    refits: () => 0,
  };
}

export function momentumTopK(nAssets: number, k: number, lookback = 20, rebalanceEvery = 7): Strategy {
  return {
    id: 'momentum_20',
    name: `Momentum ${lookback}p top-${k} (baseline no tensorial)`,
    entryRule: `Cada ${rebalanceEvery} periodos: comprar los ${k} activos con mayor P_t/P_{t-${lookback}}−1 si es > 0.`,
    exitRule: 'Salir en el siguiente rebalanceo si deja el top-K o el momentum ≤ 0.',
    rebalanceEvery,
    decide: (view) => {
      const t = view.now;
      const scores = Array.from({ length: nAssets }, (_, a) => {
        if (t - lookback < 0) return Number.NaN;
        const p0 = view.close(a, t - lookback);
        const p1 = view.close(a, t);
        return p0 > 0 && Number.isFinite(p1) ? p1 / p0 - 1 : Number.NaN;
      });
      return topKWeights(scores, k, 0);
    },
    refits: () => 0,
  };
}

export function topKWeights(scores: readonly number[], k: number, threshold: number): number[] {
  const ranked = scores
    .map((s, a) => ({ s, a }))
    .filter((x) => Number.isFinite(x.s) && x.s > threshold)
    .sort((x, y) => y.s - x.s)
    .slice(0, k);
  const w = new Array<number>(scores.length).fill(0);
  for (const r of ranked) w[r.a] = 1 / k;
  return w;
}

export interface TensorStrategyConfig {
  readonly rank: number;
  readonly trainWindow: number;
  readonly refitEvery: number;
  readonly rebalanceEvery: number;
  readonly topK: number;
  readonly ridge: number;
  /** Minimum predicted return over the holding period to enter (covers costs). */
  readonly entryThreshold: number;
  readonly seed: number;
}

export const DEFAULT_TENSOR_STRATEGY: TensorStrategyConfig = {
  rank: 3,
  trainWindow: 180,
  refitEvery: 30,
  rebalanceEvery: 7,
  topK: 2,
  ridge: 1.0,
  entryThreshold: 0.002,
  seed: 11,
};

interface FittedModel {
  readonly mean: number[][];
  readonly std: number[][];
  readonly featureFactors: Matrix;
  readonly beta: number[];
  readonly fittedAt: number;
}

export function tensorCpRegression(nAssets: number, cfg: TensorStrategyConfig = DEFAULT_TENSOR_STRATEGY): Strategy {
  let model: FittedModel | null = null;
  let refitCount = 0;
  return {
    id: 'tensor_cp_regression',
    name: `Tensor CP-regresión R=${cfg.rank} top-${cfg.topK} (experimental)`,
    entryRule: `Cada ${cfg.rebalanceEvery} periodos: comprar los ${cfg.topK} activos con mayor retorno previsto si supera ${(cfg.entryThreshold * 100).toFixed(2)}% en el horizonte.`,
    exitRule: 'Salir en el siguiente rebalanceo si deja el top-K o la previsión cae bajo el umbral.',
    rebalanceEvery: cfg.rebalanceEvery,
    decide: (view) => {
      if (!model || view.now - model.fittedAt >= cfg.refitEvery) {
        const fitted = fitTensorModel(view, nAssets, cfg);
        if (fitted) {
          model = fitted;
          refitCount++;
        }
      }
      if (!model) return new Array<number>(nAssets).fill(0);
      const m = model;
      const preds = Array.from({ length: nAssets }, (_, a) => predict(view, a, view.now, m) * cfg.rebalanceEvery);
      return topKWeights(preds, cfg.topK, cfg.entryThreshold);
    },
    refits: () => refitCount,
  };
}

function scoresFor(view: PastView, a: number, t: number, m: Pick<FittedModel, 'mean' | 'std' | 'featureFactors'>): number[] | null {
  const F = view.panel.featureIds.length;
  const R = m.featureFactors[0].length;
  const z = new Array<number>(R).fill(0);
  let observed = 0;
  for (let f = 0; f < F; f++) {
    const x = view.feature(a, f, t);
    if (!Number.isFinite(x) || !(m.std[a][f] > 0)) continue;
    const xn = (x - m.mean[a][f]) / m.std[a][f];
    observed++;
    for (let r = 0; r < R; r++) z[r] += m.featureFactors[f][r] * xn;
  }
  if (observed < F / 2) return null;
  return z.map((v) => (v * F) / observed);
}

function predict(view: PastView, a: number, t: number, m: FittedModel): number {
  const z = scoresFor(view, a, t, m);
  if (!z) return Number.NaN;
  return m.beta[0] + z.reduce((s, v, r) => s + v * m.beta[r + 1], 0);
}

/** Fit on [now − W, now]: features up to now, labels (next return) up to now. */
export function fitTensorModel(view: PastView, nAssets: number, cfg: TensorStrategyConfig): FittedModel | null {
  const F = view.panel.featureIds.length;
  const t1 = view.now - 1; // last feature time with a known next-period label
  const t0 = view.now - cfg.trainWindow;
  if (t0 < 0) return null;
  const W = t1 - t0 + 1;
  const mean: number[][] = [];
  const std: number[][] = [];
  for (let a = 0; a < nAssets; a++) {
    mean.push([]);
    std.push([]);
    for (let f = 0; f < F; f++) {
      const xs: number[] = [];
      for (let t = t0; t <= t1; t++) {
        const x = view.feature(a, f, t);
        if (Number.isFinite(x)) xs.push(x);
      }
      const mu = xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : Number.NaN;
      const sd = xs.length > 1 ? Math.sqrt(xs.reduce((s, x) => s + (x - mu) ** 2, 0) / (xs.length - 1)) : Number.NaN;
      mean[a].push(mu);
      std[a].push(sd);
    }
  }
  const data = new Float64Array(nAssets * F * W);
  const mask = new Uint8Array(data.length);
  for (let a = 0; a < nAssets; a++)
    for (let f = 0; f < F; f++)
      for (let k = 0; k < W; k++) {
        const x = view.feature(a, f, t0 + k);
        const i = (a * F + f) * W + k;
        if (Number.isFinite(x) && std[a][f] > 0) {
          data[i] = (x - mean[a][f]) / std[a][f];
          mask[i] = 1;
        } else data[i] = Number.NaN;
      }
  const tensor: DenseTensor = { shape: [nAssets, F, W], data, mask };
  if (mask.reduce((s, v) => s + v, 0) < data.length * 0.5) return null;
  const cp = cpAls(tensor, { rank: cfg.rank, maxIter: 60, tol: 1e-5, ridge: 1e-6, init: 'hosvd', seed: cfg.seed, signAnchorMode: 2 });
  const partial = { mean, std, featureFactors: cp.factors[1] };
  const rows: number[][] = [];
  const ys: number[] = [];
  for (let a = 0; a < nAssets; a++) {
    for (let t = t0; t <= t1; t++) {
      const y = view.ret(a, t + 1); // t + 1 ≤ now: label known at decision time
      const z = scoresFor(view, a, t, partial);
      if (!z || !Number.isFinite(y)) continue;
      rows.push([1, ...z]);
      ys.push(y);
    }
  }
  if (rows.length < 30) return null;
  return { ...partial, beta: ridgeRegression(rows, ys, cfg.ridge), fittedAt: view.now };
}

/** β = (XᵀX + λI)⁻¹ Xᵀy; the intercept (column 0) is not penalised. */
export function ridgeRegression(x: readonly number[][], y: readonly number[], lambda: number): number[] {
  const p = x[0].length;
  const xtx: Matrix = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const xty = new Array<number>(p).fill(0);
  x.forEach((row, i) => {
    for (let j = 0; j < p; j++) {
      xty[j] += row[j] * y[i];
      for (let k = 0; k < p; k++) xtx[j][k] += row[j] * row[k];
    }
  });
  for (let j = 1; j < p; j++) xtx[j][j] += lambda;
  xtx[0][0] += 1e-9;
  return choleskySolve(cholesky(xtx), xty);
}
