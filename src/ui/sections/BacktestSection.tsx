/** Backtesting: chronological split, walk-forward, costs, benchmarks, sensitivity, signal card. */
import { useState } from 'react';
import { useApp } from '../store';
import { Alert, Badge, Card, DataTable, Field, Loading, NumberInput, PageHeader, SignalStatusBadge, Stat, StatusBadge } from '../components';
import { BarList, Heatmap, LineChart, SERIES_COLORS } from '../charts';
import { date, errorMessage, num, pct, signedPct } from '../format';
import { DEFAULT_STUDY, type StudyConfig, type StudyResult } from '../../core/backtest/study';
import { drawdownSeries, equityCurve, type PerformanceMetrics } from '../../core/backtest/metrics';
import { registerSignal } from '../../core/governance/governance';
import { REGIME_LABELS } from '../../core/regime/regime';

const METRIC_ROWS: readonly { key: keyof PerformanceMetrics; label: string; fmt: (v: number) => string }[] = [
  { key: 'netReturn', label: 'Retorno neto (test)', fmt: (v) => signedPct(v) },
  { key: 'grossReturn', label: 'Retorno bruto', fmt: (v) => signedPct(v) },
  { key: 'cagr', label: 'CAGR', fmt: (v) => signedPct(v) },
  { key: 'annVol', label: 'Volatilidad anual', fmt: (v) => pct(v) },
  { key: 'sharpe', label: 'Sharpe (anual, rf indicado)', fmt: (v) => num(v, 2) },
  { key: 'sharpeStdErr', label: 'Error estándar Sharpe (Lo 2002)', fmt: (v) => num(v, 2) },
  { key: 'sharpeTStat', label: 't-stat Sharpe', fmt: (v) => num(v, 2) },
  { key: 'sortino', label: 'Sortino', fmt: (v) => num(v, 2) },
  { key: 'maxDrawdown', label: 'Drawdown máximo', fmt: (v) => pct(v) },
  { key: 'calmar', label: 'Calmar', fmt: (v) => num(v, 2) },
  { key: 'hitRate', label: 'Hit rate (periodos positivos)', fmt: (v) => pct(v) },
  { key: 'profitFactor', label: 'Profit factor', fmt: (v) => num(v, 2) },
  { key: 'annTurnover', label: 'Turnover anual', fmt: (v) => `${num(v, 1)}×` },
  { key: 'avgExposure', label: 'Exposición media', fmt: (v) => pct(v) },
  { key: 'totalCosts', label: 'Costes totales (fracción del capital)', fmt: (v) => pct(v, 2) },
];

function SplitBar({ s, times }: { s: StudyResult['split']; times: readonly number[] }) {
  const T = times.length;
  const seg = [
    { label: 'Calentamiento', from: 0, to: s.trainStart, color: '#e9edf2' },
    { label: 'Entrenamiento', from: s.trainStart, to: s.trainEnd, color: '#cce3fd' },
    { label: 'Validación', from: s.trainEnd, to: s.validationEnd, color: '#7fb5f2' },
    { label: 'Test (fuera de muestra)', from: s.validationEnd, to: s.testEnd, color: '#1b5fb0' },
  ];
  return (
    <div>
      <div style={{ display: 'flex', height: 22, borderRadius: 6, overflow: 'hidden', gap: 2 }} aria-hidden="true">
        {seg.map((g) => <span key={g.label} style={{ flex: Math.max(1, g.to - g.from), background: g.color }} title={g.label} />)}
      </div>
      <div className="legend" style={{ marginTop: 6 }}>
        {seg.map((g) => (
          <span key={g.label}><span className="sw" style={{ background: g.color }} />{g.label}: {date(times[Math.min(T - 1, g.from)])} → {date(times[Math.min(T - 1, Math.max(g.from, g.to - 1))])} ({g.to - g.from} d)</span>
        ))}
      </div>
    </div>
  );
}

function Results({ r, config }: { r: StudyResult; config: StudyConfig }) {
  const app = useApp();
  const ds = app.dataset;
  const [regMsg, setRegMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!ds) return null;
  const strategies = [
    { id: 'tensor', label: `Tensor CP + ridge (R=${r.chosenRank})`, rep: r.test.tensor, color: SERIES_COLORS[0] },
    { id: 'mom', label: 'Momentum top-K (benchmark)', rep: r.test.momentum, color: SERIES_COLORS[1] },
    { id: 'bh', label: 'Buy & hold equiponderado (benchmark)', rep: r.test.buyHold, color: SERIES_COLORS[2] },
  ];
  const x = r.test.tensor.sim.dates;
  const align = (vals: number[]) => (vals.length === x.length ? vals : x.map((_, i) => vals[i] ?? null));
  const sig = r.signal;
  const ranks = [...new Set(r.sensitivity.map((s) => s.rank))];
  const mults = [...new Set(r.sensitivity.map((s) => s.costMultiplier))];

  const register = () => {
    const err = app.transact((g, actor, at) => registerSignal(g, actor, { id: sig.id, createdBy: actor.id, status: sig.status, dataStatus: r.dataStatus, datasetVersion: r.datasetVersion, summary: sig.hypothesis }, at));
    setRegMsg(err ? { ok: false, text: err } : { ok: true, text: `Señal ${sig.id} registrada como "${sig.status}". Puedes solicitar paper trading en Governance & Audit.` });
  };

  return (
    <div className="stack">
      <Card title="Partición cronológica">
        <SplitBar s={r.split} times={ds.labels.times} />
        <p className="small muted" style={{ marginTop: 6 }}>
          El rango CP se elige solo con el Sharpe de validación ({r.validationSharpeByRank.map((v) => `R=${v.rank}: ${num(v.sharpe, 2)}`).join(' · ')}) → R = {r.chosenRank}. El test se usa una vez. El modelo se reentrena cada {config.tensor.refitEvery} días con los últimos {config.tensor.trainWindow} días, solo con etiquetas ya observadas.
        </p>
      </Card>
      <div className="grid cols-4">
        <Stat label="Sharpe test (tensor)" value={num(r.test.tensor.metrics.sharpe, 2)} sub={`± ${num(r.test.tensor.metrics.sharpeStdErr, 2)} · t = ${num(r.test.tensor.metrics.sharpeTStat, 2)} · rf ${pct(config.riskFreeAnnual)} · ${r.test.tensor.metrics.periodsPerYear} periodos/año`} />
        <Stat label="Retorno neto test" value={signedPct(r.test.tensor.metrics.netReturn)} sub={`buy & hold ${signedPct(r.test.buyHold.metrics.netReturn)} · momentum ${signedPct(r.test.momentum.metrics.netReturn)}`} />
        <Stat label="Costes pagados" value={pct(r.test.tensor.metrics.totalCosts, 2)} sub={`turnover ${num(r.test.tensor.metrics.annTurnover, 1)}× al año`} />
        <Stat label="Capacidad estimada" value={`$${num(r.test.tensor.sim.capacityUsd / 1e6, 2)} M`} sub={`participación ≤ ${pct(config.costs.participationLimit, 0)} del ADV (mediana)`} />
      </div>
      <Card>
        <LineChart title="Curva de capital neta de costes · periodo de test" x={x} xFormat={date} yFormat={(v) => num(v, 2)} demo
          series={strategies.map((s) => ({ id: s.id, label: s.label, color: s.color, values: align(equityCurve(s.rep.sim.net)) }))}
          caption="Base 1. Decisión al cierre t, retorno de t a t+1; los costes se descuentan el día del cambio de pesos." />
      </Card>
      <Card>
        <LineChart title="Drawdown" x={x} xFormat={date} yFormat={(v) => pct(v, 0)} height={170} demo
          series={strategies.map((s) => ({ id: s.id, label: s.label, color: s.color, values: align(drawdownSeries(s.rep.sim.net)) }))} />
      </Card>
      <Card title="Métricas (test, netas de costes)">
        <DataTable
          rows={METRIC_ROWS}
          rowKey={(m) => m.key}
          columns={[
            { key: 'm', label: 'Métrica', render: (m) => m.label },
            ...strategies.map((s) => ({ key: s.id, label: s.label.split(' (')[0], numeric: true, render: (m: (typeof METRIC_ROWS)[number]) => m.fmt(s.rep.metrics[m.key]) })),
          ]}
        />
        <p className="small muted" style={{ marginTop: 6 }}>Frecuencia diaria (365 periodos/año, mercado 24/7). Sharpe y Sortino anualizados con tasa libre de riesgo {pct(config.riskFreeAnnual)}.</p>
      </Card>
      <div className="grid cols-2">
        <Card>
          <Heatmap title="Sensibilidad: Sharpe test por rango × multiplicador de costes" rows={ranks.map((k) => `R=${k}`)} cols={mults.map((m) => `costes ×${m}`)}
            values={ranks.map((k) => mults.map((m) => r.sensitivity.find((s) => s.rank === k && s.costMultiplier === m)?.sharpe ?? Number.NaN))} format={(v) => num(v, 2)} demo
            caption="Informativo: no se usa para elegir parámetros (eso sería sobreajustar al test)." />
        </Card>
        <Card>
          <BarList title="Walk-forward: exceso sobre buy & hold por tramo" data={r.folds.map((f) => ({ label: `${date(f.from)} → ${date(f.to)}`, value: f.netReturn - f.benchmarkReturn }))} format={(v) => signedPct(v)} demo
            caption="Estabilidad fuera de muestra: un resultado que depende de pocos tramos no es robusto." />
        </Card>
      </div>
      <Card title="Resultado por régimen estimado (test)">
        <DataTable rows={r.regimeBreakdown} rowKey={(g) => g.regime} columns={[
          { key: 'r', label: 'Régimen', render: (g) => REGIME_LABELS[g.regime] },
          { key: 'n', label: 'Días', numeric: true, render: (g) => g.periods },
          { key: 't', label: 'Retorno medio diario tensor', numeric: true, render: (g) => signedPct(g.tensorMean, 3) },
          { key: 'b', label: 'Buy & hold', numeric: true, render: (g) => signedPct(g.benchmarkMean, 3) },
        ]} />
      </Card>
      <Card title="Hipótesis de señal" actions={<div className="row"><SignalStatusBadge status={sig.status} /><Badge severity={sig.evidence === 'positivo' ? 'good' : sig.evidence === 'negativo' ? 'critical' : 'neutral'}>evidencia: {sig.evidence}</Badge><StatusBadge status={r.dataStatus} /></div>}>
        <dl className="kv">
          <dt>Id</dt><dd className="mono">{sig.id}</dd>
          <dt>Hipótesis</dt><dd>{sig.hypothesis}</dd>
          <dt>Activos / universo</dt><dd>{sig.assets.join(', ')} · {sig.universe}</dd>
          <dt>Variables</dt><dd>{sig.variables.join(', ')}</dd>
          <dt>Entrenamiento</dt><dd>{date(sig.trainPeriod[0])} → {date(sig.trainPeriod[1])}</dd>
          <dt>Validación</dt><dd>{date(sig.validationPeriod[0])} → {date(sig.validationPeriod[1])}</dd>
          <dt>Prueba</dt><dd>{date(sig.testPeriod[0])} → {date(sig.testPeriod[1])}</dd>
          <dt>Frecuencia</dt><dd>{sig.frequency}</dd>
          <dt>Entrada</dt><dd>{sig.entryRule}</dd>
          <dt>Salida</dt><dd>{sig.exitRule}</dd>
          <dt>Costes</dt><dd>{sig.costs}</dd>
        </dl>
        <h3 style={{ marginTop: 12 }}>Motivos del estado</h3>
        <ul style={{ marginTop: 0 }}>{sig.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
        <h3>Limitaciones</h3>
        <ul style={{ marginTop: 0 }}>{sig.limitations.map((x) => <li key={x}>{x}</li>)}</ul>
        <div className="row">
          <button type="button" className="btn" onClick={register} disabled={!app.allowed('create_signal')}>Registrar señal en gobierno</button>
          {!app.allowed('create_signal') && <span className="small muted">Tu rol ({app.actor.role}) no puede registrar señales.</span>}
        </div>
        {regMsg && <div style={{ marginTop: 8 }}><Alert kind={regMsg.ok ? 'info' : 'error'}>{regMsg.text}</Alert></div>}
      </Card>
    </div>
  );
}

export function Backtesting() {
  const app = useApp();
  const ds = app.dataset;
  const [cfg, setCfg] = useState<StudyConfig>(DEFAULT_STUDY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!ds) return null;
  const t = cfg.tensor;
  const c = cfg.costs;
  const setT = (patch: Partial<StudyConfig['tensor']>) => setCfg({ ...cfg, tensor: { ...t, ...patch } });
  const setC = (patch: Partial<StudyConfig['costs']>) => setCfg({ ...cfg, costs: { ...c, ...patch } });
  const canRun = app.allowed('run_experiment');

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await app.runStudy(cfg);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Backtesting"
        status={ds.dataStatus}
        lede="Prueba reproducible de una hipótesis tensorial frente a benchmarks no tensoriales, con partición cronológica, walk-forward, costes, impacto y análisis de sensibilidad. No envía órdenes: es una simulación de investigación."
      />
      <Card title="Configuración">
        <div className="fields">
          <Field label="Rebalanceo (días)"><NumberInput value={t.rebalanceEvery} min={1} max={30} onChange={(v) => setT({ rebalanceEvery: Math.round(Math.max(1, Math.min(30, v))) })} /></Field>
          <Field label="Top-K activos"><NumberInput value={t.topK} min={1} max={5} onChange={(v) => setT({ topK: Math.round(Math.max(1, Math.min(5, v))) })} /></Field>
          <Field label="Ventana de entrenamiento (días)"><NumberInput value={t.trainWindow} min={60} max={365} onChange={(v) => setT({ trainWindow: Math.round(Math.max(60, Math.min(365, v))) })} /></Field>
          <Field label="Reentreno cada (días)"><NumberInput value={t.refitEvery} min={7} max={120} onChange={(v) => setT({ refitEvery: Math.round(Math.max(7, Math.min(120, v))) })} /></Field>
          <Field label="Comisión (bps)"><NumberInput value={c.feeBps} min={0} max={100} onChange={(v) => setC({ feeBps: Math.max(0, Math.min(100, v)) })} /></Field>
          <Field label="Coef. impacto k"><NumberInput value={c.impactCoef} min={0} max={5} step={0.1} onChange={(v) => setC({ impactCoef: Math.max(0, Math.min(5, v)) })} /></Field>
          <Field label="Capital simulado (USD)"><NumberInput value={c.aumUsd} min={10000} step={100000} onChange={(v) => setC({ aumUsd: Math.max(10000, v) })} /></Field>
          <Field label="Tasa libre de riesgo anual"><NumberInput value={cfg.riskFreeAnnual} min={0} max={0.2} step={0.005} onChange={(v) => setCfg({ ...cfg, riskFreeAnnual: Math.max(0, Math.min(0.2, v)) })} /></Field>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button type="button" className="btn" onClick={run} disabled={busy || !canRun}>{busy ? 'Ejecutando…' : app.study ? 'Volver a ejecutar' : 'Ejecutar backtest'}</button>
          <span className="small muted">Venue de ejecución {cfg.tradeVenue} · rangos candidatos {cfg.candidateRanks.join(', ')} · costes ×{cfg.costMultipliers.join(', ×')} en sensibilidad.</span>
        </div>
        {!canRun && <div style={{ marginTop: 8 }}><Alert kind="warn">Tu rol ({app.actor.role}) no puede ejecutar backtests.</Alert></div>}
        {error && <div style={{ marginTop: 8 }}><Alert kind="error" title="El backtest no se pudo completar.">{error}</Alert></div>}
      </Card>
      {busy && <Loading label="Simulando walk-forward con reentrenos CP, benchmarks y sensibilidad (≈10–20 s en segundo plano)…" />}
      {app.study && app.studyConfig && !busy && <Results r={app.study} config={app.studyConfig} />}
      {!app.study && !busy && <Alert kind="info">Ejecuta el backtest para ver resultados. Con datos DEMO la señal nunca puede quedar “validada”.</Alert>}
    </div>
  );
}
