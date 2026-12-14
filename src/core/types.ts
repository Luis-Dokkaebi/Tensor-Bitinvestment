/**
 * Shared domain types for BitInvestment Tensor Intelligence.
 *
 * Every value that enters the system carries provenance. "DEMO" data is
 * synthetic and must never be presented as a real market observation.
 */

/** Origin class of a value. Never mixed silently. */
export type DataStatus = 'REAL' | 'ESTIMATED' | 'DEMO';

/** Quality state of a single cell after validation. */
export type QualityState = 'ok' | 'missing' | 'outlier' | 'duplicate_resolved' | 'stale';

export type Frequency = '1m' | '1h' | '1d';

export const FREQUENCY_MS: Record<Frequency, number> = {
  '1m': 60_000,
  '1h': 3_600_000,
  '1d': 86_400_000,
};

/** Periods per year for 24/7 crypto markets, by frequency. */
export const PERIODS_PER_YEAR: Record<Frequency, number> = {
  '1m': 365 * 24 * 60,
  '1h': 365 * 24,
  '1d': 365,
};

export interface Provenance {
  /** Data source id (adapter id). */
  readonly sourceId: string;
  /** Venue / exchange / market id. */
  readonly venueId: string;
  readonly status: DataStatus;
  /** How the value was obtained or computed. */
  readonly method: string;
  /** ISO timestamp when the value was ingested into the system. */
  readonly ingestedAt: string;
}

/** A raw observation as emitted by an adapter, before tensor construction. */
export interface MarketObservation {
  readonly asset: string;
  readonly variable: string;
  /** Epoch ms, UTC. */
  readonly timestamp: number;
  readonly value: number;
  readonly unit: string;
  readonly provenance: Provenance;
}

export interface AssetDef {
  readonly id: string;
  readonly name: string;
  /** Symbol aliases seen across venues (e.g. XBT -> BTC). */
  readonly aliases: readonly string[];
}

export interface VenueDef {
  readonly id: string;
  readonly name: string;
  readonly kind: 'spot' | 'derivatives' | 'onchain' | 'file';
  readonly status: DataStatus;
}

/** Result envelope used by adapters and services. */
export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });
export const err = <T = never>(error: string): Result<T> => ({ ok: false, error });
