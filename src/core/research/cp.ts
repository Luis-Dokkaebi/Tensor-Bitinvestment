/**
 * CP (CANDECOMP/PARAFAC) decomposition by Alternating Least Squares with
 * EM imputation of missing cells:
 *
 *   X ≈ Σ_{r=1..R} λ_r · a_r ⊗ f_r ⊗ t_r ⊗ v_r
 *
 * Missing cells start at 0 (the mean in z-scored space) and are replaced by
 * the current reconstruction each iteration. The reported error uses observed
 * cells only, so imputed values never flatter the fit.
 */
import { gram, hadamard, solveRightSPD, topEigenSymmetric, matmul, transpose, type Matrix } from '../linalg';
import { createRng } from '../random';
import { filled, increment, relativeError, unfold, type DenseTensor } from '../engine/dense';

export interface CPConfig {
  readonly rank: number;
  readonly maxIter: number;
  /** Stop when the change in relative error falls below tol. */
  readonly tol: number;
  /** Tikhonov regularisation added to the normal equations. */
  readonly ridge: number;
  readonly init: 'random' | 'hosvd';
  readonly seed: number;
  /** Mode that absorbs sign flips so the other modes read with positive mass. */
  readonly signAnchorMode?: number;
}

export interface CPResult {
  readonly lambdas: number[];
  /** One I_n × R matrix per mode; columns have unit norm. */
  readonly factors: Matrix[];
  readonly iterations: number;
  readonly converged: boolean;
  readonly relError: number;
  readonly errorHistory: number[];
  readonly elapsedMs: number;
  readonly paramCount: number;
  readonly imputedCells: number;
}

export const DEFAULT_CP: CPConfig = { rank: 3, maxIter: 150, tol: 1e-6, ridge: 1e-6, init: 'hosvd', seed: 7 };

export function cpReconstruct(shape: readonly number[], lambdas: readonly number[], factors: readonly Matrix[]): Float64Array {
  const n = shape.reduce((p, d) => p * d, 1);
  const out = new Float64Array(n);
  const R = lambdas.length;
  const idx = new Array<number>(shape.length).fill(0);
  for (let lin = 0; lin < n; lin++) {
    let s = 0;
    for (let r = 0; r < R; r++) {
      let p = lambdas[r];
      for (let m = 0; m < shape.length; m++) p *= factors[m][idx[m]][r];
      s += p;
    }
    out[lin] = s;
    increment(idx, shape);
  }
  return out;
}

/** Matricised tensor times Khatri-Rao product, computed without forming the KR product. */
export function mttkrp(shape: readonly number[], data: Float64Array, factors: readonly Matrix[], mode: number): Matrix {
  const R = factors[0][0].length;
  const out: Matrix = Array.from({ length: shape[mode] }, () => new Array<number>(R).fill(0));
  const idx = new Array<number>(shape.length).fill(0);
  const prod = new Array<number>(R);
  for (let lin = 0; lin < data.length; lin++) {
    const x = data[lin];
    if (x !== 0) {
      for (let r = 0; r < R; r++) prod[r] = x;
      for (let m = 0; m < shape.length; m++) {
        if (m === mode) continue;
        const row = factors[m][idx[m]];
        for (let r = 0; r < R; r++) prod[r] *= row[r];
      }
      const o = out[idx[mode]];
      for (let r = 0; r < R; r++) o[r] += prod[r];
    }
    increment(idx, shape);
  }
  return out;
}

function normalizeColumns(u: Matrix): { u: Matrix; norms: number[] } {
  const R = u[0].length;
  const norms = Array.from({ length: R }, (_, r) => Math.sqrt(u.reduce((s, row) => s + row[r] * row[r], 0)) || 1);
  return { u: u.map((row) => row.map((v, r) => v / norms[r])), norms };
}

function initFactors(shape: readonly number[], data: Float64Array, cfg: CPConfig): Matrix[] {
  const rng = createRng(cfg.seed);
  return shape.map((dim, mode) => {
    const random = Array.from({ length: dim }, () => Array.from({ length: cfg.rank }, () => rng.normal()));
    if (cfg.init === 'random') return normalizeColumns(random).u;
    const xn = unfold(shape, data, mode);
    const k = Math.min(cfg.rank, dim);
    const eig = topEigenSymmetric(matmul(xn, transpose(xn)), k);
    return Array.from({ length: dim }, (_, i) =>
      Array.from({ length: cfg.rank }, (_, r) => (r < k ? eig.vectors[i][r] : random[i][r] / Math.sqrt(dim))),
    );
  });
}

export function cpAls(x: DenseTensor, cfg: CPConfig = DEFAULT_CP): CPResult {
  if (!Number.isInteger(cfg.rank) || cfg.rank < 1) throw new Error('El rango R debe ser un entero ≥ 1.');
  const started = performance.now();
  const shape = x.shape;
  let y = filled(x);
  let factors = initFactors(shape, y, cfg);
  let lambdas = new Array<number>(cfg.rank).fill(1);
  const history: number[] = [];
  let converged = false;
  let iter = 0;

  for (iter = 1; iter <= cfg.maxIter; iter++) {
    for (let n = 0; n < shape.length; n++) {
      const m = mttkrp(shape, y, factors, n);
      let g: Matrix | null = null;
      for (let k = 0; k < shape.length; k++) {
        if (k === n) continue;
        const gk = gram(factors[k]);
        g = g ? hadamard(g, gk) : gk;
      }
      const solved = solveRightSPD(m, g as Matrix, cfg.ridge);
      const { u, norms } = normalizeColumns(solved);
      factors = factors.map((f, k) => (k === n ? u : f));
      lambdas = norms;
    }
    const approx = cpReconstruct(shape, lambdas, factors);
    const e = relativeError(x, approx);
    history.push(e);
    y = filled(x, approx); // EM step: impute missing cells with the current model
    if (history.length > 1 && Math.abs(history[history.length - 2] - e) < cfg.tol) {
      converged = true;
      break;
    }
  }

  const ordered = orderAndSign(lambdas, factors, cfg.signAnchorMode ?? shape.length - 2);
  const missing = x.mask.length - x.mask.reduce((s, v) => s + v, 0);
  return {
    lambdas: ordered.lambdas,
    factors: ordered.factors,
    iterations: Math.min(iter, cfg.maxIter),
    converged,
    relError: history[history.length - 1] ?? 1,
    errorHistory: history,
    elapsedMs: performance.now() - started,
    paramCount: cfg.rank * (1 + shape.reduce((s, d) => s + d, 0)),
    imputedCells: missing,
  };
}

/** Sort components by λ desc; flip signs so non-anchor modes have positive sum. */
function orderAndSign(lambdas: number[], factors: Matrix[], anchor: number): { lambdas: number[]; factors: Matrix[] } {
  const R = lambdas.length;
  const order = Array.from({ length: R }, (_, r) => r).sort((a, b) => lambdas[b] - lambdas[a]);
  const signs: number[][] = factors.map(() => new Array<number>(R).fill(1));
  for (const r of order) {
    let total = 1;
    factors.forEach((f, m) => {
      if (m === anchor) return;
      const s = f.reduce((acc, row) => acc + row[r], 0) >= 0 ? 1 : -1;
      signs[m][r] = s;
      total *= s;
    });
    signs[anchor][r] = total;
  }
  return {
    lambdas: order.map((r) => lambdas[r]),
    factors: factors.map((f, m) => f.map((row) => order.map((r) => row[r] * signs[m][r]))),
  };
}

/**
 * Factor Match Score between two CP solutions (greedy matching).
 * 1 = identical up to permutation/sign; used to measure stability across seeds.
 */
export function factorMatchScore(a: readonly Matrix[], b: readonly Matrix[]): number {
  const R = a[0][0].length;
  const used = new Set<number>();
  let total = 0;
  for (let r = 0; r < R; r++) {
    let best = 0;
    let bestS = -1;
    for (let s = 0; s < R; s++) {
      if (used.has(s)) continue;
      let score = 1;
      for (let m = 0; m < a.length; m++) {
        let d = 0;
        let na = 0;
        let nb = 0;
        for (let i = 0; i < a[m].length; i++) {
          d += a[m][i][r] * b[m][i][s];
          na += a[m][i][r] ** 2;
          nb += b[m][i][s] ** 2;
        }
        score *= Math.abs(d) / (Math.sqrt(na * nb) || 1);
      }
      if (score > best) {
        best = score;
        bestS = s;
      }
    }
    if (bestS >= 0) used.add(bestS);
    total += best;
  }
  return total / R;
}
