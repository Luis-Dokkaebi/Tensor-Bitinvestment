/** Overview and Tensor Explorer sections. */
import { useMemo, useState } from 'react';
import { useApp } from '../store';
import { Alert, Badge, Card, DataTable, Field, PageHeader, Stat, StatusBadge, type Column } from '../components';
import { Heatmap, LineChart, SERIES_COLORS } from '../charts';
import { compact, date, dateTime, isNum, num, pct, errorMessage } from '../format';
import { coverage, getCell, cellIndex, QUALITY_CODES, type CellQuality, type CellRecord } from '../../core/engine/builder';
import { FEATURES, FEATURE_BY_ID, UNAVAILABLE_FEATURES, type FeatureId } from '../../core/features/definitions';
import { createCoinbasePublicAdapter, createDemoAdapter, PREPARED_ADAPTERS, type DataAdapter } from '../../core/data/adapters';
import { DEMO_ASSETS, DEMO_VENUES } from '../../core/data/demo';
import { REGIME_LABELS } from '../../core/regime/regime';
import type { MarketObservation } from '../../core/types';

const ASSET_COLOR: Record<string, string> = Object.fromEntries(DEMO_ASSETS.map((a, i) => [a.id, SERIES_COLORS[i]]));
const QUALITY_LABEL: Record<CellQuality, string> = {
  ok: 'ok',
  missing: 'faltante',
  outlier: 'outlier (excluido)',
  duplicate_resolved: 'duplicado resuelto',
  stale: 'sin cambios (stale)',
  not_applicable: 'no aplica',
};
const QUALITY_SEV: Record<CellQuality, 'good' | 'warning' | 'serious' | 'critical' | 'neutral'> = {
  ok: 'good',
  missing: 'warning',
  outlier: 'critical',
  duplicate_resolved: 'serious',
  stale: 'warning',
  not_applicable: 'neutral',
};
const ISSUE_LABEL: Record<string, string> = {
  unknown_symbol: 'Símbolo desconocido',
  duplicate: 'Duplicados',
  outlier: 'Outliers',
  gap: 'Huecos temporales',
  non_finite: 'Valores no finitos',
  stale: 'Series congeladas',
};

interface LiveQuote {
  readonly asset: string;
  readonly close: number;
  readonly timestamp: number;
  readonly status: string;
  readonly venue: string;
}

function SourcesCard() {
  const [quotes, setQuotes] = useState<readonly LiveQuote[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coinbase = useMemo(() => createCoinbasePublicAdapter(), []);
  const [cbState, setCbState] = useState(coinbase.state());
  const adapters: readonly DataAdapter[] = [createDemoAdapter(), coinbase, ...PREPARED_ADAPTERS];

  const test = async () => {
    setBusy(true);
    setError(null);
    try {
      const end = Date.now();
      const res = await coinbase.fetch({ assets: ['BTC', 'ETH', 'SOL'], startMs: end - 7 * 86_400_000, endMs: end });
      if (!res.ok) throw new Error(res.error);
      const last = new Map<string, MarketObservation>();
      for (const o of res.value) {
        if (o.variable !== 'close') continue;
        const prev = last.get(o.asset);
        if (!prev || o.timestamp > prev.timestamp) last.set(o.asset, o);
      }
      setQuotes([...last.values()].map((o) => ({ asset: o.asset, close: o.value, timestamp: o.timestamp, status: o.provenance.status, venue: o.provenance.venueId })));
    } catch (e) {
      setError(`No se pudo leer la API pública de Coinbase: ${errorMessage(e)}. El sistema sigue en modo DEMO.`);
    } finally {
      setCbState(coinbase.state());
      setBusy(false);
    }
  };

  const stateBadge = (a: DataAdapter) => {
    const s = a.id === coinbase.id ? cbState : a.state();
    if (s === 'ready') return <Badge severity="good">conectado</Badge>;
    if (s === 'unverified') return <Badge severity="warning">sin verificar</Badge>;
    return <Badge severity="neutral">no configurado</Badge>;
  };

  return (
    <Card title="Estado de fuentes de datos" actions={<button type="button" className="btn secondary small" onClick={test} disabled={busy}>{busy ? 'Consultando…' : 'Probar Coinbase (público)'}</button>}>
      <DataTable
        rows={adapters}
        rowKey={(a) => a.id}
        columns={[
          { key: 'n', label: 'Fuente', render: (a) => a.name },
          { key: 's', label: 'Estado', render: stateBadge },
          { key: 't', label: 'Tipo de dato', render: (a) => <StatusBadge status={a.status} /> },
          { key: 'r', label: 'Requisitos pendientes', render: (a) => (a.requirements.length ? <span className="small">{a.requirements.join('; ')}</span> : <span className="muted">—</span>) },
        ]}
      />
      {error && <div style={{ marginTop: 8 }}><Alert kind="error">{error}</Alert></div>}
      {quotes && (
        <div style={{ marginTop: 10 }}>
          <h3>Último cierre diario leído (no se mezcla con el tensor DEMO)</h3>
          <DataTable
            rows={quotes}
            rowKey={(q) => q.asset}
            columns={[
              { key: 'a', label: 'Activo', render: (q) => q.asset },
              { key: 'c', label: 'Cierre (USD)', numeric: true, render: (q) => num(q.close, 2) },
              { key: 't', label: 'Vela (UTC)', render: (q) => date(q.timestamp) },
              { key: 'v', label: 'Venue', render: (q) => q.venue },
              { key: 's', label: 'Estado', render: (q) => <StatusBadge status={q.status} /> },
            ]}
          />
        </div>
      )}
    </Card>
  );
}

export function Overview() {
  const { dataset: ds, regime, risk, experiments, study, governance, chainBreak } = useApp();
  if (!ds) return null;
  const cov = coverage(ds);
  const applicable = cov.cells - cov.notApplicable;
  const last = regime?.estimates[regime.estimates.length - 1];
  const pending = governance.approvals.filter((a) => a.state === 'pending').length;
  return (
    <div className="stack">
      <PageHeader
        title="Overview"
        status={ds.dataStatus}
        lede="Estado del módulo: fuentes, tensor activo, calidad de datos, experimentos y alertas. Todo lo que ves está construido con el simulador DEMO salvo que una fuente diga REAL."
      />
      <div className="grid cols-4">
        <Stat label="Dataset (versión)" value={<span className="mono">{ds.version}</span>} sub={`construido ${dateTime(ds.createdAt)}`} />
        <Stat label="Tensor X[a,f,t,v]" value={ds.tensor.shape.join(' × ')} sub={`${compact(cov.cells)} celdas`} />
        <Stat label="Cobertura observada" value={pct(cov.observed / applicable)} sub={`${compact(cov.missing)} faltantes · ${compact(cov.notApplicable)} no aplican`} />
        <Stat label="Última fecha" value={date(ds.labels.times[ds.labels.times.length - 1])} sub={`desde ${date(ds.labels.times[0])} · frecuencia ${ds.config.frequency}`} />
        <Stat label="Activos" value={ds.labels.assets.length} sub={ds.labels.assets.join(', ')} />
        <Stat label="Variables activas" value={ds.labels.features.length} sub={`${ds.labels.venues.length} mercados: ${ds.labels.venues.join(', ')}`} />
        <Stat label="Régimen estimado (último)" value={last?.label ? REGIME_LABELS[last.label] : '—'} sub={last?.confidence ? `confianza ${pct(last.confidence, 0)} · estimación probabilística` : 'sin estimación'} />
        <Stat label="Experimentos registrados" value={experiments.length} sub={study ? `Backtest: señal ${study.signal.status} (${study.signal.evidence})` : 'Backtest aún no ejecutado'} />
      </div>
      <div className="grid cols-2">
        <Card title="Calidad de datos">
          <DataTable
            rows={Object.entries(ds.qualityReport.counts)}
            rowKey={([k]) => k}
            columns={[
              { key: 'k', label: 'Validación', render: ([k]) => ISSUE_LABEL[k] ?? k },
              { key: 'v', label: 'Casos', numeric: true, render: ([, v]) => v },
              { key: 's', label: 'Estado', render: ([, v]) => (v === 0 ? <Badge severity="good">sin casos</Badge> : <Badge severity="warning">revisar</Badge>) },
            ]}
          />
          <p className="small muted" style={{ marginTop: 8 }}>
            Recibidas {compact(ds.qualityReport.received)} observaciones, aceptadas {compact(ds.qualityReport.accepted)}. Los faltantes nunca se rellenan con cero: se enmascaran y se imputan solo dentro de los modelos.
          </p>
        </Card>
        <Card title="Alertas de riesgo y gobierno">
          {risk && risk.alerts.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {risk.alerts.map((a) => <li key={a} style={{ marginBottom: 4 }}>{a}</li>)}
            </ul>
          ) : (
            <p className="muted">Sin alertas de riesgo.</p>
          )}
          <div className="row" style={{ marginTop: 10 }}>
            {chainBreak === -1 ? <Badge severity="good">Bitácora íntegra ({governance.auditLog.length} eventos)</Badge> : <Badge severity="critical">Bitácora alterada en evento #{chainBreak + 1}</Badge>}
            <Badge severity={pending ? 'warning' : 'neutral'}>{pending} aprobaciones pendientes</Badge>
            {governance.paused && <Badge severity="critical">Sistema en pausa</Badge>}
          </div>
        </Card>
      </div>
      <SourcesCard />
      <Alert kind="info" title="Variables no disponibles:">
        {UNAVAILABLE_FEATURES.map((u) => `${u.id}: ${u.reason}`).join(' ')}
      </Alert>
    </div>
  );
}

type QualityFilter = 'all' | CellQuality;

export function TensorExplorer() {
  const { dataset: ds } = useApp();
  const T = ds?.labels.times.length ?? 0;
  const [assets, setAssets] = useState<readonly string[]>(['BTC', 'ETH', 'SOL']);
  const [feature, setFeature] = useState<FeatureId>('close');
  const [venue, setVenue] = useState('DEMO-SPOT-A');
  const [from, setFrom] = useState(Math.max(0, T - 365));
  const [to, setTo] = useState(T - 1);
  const [qFilter, setQFilter] = useState<QualityFilter>('all');
  const [cellKey, setCellKey] = useState<string | null>(null);

  const view = useMemo(() => {
    if (!ds) return null;
    const L = ds.labels;
    const v = L.venues.indexOf(venue);
    const f = L.features.indexOf(feature);
    const t0 = Math.max(0, Math.min(from, to));
    const t1 = Math.min(T - 1, Math.max(from, to));
    const x = L.times.slice(t0, t1 + 1);
    const series = assets.map((asset) => {
      const a = L.assets.indexOf(asset);
      const values = x.map((_, k) => {
        const idx = cellIndex(ds, a, f, t0 + k, v);
        return ds.tensor.mask[idx] ? ds.tensor.data[idx] : null;
      });
      return { id: asset, label: asset, values, color: ASSET_COLOR[asset] };
    });
    const heat = L.assets.map((_, a) =>
      L.features.map((_, ff) => {
        let obs = 0;
        let app = 0;
        for (let t = t0; t <= t1; t++) {
          const idx = cellIndex(ds, a, ff, t, v);
          if (QUALITY_CODES[ds.quality[idx]] === 'not_applicable') continue;
          app++;
          obs += ds.tensor.mask[idx];
        }
        return app ? obs / app : Number.NaN;
      }),
    );
    const rows: CellRecord[] = [];
    for (const asset of assets) {
      const a = L.assets.indexOf(asset);
      for (let t = t1; t >= t0 && rows.length < 400; t--) {
        const c = getCell(ds, a, f, t, v);
        if (qFilter === 'all' || c.quality === qFilter) rows.push(c);
      }
    }
    return { x, series, heat, rows };
  }, [ds, assets, feature, venue, from, to, qFilter, T]);

  if (!ds || !view) return null;
  const def = FEATURE_BY_ID.get(feature);
  const selected = cellKey ? view.rows.find((r) => `${r.asset}|${r.timestamp}` === cellKey) ?? null : null;
  const notApplicableHere = def?.availability === 'derivatives' && DEMO_VENUES.find((d) => d.id === venue)?.kind !== 'derivatives';
  const fmtVal = (y: number) => (Math.abs(y) >= 1000 ? compact(y) : num(y, Math.abs(y) < 1 ? 4 : 2));
  const pickDate = (value: string, set: (i: number) => void) => {
    const i = ds.labels.times.indexOf(Date.parse(`${value}T00:00:00Z`));
    if (i >= 0) set(i);
  };
  const dims: readonly { k: string; n: number; l: string }[] = [
    { k: 'a · activo', n: ds.labels.assets.length, l: ds.labels.assets.join(', ') },
    { k: 'f · variable', n: ds.labels.features.length, l: ds.labels.features.join(', ') },
    { k: 't · tiempo', n: T, l: `${date(ds.labels.times[0])} → ${date(ds.labels.times[T - 1])} (1d, UTC)` },
    { k: 'v · mercado', n: ds.labels.venues.length, l: ds.labels.venues.join(', ') },
  ];

  const columns: Column<CellRecord>[] = [
    { key: 't', label: 'Fecha', render: (c) => date(c.timestamp) },
    { key: 'a', label: 'Activo', render: (c) => c.asset },
    { key: 'v', label: 'Valor', numeric: true, render: (c) => (c.value === null ? <span className="muted">null</span> : fmtVal(c.value)) },
    { key: 'q', label: 'Calidad', render: (c) => <Badge severity={QUALITY_SEV[c.quality]}>{QUALITY_LABEL[c.quality]}</Badge> },
    { key: 's', label: 'Estado', render: (c) => <StatusBadge status={c.status} /> },
  ];

  return (
    <div className="stack">
      <PageHeader
        title="Tensor Explorer"
        status={ds.dataStatus}
        lede="Explora X[activo, variable, tiempo, mercado]. Cada celda conserva valor, timestamp, unidad, calidad, método y origen. Los huecos se muestran como huecos, nunca como cero."
      />
      <Card title="Dimensiones">
        <div className="dims">
          {dims.map((d) => (
            <div className="dim" key={d.k}>
              <div className="k">{d.k}</div>
              <div className="v">{d.n}</div>
              <div className="l">{d.l}</div>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Selección">
        <div className="fields">
          <Field label="Variable">
            <select value={feature} onChange={(e) => setFeature(e.target.value as FeatureId)}>
              {FEATURES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </Field>
          <Field label="Mercado / venue">
            <select value={venue} onChange={(e) => setVenue(e.target.value)}>
              {DEMO_VENUES.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </Field>
          <Field label="Desde">
            <input type="date" value={date(ds.labels.times[from])} min={date(ds.labels.times[0])} max={date(ds.labels.times[T - 1])} onChange={(e) => pickDate(e.target.value, setFrom)} />
          </Field>
          <Field label="Hasta">
            <input type="date" value={date(ds.labels.times[to])} min={date(ds.labels.times[0])} max={date(ds.labels.times[T - 1])} onChange={(e) => pickDate(e.target.value, setTo)} />
          </Field>
          <Field label="Filtro de calidad (tabla)">
            <select value={qFilter} onChange={(e) => setQFilter(e.target.value as QualityFilter)}>
              <option value="all">Todas</option>
              {QUALITY_CODES.map((q) => <option key={q} value={q}>{QUALITY_LABEL[q]}</option>)}
            </select>
          </Field>
        </div>
        <fieldset className="checks" style={{ border: 0, padding: 0, margin: '10px 0 0' }}>
          <legend className="small muted" style={{ marginBottom: 4 }}>Activos</legend>
          {ds.labels.assets.map((a) => (
            <label key={a}>
              <input
                type="checkbox"
                checked={assets.includes(a)}
                onChange={(e) => setAssets((xs) => (e.target.checked ? ds.labels.assets.filter((x) => xs.includes(x) || x === a) : xs.filter((x) => x !== a)))}
              />
              {a}
            </label>
          ))}
        </fieldset>
        {def && (
          <p className="small muted" style={{ marginTop: 8 }}>
            <strong>{def.label}</strong> · unidad {def.unit} · fórmula <code>{def.formula}</code> · ventana {def.window} · método {def.method} · transformación previa a modelos: {def.transform}
          </p>
        )}
      </Card>
      {notApplicableHere && <Alert kind="info">“{def?.label}” solo existe en mercados de derivados: en {venue} sus celdas son “no aplica”, no faltantes.</Alert>}
      {assets.length === 0 ? (
        <Alert kind="warn">Selecciona al menos un activo.</Alert>
      ) : (
        <Card>
          <LineChart title={`${def?.label ?? feature} · ${venue}`} x={view.x} series={view.series} demo xFormat={date} yFormat={fmtVal}
            caption="Los cortes de línea son celdas sin dato (faltantes, excluidas o antes del listado del activo)." />
        </Card>
      )}
      <Card>
        <Heatmap title={`Cobertura observada por activo × variable · ${venue}`} rows={ds.labels.assets} cols={ds.labels.features}
          values={view.heat} scale="sequential" domain={[0, 1]} demo format={(v) => (isNum(v) ? `${Math.round(v * 100)}` : 'n/a')}
          caption="Porcentaje de celdas observadas sobre celdas aplicables en el rango. n/a = la variable no existe en este mercado." />
      </Card>
      <div className="grid cols-2">
        <Card title="Celdas (más recientes primero)">
          <DataTable rows={view.rows} columns={columns} rowKey={(c) => `${c.asset}|${c.timestamp}`} maxRows={60}
            onRowClick={(c) => setCellKey(`${c.asset}|${c.timestamp}`)} selectedKey={cellKey} caption="Celdas del tensor" />
          {view.rows.length === 0 && <p className="muted">No hay celdas con ese filtro en el rango.</p>}
        </Card>
        <Card title="Detalle de la celda">
          {selected ? (
            <dl className="kv">
              <dt>Valor</dt><dd>{selected.value === null ? 'null (sin dato)' : num(selected.value, 6)}</dd>
              <dt>Timestamp</dt><dd>{dateTime(selected.timestamp)} ({selected.timestamp})</dd>
              <dt>Activo</dt><dd>{selected.asset}</dd>
              <dt>Variable</dt><dd>{selected.variable}</dd>
              <dt>Mercado / fuente</dt><dd>{selected.venue} · {selected.sourceIds.join(', ') || '—'}</dd>
              <dt>Unidad</dt><dd>{selected.unit}</dd>
              <dt>Calidad</dt><dd><Badge severity={QUALITY_SEV[selected.quality]}>{QUALITY_LABEL[selected.quality]}</Badge></dd>
              <dt>Método</dt><dd>{selected.method}</dd>
              <dt>Estado del dato</dt><dd><StatusBadge status={selected.status} /></dd>
              <dt>Versión dataset</dt><dd className="mono">{selected.datasetVersion}</dd>
            </dl>
          ) : (
            <p className="muted">Toca una fila para ver la procedencia completa de la celda.</p>
          )}
        </Card>
      </div>
      <Card title="Diccionario de variables">
        <DataTable
          rows={FEATURES}
          rowKey={(f) => f.id}
          columns={[
            { key: 'id', label: 'Id', render: (f) => <code>{f.id}</code> },
            { key: 'l', label: 'Nombre', render: (f) => f.label },
            { key: 'f', label: 'Fórmula', render: (f) => <code>{f.formula}</code> },
            { key: 'u', label: 'Unidad', render: (f) => f.unit },
            { key: 'w', label: 'Ventana', numeric: true, render: (f) => f.window },
            { key: 'a', label: 'Disponibilidad', render: (f) => (f.availability === 'all' ? 'todos los mercados' : 'solo derivados') },
          ]}
        />
      </Card>
    </div>
  );
}
