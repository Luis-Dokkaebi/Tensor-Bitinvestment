/** Risk Engine and Execution & Microstructure Lab sections. */
import { useMemo, useState } from 'react';
import { DEFAULT_RISK_CONFIG, useApp } from '../store';
import { Alert, Badge, Card, DataTable, Field, NumberInput, PageHeader, Stat, StatusBadge } from '../components';
import { BarList, Heatmap, LineChart, SERIES_COLORS } from '../charts';
import { bps, date, errorMessage, isNum, num, pct, signedPct, usd } from '../format';
import { computeRisk, type RiskReport } from '../../core/risk/risk';
import { bookFromDataset, compareVenues, DEFAULT_FEES_BPS, walkBook, type OrderBook } from '../../core/execution/microstructure';

function RiskSummary({ r }: { r: RiskReport }) {
  const p = r.portfolio;
  return (
    <div className="grid cols-4">
      <Stat label="Volatilidad anualizada" value={pct(p.annVol)} sub={`ventana ${date(r.window[0])} → ${date(r.window[1])}`} />
      <Stat label="VaR / ES 95% (1 día, histórico)" value={`${pct(p.var95, 2)} / ${pct(p.es95, 2)}`} sub={`VaR paramétrico normal: ${pct(p.parametricVar95, 2)}`} />
      <Stat label="VaR / ES 99% (1 día)" value={`${pct(p.var99, 2)} / ${pct(p.es99, 2)}`} sub={`asimetría ${num(p.skew, 2)} · curtosis exc. ${num(p.excessKurtosis, 2)}`} />
      <Stat label="Drawdown máx. / concentración" value={pct(p.maxDrawdown)} sub={`HHI ${num(p.hhi, 3)} · N efectivo ${num(p.effectiveN, 1)}`} />
    </div>
  );
}

export function RiskEngine() {
  const { dataset: ds } = useApp();
  const assets = ds?.labels.assets ?? [];
  const [weights, setWeights] = useState<Record<string, number>>(() => Object.fromEntries(assets.map((a) => [a, 0.18])));
  const [spotA, setSpotA] = useState(DEFAULT_RISK_CONFIG.venueAllocation['DEMO-SPOT-A'] ?? 0.65);
  const [windowDays, setWindowDays] = useState(DEFAULT_RISK_CONFIG.windowDays);
  const [portfolioUsd, setPortfolioUsd] = useState(DEFAULT_RISK_CONFIG.portfolioUsd);

  const gross = Object.values(weights).reduce((s, w) => s + w, 0);
  const result = useMemo(() => {
    if (!ds) return null;
    try {
      const report = computeRisk(ds, {
        ...DEFAULT_RISK_CONFIG,
        positions: assets.map((asset) => ({ asset, weight: weights[asset] ?? 0 })),
        venueAllocation: { 'DEMO-SPOT-A': spotA, 'DEMO-SPOT-B': 1 - spotA },
        windowDays,
        portfolioUsd,
      });
      return { report, error: null };
    } catch (e) {
      return { report: null, error: errorMessage(e) };
    }
  }, [ds, assets, weights, spotA, windowDays, portfolioUsd]);

  if (!ds || !result) return null;
  const r = result.report;
  const historical = r?.scenarios.filter((s) => s.kind === 'historical') ?? [];
  const synthetic = r?.scenarios.filter((s) => s.kind === 'synthetic') ?? [];

  return (
    <div className="stack">
      <PageHeader
        title="Risk Engine"
        status={ds.dataStatus}
        lede="Riesgo de una cartera de prueba: volatilidad, VaR y Expected Shortfall históricos, cola, drawdown, concentración, correlación entre activos y cómo cambia, liquidez y exposición por venue. Escenarios históricos y sintéticos se muestran por separado."
      />
      <Card title="Cartera de prueba">
        <div className="fields">
          {assets.map((a) => (
            <Field key={a} label={`Peso ${a}`} hint="fracción del capital">
              <NumberInput value={weights[a] ?? 0} min={0} max={1} step={0.01} onChange={(v) => setWeights({ ...weights, [a]: Math.max(0, Math.min(1, v)) })} />
            </Field>
          ))}
          <Field label="% en DEMO-SPOT-A" hint="el resto en DEMO-SPOT-B"><NumberInput value={spotA} min={0} max={1} step={0.05} onChange={(v) => setSpotA(Math.max(0, Math.min(1, v)))} /></Field>
          <Field label="Ventana (días)"><NumberInput value={windowDays} min={60} max={700} onChange={(v) => setWindowDays(Math.round(Math.max(60, Math.min(700, v))))} /></Field>
          <Field label="Capital (USD)"><NumberInput value={portfolioUsd} min={1000} step={100000} onChange={(v) => setPortfolioUsd(Math.max(1000, v))} /></Field>
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>Exposición bruta {pct(gross)} · efectivo {pct(Math.max(0, 1 - gross))}. Capital hipotético para estimar liquidez; no hay posiciones reales.</p>
        {gross > 1 + 1e-9 && <Alert kind="warn">La suma de pesos supera 100%: el motor lo trata como apalancamiento.</Alert>}
      </Card>
      {result.error && <Alert kind="error" title="No se pudo calcular el riesgo.">{result.error}</Alert>}
      {r && (
        <>
          <RiskSummary r={r} />
          {r.alerts.length > 0 && (
            <Alert kind="warn" title="Alertas:">
              <ul>{r.alerts.map((a) => <li key={a}>{a}</li>)}</ul>
            </Alert>
          )}
          <Card title="Por activo">
            <DataTable
              rows={r.assets}
              rowKey={(a) => a.asset}
              columns={[
                { key: 'a', label: 'Activo', render: (a) => a.asset },
                { key: 'v', label: 'Vol. anual', numeric: true, render: (a) => pct(a.annVol) },
                { key: 'var', label: 'VaR 95% 1d', numeric: true, render: (a) => pct(a.var95, 2) },
                { key: 'es', label: 'ES 95% 1d', numeric: true, render: (a) => pct(a.es95, 2) },
                { key: 'dd', label: 'Drawdown máx.', numeric: true, render: (a) => pct(a.maxDrawdown) },
                { key: 'b', label: 'Beta vs BTC', numeric: true, render: (a) => num(a.beta, 2) },
                { key: 'adv', label: 'ADV', numeric: true, render: (a) => usd(a.advUsd) },
                { key: 'dl', label: 'Días para liquidar', numeric: true, render: (a) => num(a.daysToLiquidate, 2) },
                { key: 'sl', label: 'Slippage liquidación', numeric: true, render: (a) => bps(a.liquidationSlippageBps) },
              ]}
            />
            <p className="small muted" style={{ marginTop: 6 }}>Días para liquidar = posición / (ADV × {pct(DEFAULT_RISK_CONFIG.participationLimit, 0)} de participación). Slippage por modelo de raíz cuadrada: estimación, no cotización.</p>
          </Card>
          <div className="grid cols-2">
            <Card><Heatmap title="Correlación · primera mitad de la ventana" rows={ds.labels.assets} cols={ds.labels.assets} values={r.correlationEarly} domain={[-1, 1]} format={(v) => (isNum(v) ? num(v, 2) : '—')} demo /></Card>
            <Card><Heatmap title="Correlación · segunda mitad de la ventana" rows={ds.labels.assets} cols={ds.labels.assets} values={r.correlationLate} domain={[-1, 1]} format={(v) => (isNum(v) ? num(v, 2) : '—')} demo caption="Si las correlaciones suben, la diversificación aparente se reduce justo cuando más se necesita." /></Card>
          </div>
          <Card>
            <BarList title="Exposición por venue (límite en rojo si se excede)" data={r.venueExposure.map((v) => ({ label: `${v.venue}${v.breach ? ' · excede' : ''}`, value: v.share, color: v.breach ? '#dc3c3d' : SERIES_COLORS[0] }))} format={(v) => pct(v, 0)} demo
              caption={`Límite por venue: ${pct(DEFAULT_RISK_CONFIG.maxVenueShare, 0)}. Concentrar custodia en un venue es riesgo operativo y de contraparte.`} />
          </Card>
          <div className="grid cols-2">
            <Card title="Escenarios históricos (del dataset)" actions={<StatusBadge status={r.dataStatus} />}>
              <DataTable rows={historical} rowKey={(s) => s.id} columns={[
                { key: 'l', label: 'Escenario', render: (s) => s.label },
                { key: 'p', label: 'Periodo', render: (s) => (s.period ? `${date(s.period[0])} → ${date(s.period[1])}` : '—') },
                { key: 'v', label: 'P&L cartera', numeric: true, render: (s) => signedPct(s.pnlPct, 2) },
              ]} />
              <p className="small muted" style={{ marginTop: 6 }}>Peores ventanas observadas en el dataset activo. Con DEMO son episodios simulados.</p>
            </Card>
            <Card title="Escenarios sintéticos (hipotéticos)" actions={<Badge severity="neutral">SINTÉTICO</Badge>}>
              <DataTable rows={synthetic} rowKey={(s) => s.id} columns={[
                { key: 'l', label: 'Escenario', render: (s) => <><span className="badge synthetic">SINTÉTICO</span> {s.label.replace(/^SINTÉTICO:\s*/, '')}<div className="small muted">{s.assumptions}</div></> },
                { key: 'v', label: 'P&L cartera', numeric: true, render: (s) => signedPct(s.pnlPct, 2) },
              ]} />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function depthSeries(book: OrderBook) {
  const bids = [...book.bids].sort((a, b) => b.price - a.price);
  const asks = [...book.asks].sort((a, b) => a.price - b.price);
  const cumB: number[] = [];
  bids.reduce((s, l) => (cumB.push(s + l.sizeUsd), s + l.sizeUsd), 0);
  const cumA: number[] = [];
  asks.reduce((s, l) => (cumA.push(s + l.sizeUsd), s + l.sizeUsd), 0);
  const x = [...bids.map((l) => l.price).reverse(), ...asks.map((l) => l.price)];
  const bidVals = [...[...cumB].reverse(), ...asks.map(() => null)];
  const askVals = [...bids.map(() => null), ...cumA];
  return { x, bidVals, askVals };
}

export function ExecutionLab() {
  const { dataset: ds } = useApp();
  const T = ds?.labels.times.length ?? 0;
  const [asset, setAsset] = useState(0);
  const [venue, setVenue] = useState(0);
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [size, setSize] = useState(250_000);
  const [t, setT] = useState(T - 1);

  const view = useMemo(() => {
    if (!ds) return null;
    try {
      const quotes = compareVenues(ds, asset, t, side, size);
      const book = bookFromDataset(ds, asset, venue, t);
      return { quotes, book, fill: walkBook(book, side, size), error: null };
    } catch (e) {
      return { quotes: [], book: null, fill: null, error: errorMessage(e) };
    }
  }, [ds, asset, venue, side, size, t]);

  if (!ds || !view) return null;
  const depth = view.book ? depthSeries(view.book) : null;
  const best = view.quotes.filter((q) => q.fullyFilled).sort((a, b) => a.totalCostBps - b.totalCostBps)[0];

  return (
    <div className="stack">
      <PageHeader
        title="Execution Lab"
        status={ds.dataStatus}
        lede="Microestructura y coste estimado de ejecución por venue: spread, profundidad, comisiones, deslizamiento al recorrer el libro e impacto. Es un análisis previo: no envía órdenes ni promete precios."
      />
      <Alert kind="info">El libro se reconstruye a partir del spread y la profundidad agregada ±1% (25 niveles). No es un libro L2 real: el adaptador <code>orderbook-l2</code> no está configurado.</Alert>
      <Card title="Orden hipotética">
        <div className="fields">
          <Field label="Activo"><select value={asset} onChange={(e) => setAsset(Number(e.target.value))}>{ds.labels.assets.map((a, i) => <option key={a} value={i}>{a}</option>)}</select></Field>
          <Field label="Lado"><select value={side} onChange={(e) => setSide(e.target.value as 'buy' | 'sell')}><option value="buy">Compra</option><option value="sell">Venta</option></select></Field>
          <Field label="Tamaño (USD)"><NumberInput value={size} min={1000} step={50000} onChange={(v) => setSize(Math.max(1000, v))} /></Field>
          <Field label="Fecha de análisis">
            <input type="date" value={date(ds.labels.times[t])} min={date(ds.labels.times[0])} max={date(ds.labels.times[T - 1])}
              onChange={(e) => { const i = ds.labels.times.indexOf(Date.parse(`${e.target.value}T00:00:00Z`)); if (i >= 0) setT(i); }} />
          </Field>
          <Field label="Libro a visualizar"><select value={venue} onChange={(e) => setVenue(Number(e.target.value))}>{ds.labels.venues.map((v, i) => <option key={v} value={i}>{v}</option>)}</select></Field>
        </div>
      </Card>
      {view.error && <Alert kind="error" title="Sin datos suficientes.">{view.error}</Alert>}
      <Card title="Comparación de venues (estimación)">
        <DataTable
          rows={view.quotes}
          rowKey={(q) => q.venue}
          columns={[
            { key: 'v', label: 'Venue', render: (q) => <>{q.venue} {best?.venue === q.venue && <Badge severity="good">menor coste estimado</Badge>}</> },
            { key: 's', label: 'Spread', numeric: true, render: (q) => bps(q.spreadBps) },
            { key: 'd', label: 'Profundidad ±1%', numeric: true, render: (q) => usd(q.depthUsd) },
            { key: 'f', label: 'Comisión (supuesto)', numeric: true, render: (q) => bps(q.feeBps) },
            { key: 'b', label: 'Slippage libro', numeric: true, render: (q) => bps(q.bookSlippageBps) },
            { key: 'i', label: 'Impacto √', numeric: true, render: (q) => bps(q.sqrtImpactBps) },
            { key: 't', label: 'Coste total', numeric: true, render: (q) => <strong>{bps(q.totalCostBps)}</strong> },
            { key: 'ff', label: 'Llenado', render: (q) => (q.fullyFilled ? <Badge severity="good">completo</Badge> : <Badge severity="critical">parcial</Badge>) },
          ]}
        />
        <p className="small muted" style={{ marginTop: 6 }}>
          Coste total = comisión + max(slippage del libro, impacto raíz cuadrada k·σ·√(Q/ADV)). Comisiones supuestas: {Object.entries(DEFAULT_FEES_BPS).map(([k, v]) => `${k} ${v} bps`).join(', ')}.
        </p>
      </Card>
      {view.book && depth && view.fill && (
        <div className="grid cols-2">
          <Card>
            <LineChart title={`Profundidad acumulada · ${view.book.source}`} x={depth.x} xFormat={(v) => num(v, v > 100 ? 2 : 4)} yFormat={usd} demo height={230}
              series={[{ id: 'bid', label: 'Bids (compra)', values: depth.bidVals, color: SERIES_COLORS[2] }, { id: 'ask', label: 'Asks (venta)', values: depth.askVals, color: SERIES_COLORS[1] }]}
              caption={`Precio medio ${num(view.book.mid, 4)}. Libro reconstruido.`} />
          </Card>
          <Card title="Recorrido del libro">
            <dl className="kv">
              <dt>Solicitado</dt><dd>{usd(view.fill.requestedUsd)}</dd>
              <dt>Llenado</dt><dd>{usd(view.fill.filledUsd)} {view.fill.fullyFilled ? '' : '(insuficiente profundidad en ±1%)'}</dd>
              <dt>Precio medio</dt><dd>{num(view.fill.avgPrice, 4)}</dd>
              <dt>Slippage vs mid</dt><dd>{bps(view.fill.slippageBps)}</dd>
              <dt>Niveles consumidos</dt><dd>{view.fill.levelsConsumed} de {view.book.asks.length}</dd>
            </dl>
            <p className="small muted" style={{ marginTop: 8 }}>Dividir la orden en el tiempo reduce impacto a cambio de riesgo de precio; esta herramienta no lo simula.</p>
          </Card>
        </div>
      )}
    </div>
  );
}
