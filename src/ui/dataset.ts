/**
 * Shared DEMO dataset configuration. Main thread and worker build the same
 * deterministic dataset, so both report the same version hash.
 */
import { createDemoAdapter } from '../core/data/adapters';
import { DEFAULT_DEMO_CONFIG, DEMO_ASSETS, DEMO_VENUES } from '../core/data/demo';
import { buildTensorDataset, type TensorBuildConfig, type TensorDataset } from '../core/engine/builder';
import { FEATURES } from '../core/features/definitions';

export const DEMO_START = DEFAULT_DEMO_CONFIG.startMs;
export const DEMO_END = DEMO_START + (DEFAULT_DEMO_CONFIG.days - 1) * 86_400_000;

export const DEMO_BUILD_CONFIG: TensorBuildConfig = {
  assets: DEMO_ASSETS.map((a) => a.id),
  features: FEATURES.map((f) => f.id),
  venues: DEMO_VENUES.map((v) => v.id),
  frequency: '1d',
  startMs: DEMO_START,
  endMs: DEMO_END,
  excludeOutliers: true,
};

export async function loadDemoDataset(): Promise<TensorDataset> {
  const res = await createDemoAdapter().fetch({ assets: DEMO_BUILD_CONFIG.assets, startMs: DEMO_START, endMs: DEMO_END });
  if (!res.ok) throw new Error(res.error);
  return buildTensorDataset(res.value, DEMO_ASSETS, DEMO_VENUES, DEMO_BUILD_CONFIG);
}

/** Selection of a sub-tensor for a decomposition experiment. */
export interface TensorSelection {
  readonly assets: readonly number[];
  readonly features: readonly number[];
  readonly venues: readonly number[];
  readonly t0: number;
  /** Exclusive. */
  readonly t1: number;
  /** Normalisation statistics use only t < trainEnd. */
  readonly trainEnd: number;
  readonly normalization: 'zscore-train' | 'expanding' | 'none';
}
