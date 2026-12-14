/**
 * DEMO market simulator. Produces SYNTHETIC observations only.
 *
 * - All prices start at an index level of 100 ("DEMO index units") so they
 *   cannot be confused with real quotes.
 * - A hidden Markov regime process drives drift, volatility and liquidity, so
 *   regime detection can be scored against a known ground truth that only
 *   exists inside this simulation.
 * - Data defects are injected on purpose (gaps, a duplicate, an outlier, a
 *   late listing, a symbol alias) to exercise the quality pipeline.
 */
import { createRng, type Rng } from '../random';
import type { AssetDef, MarketObservation, VenueDef } from '../types';

export const DEMO_SOURCE_ID = 'demo-simulator-v1';

export type RegimeId = 'bull' | 'bear' | 'sideways' | 'high_vol' | 'liquidity_stress';
export const REGIMES: readonly RegimeId[] = ['bull', 'bear', 'sideways', 'high_vol', 'liquidity_stress'];

interface RegimeParams {
  readonly mu: number;
  readonly sigma: number;
  readonly spreadMult: number;
  readonly depthMult: number;
  readonly fundingBias: number;
}

const REGIME_PARAMS: Record<RegimeId, RegimeParams> = {
  bull: { mu: 0.0025, sigma: 0.022, spreadMult: 1.0, depthMult: 1.15, fundingBias: 0.012 },
  bear: { mu: -0.0025, sigma: 0.028, spreadMult: 1.3, depthMult: 0.85, fundingBias: -0.006 },
  sideways: { mu: 0.0, sigma: 0.014, spreadMult: 0.9, depthMult: 1.05, fundingBias: 0.003 },
  high_vol: { mu: 0.0, sigma: 0.055, spreadMult: 1.8, depthMult: 0.7, fundingBias: 0.0 },
  liquidity_stress: { mu: -0.004, sigma: 0.045, spreadMult: 4.0, depthMult: 0.3, fundingBias: -0.015 },
};

/** Daily transition matrix rows (from) → probabilities (to), order = REGIMES. */
const TRANSITIONS: Record<RegimeId, readonly number[]> = {
  bull: [0.965, 0.01, 0.015, 0.008, 0.002],
  bear: [0.01, 0.955, 0.015, 0.012, 0.008],
  sideways: [0.015, 0.012, 0.96, 0.01, 0.003],
  high_vol: [0.02, 0.025, 0.02, 0.925, 0.01],
  liquidity_stress: [0.01, 0.05, 0.03, 0.03, 0.88],
};

export const DEMO_ASSETS: readonly AssetDef[] = [
  { id: 'BTC', name: 'Bitcoin', aliases: ['XBT', 'BTC-USD'] },
  { id: 'ETH', name: 'Ether', aliases: ['ETH-USD'] },
  { id: 'SOL', name: 'Solana', aliases: ['SOL-USD'] },
  { id: 'ADA', name: 'Cardano', aliases: ['ADA-USD'] },
  { id: 'XRP', name: 'XRP', aliases: ['XRP-USD'] },
];

export const DEMO_VENUES: readonly VenueDef[] = [
  { id: 'DEMO-SPOT-A', name: 'DEMO Spot A (simulado)', kind: 'spot', status: 'DEMO' },
  { id: 'DEMO-SPOT-B', name: 'DEMO Spot B (simulado)', kind: 'spot', status: 'DEMO' },
  { id: 'DEMO-PERP-C', name: 'DEMO Perp C (simulado)', kind: 'derivatives', status: 'DEMO' },
];

interface AssetParams {
  readonly beta: number;
  readonly idio: number;
  readonly baseVolumeUsd: number;
  readonly baseSpreadBps: number;
  readonly baseDepthUsd: number;
  /** Day index of listing (missing before). */
  readonly listedFrom: number;
}

const ASSET_PARAMS: Record<string, AssetParams> = {
  BTC: { beta: 1.0, idio: 0.006, baseVolumeUsd: 2.0e9, baseSpreadBps: 1.2, baseDepthUsd: 2.5e7, listedFrom: 0 },
  ETH: { beta: 1.15, idio: 0.012, baseVolumeUsd: 1.1e9, baseSpreadBps: 1.8, baseDepthUsd: 1.4e7, listedFrom: 0 },
  SOL: { beta: 1.45, idio: 0.022, baseVolumeUsd: 4.0e8, baseSpreadBps: 3.5, baseDepthUsd: 4.0e6, listedFrom: 90 },
  ADA: { beta: 1.25, idio: 0.02, baseVolumeUsd: 1.5e8, baseSpreadBps: 5.0, baseDepthUsd: 1.8e6, listedFrom: 0 },
  XRP: { beta: 1.1, idio: 0.024, baseVolumeUsd: 2.5e8, baseSpreadBps: 4.0, baseDepthUsd: 2.2e6, listedFrom: 0 },
};

const VENUE_SCALE: Record<string, { volume: number; spread: number; depth: number }> = {
  'DEMO-SPOT-A': { volume: 1.0, spread: 1.0, depth: 1.0 },
  'DEMO-SPOT-B': { volume: 0.55, spread: 1.4, depth: 0.6 },
  'DEMO-PERP-C': { volume: 2.2, spread: 0.8, depth: 1.3 },
};

export interface DemoConfig {
  readonly seed: number;
  readonly days: number;
  /** UTC epoch ms of day 0. */
  readonly startMs: number;
  readonly assets?: readonly string[];
  /** Probability that any single observation is dropped (gap injection). */
  readonly gapRate?: number;
}

export interface DemoOutput {
  readonly observations: readonly MarketObservation[];
  /** Ground truth regime per day. Exists ONLY because this is a simulation. */
  readonly trueRegimes: readonly RegimeId[];
  readonly timestamps: readonly number[];
}

export const DEFAULT_DEMO_CONFIG: DemoConfig = {
  seed: 20240101,
  days: 730,
  startMs: Date.UTC(2024, 0, 1),
  gapRate: 0.004,
};

function sampleRegimePath(rng: Rng, days: number): RegimeId[] {
  const path: RegimeId[] = [];
  let current: RegimeId = 'sideways';
  for (let d = 0; d < days; d++) {
    path.push(current);
    const row = TRANSITIONS[current];
    const u = rng.next();
    let acc = 0;
    for (let k = 0; k < REGIMES.length; k++) {
      acc += row[k];
      if (u < acc) {
        current = REGIMES[k];
        break;
      }
    }
  }
  return path;
}

export function generateDemoMarket(config: DemoConfig = DEFAULT_DEMO_CONFIG): DemoOutput {
  const rng = createRng(config.seed);
  const assets = config.assets ?? DEMO_ASSETS.map((a) => a.id);
  const gapRate = config.gapRate ?? 0.004;
  const regimes = sampleRegimePath(rng, config.days);
  const timestamps = Array.from({ length: config.days }, (_, d) => config.startMs + d * 86_400_000);
  const ingestedAt = new Date(config.startMs).toISOString();
  const observations: MarketObservation[] = [];

  const price: Record<string, number> = Object.fromEntries(assets.map((a) => [a, 100]));
  const oi: Record<string, number> = Object.fromEntries(assets.map((a) => [a, ASSET_PARAMS[a].baseVolumeUsd * 0.6]));

  const push = (asset: string, venueId: string, variable: string, t: number, value: number, unit: string, symbol?: string): void => {
    if (rng.next() < gapRate) return; // injected gap: the cell stays missing, never zero
    observations.push({
      asset: symbol ?? asset,
      variable,
      timestamp: t,
      value,
      unit,
      provenance: { sourceId: DEMO_SOURCE_ID, venueId, status: 'DEMO', method: 'simulated: regime-switching GBM', ingestedAt },
    });
  };

  for (let d = 0; d < config.days; d++) {
    const p = REGIME_PARAMS[regimes[d]];
    const market = p.mu + p.sigma * rng.normal();
    const t = timestamps[d];
    for (const asset of assets) {
      const ap = ASSET_PARAMS[asset];
      const r = ap.beta * market + ap.idio * rng.normal();
      price[asset] = price[asset] * Math.exp(r);
      if (d < ap.listedFrom) continue;
      const activity = 1 + 8 * Math.abs(market) + 0.25 * rng.normal();
      oi[asset] = Math.max(1e6, oi[asset] * (1 + 0.5 * r + 0.02 * rng.normal()));
      for (const venue of DEMO_VENUES) {
        const vs = VENUE_SCALE[venue.id];
        const basis = 1 + 0.0008 * rng.normal();
        const symbol = asset === 'BTC' && venue.id === 'DEMO-SPOT-B' ? 'XBT' : undefined; // alias to normalise
        push(asset, venue.id, 'close', t, price[asset] * basis, 'USD (índice DEMO)', symbol);
        push(asset, venue.id, 'volume_usd', t, Math.max(1e5, ap.baseVolumeUsd * vs.volume * activity), 'USD', symbol);
        const spread = ap.baseSpreadBps * vs.spread * p.spreadMult * Math.exp(0.2 * rng.normal());
        push(asset, venue.id, 'spread_bps', t, spread, 'bps', symbol);
        const depth = ap.baseDepthUsd * vs.depth * p.depthMult * Math.exp(0.15 * rng.normal());
        const imbalance = Math.tanh(4 * market + 0.3 * rng.normal()) * 0.3;
        push(asset, venue.id, 'depth_bid_usd', t, (depth / 2) * (1 + imbalance), 'USD', symbol);
        push(asset, venue.id, 'depth_ask_usd', t, (depth / 2) * (1 - imbalance), 'USD', symbol);
        if (venue.kind === 'derivatives') {
          push(asset, venue.id, 'funding_rate', t, p.fundingBias + 0.6 * r + 0.004 * rng.normal(), '% / 8h');
          push(asset, venue.id, 'open_interest', t, oi[asset], 'USD');
        }
      }
    }
  }

  return { observations: injectDefects(observations, timestamps), trueRegimes: regimes, timestamps };
}

/** Deterministic defects so the quality pipeline always has something to catch. */
function injectDefects(obs: MarketObservation[], timestamps: readonly number[]): MarketObservation[] {
  const out = [...obs];
  const target = out.find(
    (o) => o.asset === 'ETH' && o.variable === 'close' && o.provenance.venueId === 'DEMO-SPOT-A' && o.timestamp === timestamps[200],
  );
  if (target) {
    // Duplicate with a slightly different value and a later ingestion time.
    out.push({
      ...target,
      value: target.value * 1.0004,
      provenance: { ...target.provenance, ingestedAt: new Date(target.timestamp + 3_600_000).toISOString() },
    });
  }
  const spikeIdx = out.findIndex(
    (o) => o.asset === 'ADA' && o.variable === 'close' && o.provenance.venueId === 'DEMO-SPOT-B' && o.timestamp === timestamps[400],
  );
  if (spikeIdx >= 0) {
    const s = out[spikeIdx];
    out[spikeIdx] = { ...s, value: s.value * 6 }; // fat-finger style outlier
  }
  return out;
}
