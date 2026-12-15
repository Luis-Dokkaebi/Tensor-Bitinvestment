/**
 * Tucker decomposition by HOOI (Higher-Order Orthogonal Iteration), HOSVD init,
 * with EM imputation of missing cells:
 *
 *   X ≈ G ×₁ A ×₂ F ×₃ T ×₄ V
 *
 * G is the core tensor (ranks r₁×r₂×r₃×r₄); A, F, T, V have orthonormal columns.
 */
import { matmul, topEigenSymmetric, transpose, type Matrix } from '../linalg';
import { filled, modeProduct, relativeError, unfold, type DenseTensor } from '../engine/dense';

export interface TuckerConfig {
  readonly ranks: readonly number[];
  readonly maxIter: number;
  readonly tol: number;
}

export interface TuckerResult {
  readonly core: { readonly shape: number[]; readonly data: Float64Array };
  readonly factors: Matrix[];
  readonly iterations: number;
  readonly converged: boolean;
  readonly relError: number;
  readonly errorHistory: number[];
  readonly elapsedMs: number;
  readonly paramCount: number;
  /** Share of the (imputed) tensor energy captured by the core: ||G||² / ||X||². */
  readonly energyCaptured: number;
}

export const DEFAULT_TUCKER = (shape: readonly number[]): TuckerConfig => ({
  ranks: shape.map((d) => Math.min(d, 3)),
  maxIter: 50,
  tol: 1e-6,
});

function leadingSubspace(shape: readonly number[], data: Float64Array, mode: number, rank: number): Matrix {
  const xn = unfold(shape, data, mode);
  return topEigenSymmetric(matmul(xn, transpose(xn)), rank).vectors;
}

/** Project X onto all factor subspaces except `skip` (−1 = project all). */
function projectAll(shape: readonly number[], data: Float64Array, factors: readonly Matrix[], skip: number): { shape: number[]; data: Float64Array } {
  let cur = { shape: [...shape], data };
  factors.forEach((u, m) => {
    if (m !== skip) cur = modeProduct(cur.shape, cur.data, transpose(u), m);
  });
  return cur;
}

export function tuckerReconstruct(core: { shape: readonly number[]; data: Float64Array }, factors: readonly Matrix[]): Float64Array {
  let cur = { shape: [...core.shape], data: core.data };
  factors.forEach((u, m) => {
    cur = modeProduct(cur.shape, cur.data, u, m);
  });
  return cur.data;
}

export function tuckerHooi(x: DenseTensor, cfg: TuckerConfig = DEFAULT_TUCKER(x.shape)): TuckerResult {
  if (cfg.ranks.length !== x.shape.length) throw new Error(`Se requieren ${x.shape.length} rangos (uno por modo).`);
  cfg.ranks.forEach((r, i) => {
    if (!Number.isInteger(r) || r < 1 || r > x.shape[i]) throw new Error(`Rango del modo ${i + 1} debe estar entre 1 y ${x.shape[i]}.`);
  });
  const started = performance.now();
  const shape = x.shape;
  let y = filled(x);
  let factors = shape.map((_, m) => leadingSubspace(shape, y, m, cfg.ranks[m]));
  const history: number[] = [];
  let converged = false;
  let iter = 0;
  let core = projectAll(shape, y, factors, -1);

  for (iter = 1; iter <= cfg.maxIter; iter++) {
    for (let n = 0; n < shape.length; n++) {
      const partial = projectAll(shape, y, factors, n);
      factors = factors.map((f, m) => (m === n ? leadingSubspace(partial.shape, partial.data, n, cfg.ranks[n]) : f));
    }
    core = projectAll(shape, y, factors, -1);
    const approx = tuckerReconstruct(core, factors);
    const e = relativeError(x, approx);
    history.push(e);
    y = filled(x, approx);
    if (history.length > 1 && Math.abs(history[history.length - 2] - e) < cfg.tol) {
      converged = true;
      break;
    }
  }

  const coreEnergy = core.data.reduce((s, v) => s + v * v, 0);
  const totalEnergy = y.reduce((s, v) => s + v * v, 0);
  return {
    core,
    factors,
    iterations: Math.min(iter, cfg.maxIter),
    converged,
    relError: history[history.length - 1] ?? 1,
    errorHistory: history,
    elapsedMs: performance.now() - started,
    paramCount: cfg.ranks.reduce((p, r) => p * r, 1) + shape.reduce((s, d, i) => s + d * cfg.ranks[i], 0),
    energyCaptured: totalEnergy === 0 ? 0 : coreEnergy / totalEnergy,
  };
}
