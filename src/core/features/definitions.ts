/**
 * Feature registry. Every feature documents formula, window, frequency and
 * source. All windows are TRAILING: the value at t uses data up to and
 * including t only, so no future information leaks into features.
 */

export type FeatureId =
  | 'close'
  | 'simple_return'
  | 'log_return'
  | 'realized_vol_20'
  | 'volume_usd'
  | 'relative_volume_20'
  | 'momentum_20'
  | 'spread_bps'
  | 'depth_usd'
  | 'book_imbalance'
  | 'funding_rate'
  | 'open_interest'
  | 'corr_btc_60';

export interface FeatureDefinition {
  readonly id: FeatureId;
  readonly label: string;
  readonly unit: string;
  readonly formula: string;
  /** Trailing window length in periods (1 = point value). */
  readonly window: number;
  readonly inputs: readonly string[];
  /** Transform applied before z-scoring (heavy-tailed positive variables use log). */
  readonly transform: 'log' | 'none';
  readonly availability: 'all' | 'derivatives';
  readonly method: 'raw' | 'derived';
}

export const FEATURES: readonly FeatureDefinition[] = [
  { id: 'close', label: 'Precio de cierre', unit: 'USD', formula: 'P_t (último precio del periodo)', window: 1, inputs: ['close'], transform: 'log', availability: 'all', method: 'raw' },
  { id: 'simple_return', label: 'Retorno simple', unit: 'fracción', formula: 'r_t = P_t / P_{t-1} − 1', window: 2, inputs: ['close'], transform: 'none', availability: 'all', method: 'derived' },
  { id: 'log_return', label: 'Retorno logarítmico', unit: 'log', formula: 'ℓ_t = ln(P_t / P_{t-1})', window: 2, inputs: ['close'], transform: 'none', availability: 'all', method: 'derived' },
  { id: 'realized_vol_20', label: 'Volatilidad realizada 20p (anualizada)', unit: 'fracción anual', formula: 'σ_t = √365 · std(ℓ_{t-19..t})', window: 20, inputs: ['close'], transform: 'log', availability: 'all', method: 'derived' },
  { id: 'volume_usd', label: 'Volumen', unit: 'USD', formula: 'V_t (nocional del periodo)', window: 1, inputs: ['volume_usd'], transform: 'log', availability: 'all', method: 'raw' },
  { id: 'relative_volume_20', label: 'Volumen relativo 20p', unit: 'ratio', formula: 'V_t / mean(V_{t-20..t-1})', window: 21, inputs: ['volume_usd'], transform: 'log', availability: 'all', method: 'derived' },
  { id: 'momentum_20', label: 'Momentum 20p', unit: 'fracción', formula: 'P_t / P_{t-20} − 1', window: 21, inputs: ['close'], transform: 'none', availability: 'all', method: 'derived' },
  { id: 'spread_bps', label: 'Spread bid-ask', unit: 'bps', formula: '(ask − bid) / mid · 10⁴', window: 1, inputs: ['spread_bps'], transform: 'log', availability: 'all', method: 'raw' },
  { id: 'depth_usd', label: 'Profundidad ±1%', unit: 'USD', formula: 'D_bid + D_ask', window: 1, inputs: ['depth_bid_usd', 'depth_ask_usd'], transform: 'log', availability: 'all', method: 'derived' },
  { id: 'book_imbalance', label: 'Desequilibrio del libro', unit: 'ratio [−1,1]', formula: '(D_bid − D_ask) / (D_bid + D_ask)', window: 1, inputs: ['depth_bid_usd', 'depth_ask_usd'], transform: 'none', availability: 'all', method: 'derived' },
  { id: 'funding_rate', label: 'Funding rate', unit: '% / 8h', formula: 'tasa de financiamiento publicada', window: 1, inputs: ['funding_rate'], transform: 'none', availability: 'derivatives', method: 'raw' },
  { id: 'open_interest', label: 'Open interest', unit: 'USD', formula: 'OI_t', window: 1, inputs: ['open_interest'], transform: 'log', availability: 'derivatives', method: 'raw' },
  { id: 'corr_btc_60', label: 'Correlación móvil con BTC 60p', unit: 'ρ', formula: 'corr(ℓ^a_{t-59..t}, ℓ^BTC_{t-59..t}) mismo venue', window: 61, inputs: ['close', 'close(BTC)'], transform: 'none', availability: 'all', method: 'derived' },
];

export const FEATURE_BY_ID: ReadonlyMap<FeatureId, FeatureDefinition> = new Map(FEATURES.map((f) => [f.id, f]));

/** Metrics the spec lists that we deliberately do NOT fabricate when no source exists. */
export const UNAVAILABLE_FEATURES: readonly { id: string; reason: string }[] = [
  { id: 'onchain_*', reason: 'Sin fuente on-chain verificada conectada. Adaptador preparado (onchain-metrics).' },
];
