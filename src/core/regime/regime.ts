/**
 * Regime detection. Output is a probabilistic ESTIMATE per period, never a
 * fact. Scores are linear in expanding-window z-scores (strictly past
 * statistics → no look-ahead), turned into probabilities by a softmax, then
 * smoothed with hysteresis to suppress false switches.
 *
 * The softmax scores are heuristic, not calibrated probabilities. When a
 * ground truth exists (DEMO simulation only) we report accuracy and Brier score.
 */
import type { TensorDataset } from '../engine/builder';
import { cellIndex } from '../engine/builder';
import type { RegimeId } from '../data/demo';

export const REGIME_LABELS: Record<RegimeId, string> = {
  bull: 'Tendencia alcista',
  bear: 'Tendencia bajista',
  sideways: 'Lateralidad',
  high_vol: 'Volatilidad elevada',
  liquidity_stress: 'Estrés de liquidez',
};
export const REGIME_ORDER: readonly RegimeId[] = ['bull', 'bear', 'sideways', 'high_vol', 'liquidity_stress'];

export type SignalName = 'ret20' | 'vol20' | 'spread' | 'depth';
export const SIGNAL_LABELS: Record<SignalName, string> = {
  ret20: 'Retorno 20p del índice equiponderado',
  vol20: 'Volatilidad 20p del índice',
  spread: 'Spread medio (log)',
  depth: 'Profundidad media (log)',
};

/** Weights per regime on z-scored signals. Documented, fixed, auditable. */
export const REGIME_WEIGHTS: Record<RegimeId, Record<SignalName, number> & { bias: number }> = {
  bull: { ret20: 1.6, vol20: -0.4, spread: -0.3, depth: 0.2, bias: 0 },
  bear: { ret20: -1.6, vol20: 0.3, spread: 0.2, depth: -0.2, bias: 0 },
  sideways: { ret20: 0, vol20: -1.2, spread: -0.4, depth: 0.2, bias: 0.6 },
  high_vol: { ret20: 0, vol20: 1.6, spread: 0.3, depth: -0.2, bias: -0.6 },
  liquidity_stress: { ret20: -0.3, vol20: 0.6, spread: 1.8, depth: -1.2, bias: -1.4 },
};

export interface RegimeConfig {
  readonly temperature: number;
  /** EMA factor on probabilities (0 = no smoothing). */
  readonly smoothing: number;
  /** New label must beat the current one by this probability margin to switch. */
  readonly hysteresis: number;
  readonly minHistory: number;
}

export const DEFAULT_REGIME_CONFIG: RegimeConfig = { temperature: 1, smoothing: 0.6, hysteresis: 0.1, minHistory: 40 };

export interface RegimeEstimate {
  readonly t: number;
  readonly timestamp: number;
  readonly probabilities: Record<RegimeId, number> | null;
  readonly label: RegimeId | null;
  readonly rawLabel: RegimeId | null;
  readonly confidence: number | null;
  readonly contributions: Record<SignalName, number> | null;
  readonly signals: Record<SignalName, number> | null;
}

export interface RegimeSummary {
  readonly estimates: readonly RegimeEstimate[];
  readonly rawSwitches: number;
  readonly smoothedSwitches: number;
  /** Switches that revert to the previous label within 5 periods. */
  readonly flipFlops: number;
  readonly meanDwell: number;
  readonly distribution: Record<RegimeId, number>;
  readonly groundTruth: null | {
    readonly accuracy: number;
    readonly brier: number;
    readonly confusion: Record<RegimeId, Record<RegimeId, number>>;
  };
}

/** Equal-weight market signals from raw dataset values, averaging over venues. */
export function marketSignals(ds: TensorDataset): Record<SignalName, Float64Array> {
  const [A, , T, V] = ds.tensor.shape;
  const fIdx = (id: string): number => (ds.labels.features as readonly string[]).indexOf(id);
  const lr = fIdx('log_return');
  const sp = fIdx('spread_bps');
  const dp = fIdx('depth_usd');
  if (lr < 0) throw new Error('La detección de régimen requiere la variable log_return en el tensor.');
  const avg = (f: number, t: number, transform: (x: number) => number): number => {
    if (f < 0) return Number.NaN;
    let s = 0;
    let n = 0;
    for (let a = 0; a < A; a++) {
      for (let v = 0; v < V; v++) {
        const i = cellIndex(ds, a, f, t, v);
        if (!ds.tensor.mask[i]) continue;
        const x = transform(ds.tensor.data[i]);
        if (Number.isFinite(x)) {
          s += x;
          n++;
        }
      }
    }
    return n ? s / n : Number.NaN;
  };
  const ret = Float64Array.from({ length: T }, (_, t) => avg(lr, t, (x) => x));
  const spread = Float64Array.from({ length: T }, (_, t) => avg(sp, t, Math.log));
  const depth = Float64Array.from({ length: T }, (_, t) => avg(dp, t, Math.log));
  const ret20 = new Float64Array(T).fill(Number.NaN);
  const vol20 = new Float64Array(T).fill(Number.NaN);
  for (let t = 19; t < T; t++) {
    const w = Array.from(ret.subarray(t - 19, t + 1)).filter(Number.isFinite);
    if (w.length < 16) continue;
    const m = w.reduce((s, x) => s + x, 0) / w.length;
    ret20[t] = m * 20;
    vol20[t] = Math.sqrt(w.reduce((s, x) => s + (x - m) ** 2, 0) / (w.length - 1)) * Math.sqrt(365);
  }
  return { ret20, vol20, spread, depth };
}

/** z-score using only observations strictly before t. */
export function expandingZ(x: Float64Array, minHistory: number): Float64Array {
  const out = new Float64Array(x.length).fill(Number.NaN);
  let n = 0;
  let s = 0;
  let s2 = 0;
  for (let t = 0; t < x.length; t++) {
    if (n >= minHistory && Number.isFinite(x[t])) {
      const m = s / n;
      const sd = Math.sqrt(Math.max((s2 - n * m * m) / (n - 1), 1e-18));
      out[t] = (x[t] - m) / sd;
    }
    if (Number.isFinite(x[t])) {
      n++;
      s += x[t];
      s2 += x[t] * x[t];
    }
  }
  return out;
}

export function softmax(scores: readonly number[], temperature: number): number[] {
  const m = Math.max(...scores);
  const e = scores.map((s) => Math.exp((s - m) / temperature));
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / z);
}

const argmax = (xs: readonly number[]): number => xs.reduce((b, v, i) => (v > xs[b] ? i : b), 0);

export function detectRegimes(ds: TensorDataset, cfg: RegimeConfig = DEFAULT_REGIME_CONFIG, truth?: readonly RegimeId[]): RegimeSummary {
  const raw = marketSignals(ds);
  const names: SignalName[] = ['ret20', 'vol20', 'spread', 'depth'];
  const z = Object.fromEntries(names.map((n) => [n, expandingZ(raw[n], cfg.minHistory)])) as Record<SignalName, Float64Array>;
  const estimates: RegimeEstimate[] = [];
  let smoothed: number[] | null = null;
  let current: RegimeId | null = null;

  for (let t = 0; t < ds.labels.times.length; t++) {
    const sig = Object.fromEntries(names.map((n) => [n, z[n][t]])) as Record<SignalName, number>;
    if (!Number.isFinite(sig.ret20) || !Number.isFinite(sig.vol20)) {
      estimates.push({ t, timestamp: ds.labels.times[t], probabilities: null, label: null, rawLabel: null, confidence: null, contributions: null, signals: null });
      continue;
    }
    const usable = names.filter((n) => Number.isFinite(sig[n]));
    const scores = REGIME_ORDER.map((r) => REGIME_WEIGHTS[r].bias + usable.reduce((s, n) => s + REGIME_WEIGHTS[r][n] * sig[n], 0));
    const p = softmax(scores, cfg.temperature);
    const sm: number[] = smoothed ? smoothed.map((s, i) => cfg.smoothing * s + (1 - cfg.smoothing) * p[i]) : p;
    smoothed = sm;
    const top = argmax(sm);
    if (current === null || sm[top] - sm[REGIME_ORDER.indexOf(current)] > cfg.hysteresis) current = REGIME_ORDER[top];
    const label: RegimeId = current;
    const contributions = Object.fromEntries(
      names.map((n) => [n, Number.isFinite(sig[n]) ? REGIME_WEIGHTS[label][n] * sig[n] : 0]),
    ) as Record<SignalName, number>;
    estimates.push({
      t,
      timestamp: ds.labels.times[t],
      probabilities: Object.fromEntries(REGIME_ORDER.map((r, i) => [r, sm[i]])) as Record<RegimeId, number>,
      label,
      rawLabel: REGIME_ORDER[argmax(p)],
      confidence: sm[REGIME_ORDER.indexOf(label)],
      contributions,
      signals: sig,
    });
  }
  return summarize(estimates, truth);
}

function countSwitches(labels: readonly (RegimeId | null)[]): number {
  let c = 0;
  for (let i = 1; i < labels.length; i++) if (labels[i] && labels[i - 1] && labels[i] !== labels[i - 1]) c++;
  return c;
}

function countFlipFlops(labels: readonly (RegimeId | null)[]): number {
  let flips = 0;
  for (let i = 1; i < labels.length; i++) {
    if (!labels[i] || !labels[i - 1] || labels[i] === labels[i - 1]) continue;
    for (let k = i + 1; k < Math.min(labels.length, i + 6); k++) {
      if (labels[k] === labels[i - 1]) {
        flips++;
        break;
      }
    }
  }
  return flips;
}

function scoreAgainstTruth(estimates: readonly RegimeEstimate[], truth: readonly RegimeId[]): NonNullable<RegimeSummary['groundTruth']> {
  let hits = 0;
  let brier = 0;
  let n = 0;
  const confusion = Object.fromEntries(REGIME_ORDER.map((r) => [r, Object.fromEntries(REGIME_ORDER.map((q) => [q, 0]))])) as Record<RegimeId, Record<RegimeId, number>>;
  estimates.forEach((e, i) => {
    if (!e.label || !e.probabilities) return;
    const probs = e.probabilities;
    n++;
    if (e.label === truth[i]) hits++;
    confusion[truth[i]][e.label]++;
    brier += REGIME_ORDER.reduce((s, r) => s + (probs[r] - (r === truth[i] ? 1 : 0)) ** 2, 0);
  });
  return { accuracy: n ? hits / n : 0, brier: n ? brier / n : 0, confusion };
}

function summarize(estimates: RegimeEstimate[], truth?: readonly RegimeId[]): RegimeSummary {
  const labels = estimates.map((e) => e.label);
  const smoothedSwitches = countSwitches(labels);
  const valid = labels.filter((l): l is RegimeId => l !== null);
  const distribution = Object.fromEntries(REGIME_ORDER.map((r) => [r, valid.filter((l) => l === r).length / Math.max(1, valid.length)])) as Record<RegimeId, number>;
  return {
    estimates,
    rawSwitches: countSwitches(estimates.map((e) => e.rawLabel)),
    smoothedSwitches,
    flipFlops: countFlipFlops(labels),
    meanDwell: valid.length / Math.max(1, smoothedSwitches + 1),
    distribution,
    groundTruth: truth && truth.length === estimates.length ? scoreAgainstTruth(estimates, truth) : null,
  };
}
