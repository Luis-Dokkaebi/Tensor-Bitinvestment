/**
 * Non-tensor baselines for decomposition experiments.
 *
 * - mean model: predicts 0 in z-scored space → relative error 1 by definition.
 * - matrix PCA: truncated SVD of the time-mode unfolding X_(t) (T × A·F·V),
 *   with the same EM imputation, i.e. the classic "flatten then PCA" approach.
 */
import { matmul, topEigenSymmetric, transpose } from '../linalg';
import { filled, relativeError, sizeOf, unfold, type DenseTensor } from '../engine/dense';

export interface BaselineResult {
  readonly name: string;
  readonly relError: number;
  readonly paramCount: number;
}

export function meanBaseline(x: DenseTensor): BaselineResult {
  return { name: 'Media (cero en espacio z)', relError: relativeError(x, new Float64Array(x.data.length)), paramCount: 0 };
}

/** Rank-k PCA on the mode-`mode` unfolding, EM-imputed. Returns the reconstruction too. */
export function unfoldedPca(x: DenseTensor, mode: number, k: number, emIters = 15): { result: BaselineResult; approx: Float64Array } {
  const shape = x.shape;
  const rows = shape[mode];
  const cols = sizeOf(shape) / rows;
  const kk = Math.max(1, Math.min(k, rows, cols));
  let y = filled(x);
  let approx: Float64Array = new Float64Array(y.length);
  for (let it = 0; it < emIters; it++) {
    const xm = unfold(shape, y, mode);
    // Project rows onto top-k right singular vectors: X ≈ X W Wᵀ.
    const w = topEigenSymmetric(matmul(transpose(xm), xm), kk).vectors;
    const recon = matmul(matmul(xm, w), transpose(w));
    approx = refold(shape, recon, mode);
    y = filled(x, approx);
  }
  return {
    result: { name: `PCA matricial rango ${kk} (modo ${mode + 1} desplegado)`, relError: relativeError(x, approx), paramCount: kk * (rows + cols) },
    approx,
  };
}

function refold(shape: readonly number[], m: number[][], mode: number): Float64Array {
  const out = new Float64Array(sizeOf(shape));
  const others = shape.map((_, i) => i).filter((i) => i !== mode);
  const idx = new Array<number>(shape.length).fill(0);
  for (let lin = 0; lin < out.length; lin++) {
    let col = 0;
    for (const d of others) col = col * shape[d] + idx[d];
    out[lin] = m[idx[mode]][col];
    for (let d = shape.length - 1; d >= 0; d--) {
      idx[d]++;
      if (idx[d] < shape[d]) break;
      idx[d] = 0;
    }
  }
  return out;
}
