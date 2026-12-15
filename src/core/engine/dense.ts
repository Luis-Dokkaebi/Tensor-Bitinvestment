/**
 * Generic dense N-way tensor with an observation mask.
 *
 * mask[i] = 1 means the cell was observed; 0 means missing. Missing cells are
 * NEVER treated as zero by the algorithms: they are excluded from error metrics
 * and imputed (EM-style) inside decompositions, with the imputation recorded.
 */
import type { Matrix } from '../linalg';

export interface DenseTensor {
  readonly shape: readonly number[];
  readonly data: Float64Array;
  /** 1 = observed, 0 = missing. Same length as data. */
  readonly mask: Uint8Array;
}

export const sizeOf = (shape: readonly number[]): number => shape.reduce((p, d) => p * d, 1);

export function stridesOf(shape: readonly number[]): number[] {
  const strides = new Array<number>(shape.length).fill(1);
  for (let i = shape.length - 2; i >= 0; i--) strides[i] = strides[i + 1] * shape[i + 1];
  return strides;
}

export function fromFunction(shape: readonly number[], fn: (idx: readonly number[]) => number | null): DenseTensor {
  const n = sizeOf(shape);
  const data = new Float64Array(n);
  const mask = new Uint8Array(n);
  const idx = new Array<number>(shape.length).fill(0);
  for (let i = 0; i < n; i++) {
    const v = fn(idx);
    if (v === null || !Number.isFinite(v)) {
      data[i] = Number.NaN;
      mask[i] = 0;
    } else {
      data[i] = v;
      mask[i] = 1;
    }
    increment(idx, shape);
  }
  return { shape: [...shape], data, mask };
}

/** Advance a multi-index in row-major order. Mutates the caller's local iterator `idx`. */
export function increment(idx: number[], shape: readonly number[]): void {
  for (let d = shape.length - 1; d >= 0; d--) {
    idx[d]++;
    if (idx[d] < shape[d]) return;
    idx[d] = 0;
  }
}

export function observedCount(t: DenseTensor): number {
  let c = 0;
  for (let i = 0; i < t.mask.length; i++) c += t.mask[i];
  return c;
}

/** ||mask ⊙ (X - Y)|| / ||mask ⊙ X||, evaluated only where X is observed. */
export function relativeError(x: DenseTensor, approx: Float64Array): number {
  let num = 0;
  let den = 0;
  for (let i = 0; i < x.data.length; i++) {
    if (!x.mask[i]) continue;
    const d = x.data[i] - approx[i];
    num += d * d;
    den += x.data[i] * x.data[i];
  }
  return den === 0 ? 0 : Math.sqrt(num / den);
}

/** Copy of data where missing cells are replaced by `fill[i]` (or 0, the mean in normalised space). */
export function filled(x: DenseTensor, fill?: Float64Array): Float64Array {
  const out = new Float64Array(x.data.length);
  for (let i = 0; i < out.length; i++) out[i] = x.mask[i] ? x.data[i] : fill ? fill[i] : 0;
  return out;
}

/** Mode-n unfolding (matricisation): rows = shape[n], cols = product of the other dims. */
export function unfold(shape: readonly number[], data: Float64Array, mode: number): Matrix {
  const rows = shape[mode];
  const cols = sizeOf(shape) / rows;
  const out: Matrix = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  const otherDims = shape.map((_, i) => i).filter((i) => i !== mode);
  const idx = new Array<number>(shape.length).fill(0);
  for (let lin = 0; lin < data.length; lin++) {
    let col = 0;
    for (const d of otherDims) col = col * shape[d] + idx[d];
    out[idx[mode]][col] = data[lin];
    increment(idx, shape);
  }
  return out;
}

/** n-mode product X ×_n M where M is (J x I_n). Returns the new shape with I_n replaced by J. */
export function modeProduct(
  shape: readonly number[],
  data: Float64Array,
  m: Matrix,
  mode: number,
): { shape: number[]; data: Float64Array } {
  const j = m.length;
  const inDim = shape[mode];
  if ((m[0]?.length ?? 0) !== inDim) throw new Error(`modeProduct: matrix cols ${m[0]?.length} != dim ${inDim}`);
  const outShape = shape.map((d, i) => (i === mode ? j : d));
  const out = new Float64Array(sizeOf(outShape));
  const outStrides = stridesOf(outShape);
  const idx = new Array<number>(shape.length).fill(0);
  for (let lin = 0; lin < data.length; lin++) {
    const v = data[lin];
    if (v !== 0) {
      let base = 0;
      for (let d = 0; d < shape.length; d++) if (d !== mode) base += idx[d] * outStrides[d];
      const i = idx[mode];
      for (let r = 0; r < j; r++) out[base + r * outStrides[mode]] += m[r][i] * v;
    }
    increment(idx, shape);
  }
  return { shape: outShape, data: out };
}
