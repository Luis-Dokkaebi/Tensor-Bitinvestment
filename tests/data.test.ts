import { alignAndValidate, detectOutliers, floorToGrid } from '../src/core/data/quality';
import { parseObservationsCsv, createCoinbasePublicAdapter, PREPARED_ADAPTERS } from '../src/core/data/adapters';
import { logReturns, momentum, relativeVolume, rollingCorrelation, realizedVol } from '../src/core/features/compute';
import type { AssetDef, MarketObservation } from '../src/core/types';

const DAY = 86_400_000;
const ASSETS: AssetDef[] = [{ id: 'BTC', name: 'Bitcoin', aliases: ['XBT'] }];
const prov = (ingestedAt = '2024-01-01T00:00:00Z') => ({ sourceId: 's', venueId: 'V', status: 'REAL' as const, method: 'test', ingestedAt });
const obs = (t: number, value: number, asset = 'BTC', ingestedAt?: string): MarketObservation => ({ asset, variable: 'close', timestamp: t, value, unit: 'USD', provenance: prov(ingestedAt) });

describe('normalisation and quality', () => {
  test('maps aliases to the canonical asset and aligns to the UTC grid', () => {
    const { observations } = alignAndValidate([obs(DAY + 3_600_000, 10, 'XBT')], ASSETS, '1d', [0, DAY]);
    expect(observations[0].asset).toBe('BTC');
    expect(observations[0].bucket).toBe(DAY);
    expect(floorToGrid(DAY * 2 - 1, '1d')).toBe(DAY);
  });

  test('resolves duplicates by latest ingestion and reports them', () => {
    const { observations, report } = alignAndValidate(
      [obs(0, 10, 'BTC', '2024-01-01T00:00:00Z'), obs(0, 11, 'BTC', '2024-01-01T05:00:00Z')],
      ASSETS,
      '1d',
      [0],
    );
    expect(observations).toHaveLength(1);
    expect(observations[0].value).toBe(11);
    expect(observations[0].quality).toBe('duplicate_resolved');
    expect(report.counts.duplicate).toBe(1);
  });

  test('reports gaps inside the active range and never fills them', () => {
    const grid = [0, DAY, 2 * DAY, 3 * DAY];
    const { observations, report } = alignAndValidate([obs(0, 1), obs(DAY, 1.1), obs(3 * DAY, 1.2)], ASSETS, '1d', grid);
    expect(observations).toHaveLength(3);
    expect(report.counts.gap).toBe(1);
  });

  test('rejects unknown symbols', () => {
    const { report } = alignAndValidate([obs(0, 1, 'DOGE')], ASSETS, '1d', [0]);
    expect(report.counts.unknown_symbol).toBe(1);
    expect(report.accepted).toBe(0);
  });

  test('flags a one-period spike as outlier', () => {
    const values = Array.from({ length: 40 }, (_, i) => 100 * (1 + 0.01 * Math.sin(i)));
    values[20] *= 6;
    const aligned = values.map((v, i) => ({ ...obs(i * DAY, v), bucket: i * DAY, quality: 'ok' as const }));
    expect(detectOutliers(aligned).map((o) => o.bucket)).toEqual([20 * DAY]);
  });
});

describe('CSV adapter', () => {
  const header = 'timestamp,asset,venue,variable,value,unit,status';
  test('parses valid rows with timezone', () => {
    const r = parseObservationsCsv(`${header}\n2024-01-01T00:00:00Z,BTC,X,close,42000,USD,REAL`, 'file', 'now');
    expect(r.ok && r.value[0].value).toBe(42000);
  });
  test('rejects timestamps without timezone', () => {
    const r = parseObservationsCsv(`${header}\n2024-01-01T00:00:00,BTC,X,close,1,USD,REAL`, 'file', 'now');
    expect(r.ok).toBe(false);
  });
  test('rejects DEMO rows so files cannot pass simulated data as real', () => {
    const r = parseObservationsCsv(`${header}\n2024-01-01T00:00:00Z,BTC,X,close,1,USD,DEMO`, 'file', 'now');
    expect(r.ok).toBe(false);
  });
  test('rejects empty values instead of reading them as zero', () => {
    const r = parseObservationsCsv(`${header}\n2024-01-01T00:00:00Z,BTC,X,close,,USD,REAL`, 'file', 'now');
    expect(!r.ok && r.error).toMatch(/no numérico/);
  });
});

describe('remote adapters', () => {
  test('Coinbase adapter stays unverified until a successful fetch and tags volume as ESTIMATED', async () => {
    const fake = async () => ({ ok: true, status: 200, json: async () => [[1704067200, 1, 2, 1.5, 1.8, 10]] });
    const adapter = createCoinbasePublicAdapter(fake);
    expect(adapter.state()).toBe('unverified');
    const r = await adapter.fetch({ assets: ['BTC'], startMs: 0, endMs: 1 });
    expect(adapter.state()).toBe('ready');
    expect(r.ok && r.value.find((o) => o.variable === 'volume_usd')?.provenance.status).toBe('ESTIMATED');
    expect(r.ok && r.value.find((o) => o.variable === 'close')?.provenance.status).toBe('REAL');
  });

  test('Coinbase adapter surfaces HTTP errors instead of fabricating data', async () => {
    const adapter = createCoinbasePublicAdapter(async () => ({ ok: false, status: 451, json: async () => ({}) }));
    const r = await adapter.fetch({ assets: ['BTC'], startMs: 0, endMs: 1 });
    expect(!r.ok && r.error).toMatch(/451/);
    expect(adapter.state()).toBe('unverified');
  });

  test('prepared adapters report exactly what is missing', async () => {
    for (const a of PREPARED_ADAPTERS) {
      expect(a.state()).toBe('not_configured');
      const r = await a.fetch({ assets: ['BTC'], startMs: 0, endMs: 1 });
      expect(!r.ok && r.error).toMatch(/Falta/);
    }
  });
});

describe('features (trailing windows, no look-ahead)', () => {
  const close = Float64Array.from({ length: 80 }, (_, i) => 100 * Math.exp(0.01 * i + 0.02 * Math.sin(i)));

  test('log returns', () => {
    const r = logReturns(close);
    expect(Number.isNaN(r[0])).toBe(true);
    expect(r[5]).toBeCloseTo(Math.log(close[5] / close[4]), 12);
  });

  test('changing future prices does not change past features', () => {
    const future = close.slice();
    for (let i = 60; i < future.length; i++) future[i] *= 3;
    const fns = [(x: Float64Array) => realizedVol(x, 20), (x: Float64Array) => momentum(x, 20), (x: Float64Array) => relativeVolume(x, 20), (x: Float64Array) => rollingCorrelation(logReturns(x), logReturns(close), 20)];
    for (const fn of fns) {
      const a = fn(close);
      const b = fn(future);
      for (let t = 0; t < 60; t++) expect(Object.is(a[t], b[t]) || a[t] === b[t]).toBe(true);
    }
  });

  test('missing input propagates as missing, not zero', () => {
    const gappy = close.slice();
    gappy[30] = Number.NaN;
    const r = logReturns(gappy);
    expect(Number.isNaN(r[30])).toBe(true);
    expect(Number.isNaN(r[31])).toBe(true);
  });
});
