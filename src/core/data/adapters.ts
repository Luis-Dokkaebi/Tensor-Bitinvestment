/**
 * Data ingestion adapters.
 *
 * Contract: an adapter never fabricates data. If it is not configured, or the
 * remote call fails, it returns an error that states exactly what is missing.
 * Only the DEMO adapter produces synthetic values, and they are tagged DEMO.
 */
import { DEFAULT_DEMO_CONFIG, DEMO_SOURCE_ID, DEMO_VENUES, generateDemoMarket, type DemoConfig } from './demo';
import { err, ok, type DataStatus, type MarketObservation, type Result, type VenueDef } from '../types';

export type AdapterState = 'ready' | 'not_configured' | 'unverified';

export interface FetchRequest {
  readonly assets: readonly string[];
  readonly startMs: number;
  readonly endMs: number;
}

export interface DataAdapter {
  readonly id: string;
  readonly name: string;
  readonly status: DataStatus;
  readonly venues: readonly VenueDef[];
  /** What the adapter needs before it can produce data. */
  readonly requirements: readonly string[];
  state(): AdapterState;
  fetch(req: FetchRequest): Promise<Result<readonly MarketObservation[]>>;
}

export function createDemoAdapter(config: DemoConfig = DEFAULT_DEMO_CONFIG): DataAdapter {
  return {
    id: DEMO_SOURCE_ID,
    name: 'Simulador DEMO (datos sintéticos)',
    status: 'DEMO',
    venues: DEMO_VENUES,
    requirements: [],
    state: () => 'ready',
    fetch: async (req) => {
      const out = generateDemoMarket({ ...config, assets: req.assets.length ? req.assets : undefined });
      return ok(out.observations.filter((o) => o.timestamp >= req.startMs && o.timestamp <= req.endMs));
    },
  };
}

/* ------------------------------------------------------------------ CSV */

const CSV_HEADER = ['timestamp', 'asset', 'venue', 'variable', 'value', 'unit', 'status'] as const;

/**
 * Parse a historical CSV file. Expected header (exact order):
 * timestamp,asset,venue,variable,value,unit,status
 * timestamp: ISO-8601 with timezone or epoch ms. status: REAL | ESTIMATED.
 * DEMO rows are rejected here so a file cannot pass simulated data as real.
 */
export function parseObservationsCsv(text: string, sourceId: string, ingestedAt: string): Result<readonly MarketObservation[]> {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return err('CSV vacío.');
  const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
  if (header.join(',') !== CSV_HEADER.join(',')) {
    return err(`Encabezado inválido. Esperado: ${CSV_HEADER.join(',')}. Recibido: ${header.join(',')}`);
  }
  const out: MarketObservation[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    if (cols.length !== CSV_HEADER.length) return err(`Línea ${i + 1}: se esperaban ${CSV_HEADER.length} columnas, hay ${cols.length}.`);
    const [ts, asset, venue, variable, rawValue, unit, status] = cols;
    const timestamp = /^\d+$/.test(ts) ? Number(ts) : Date.parse(ts);
    if (!Number.isFinite(timestamp)) return err(`Línea ${i + 1}: timestamp inválido "${ts}".`);
    if (!/^\d+$/.test(ts) && !/(Z|[+-]\d{2}:?\d{2})$/.test(ts)) return err(`Línea ${i + 1}: timestamp sin zona horaria "${ts}". Use UTC (Z) u offset explícito.`);
    const value = Number(rawValue);
    if (rawValue === '' || !Number.isFinite(value)) return err(`Línea ${i + 1}: valor no numérico "${rawValue}". Los ausentes deben omitirse, no escribirse como 0.`);
    if (status !== 'REAL' && status !== 'ESTIMATED') return err(`Línea ${i + 1}: status debe ser REAL o ESTIMATED.`);
    if (!asset || !venue || !variable) return err(`Línea ${i + 1}: asset, venue y variable son obligatorios.`);
    out.push({ asset, variable, timestamp, value, unit, provenance: { sourceId, venueId: venue, status, method: `file import: ${sourceId}`, ingestedAt } });
  }
  return ok(out);
}

/* ------------------------------------------------------- Coinbase public */

interface CoinbaseCandleFetch {
  (url: string): Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;
}

/**
 * Public Coinbase Exchange daily candles (no API key). State stays
 * "unverified" until a fetch succeeds; nothing is shown as connected before.
 * Volume is converted to USD as volume_base × close and tagged ESTIMATED.
 */
export function createCoinbasePublicAdapter(fetchImpl: CoinbaseCandleFetch = (u) => fetch(u)): DataAdapter {
  let verified = false;
  const venue: VenueDef = { id: 'COINBASE-EXCHANGE', name: 'Coinbase Exchange (público)', kind: 'spot', status: 'REAL' };
  return {
    id: 'coinbase-public-candles',
    name: 'Coinbase Exchange — velas diarias públicas',
    status: 'REAL',
    venues: [venue],
    requirements: ['Acceso de red a api.exchange.coinbase.com (sin credenciales). Máx. 300 velas por solicitud.'],
    state: () => (verified ? 'ready' : 'unverified'),
    fetch: async (req) => {
      const out: MarketObservation[] = [];
      const ingestedAt = new Date().toISOString();
      for (const asset of req.assets) {
        const url = `https://api.exchange.coinbase.com/products/${encodeURIComponent(asset)}-USD/candles?granularity=86400&start=${new Date(req.startMs).toISOString()}&end=${new Date(req.endMs).toISOString()}`;
        let res;
        try {
          res = await fetchImpl(url);
        } catch (e) {
          return err(`No se pudo contactar Coinbase para ${asset}: ${e instanceof Error ? e.message : 'error de red'}.`);
        }
        if (!res.ok) return err(`Coinbase respondió HTTP ${res.status} para ${asset}-USD.`);
        const body = await res.json();
        if (!Array.isArray(body)) return err(`Respuesta inesperada de Coinbase para ${asset}.`);
        for (const row of body) {
          if (!Array.isArray(row) || row.length < 6 || !row.every((x) => typeof x === 'number')) continue;
          const [time, , , , close, volume] = row as number[];
          const timestamp = time * 1000;
          const base = { asset, timestamp, provenance: { sourceId: 'coinbase-public-candles', venueId: venue.id, status: 'REAL' as const, method: 'GET /products/{id}/candles granularity=86400', ingestedAt } };
          out.push({ ...base, variable: 'close', value: close, unit: 'USD' });
          out.push({ ...base, variable: 'volume_usd', value: volume * close, unit: 'USD', provenance: { ...base.provenance, status: 'ESTIMATED', method: 'estimated: volume_base × close' } });
        }
      }
      verified = true;
      return ok(out);
    },
  };
}

/* -------------------------------------------- prepared, not configured */

/** Adapter skeleton for sources that require credentials we do not have. */
export function createUnconfiguredAdapter(id: string, name: string, requirements: readonly string[]): DataAdapter {
  return {
    id,
    name,
    status: 'REAL',
    venues: [],
    requirements,
    state: () => 'not_configured',
    fetch: async () => err(`${name} no está configurado. Falta: ${requirements.join('; ')}`),
  };
}

export const PREPARED_ADAPTERS: readonly DataAdapter[] = [
  createUnconfiguredAdapter('derivatives-funding-oi', 'Funding rate y open interest (derivados)', [
    'Proveedor de derivados elegido y contrato de datos',
    'API key de solo lectura almacenada en el servidor (nunca en el navegador)',
    'Endpoint backend proxy para evitar exponer credenciales',
  ]),
  createUnconfiguredAdapter('onchain-metrics', 'Métricas on-chain verificables', [
    'Nodo propio o proveedor on-chain con API key',
    'Definición de métricas (p. ej. direcciones activas, flujos a exchanges) y su metodología',
  ]),
  createUnconfiguredAdapter('orderbook-l2', 'Order book L2 en tiempo real', [
    'Conexión WebSocket autorizada por venue',
    'Servicio backend para snapshots y almacenamiento',
  ]),
];
