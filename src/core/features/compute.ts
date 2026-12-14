/**
 * Trailing-window feature computations on aligned series.
 * Inputs and outputs are Float64Array over the time grid; NaN = missing.
 * A missing input makes the dependent output missing (never zero).
 */
import type { FeatureId } from './definitions';

export type Series = Float64Array;
export type RawSeries = ReadonlyMap<string, Series>;

const ANNUALISATION_DAILY = Math.sqrt(365);

export function logReturns(close: Series): Series {
  const out = new Float64Array(close.length).fill(Number.NaN);
  for (let t = 1; t < close.length; t++) {
    const a = close[t - 1];
    const b = close[t];
    if (a > 0 && b > 0) out[t] = Math.log(b / a);
  }
  return out;
}

export function simpleReturns(close: Series): Series {
  const out = new Float64Array(close.length).fill(Number.NaN);
  for (let t = 1; t < close.length; t++) {
    const a = close[t - 1];
    const b = close[t];
    if (a > 0 && Number.isFinite(b)) out[t] = b / a - 1;
  }
  return out;
}

/** Trailing statistic over [t-window+1, t]; requires at least `minObs` finite points. */
export function rolling(x: Series, window: number, fn: (vals: number[]) => number, minObs = window): Series {
  const out = new Float64Array(x.length).fill(Number.NaN);
  for (let t = window - 1; t < x.length; t++) {
    const vals: number[] = [];
    for (let k = t - window + 1; k <= t; k++) if (Number.isFinite(x[k])) vals.push(x[k]);
    if (vals.length >= minObs) out[t] = fn(vals);
  }
  return out;
}

export const mean = (v: readonly number[]): number => v.reduce((s, x) => s + x, 0) / v.length;

export function std(v: readonly number[]): number {
  if (v.length < 2) return Number.NaN;
  const m = mean(v);
  return Math.sqrt(v.reduce((s, x) => s + (x - m) * (x - m), 0) / (v.length - 1));
}

export function realizedVol(close: Series, window: number): Series {
  return rolling(logReturns(close), window, (v) => std(v) * ANNUALISATION_DAILY, Math.ceil(window * 0.8));
}

export function relativeVolume(volume: Series, window: number): Series {
  const out = new Float64Array(volume.length).fill(Number.NaN);
  for (let t = window; t < volume.length; t++) {
    const past: number[] = [];
    for (let k = t - window; k < t; k++) if (Number.isFinite(volume[k])) past.push(volume[k]);
    if (past.length >= window * 0.8 && Number.isFinite(volume[t])) out[t] = volume[t] / mean(past);
  }
  return out;
}

export function momentum(close: Series, lookback: number): Series {
  const out = new Float64Array(close.length).fill(Number.NaN);
  for (let t = lookback; t < close.length; t++) {
    const a = close[t - lookback];
    if (a > 0 && Number.isFinite(close[t])) out[t] = close[t] / a - 1;
  }
  return out;
}

export function pearson(a: readonly number[], b: readonly number[]): number {
  const ma = mean(a);
  const mb = mean(b);
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da === 0 || db === 0 ? Number.NaN : num / Math.sqrt(da * db);
}

export function rollingCorrelation(x: Series, y: Series, window: number): Series {
  const out = new Float64Array(x.length).fill(Number.NaN);
  for (let t = window - 1; t < x.length; t++) {
    const a: number[] = [];
    const b: number[] = [];
    for (let k = t - window + 1; k <= t; k++) {
      if (Number.isFinite(x[k]) && Number.isFinite(y[k])) {
        a.push(x[k]);
        b.push(y[k]);
      }
    }
    if (a.length >= window * 0.8) out[t] = pearson(a, b);
  }
  return out;
}

const combine = (a: Series | undefined, b: Series | undefined, fn: (x: number, y: number) => number, n: number): Series => {
  const out = new Float64Array(n).fill(Number.NaN);
  if (!a || !b) return out;
  for (let t = 0; t < n; t++) if (Number.isFinite(a[t]) && Number.isFinite(b[t])) out[t] = fn(a[t], b[t]);
  return out;
};

/**
 * Compute one feature for an (asset, venue) pair from raw aligned series.
 * `btcClose` is the BTC close on the same venue (for corr_btc_60).
 */
export function computeFeature(id: FeatureId, raw: RawSeries, n: number, btcClose?: Series): Series {
  const missing = (): Series => new Float64Array(n).fill(Number.NaN);
  const close = raw.get('close');
  switch (id) {
    case 'close':
      return close ?? missing();
    case 'simple_return':
      return close ? simpleReturns(close) : missing();
    case 'log_return':
      return close ? logReturns(close) : missing();
    case 'realized_vol_20':
      return close ? realizedVol(close, 20) : missing();
    case 'volume_usd':
      return raw.get('volume_usd') ?? missing();
    case 'relative_volume_20': {
      const v = raw.get('volume_usd');
      return v ? relativeVolume(v, 20) : missing();
    }
    case 'momentum_20':
      return close ? momentum(close, 20) : missing();
    case 'spread_bps':
      return raw.get('spread_bps') ?? missing();
    case 'depth_usd':
      return combine(raw.get('depth_bid_usd'), raw.get('depth_ask_usd'), (b, a) => b + a, n);
    case 'book_imbalance':
      return combine(raw.get('depth_bid_usd'), raw.get('depth_ask_usd'), (b, a) => (b + a === 0 ? Number.NaN : (b - a) / (b + a)), n);
    case 'funding_rate':
      return raw.get('funding_rate') ?? missing();
    case 'open_interest':
      return raw.get('open_interest') ?? missing();
    case 'corr_btc_60':
      return close && btcClose ? rollingCorrelation(logReturns(close), logReturns(btcClose), 60) : missing();
  }
}
