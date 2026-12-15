/**
 * Normalisation and validation of raw observations.
 *
 * - Symbols are mapped to canonical asset ids through declared aliases.
 * - Timestamps are aligned to an explicit UTC grid (floor to bucket start).
 *   Mixing frequencies without this explicit step is not allowed.
 * - Duplicates (same asset/variable/venue/bucket) keep the latest ingestion
 *   and are reported, never averaged silently.
 * - Missing values stay missing. Outliers are flagged with a robust z-score
 *   (median / MAD) on log-differences and reported, not deleted.
 */
import type { AssetDef, Frequency, MarketObservation, QualityState } from '../types';
import { FREQUENCY_MS } from '../types';

export interface AlignedObservation extends MarketObservation {
  readonly bucket: number;
  readonly quality: QualityState;
}

export interface QualityIssue {
  readonly kind: 'unknown_symbol' | 'duplicate' | 'outlier' | 'gap' | 'non_finite' | 'stale';
  readonly asset: string;
  readonly variable: string;
  readonly venue: string;
  readonly timestamp?: number;
  readonly detail: string;
}

export interface QualityReport {
  readonly received: number;
  readonly accepted: number;
  readonly issues: readonly QualityIssue[];
  readonly counts: Readonly<Record<QualityIssue['kind'], number>>;
}

export const OUTLIER_Z = 8;
const STALE_RUN = 5;

export const keyOf = (asset: string, variable: string, venue: string): string => `${asset}|${variable}|${venue}`;

export function buildAliasMap(assets: readonly AssetDef[]): ReadonlyMap<string, string> {
  const m = new Map<string, string>();
  for (const a of assets) {
    m.set(a.id.toUpperCase(), a.id);
    for (const al of a.aliases) m.set(al.toUpperCase(), a.id);
  }
  return m;
}

export const floorToGrid = (ts: number, frequency: Frequency): number => Math.floor(ts / FREQUENCY_MS[frequency]) * FREQUENCY_MS[frequency];

export function alignAndValidate(
  raw: readonly MarketObservation[],
  assets: readonly AssetDef[],
  frequency: Frequency,
  grid: readonly number[],
): { observations: readonly AlignedObservation[]; report: QualityReport } {
  const alias = buildAliasMap(assets);
  const issues: QualityIssue[] = [];
  const byKey = new Map<string, AlignedObservation>();

  for (const o of raw) {
    const canonical = alias.get(o.asset.toUpperCase());
    if (!canonical) {
      issues.push({ kind: 'unknown_symbol', asset: o.asset, variable: o.variable, venue: o.provenance.venueId, detail: `Símbolo "${o.asset}" sin alias declarado.` });
      continue;
    }
    if (!Number.isFinite(o.value)) {
      issues.push({ kind: 'non_finite', asset: canonical, variable: o.variable, venue: o.provenance.venueId, timestamp: o.timestamp, detail: 'Valor no finito descartado.' });
      continue;
    }
    const bucket = floorToGrid(o.timestamp, frequency);
    const k = `${keyOf(canonical, o.variable, o.provenance.venueId)}|${bucket}`;
    const prev = byKey.get(k);
    const candidate: AlignedObservation = { ...o, asset: canonical, bucket, quality: 'ok' };
    if (prev) {
      const keepNew = candidate.provenance.ingestedAt >= prev.provenance.ingestedAt;
      const kept = keepNew ? candidate : prev;
      byKey.set(k, { ...kept, quality: 'duplicate_resolved' });
      issues.push({ kind: 'duplicate', asset: canonical, variable: o.variable, venue: o.provenance.venueId, timestamp: bucket, detail: `Duplicado: valores ${prev.value.toPrecision(6)} vs ${o.value.toPrecision(6)}; se conserva la ingesta más reciente.` });
    } else {
      byKey.set(k, candidate);
    }
  }

  const series = groupSeries([...byKey.values()]);
  const flagged = new Map<string, QualityState>();
  for (const [sk, obs] of series) {
    const [asset, variable, venue] = sk.split('|');
    detectGaps(obs, grid, asset, variable, venue, issues);
    for (const o of detectOutliers(obs)) {
      flagged.set(`${sk}|${o.bucket}`, 'outlier');
      issues.push({ kind: 'outlier', asset, variable, venue, timestamp: o.bucket, detail: `Valor atípico (|z robusto| > ${OUTLIER_Z}): ${o.value.toPrecision(6)}.` });
    }
    for (const o of detectStale(obs)) {
      flagged.set(`${sk}|${o.bucket}`, 'stale');
      issues.push({ kind: 'stale', asset, variable, venue, timestamp: o.bucket, detail: `Valor repetido ≥ ${STALE_RUN} periodos.` });
    }
  }

  const observations = [...byKey.values()].map((o) => {
    const f = flagged.get(`${keyOf(o.asset, o.variable, o.provenance.venueId)}|${o.bucket}`);
    return f ? { ...o, quality: f } : o;
  });

  const counts = { unknown_symbol: 0, duplicate: 0, outlier: 0, gap: 0, non_finite: 0, stale: 0 };
  for (const i of issues) counts[i.kind]++;
  return { observations, report: { received: raw.length, accepted: observations.length, issues, counts } };
}

function groupSeries(obs: readonly AlignedObservation[]): Map<string, AlignedObservation[]> {
  const m = new Map<string, AlignedObservation[]>();
  for (const o of obs) {
    const k = keyOf(o.asset, o.variable, o.provenance.venueId);
    const arr = m.get(k) ?? [];
    arr.push(o);
    m.set(k, arr);
  }
  for (const arr of m.values()) arr.sort((a, b) => a.bucket - b.bucket);
  return m;
}

function detectGaps(obs: readonly AlignedObservation[], grid: readonly number[], asset: string, variable: string, venue: string, issues: QualityIssue[]): void {
  if (obs.length === 0) return;
  const present = new Set(obs.map((o) => o.bucket));
  const first = obs[0].bucket;
  const last = obs[obs.length - 1].bucket;
  let missing = 0;
  let firstMissing: number | undefined;
  for (const g of grid) {
    if (g < first || g > last) continue; // before listing / after delisting is not a gap
    if (!present.has(g)) {
      missing++;
      firstMissing ??= g;
    }
  }
  if (missing > 0) {
    issues.push({ kind: 'gap', asset, variable, venue, timestamp: firstMissing, detail: `${missing} periodo(s) ausente(s) dentro del rango activo; se mantienen como ausentes (no cero).` });
  }
}

/** Robust z-score on log-differences for positive series, plain differences otherwise. */
export function detectOutliers(obs: readonly AlignedObservation[]): AlignedObservation[] {
  if (obs.length < 10) return [];
  const positive = obs.every((o) => o.value > 0);
  const diffs = obs.slice(1).map((o, i) => (positive ? Math.log(o.value / obs[i].value) : o.value - obs[i].value));
  const med = median(diffs);
  const mad = median(diffs.map((d) => Math.abs(d - med))) * 1.4826;
  if (mad === 0) return [];
  const out: AlignedObservation[] = [];
  for (let i = 0; i < diffs.length - 1; i++) {
    // A spike shows as a large jump in and a large jump back out.
    const zIn = (diffs[i] - med) / mad;
    const zOut = (diffs[i + 1] - med) / mad;
    if (Math.abs(zIn) > OUTLIER_Z && Math.abs(zOut) > OUTLIER_Z && Math.sign(zIn) !== Math.sign(zOut)) out.push(obs[i + 1]);
  }
  return out;
}

function detectStale(obs: readonly AlignedObservation[]): AlignedObservation[] {
  const out: AlignedObservation[] = [];
  let run = 1;
  for (let i = 1; i < obs.length; i++) {
    run = obs[i].value === obs[i - 1].value ? run + 1 : 1;
    if (run >= STALE_RUN) out.push(obs[i]);
  }
  return out;
}

export function median(xs: readonly number[]): number {
  if (xs.length === 0) return Number.NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
