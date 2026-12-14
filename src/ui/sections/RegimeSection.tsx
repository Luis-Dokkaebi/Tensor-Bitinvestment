/** Regime Detection: probabilistic regime estimate with smoothing and hysteresis. */
import { useMemo, useState } from 'react';
import { useApp } from '../store';
import { Alert, Card, DataTable, Field, NumberInput, PageHeader, Stat } from '../components';
import { BarList, CategoryStrip, Heatmap, LineChart, SERIES_COLORS, StackedArea } from '../charts';
import { date, num, pct } from '../format';
import { DEFAULT_REGIME_CONFIG, detectRegimes, REGIME_LABELS, REGIME_ORDER, REGIME_WEIGHTS, SIGNAL_LABELS, type RegimeConfig, type SignalName } from '../../core/regime/regime';
import { fiber } from '../../core/engine/builder';

const REGIME_COLOR: Record<string, string> = Object.fromEntries(REGIME_ORDER.map((r, i) => [r, SERIES_COLORS[i]]));
const SIGNALS = Object.keys(SIGNAL_LABELS) as SignalName[];

export function RegimeDetection() {
  const { dataset: ds, truth } = useApp();
  const [cfg, setCfg] = useState<RegimeConfig>(DEFAULT_REGIME_CONFIG);
  const summary = useMemo(() => (ds ? detectRegimes(ds, cfg, truth) : null), [ds, cfg, truth]);
  const btc = useMemo(() => (ds ? fiber(ds, 0, ds.labels.features.indexOf('close'), 0) : []), [ds]);
  if (!ds || !summary) return null;
  const x = ds.labels.times;
  const est = summary.estimates;
  const last = [...est].reverse().find((e) => e.label);
  const gt = summary.groundTruth;

  return (
    <div className="stack">
      <PageHeader
        title="Regime Detection"
        status={ds.dataStatus}
        lede="Estimación probabilística del régimen (alcista, bajista, lateral, alta volatilidad, estrés de liquidez) a partir de señales normalizadas con historia estrictamente pasada. No es una certeza: cada día tiene una distribución de probabilidad."
      />
      <Card title="Modelo">
        <div className="formula">P(régimen = k | s<sub>t</sub>) = softmax<sub>k</sub>( (b<sub>k</sub> + Σ<sub>j</sub> w<sub>k,j</sub> · z<sub>j,t</sub>) / τ )</div>
        <p className="small" style={{ marginTop: 8 }}>
          z<sub>j,t</sub> son z-scores expansivos (solo datos ≤ t) de: {SIGNALS.map((s) => SIGNAL_LABELS[s]).join(', ')}. Las probabilidades se suavizan con una media exponencial
          (p̃<sub>t</sub> = α·p̃<sub>t−1</sub> + (1−α)·p<sub>t</sub>) y la etiqueta solo cambia si el nuevo régimen supera al actual por el margen de histéresis. Esto reduce cambios espurios a costa de reaccionar más tarde.
        </p>
        <div className="fields" style={{ marginTop: 8 }}>
          <Field label="Temperatura τ"><NumberInput value={cfg.temperature} min={0.2} max={5} step={0.1} onChange={(v) => setCfg({ ...cfg, temperature: Math.max(0.2, Math.min(5, v)) })} /></Field>
          <Field label="Suavizado α" hint="0 = sin suavizado"><NumberInput value={cfg.smoothing} min={0} max={0.95} step={0.05} onChange={(v) => setCfg({ ...cfg, smoothing: Math.max(0, Math.min(0.95, v)) })} /></Field>
          <Field label="Histéresis"><NumberInput value={cfg.hysteresis} min={0} max={0.5} step={0.05} onChange={(v) => setCfg({ ...cfg, hysteresis: Math.max(0, Math.min(0.5, v)) })} /></Field>
          <Field label="Historia mínima (días)"><NumberInput value={cfg.minHistory} min={20} max={200} onChange={(v) => setCfg({ ...cfg, minHistory: Math.round(Math.max(20, Math.min(200, v))) })} /></Field>
        </div>
      </Card>
      <div className="grid cols-4">
        <Stat label="Régimen más probable (último)" value={last?.label ? REGIME_LABELS[last.label] : '—'} sub={last ? `${date(last.timestamp)} · probabilidad ${pct(last.confidence, 0)}` : ''} />
        <Stat label="Cambios (sin / con suavizado)" value={`${summary.rawSwitches} / ${summary.smoothedSwitches}`} sub="cambios de etiqueta en todo el periodo" />
        <Stat label="Ida y vuelta < 5 días" value={summary.flipFlops} sub={`permanencia media ${num(summary.meanDwell, 1)} días`} />
        <Stat label="Acierto vs régimen verdadero" value={gt ? pct(gt.accuracy, 0) : '—'} sub={gt ? `Brier ${num(gt.brier, 3)} (azar ≈ 0,80) · solo medible en DEMO` : 'no disponible con datos reales'} />
      </div>
      {gt && gt.accuracy < 0.5 && (
        <Alert kind="warn" title="Lectura honesta:">
          el detector heurístico acierta {pct(gt.accuracy, 0)} de los días frente al régimen que generó el simulador. Es mejor que el azar (20%) pero no fiable para decisiones; los pesos no se ajustaron a la verdad para no sobreajustar.
        </Alert>
      )}
      <Card><LineChart title="BTC · cierre (DEMO-SPOT-A)" x={x} series={[{ id: 'btc', label: 'BTC', values: btc }]} xFormat={date} yFormat={(v) => num(v, 0)} height={170} demo /></Card>
      <Card>
        <StackedArea title="Probabilidad por régimen (suavizada)" x={x} xFormat={date} demo
          series={REGIME_ORDER.map((r) => ({ id: r, label: REGIME_LABELS[r], color: REGIME_COLOR[r], values: est.map((e) => (e.probabilities ? e.probabilities[r] : null)) }))}
          caption={`Los primeros ${cfg.minHistory} días no tienen estimación: no hay historia suficiente para normalizar sin mirar al futuro.`} />
        <CategoryStrip title="Etiqueta estimada" x={x} labels={est.map((e) => e.label)} colors={REGIME_COLOR} names={REGIME_LABELS} xFormat={date} />
        {truth.length > 0 && <CategoryStrip title="Régimen verdadero del simulador (solo DEMO)" x={x} labels={truth} colors={REGIME_COLOR} names={REGIME_LABELS} xFormat={date} />}
      </Card>
      <div className="grid cols-2">
        <Card>
          <BarList title="Días por régimen estimado" data={REGIME_ORDER.map((r) => ({ label: REGIME_LABELS[r], value: summary.distribution[r], color: REGIME_COLOR[r] }))} format={(v) => pct(v, 0)} demo />
        </Card>
        <Card title="Por qué (último día)">
          {last?.signals && last.contributions ? (
            <DataTable
              rows={SIGNALS}
              rowKey={(s) => s}
              columns={[
                { key: 's', label: 'Señal', render: (s) => SIGNAL_LABELS[s] },
                { key: 'z', label: 'z (pasado)', numeric: true, render: (s) => num(last.signals?.[s], 2) },
                { key: 'w', label: `Peso en ${last.label ? REGIME_LABELS[last.label] : ''}`, numeric: true, render: (s) => (last.label ? num(REGIME_WEIGHTS[last.label][s], 2) : '—') },
                { key: 'c', label: 'Contribución', numeric: true, render: (s) => num(last.contributions?.[s], 2) },
              ]}
            />
          ) : (
            <p className="muted">Sin estimación.</p>
          )}
        </Card>
      </div>
      {gt && (
        <Card>
          <Heatmap title="Matriz de confusión (filas: verdadero · columnas: estimado)" rows={REGIME_ORDER.map((r) => REGIME_LABELS[r])} cols={REGIME_ORDER.map((r) => REGIME_LABELS[r])}
            values={REGIME_ORDER.map((t) => REGIME_ORDER.map((p) => gt.confusion[t][p]))} scale="sequential" format={(v) => String(Math.round(v))} demo
            caption="Recuento de días. Solo existe porque el simulador conoce el régimen que usó; con datos reales no hay verdad de referencia." />
        </Card>
      )}
    </div>
  );
}
