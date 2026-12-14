/**
 * Market Microstructure & Execution Lab. ESTIMATES ONLY: this module never
 * sends orders. With daily spread/depth data (no L2 feed connected) the order
 * book is RECONSTRUCTED from spread and ±1% depth and labelled as such.
 */
import { cellIndex, type TensorDataset } from '../engine/builder';

export interface BookLevel {
  readonly price: number;
  readonly sizeUsd: number;
}

export interface OrderBook {
  readonly mid: number;
  readonly bids: readonly BookLevel[];
  readonly asks: readonly BookLevel[];
  readonly reconstructed: boolean;
  readonly source: string;
}

export interface FillEstimate {
  readonly side: 'buy' | 'sell';
  readonly requestedUsd: number;
  readonly filledUsd: number;
  readonly avgPrice: number;
  readonly slippageBps: number;
  readonly levelsConsumed: number;
  readonly fullyFilled: boolean;
}

export interface VenueQuote {
  readonly venue: string;
  readonly spreadBps: number;
  readonly depthUsd: number;
  readonly feeBps: number;
  readonly bookSlippageBps: number;
  readonly sqrtImpactBps: number;
  readonly totalCostBps: number;
  readonly fullyFilled: boolean;
}

const LEVELS = 25;
/** Fee assumptions per venue (bps, taker). Assumptions, not quotes. */
export const DEFAULT_FEES_BPS: Readonly<Record<string, number>> = { 'DEMO-SPOT-A': 10, 'DEMO-SPOT-B': 8, 'DEMO-PERP-C': 5 };

/**
 * Reconstruct a book: first level at mid ± spread/2; levels spaced linearly to
 * ±1%; liquidity grows linearly with distance so cumulative size within 1% of
 * mid equals the observed depth on each side.
 */
export function reconstructBook(mid: number, spreadBps: number, depthBidUsd: number, depthAskUsd: number, source: string): OrderBook {
  if (!(mid > 0) || !(spreadBps > 0) || !(depthBidUsd > 0) || !(depthAskUsd > 0)) {
    throw new Error('No hay datos suficientes (precio, spread y profundidad) para reconstruir el libro.');
  }
  const half = spreadBps / 2 / 1e4;
  const weights = Array.from({ length: LEVELS }, (_, i) => i + 1);
  const wSum = weights.reduce((s, w) => s + w, 0);
  const side = (sign: 1 | -1, depth: number): BookLevel[] =>
    weights.map((w, i) => {
      const dist = half + (Math.max(0, 0.01 - half) * i) / (LEVELS - 1);
      return { price: mid * (1 + sign * dist), sizeUsd: (depth * w) / wSum };
    });
  return { mid, bids: side(-1, depthBidUsd), asks: side(1, depthAskUsd), reconstructed: true, source };
}

/** Walk the book for a market order of `sizeUsd`. Unfilled remainder is reported, never assumed filled. */
export function walkBook(book: OrderBook, side: 'buy' | 'sell', sizeUsd: number): FillEstimate {
  if (!(sizeUsd > 0)) throw new Error('El tamaño de la orden debe ser > 0.');
  const levels = side === 'buy' ? book.asks : book.bids;
  let remaining = sizeUsd;
  let qty = 0;
  let consumed = 0;
  for (const l of levels) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, l.sizeUsd);
    qty += take / l.price;
    remaining -= take;
    consumed++;
  }
  const filled = sizeUsd - Math.max(0, remaining);
  const avg = qty > 0 ? filled / qty : Number.NaN;
  const slip = Number.isFinite(avg) ? ((side === 'buy' ? avg - book.mid : book.mid - avg) / book.mid) * 1e4 : Number.NaN;
  return { side, requestedUsd: sizeUsd, filledUsd: filled, avgPrice: avg, slippageBps: slip, levelsConsumed: consumed, fullyFilled: remaining <= 1e-9 };
}

/** Square-root impact model: k · σ_daily · √(Q / ADV), in bps. */
export function sqrtImpactBps(sizeUsd: number, advUsd: number, sigmaDaily: number, k = 0.7): number {
  if (!(advUsd > 0) || !Number.isFinite(sigmaDaily)) return Number.NaN;
  return k * sigmaDaily * Math.sqrt(sizeUsd / advUsd) * 1e4;
}

const raw = (ds: TensorDataset, a: number, feature: string, t: number, v: number): number => {
  const f = (ds.labels.features as readonly string[]).indexOf(feature);
  if (f < 0) return Number.NaN;
  const i = cellIndex(ds, a, f, t, v);
  return ds.tensor.mask[i] ? ds.tensor.data[i] : Number.NaN;
};

/** Latest index ≤ t (looking back up to 10 periods) where all book inputs exist on that venue. */
function lastComplete(ds: TensorDataset, a: number, v: number, t: number): number {
  for (let k = t; k >= Math.max(0, t - 10); k--) {
    const inputs = ['close', 'spread_bps', 'depth_usd', 'book_imbalance'].map((f) => raw(ds, a, f, k, v));
    if (inputs.every(Number.isFinite)) return k;
  }
  return -1;
}

export function bookFromDataset(ds: TensorDataset, a: number, v: number, t: number): OrderBook {
  const k = lastComplete(ds, a, v, t);
  if (k < 0) throw new Error(`Sin precio/spread/profundidad recientes para ${ds.labels.assets[a]} en ${ds.labels.venues[v]}.`);
  const depth = raw(ds, a, 'depth_usd', k, v);
  const imb = raw(ds, a, 'book_imbalance', k, v);
  const source = `${ds.labels.venues[v]} @ ${new Date(ds.labels.times[k]).toISOString().slice(0, 10)} (${ds.dataStatus})`;
  return reconstructBook(raw(ds, a, 'close', k, v), raw(ds, a, 'spread_bps', k, v), (depth * (1 + imb)) / 2, (depth * (1 - imb)) / 2, source);
}

function averageDailyVolume(ds: TensorDataset, a: number, v: number, k: number): number {
  const advs: number[] = [];
  for (let j = Math.max(0, k - 19); j <= k; j++) {
    const x = raw(ds, a, 'volume_usd', j, v);
    if (Number.isFinite(x)) advs.push(x);
  }
  return advs.length ? advs.reduce((s, x) => s + x, 0) / advs.length : Number.NaN;
}

export function compareVenues(
  ds: TensorDataset,
  a: number,
  t: number,
  side: 'buy' | 'sell',
  sizeUsd: number,
  fees: Readonly<Record<string, number>> = DEFAULT_FEES_BPS,
): VenueQuote[] {
  return ds.labels.venues.flatMap((venue, v) => {
    const k = lastComplete(ds, a, v, t);
    if (k < 0) return [];
    const fill = walkBook(bookFromDataset(ds, a, v, t), side, sizeUsd);
    const sigmaDaily = raw(ds, a, 'realized_vol_20', k, v) / Math.sqrt(365);
    const fee = fees[venue] ?? 10;
    return [
      {
        venue,
        spreadBps: raw(ds, a, 'spread_bps', k, v),
        depthUsd: raw(ds, a, 'depth_usd', k, v),
        feeBps: fee,
        bookSlippageBps: fill.slippageBps,
        sqrtImpactBps: sqrtImpactBps(sizeUsd, averageDailyVolume(ds, a, v, k), sigmaDaily),
        totalCostBps: fee + fill.slippageBps,
        fullyFilled: fill.fullyFilled,
      },
    ];
  });
}
