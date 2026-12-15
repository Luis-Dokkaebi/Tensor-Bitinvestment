/**
 * Reproducible decomposition experiments: same dataset version + same
 * parameters + same seed ⇒ same result. Each run records parameters, error,
 * stability across seeds, held-out imputation error, cost and baselines.
 */
import { createRng, fnv1a } from '../random';
import { relativeError, type DenseTensor } from '../engine/dense';
import { cpAls, cpReconstruct, factorMatchScore, type CPConfig, type CPResult } from './cp';
import { tuckerHooi, tuckerReconstruct, type TuckerConfig, type TuckerResult } from './tucker';
import { meanBaseline, unfoldedPca, type BaselineResult } from './baseline';

export type ExperimentSpec =
  | { readonly method: 'cp'; readonly config: CPConfig; readonly stabilitySeeds: readonly number[] }
  | { readonly method: 'tucker'; readonly config: TuckerConfig };

export interface ExperimentRecord {
  readonly id: string;
  readonly createdAt: string;
  readonly datasetVersion: string;
  readonly dataStatus: string;
  readonly method: 'cp' | 'tucker';
  readonly params: Record<string, unknown>;
  readonly shape: readonly number[];
  readonly modeLabels: readonly string[];
  readonly metrics: {
    readonly relError: number;
    readonly holdoutError: number;
    readonly iterations: number;
    readonly converged: boolean;
    readonly elapsedMs: number;
    readonly paramCount: number;
    readonly compressionRatio: number;
    readonly stabilityFms: number | null;
  };
  readonly baselines: readonly BaselineResult[];
  readonly holdoutBaselineError: number;
  /** Hash of the numeric result; a re-run must reproduce it. */
  readonly resultHash: string;
  readonly conclusion: string;
}

export interface ExperimentOutput {
  readonly record: ExperimentRecord;
  readonly cp?: CPResult;
  readonly tucker?: TuckerResult;
}

export const HOLDOUT_FRACTION = 0.05;

/** Hide a random fraction of observed cells to measure out-of-sample reconstruction. */
export function holdoutSplit(x: DenseTensor, fraction: number, seed: number): { train: DenseTensor; heldOut: Uint8Array } {
  const rng = createRng(seed);
  const mask = x.mask.slice();
  const heldOut = new Uint8Array(x.mask.length);
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] && rng.next() < fraction) {
      mask[i] = 0;
      heldOut[i] = 1;
    }
  }
  return { train: { shape: x.shape, data: x.data, mask }, heldOut };
}

const heldOutError = (x: DenseTensor, heldOut: Uint8Array, approx: Float64Array): number =>
  relativeError({ shape: x.shape, data: x.data, mask: heldOut }, approx);

const hashArray = (xs: readonly number[]): string => fnv1a(xs.map((v) => v.toFixed(8)).join(','));

export interface ExperimentMeta {
  readonly datasetVersion: string;
  readonly dataStatus: string;
  readonly modeLabels: readonly string[];
  /** Sub-tensor selection and normalisation used; part of the experiment identity. */
  readonly selection?: Readonly<Record<string, unknown>>;
}

/** PCA rank whose parameter count k·(rows+cols) does not exceed the tensor model's. */
export function paramMatchedRank(shape: readonly number[], mode: number, paramCount: number): number {
  const rows = shape[mode];
  const cols = shape.reduce((p, d) => p * d, 1) / rows;
  return Math.max(1, Math.floor(paramCount / (rows + cols)));
}

export function runExperiment(x: DenseTensor, spec: ExperimentSpec, meta: ExperimentMeta): ExperimentOutput {
  const { train, heldOut } = holdoutSplit(x, HOLDOUT_FRACTION, 991);
  if (spec.method === 'cp') {
    const full = cpAls(x, spec.config);
    const ho = cpAls(train, spec.config);
    const hoErr = heldOutError(x, heldOut, cpReconstruct(x.shape, ho.lambdas, ho.factors));
    let stability: number | null = null;
    if (spec.stabilitySeeds.length > 0) {
      const runs = spec.stabilitySeeds.map((seed) => cpAls(x, { ...spec.config, seed, init: 'random' }));
      stability = runs.reduce((s, r) => s + factorMatchScore(full.factors, r.factors), 0) / runs.length;
    }
    const params = { ...spec.config, stabilitySeeds: spec.stabilitySeeds };
    const hash = hashArray([...full.lambdas, full.relError]);
    return { record: makeRecord('cp', params, x, train, heldOut, full, hoErr, stability, spec.config.rank, meta, hash), cp: full };
  }
  const full = tuckerHooi(x, spec.config);
  const ho = tuckerHooi(train, spec.config);
  const hoErr = heldOutError(x, heldOut, tuckerReconstruct(ho.core, ho.factors));
  const hash = hashArray([...Array.from(full.core.data.slice(0, 16)), full.relError]);
  return { record: makeRecord('tucker', { ...spec.config }, x, train, heldOut, full, hoErr, null, Math.max(...spec.config.ranks), meta, hash), tucker: full };
}

function makeRecord(
  method: 'cp' | 'tucker',
  params: Record<string, unknown>,
  x: DenseTensor,
  train: DenseTensor,
  heldOut: Uint8Array,
  res: CPResult | TuckerResult,
  holdoutError: number,
  stability: number | null,
  sameRank: number,
  meta: ExperimentMeta,
  resultHash: string,
): ExperimentRecord {
  const timeMode = x.shape.length - 2;
  const matchedK = paramMatchedRank(x.shape, timeMode, res.paramCount);
  const matched = unfoldedPca(x, timeMode, matchedK).result;
  const baselines: BaselineResult[] = [
    meanBaseline(x),
    { ...matched, name: `${matched.name} · presupuesto de parámetros equivalente` },
    unfoldedPca(x, timeMode, sameRank).result,
  ];
  const holdoutBaselineError = heldOutError(x, heldOut, unfoldedPca(train, timeMode, matchedK).approx);
  const beatsIn = res.relError < matched.relError;
  const beatsOut = holdoutError < holdoutBaselineError;
  const conclusion = [
    `Error relativo ${pct(res.relError)} con ${res.paramCount} parámetros vs PCA matricial ${pct(matched.relError)} con ${matched.paramCount} (presupuesto comparable).`,
    `Fuera de muestra (${HOLDOUT_FRACTION * 100}% de celdas retenidas): ${pct(holdoutError)} vs PCA ${pct(holdoutBaselineError)}.`,
    beatsOut && beatsIn
      ? 'Con presupuesto de parámetros comparable, la estructura tensorial reconstruye mejor dentro y fuera de muestra. Esto mide compresión/estructura, no capacidad predictiva de precios.'
      : beatsIn
        ? 'Mejor ajuste dentro de muestra pero no fuera: posible sobreajuste. Resultado inconcluso.'
        : 'No supera al baseline matricial con presupuesto comparable: la estructura tensorial no aporta valor medible aquí.',
    meta.dataStatus === 'DEMO' ? 'Datos SIMULACIÓN DEMO: el resultado valida la mecánica, no el mercado.' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    id: `exp-${method}-${fnv1a(JSON.stringify([params, meta.selection ?? null]) + meta.datasetVersion)}`,
    createdAt: new Date().toISOString(),
    datasetVersion: meta.datasetVersion,
    dataStatus: meta.dataStatus,
    method,
    params: meta.selection ? { ...params, selection: meta.selection } : params,
    shape: x.shape,
    modeLabels: meta.modeLabels,
    metrics: {
      relError: res.relError,
      holdoutError,
      iterations: res.iterations,
      converged: res.converged,
      elapsedMs: res.elapsedMs,
      paramCount: res.paramCount,
      compressionRatio: x.data.length / Math.max(1, res.paramCount),
      stabilityFms: stability,
    },
    baselines,
    holdoutBaselineError,
    resultHash,
    conclusion,
  };
}

const pct = (v: number): string => `${(v * 100).toFixed(1)}%`;
