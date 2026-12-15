/**
 * Tensor Data Engine: builds X[a,f,t,v] from validated observations.
 *
 * Each cell keeps value, timestamp, asset, variable, venue/source, unit,
 * quality state, calculation method and the REAL / ESTIMATED / DEMO tag.
 * Datasets are versioned by a content hash so experiments are reproducible.
 */
import { fnv1a } from '../random';
import type { AssetDef, DataStatus, Frequency, MarketObservation, VenueDef } from '../types';
import { FREQUENCY_MS } from '../types';
import { alignAndValidate, keyOf, type AlignedObservation, type QualityReport } from '../data/quality';
import { computeFeature } from '../features/compute';
import { FEATURE_BY_ID, type FeatureId } from '../features/definitions';
import { stridesOf, type DenseTensor } from './dense';

export const QUALITY_CODES = ['ok', 'missing', 'outlier', 'duplicate_resolved', 'stale', 'not_applicable'] as const;
export type CellQuality = (typeof QUALITY_CODES)[number];
const Q: Record<CellQuality, number> = { ok: 0, missing: 1, outlier: 2, duplicate_resolved: 3, stale: 4, not_applicable: 5 };

export interface TensorBuildConfig {
  readonly assets: readonly string[];
  readonly features: readonly FeatureId[];
  readonly venues: readonly string[];
  readonly frequency: Frequency;
  readonly startMs: number;
  readonly endMs: number;
  /** Mask cells flagged as outliers instead of feeding them to models. */
  readonly excludeOutliers: boolean;
}

export interface SeriesMeta {
  readonly status: DataStatus;
  readonly sourceIds: readonly string[];
  readonly unit: string;
  readonly method: string;
}

export interface TensorDataset {
  readonly version: string;
  readonly createdAt: string;
  readonly config: TensorBuildConfig;
  readonly labels: { readonly assets: readonly string[]; readonly features: readonly FeatureId[]; readonly times: readonly number[]; readonly venues: readonly string[] };
  /** Raw (un-normalised) feature values, shape [A, F, T, V]. */
  readonly tensor: DenseTensor;
  /** Quality code per cell (index into QUALITY_CODES). */
  readonly quality: Uint8Array;
  /** Metadata per (asset, feature, venue) fiber. */
  readonly seriesMeta: ReadonlyMap<string, SeriesMeta>;
  readonly qualityReport: QualityReport;
  readonly dataStatus: DataStatus;
}

export interface CellRecord {
  readonly value: number | null;
  readonly timestamp: number;
  readonly asset: string;
  readonly variable: FeatureId;
  readonly venue: string;
  readonly unit: string;
  readonly quality: CellQuality;
  readonly method: string;
  readonly status: DataStatus;
  readonly sourceIds: readonly string[];
  readonly datasetVersion: string;
}

export function timeGrid(startMs: number, endMs: number, frequency: Frequency): number[] {
  const step = FREQUENCY_MS[frequency];
  const first = Math.ceil(startMs / step) * step;
  const out: number[] = [];
  for (let t = first; t <= endMs; t += step) out.push(t);
  return out;
}

const worstStatus = (a: DataStatus, b: DataStatus): DataStatus => (a === 'DEMO' || b === 'DEMO' ? 'DEMO' : a === 'ESTIMATED' || b === 'ESTIMATED' ? 'ESTIMATED' : 'REAL');

export function buildTensorDataset(
  raw: readonly MarketObservation[],
  assetDefs: readonly AssetDef[],
  venueDefs: readonly VenueDef[],
  config: TensorBuildConfig,
): TensorDataset {
  if (config.assets.length === 0 || config.features.length === 0 || config.venues.length === 0) {
    throw new Error('Selecciona al menos un activo, una variable y un mercado.');
  }
  const times = timeGrid(config.startMs, config.endMs, config.frequency);
  if (times.length < 2) throw new Error('El rango temporal debe contener al menos 2 periodos.');
  const { observations, report } = alignAndValidate(raw, assetDefs, config.frequency, times);
  const tIndex = new Map(times.map((t, i) => [t, i]));

  // raw series per asset|variable|venue
  const rawSeries = new Map<string, { values: Float64Array; quality: Uint8Array; obs: AlignedObservation[] }>();
  for (const o of observations) {
    const ti = tIndex.get(o.bucket);
    if (ti === undefined) continue;
    const k = keyOf(o.asset, o.variable, o.provenance.venueId);
    let s = rawSeries.get(k);
    if (!s) {
      s = { values: new Float64Array(times.length).fill(Number.NaN), quality: new Uint8Array(times.length).fill(Q.missing), obs: [] };
      rawSeries.set(k, s);
    }
    const isOutlier = o.quality === 'outlier';
    s.values[ti] = isOutlier && config.excludeOutliers ? Number.NaN : o.value;
    s.quality[ti] = Q[o.quality as CellQuality] ?? Q.ok;
    s.obs.push(o);
  }

  const [A, F, T, V] = [config.assets.length, config.features.length, times.length, config.venues.length];
  const shape = [A, F, T, V];
  const strides = stridesOf(shape);
  const data = new Float64Array(A * F * T * V).fill(Number.NaN);
  const mask = new Uint8Array(data.length);
  const quality = new Uint8Array(data.length).fill(Q.missing);
  const seriesMeta = new Map<string, SeriesMeta>();
  let datasetStatus: DataStatus = 'REAL';
  let checksum = 0;

  config.assets.forEach((asset, a) => {
    config.venues.forEach((venue, v) => {
      const venueDef = venueDefs.find((x) => x.id === venue);
      const rawFor = new Map<string, Float64Array>();
      const qualFor = new Map<string, Uint8Array>();
      const metaObs: AlignedObservation[] = [];
      for (const [k, s] of rawSeries) {
        const [ka, kvar, kv] = k.split('|');
        if (ka === asset && kv === venue) {
          rawFor.set(kvar, s.values);
          qualFor.set(kvar, s.quality);
          metaObs.push(...s.obs.slice(0, 1));
        }
      }
      const btc = rawSeries.get(keyOf('BTC', 'close', venue))?.values;
      config.features.forEach((fid, f) => {
        const def = FEATURE_BY_ID.get(fid);
        if (!def) throw new Error(`Variable desconocida: ${fid}`);
        const notApplicable = def.availability === 'derivatives' && venueDef?.kind !== 'derivatives';
        const series = computeFeature(fid, rawFor, T, btc);
        const inputQ = def.inputs.map((i) => qualFor.get(i.replace('(BTC)', ''))).filter((x): x is Uint8Array => !!x);
        const inputObs = metaObs.filter((o) => def.inputs.includes(o.variable));
        const status = inputObs.reduce<DataStatus>((acc, o) => worstStatus(acc, o.provenance.status), inputObs[0]?.provenance.status ?? 'REAL');
        const estimated = inputObs.some((o) => o.provenance.status === 'ESTIMATED');
        seriesMeta.set(keyOf(asset, fid, venue), {
          status: estimated && status === 'REAL' ? 'ESTIMATED' : status,
          sourceIds: [...new Set(inputObs.map((o) => o.provenance.sourceId))],
          unit: inputObs[0]?.unit && def.method === 'raw' ? inputObs[0].unit : def.unit,
          method: def.method === 'raw' ? `raw: ${inputObs[0]?.provenance.method ?? 'n/d'}` : `derived: ${def.formula}`,
        });
        if (inputObs.length) datasetStatus = worstStatus(datasetStatus, status);
        for (let t = 0; t < T; t++) {
          const idx = a * strides[0] + f * strides[1] + t * strides[2] + v * strides[3];
          if (notApplicable) {
            quality[idx] = Q.not_applicable;
            continue;
          }
          const val = series[t];
          const worstQ = inputQ.reduce((w, q) => (q[t] !== Q.ok && q[t] !== Q.missing ? q[t] : w), Q.ok);
          if (Number.isFinite(val)) {
            data[idx] = val;
            mask[idx] = 1;
            quality[idx] = worstQ;
            checksum = (checksum + val * (idx + 1)) % 1e9;
          } else {
            quality[idx] = worstQ === Q.outlier ? Q.outlier : Q.missing;
          }
        }
      });
    });
  });

  const version = fnv1a(JSON.stringify({ config, checksum: checksum.toFixed(6), n: report.accepted }));
  return {
    version,
    createdAt: new Date().toISOString(),
    config,
    labels: { assets: config.assets, features: config.features, times, venues: config.venues },
    tensor: { shape, data, mask },
    quality,
    seriesMeta,
    qualityReport: report,
    dataStatus: datasetStatus,
  };
}

export function cellIndex(ds: TensorDataset, a: number, f: number, t: number, v: number): number {
  const [, F, T, V] = ds.tensor.shape;
  return ((a * F + f) * T + t) * V + v;
}

/** Full provenance record of one cell. */
export function getCell(ds: TensorDataset, a: number, f: number, t: number, v: number): CellRecord {
  const idx = cellIndex(ds, a, f, t, v);
  const asset = ds.labels.assets[a];
  const variable = ds.labels.features[f];
  const venue = ds.labels.venues[v];
  const meta = ds.seriesMeta.get(keyOf(asset, variable, venue));
  return {
    value: ds.tensor.mask[idx] ? ds.tensor.data[idx] : null,
    timestamp: ds.labels.times[t],
    asset,
    variable,
    venue,
    unit: meta?.unit ?? FEATURE_BY_ID.get(variable)?.unit ?? '',
    quality: QUALITY_CODES[ds.quality[idx]],
    method: meta?.method ?? 'n/d',
    status: meta?.status ?? 'REAL',
    sourceIds: meta?.sourceIds ?? [],
    datasetVersion: ds.version,
  };
}

/** Extract the time series X[a,f,:,v] as (number|null)[]. */
export function fiber(ds: TensorDataset, a: number, f: number, v: number): (number | null)[] {
  return ds.labels.times.map((_, t) => {
    const idx = cellIndex(ds, a, f, t, v);
    return ds.tensor.mask[idx] ? ds.tensor.data[idx] : null;
  });
}

export interface CoverageStats {
  readonly cells: number;
  readonly observed: number;
  readonly missing: number;
  readonly notApplicable: number;
  readonly outliers: number;
}

export function coverage(ds: TensorDataset): CoverageStats {
  let observed = 0;
  let notApplicable = 0;
  let outliers = 0;
  for (let i = 0; i < ds.quality.length; i++) {
    observed += ds.tensor.mask[i];
    if (ds.quality[i] === Q.not_applicable) notApplicable++;
    if (ds.quality[i] === Q.outlier) outliers++;
  }
  const cells = ds.quality.length;
  return { cells, observed, missing: cells - observed - notApplicable, notApplicable, outliers };
}
