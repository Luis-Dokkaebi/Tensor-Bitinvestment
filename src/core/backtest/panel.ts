/**
 * Market panel extracted from a TensorDataset for backtesting, plus a
 * look-ahead guard: strategies receive a PastView that throws if they try to
 * read any value after the decision time.
 */
import { cellIndex, type TensorDataset } from '../engine/builder';
import { FEATURE_BY_ID, type FeatureId } from '../features/definitions';

export interface Panel {
  readonly assets: readonly string[];
  readonly times: readonly number[];
  readonly tradeVenue: string;
  /** close[a][t] on the trade venue (NaN = missing). */
  readonly close: readonly Float64Array[];
  /** Simple return from t-1 to t on the trade venue. */
  readonly ret: readonly Float64Array[];
  readonly spreadBps: readonly Float64Array[];
  readonly volumeUsd: readonly Float64Array[];
  readonly vol20: readonly Float64Array[];
  /** Model features (venue-averaged, transformed, NOT yet normalised): feat[a][f][t]. */
  readonly featureIds: readonly FeatureId[];
  readonly features: readonly (readonly Float64Array[])[];
}

/** Level features are excluded from models: they are non-stationary. */
const MODEL_EXCLUDED: ReadonlySet<FeatureId> = new Set<FeatureId>(['close', 'simple_return']);

export function buildPanel(ds: TensorDataset, tradeVenue: string): Panel {
  const [A, , T, V] = ds.tensor.shape;
  const v = ds.labels.venues.indexOf(tradeVenue);
  if (v < 0) throw new Error(`Venue de negociación ${tradeVenue} no está en el tensor.`);
  const fi = (id: FeatureId): number => ds.labels.features.indexOf(id);
  const series = (a: number, f: number, venue: number): Float64Array =>
    Float64Array.from({ length: T }, (_, t) => {
      if (f < 0) return Number.NaN;
      const i = cellIndex(ds, a, f, t, venue);
      return ds.tensor.mask[i] ? ds.tensor.data[i] : Number.NaN;
    });
  if (fi('close') < 0) throw new Error('El backtest requiere la variable close.');
  const close = Array.from({ length: A }, (_, a) => series(a, fi('close'), v));
  const ret = close.map((c) => Float64Array.from(c, (x, t) => (t > 0 && c[t - 1] > 0 && Number.isFinite(x) ? x / c[t - 1] - 1 : Number.NaN)));
  const featureIds = ds.labels.features.filter((f) => !MODEL_EXCLUDED.has(f));
  const features = Array.from({ length: A }, (_, a) =>
    featureIds.map((fid) => {
      const f = fi(fid);
      const def = FEATURE_BY_ID.get(fid);
      return Float64Array.from({ length: T }, (_, t) => {
        let s = 0;
        let n = 0;
        for (let vv = 0; vv < V; vv++) {
          const i = cellIndex(ds, a, f, t, vv);
          if (!ds.tensor.mask[i]) continue;
          const x = def?.transform === 'log' ? Math.log(ds.tensor.data[i]) : ds.tensor.data[i];
          if (Number.isFinite(x)) {
            s += x;
            n++;
          }
        }
        return n ? s / n : Number.NaN;
      });
    }),
  );
  return {
    assets: ds.labels.assets,
    times: ds.labels.times,
    tradeVenue,
    close,
    ret,
    spreadBps: Array.from({ length: A }, (_, a) => series(a, fi('spread_bps'), v)),
    volumeUsd: Array.from({ length: A }, (_, a) => series(a, fi('volume_usd'), v)),
    vol20: Array.from({ length: A }, (_, a) => series(a, fi('realized_vol_20'), v)),
    featureIds,
    features,
  };
}

export class LookAheadError extends Error {}

/** Read-only view of the panel restricted to indices ≤ now. */
export interface PastView {
  readonly now: number;
  readonly panel: Pick<Panel, 'assets' | 'featureIds'>;
  close(a: number, t: number): number;
  ret(a: number, t: number): number;
  feature(a: number, f: number, t: number): number;
}

export function makePastView(panel: Panel, now: number): PastView {
  const guard = (t: number): void => {
    if (t > now) throw new LookAheadError(`Acceso a t=${t} posterior a la decisión t=${now}.`);
  };
  return {
    now,
    panel: { assets: panel.assets, featureIds: panel.featureIds },
    close: (a, t) => (guard(t), panel.close[a][t]),
    ret: (a, t) => (guard(t), panel.ret[a][t]),
    feature: (a, f, t) => (guard(t), panel.features[a][f][t]),
  };
}
