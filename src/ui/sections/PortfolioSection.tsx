/** Portfolio Decision Engine and FX Shield labs. */
import { useMemo, useState } from 'react';
import { useApp } from '../store';
import { Alert, Badge, Card, DataTable, Field, NumberInput, PageHeader, Stat, StatusBadge } from '../components';
import { BarList, LineChart, SERIES_COLORS } from '../charts';
import { errorMessage, num, pct, signedPct } from '../format';
import { proposePortfolio, TARGET_VOL, type PortfolioLimits, type RiskProfile } from '../../core/portfolio/portfolio';
import { analyzeFx, validateFxInput, type FxInput } from '../../core/fx/fxShield';

function PortfolioLab() {
  const app = useApp();
  const ds = app.dataset;
  const [profile, setProfile] = useState<RiskProfile>('moderado');
  const [limits, setLimits] = useState<PortfolioLimits>({ maxWeight: 0.35, maxGross: 1, minCash: 0.05, maxVenueShare: 0.6 });
  const [lookback, setLookback] = useState(90);
  const [tilt, setTilt] = useState(0.5);
  const [notice, setNotice] = useState<string | null>(null);

  const study = app.study;
  const signal = study?.signal ?? null;
  const approved = !!signal && app.governance.approvals.some((a) => a.signalId === signal.id && a.purpose === 'activation' && a.state === 'approved');
  const favoured = useMemo(() => {
    if (!study || !ds) return [] as string[];
    const w = study.test.tensor.sim.weights;
    const lastW = w[w.length - 1] ?? [];
    return ds.labels.assets.filter((_, i) => (lastW[i] ?? 0) > 0);
  }, [study, ds]);

  const result = useMemo(() => {
    if (!ds) return null;
    try {
      const proposal = proposePortfolio(ds, {
        profile,
        limits,
        current: {},
        signals: signal ? [{ id: signal.id, status: signal.status, approved, favoured, tilt }] : [],
        lookbackDays: lookback,
        portfolioUsd: 1_000_000,
        venueAllocation: { 'DEMO-SPOT-A': 0.5, 'DEMO-SPOT-B': 0.5 },
      });
      return { proposal, error: null };
    } catch (e) {
      return { proposal: null, error: errorMessage(e) };
    }
  }, [ds, profile, limits, lookback, tilt, signal, approved, favoured]);

  if (!ds || !result) return null;
  const p = result.proposal;
  const submit = () => {
    if (!p) return;
    app.audit('portfolio.proposed', `perfil-${profile}`, { weights: p.weights, cash: p.cash, exAnteVol: p.exAnteVol, status: p.status, datasetVersion: ds.version });
    setNotice('Propuesta registrada en la bitácora para revisión humana. No se generó ninguna orden.');
  };

  return (
    <div className="stack">
      <Card title="Perfil y límites">
        <div className="fields">
          <Field label="Perfil de riesgo">
            <select value={profile} onChange={(e) => setProfile(e.target.value as RiskProfile)}>
              {(Object.keys(TARGET_VOL) as RiskProfile[]).map((k) => <option key={k} value={k}>{k} (vol. objetivo {pct(TARGET_VOL[k], 0)})</option>)}
            </select>
          </Field>
          <Field label="Peso máx. por activo"><NumberInput value={limits.maxWeight} min={0.05} max={1} step={0.05} onChange={(v) => setLimits({ ...limits, maxWeight: Math.max(0.05, Math.min(1, v)) })} /></Field>
          <Field label="Exposición bruta máx."><NumberInput value={limits.maxGross} min={0.1} max={1} step={0.05} onChange={(v) => setLimits({ ...limits, maxGross: Math.max(0.1, Math.min(1, v)) })} /></Field>
          <Field label="Efectivo mínimo"><NumberInput value={limits.minCash} min={0} max={0.9} step={0.05} onChange={(v) => setLimits({ ...limits, minCash: Math.max(0, Math.min(0.9, v)) })} /></Field>
          <Field label="Ventana de estimación (días)"><NumberInput value={lookback} min={30} max={365} onChange={(v) => setLookback(Math.round(Math.max(30, Math.min(365, v))))} /></Field>
          <Field label="Inclinación por señal" hint="solo si la señal está validada y aprobada"><NumberInput value={tilt} min={0} max={1} step={0.1} onChange={(v) => setTilt(Math.max(0, Math.min(1, v)))} /></Field>
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>
          Señal disponible: {signal ? <>{signal.id} · <Badge severity={signal.status === 'validada' ? 'good' : 'warning'}>{signal.status}</Badge> · {approved ? 'aprobada para activación' : 'sin aprobación de activación'}</> : 'ninguna (ejecuta un backtest)'}.
        </p>
      </Card>
      {result.error && <Alert kind="error" title="No se pudo construir la propuesta.">{result.error}</Alert>}
      {p && (
        <>
          <div className="grid cols-4">
            <Stat label="Estado" value={<Badge severity="warning">requiere revisión humana</Badge>} sub={p.status} />
            <Stat label="Volatilidad ex-ante" value={pct(p.exAnteVol)} sub={`objetivo ${pct(p.targetVol)}`} />
            <Stat label="Efectivo" value={pct(p.cash)} sub={`mínimo ${pct(limits.minCash, 0)}`} />
            <Stat label="VaR 95% 1d (propuesta)" value={pct(p.risk.portfolio.var95, 2)} sub={`ES ${pct(p.risk.portfolio.es95, 2)}`} />
          </div>
          {p.alerts.length > 0 && <Alert kind="warn" title="Notas:"><ul>{p.alerts.map((a) => <li key={a}>{a}</li>)}</ul></Alert>}
          <div className="grid cols-2">
            <Card><BarList title="Pesos propuestos" data={[...Object.entries(p.weights).map(([k, v], i) => ({ label: k, value: v, color: SERIES_COLORS[i] })), { label: 'Efectivo', value: p.cash, color: '#9aa3af' }]} format={(v) => pct(v)} demo /></Card>
            <Card><BarList title="Contribución al riesgo" data={Object.entries(p.riskContributions).map(([k, v], i) => ({ label: k, value: v, color: SERIES_COLORS[i] }))} format={(v) => pct(v)} demo caption="Fracción de la varianza de la cartera explicada por cada activo." /></Card>
          </div>
          <Card title="Cambios frente a la cartera actual (vacía)" actions={<button type="button" className="btn small" onClick={submit}>Enviar a revisión</button>}>
            <DataTable rows={p.trades} rowKey={(t) => t.asset} columns={[
              { key: 'a', label: 'Activo', render: (t) => t.asset },
              { key: 'f', label: 'Actual', numeric: true, render: (t) => pct(t.from) },
              { key: 't', label: 'Propuesto', numeric: true, render: (t) => pct(t.to) },
              { key: 'd', label: 'Cambio', numeric: true, render: (t) => signedPct(t.delta) },
            ]} />
            <p className="small muted" style={{ marginTop: 6 }}>Método: {p.method}</p>
            {notice && <div style={{ marginTop: 8 }}><Alert kind="info">{notice}</Alert></div>}
          </Card>
        </>
      )}
    </div>
  );
}

const DEFAULT_FX: FxInput = {
  baseCcy: 'MXN',
  exposureCcy: 'USD',
  amount: 250_000,
  direction: 'receivable',
  maturityDays: 90,
  spot: 18.5,
  volAnnual: 0.12,
  baseRate: 0.09,
  exposureRate: 0.04,
  hedgeRatio: 0.5,
  shocks: [-0.15, -0.1, -0.05, -0.02, 0, 0.02, 0.05, 0.1, 0.15],
};

function FxShield() {
  const [input, setInput] = useState<FxInput>(DEFAULT_FX);
  const errors = validateFxInput(input);
  const result = useMemo(() => (validateFxInput(input).length ? null : analyzeFx(input)), [input]);
  const set = <K extends keyof FxInput>(k: K, v: FxInput[K]) => setInput({ ...input, [k]: v });
  const fmtBase = (v: number) => `${num(v, 0)} ${input.baseCcy}`;

  return (
    <div className="stack">
      <Alert kind="warn">Spot, volatilidad y tasas son <strong>valores de ejemplo</strong>, no cotizaciones. Introduce los tuyos; no hay feed FX conectado.</Alert>
      <Card title="Exposición">
        <div className="fields">
          <Field label="Moneda base"><input value={input.baseCcy} maxLength={3} onChange={(e) => set('baseCcy', e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} /></Field>
          <Field label="Moneda expuesta"><input value={input.exposureCcy} maxLength={3} onChange={(e) => set('exposureCcy', e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} /></Field>
          <Field label="Monto (moneda expuesta)"><NumberInput value={input.amount} min={0} step={10000} onChange={(v) => set('amount', v)} /></Field>
          <Field label="Flujo">
            <select value={input.direction} onChange={(e) => set('direction', e.target.value as FxInput['direction'])}>
              <option value="receivable">Por cobrar</option>
              <option value="payable">Por pagar</option>
            </select>
          </Field>
          <Field label="Vencimiento (días)"><NumberInput value={input.maturityDays} min={1} max={730} onChange={(v) => set('maturityDays', Math.round(v))} /></Field>
          <Field label={`Spot (${input.baseCcy} por ${input.exposureCcy})`}><NumberInput value={input.spot} min={0} step={0.01} onChange={(v) => set('spot', v)} /></Field>
          <Field label="Volatilidad anual"><NumberInput value={input.volAnnual} min={0} max={2} step={0.01} onChange={(v) => set('volAnnual', v)} /></Field>
          <Field label={`Tasa ${input.baseCcy} (anual simple)`}><NumberInput value={input.baseRate} step={0.005} onChange={(v) => set('baseRate', v)} /></Field>
          <Field label={`Tasa ${input.exposureCcy}`}><NumberInput value={input.exposureRate} step={0.005} onChange={(v) => set('exposureRate', v)} /></Field>
          <Field label="Ratio de cobertura"><NumberInput value={input.hedgeRatio} min={0} max={1} step={0.1} onChange={(v) => set('hedgeRatio', v)} /></Field>
        </div>
        {errors.length > 0 && <div style={{ marginTop: 8 }}><Alert kind="error" title="Revisa los datos:"><ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul></Alert></div>}
      </Card>
      {result && (
        <>
          <div className="grid cols-4">
            <Stat label="Exposición en moneda base" value={fmtBase(result.exposureBase)} sub={`sensibilidad ${fmtBase(result.sensitivityPer1Pct)} por 1% de movimiento`} />
            <Stat label="VaR 95% al vencimiento" value={fmtBase(result.var95Base)} sub="normal, volatilidad supuesta" />
            <Stat label="Forward teórico (CIP)" value={num(result.forwardRate, 4)} sub={`puntos forward ${num(result.forwardPoints, 4)}`} />
            <Stat label={`Opción ${result.optionType === 'put' ? 'put' : 'call'} ATM-forward`} value={fmtBase(result.optionPremiumBase)} sub={`prima teórica (Garman-Kohlhagen), strike ${num(result.optionStrike, 4)}`} />
          </div>
          <Card>
            <LineChart title={`P&L al vencimiento según movimiento del ${input.exposureCcy}`} x={result.scenarios.map((s) => s.shock)} xFormat={(v) => signedPct(v, 0)} yFormat={(v) => num(v, 0)} zeroLine
              series={[
                { id: 'u', label: 'Sin cobertura', values: result.scenarios.map((s) => s.unhedgedPnl) },
                { id: 'f', label: `Forward ${pct(input.hedgeRatio, 0)}`, values: result.scenarios.map((s) => s.forwardHedgedPnl) },
                { id: 'o', label: `Opción ${pct(input.hedgeRatio, 0)} (neto de prima)`, values: result.scenarios.map((s) => s.optionHedgedPnl) },
              ]}
              caption={`P&L en ${input.baseCcy} frente a convertir al spot de hoy. Escenarios hipotéticos.`} />
          </Card>
          <div className="grid cols-2">
            <Card title="Ideas de cobertura a evaluar">
              <ul style={{ margin: 0, paddingLeft: 18 }}>{result.hedgeIdeas.map((h) => <li key={h} style={{ marginBottom: 4 }}>{h}</li>)}</ul>
            </Card>
            <Card title="Límites">
              <p className="small">{result.disclaimer}</p>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

export function PortfolioScenarios() {
  const { dataset: ds } = useApp();
  const [tab, setTab] = useState<'portfolio' | 'fx'>('portfolio');
  if (!ds) return null;
  return (
    <div className="stack">
      <PageHeader
        title="Portfolio Scenarios"
        status={ds.dataStatus}
        lede="Portfolio Decision Engine: propuesta de asignación por perfil y límites, con riesgo y contribuciones, siempre pendiente de revisión humana. FX Shield: exposición cambiaria, forwards, opciones y escenarios."
      />
      <div className="row" role="tablist" aria-label="Laboratorio">
        <button type="button" role="tab" aria-selected={tab === 'portfolio'} className={`btn ${tab === 'portfolio' ? '' : 'secondary'}`} onClick={() => setTab('portfolio')}>Portfolio Decision Engine</button>
        <button type="button" role="tab" aria-selected={tab === 'fx'} className={`btn ${tab === 'fx' ? '' : 'secondary'}`} onClick={() => setTab('fx')}>FX Shield</button>
        {tab === 'portfolio' && <StatusBadge status={ds.dataStatus} />}
      </div>
      {tab === 'portfolio' ? <PortfolioLab /> : <FxShield />}
    </div>
  );
}
