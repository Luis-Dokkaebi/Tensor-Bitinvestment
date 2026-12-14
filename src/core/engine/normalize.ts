/**
 * Leakage-safe normalisation and sub-tensor selection.
 *
 * 'zscore-train'  : mean/std per (asset, feature, venue) fiber estimated ONLY on
 *                   time indices < trainEnd, then applied to the whole window.
 * 'expanding'     : value at t is scaled with statistics from indices < t only.
 * 'none'          : transform only.
 * Heavy-tailed positive variables are log-transformed first (see feature defs).
 */
import { FEATURE_BY_ID, type FeatureId } from '../features/definitions';
import type { DenseTensor } from './dense';
import type { TensorDataset } from './builder';

export type NormalizationMethod = 'zscore-train' | 'expanding' | 'none';

export interface NormalizationConfig {
  readonly method: NormalizationMethod;
  /** Exclusive time index bounding the statistics window for 'zscore-train'. */
  readonly trainEnd: number;
  /** Minimum observations needed to estimate statistics. */
  readonly minObs?: number;
}

export interface FiberStats {
  readonly mean: number;
  readonly std: number;
  readonly n: number;
}

const transformValue = (fid: FeatureId, x: number): number => {
  const def = FEATURE_BY_ID.get(fid);
  if (def?.transform === 'log') return x > 0 ? Math.log(x) : Number.NaN;
  return x;
};

export function normalizeDataset(ds: TensorDataset, cfg: NormalizationConfig): { tensor: DenseTensor; stats: FiberStats[] } {
  const [A, F, T, V] = ds.tensor.shape;
  const minObs = cfg.minObs ?? 20;
  if (cfg.method === 'zscore-train' && (cfg.trainEnd < minObs || cfg.trainEnd > T)) {
    throw new Error(`trainEnd=${cfg.trainEnd} inválido: requiere ${minObs} ≤ trainEnd ≤ ${T}.`);
  }
  const data = new Float64Array(ds.tensor.data.length).fill(Number.NaN);
  const mask = new Uint8Array(ds.tensor.data.length);
  const stats: FiberStats[] = [];
  for (let a = 0; a < A; a++) {
    for (let f = 0; f < F; f++) {
      const fid = ds.labels.features[f];
      for (let v = 0; v < V; v++) {
        const base = (a * F + f) * T * V + v;
        const xs = new Float64Array(T);
        for (let t = 0; t < T; t++) {
          const i = base + t * V;
          xs[t] = ds.tensor.mask[i] ? transformValue(fid, ds.tensor.data[i]) : Number.NaN;
        }
        const out = scaleFiber(xs, cfg, minObs);
        stats.push(out.stats);
        for (let t = 0; t < T; t++) {
          if (Number.isFinite(out.values[t])) {
            data[base + t * V] = out.values[t];
            mask[base + t * V] = 1;
          }
        }
      }
    }
  }
  return { tensor: { shape: ds.tensor.shape, data, mask }, stats };
}

function momentsOf(xs: Float64Array, from: number, to: number): FiberStats {
  let n = 0;
  let s = 0;
  let s2 = 0;
  for (let t = from; t < to; t++) {
    const x = xs[t];
    if (!Number.isFinite(x)) continue;
    n++;
    s += x;
    s2 += x * x;
  }
  const mean = n ? s / n : Number.NaN;
  const variance = n > 1 ? (s2 - n * mean * mean) / (n - 1) : Number.NaN;
  return { mean, std: Math.sqrt(Math.max(variance, 0)), n };
}

function scaleFiber(xs: Float64Array, cfg: NormalizationConfig, minObs: number): { values: Float64Array; stats: FiberStats } {
  const T = xs.length;
  const out = new Float64Array(T).fill(Number.NaN);
  if (cfg.method === 'none') return { values: xs.slice(), stats: momentsOf(xs, 0, T) };
  if (cfg.method === 'zscore-train') {
    const st = momentsOf(xs, 0, cfg.trainEnd);
    if (st.n < minObs || !(st.std > 0)) return { values: out, stats: st };
    for (let t = 0; t < T; t++) if (Number.isFinite(xs[t])) out[t] = (xs[t] - st.mean) / st.std;
    return { values: out, stats: st };
  }
  // expanding: strictly past statistics
  let n = 0;
  let s = 0;
  let s2 = 0;
  for (let t = 0; t < T; t++) {
    if (n >= minObs && Number.isFinite(xs[t])) {
      const m = s / n;
      const sd = Math.sqrt(Math.max((s2 - n * m * m) / (n - 1), 0));
      if (sd > 0) out[t] = (xs[t] - m) / sd;
    }
    if (Number.isFinite(xs[t])) {
      n++;
      s += xs[t];
      s2 += xs[t] * xs[t];
    }
  }
  return { values: out, stats: momentsOf(xs, 0, T) };
}

/** Sub-tensor by index lists per mode (generic N-way). */
export function selectSubtensor(t: DenseTensor, indices: readonly (readonly number[])[]): DenseTensor {
  const shape = indices.map((ix) => ix.length);
  const n = shape.reduce((p, d) => p * d, 1);
  const data = new Float64Array(n);
  const mask = new Uint8Array(n);
  const srcStrides = t.shape.map((_, i) => t.shape.slice(i + 1).reduce((p, d) => p * d, 1));
  const idx = new Array<number>(shape.length).fill(0);
  for (let lin = 0; lin < n; lin++) {
    let src = 0;
    for (let d = 0; d < shape.length; d++) src += indices[d][idx[d]] * srcStrides[d];
    data[lin] = t.data[src];
    mask[lin] = t.mask[src];
    for (let d = shape.length - 1; d >= 0; d--) {
      idx[d]++;
      if (idx[d] < shape[d]) break;
      idx[d] = 0;
    }
  }
  return { shape, data, mask };
}

export const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

/** Drop fibers along `mode` that have no observed cell (e.g. funding on spot venues). */
export function dropEmptySlices(t: DenseTensor, mode: number): { tensor: DenseTensor; kept: number[] } {
  const counts = new Array<number>(t.shape[mode]).fill(0);
  const strides = t.shape.map((_, i) => t.shape.slice(i + 1).reduce((p, d) => p * d, 1));
  for (let i = 0; i < t.data.length; i++) if (t.mask[i]) counts[Math.floor(i / strides[mode]) % t.shape[mode]]++;
  const kept = counts.map((c, i) => (c > 0 ? i : -1)).filter((i) => i >= 0);
  const indices = t.shape.map((d, i) => (i === mode ? kept : range(0, d)));
  return { tensor: selectSubtensor(t, indices), kept };
}
