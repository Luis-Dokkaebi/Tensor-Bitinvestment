/** Factor Discovery (CP / Tucker) and Experiment History sections. */
import { useState } from 'react';
import { useApp } from '../store';
import { Alert, Badge, Card, DataTable, Field, Loading, NumberInput, PageHeader, Stat, StatusBadge } from '../components';
import { BarList, Heatmap, LineChart } from '../charts';
import { date, dateTime, errorMessage, num, pct } from '../format';
import type { TensorSelection } from '../dataset';
import type { ExperimentRecord, ExperimentSpec } from '../../core/research/experiment';
import type { CPConfig } from '../../core/research/cp';
import type { Matrix } from '../../core/linalg';

const MODE_LABELS = ['activo', 'variable', 'tiempo', 'mercado'] as const;
const comp = (k: number) => `C${k + 1}`;

/** Factor matrix (I × R) to rows of numbers, truncated to `maxCols` columns. */
const cols = (m: Matrix, maxCols: number) => m.map((row) => row.slice(0, maxCols));

function CpFormula({ shape, rank }: { shape: readonly number[]; rank: number }) {
  const params = shape.reduce((s, d) => s + d, 0) * rank + rank;
  const cells = shape.reduce((p, d) => p * d, 1);
  return (
    <div className="stack">
      <div className="formula">X[a,f,t,v] ≈ Σ<sub>r=1..R</sub> λ<sub>r</sub> · A[a,r] · B[f,r] · C[t,r] · D[v,r]</div>
      <p className="small">
        Cada componente r es un patrón conjunto: qué activos (A), qué variables (B), cuándo (C) y en qué mercados (D) se mueven juntos. Con R = {rank} y forma {shape.join(' × ')} el modelo usa (Σ I<sub>n</sub>)·R + R = <strong>{params}</strong> parámetros para {cells.toLocaleString('es-MX')} celdas.
        Se ajusta por mínimos cuadrados alternados (ALS) con ridge: A ← X<sub>(1)</sub>(D⊙C⊙B)(G + ρI)<sup>−1</sup>, donde G es el producto de Hadamard de las Gram de los demás factores. Las celdas faltantes se imputan con la reconstrucción del paso anterior (EM) y el error se mide solo en celdas observadas.
      </p>
    </div>
  );
}

function TuckerFormula({ shape, ranks }: { shape: readonly number[]; ranks: readonly number[] }) {
  const params = ranks.reduce((p, r) => p * r, 1) + shape.reduce((s, d, i) => s + d * ranks[i], 0);
  return (
    <div className="stack">
      <div className="formula">X ≈ G ×<sub>1</sub> A ×<sub>2</sub> B ×<sub>3</sub> C ×<sub>4</sub> D</div>
      <p className="small">
        G es un núcleo de tamaño {ranks.join(' × ')} que permite interacciones entre factores de distintos modos (CP es el caso de núcleo diagonal). Parámetros: Π r<sub>n</sub> + Σ I<sub>n</sub> r<sub>n</sub> = <strong>{params}</strong>.
        Se estima con HOOI inicializado con HOSVD: cada factor es el subespacio dominante del desdoblamiento proyectado por los demás factores.
      </p>
    </div>
  );
}

function ExperimentMetrics({ r }: { r: ExperimentRecord }) {
  const matched = r.baselines[1];
  return (
    <div className="stack">
      <div className="grid cols-4">
        <Stat label="Error relativo (observadas)" value={pct(r.metrics.relError)} sub={`PCA mismo presupuesto: ${pct(matched?.relError)}`} />
        <Stat label="Error fuera de muestra (5% celdas)" value={pct(r.metrics.holdoutError)} sub={`PCA: ${pct(r.holdoutBaselineError)}`} />
        <Stat label="Parámetros / compresión" value={r.metrics.paramCount.toLocaleString('es-MX')} sub={`${num(r.metrics.compressionRatio, 1)}× menos que celdas`} />
        <Stat label="Estabilidad entre semillas" value={r.metrics.stabilityFms === null ? '—' : num(r.metrics.stabilityFms, 3)} sub="Factor Match Score (1 = idénticos)" />
        <Stat label="Iteraciones" value={r.metrics.iterations} sub={r.metrics.converged ? 'convergió (tol alcanzada)' : 'alcanzó maxIter sin converger'} />
        <Stat label="Coste de cómputo" value={`${num(r.metrics.elapsedMs, 0)} ms`} sub="ajuste principal en el navegador" />
        <Stat label="Hash del resultado" value={<span className="mono">{r.resultHash}</span>} sub={`dataset ${r.datasetVersion}`} />
        <Stat label="Forma" value={r.shape.join(' × ')} sub={r.modeLabels.join(' × ')} />
      </div>
      <Alert kind={r.metrics.holdoutError < r.holdoutBaselineError ? 'info' : 'warn'} title="Conclusión:">{r.conclusion}</Alert>
      <DataTable
        rows={[{ name: `${r.method.toUpperCase()} (este experimento)`, relError: r.metrics.relError, paramCount: r.metrics.paramCount }, ...r.baselines]}
        rowKey={(b) => b.name}
        caption="Comparación con baselines no tensoriales"
        columns={[
          { key: 'n', label: 'Modelo', render: (b) => b.name },
          { key: 'e', label: 'Error relativo', numeric: true, render: (b) => pct(b.relError) },
          { key: 'p', label: 'Parámetros', numeric: true, render: (b) => b.paramCount.toLocaleString('es-MX') },
        ]}
      />
    </div>
  );
}

export function FactorDiscovery() {
  const app = useApp();
  const ds = app.dataset;
  const T = ds?.labels.times.length ?? 0;
  const [method, setMethod] = useState<'cp' | 'tucker'>('cp');
  const [windowDays, setWindowDays] = useState(120);
  const [endDate, setEndDate] = useState(T);
  const [normCut, setNormCut] = useState(0.7);
  const [features, setFeatures] = useState<readonly number[]>(() => (ds ? ds.labels.features.map((_, i) => i).filter((i) => ds.labels.features[i] !== 'simple_return') : []));
  const [cp, setCp] = useState<CPConfig>({ rank: 3, maxIter: 80, tol: 1e-6, ridge: 1e-4, init: 'hosvd', seed: 7, signAnchorMode: 2 });
  const [seeds, setSeeds] = useState(2);
  const [ranks, setRanks] = useState<readonly number[]>([3, 4, 3, 2]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!ds) return null;
  const t1 = Math.min(T, Math.max(windowDays, endDate));
  const t0 = Math.max(0, t1 - windowDays);
  const assets = ds.labels.assets.map((_, i) => i);
  const venues = ds.labels.venues.map((_, i) => i);
  const shape = [assets.length, features.length, t1 - t0, venues.length];
  const selection: TensorSelection = { assets, features, venues, t0, t1, trainEnd: t0 + Math.round((t1 - t0) * normCut), normalization: 'zscore-train' };
  const last = app.lastExperiment;
  const canRun = app.allowed('run_experiment');

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const spec: ExperimentSpec =
        method === 'cp'
          ? { method: 'cp', config: cp, stabilitySeeds: Array.from({ length: seeds }, (_, i) => 101 + i) }
          : { method: 'tucker', config: { ranks: ranks.map((r, i) => Math.max(1, Math.min(r, shape[i]))), maxIter: 40, tol: 1e-6 } };
      await app.runExperiment(spec, selection, MODE_LABELS);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const rec = last?.output.record;
  const cpRes = last?.output.cp;
  const tk = last?.output.tucker;
  const R = cpRes ? cpRes.lambdas.length : 0;
  const compNames = Array.from({ length: R }, (_, k) => comp(k));

  return (
    <div className="stack">
      <PageHeader
        title="Factor Discovery"
        status={ds.dataStatus}
        lede="Descomposición CP o Tucker del tensor normalizado sin fuga temporal (estadísticas solo del tramo inicial de la ventana). Cada ejecución se compara con baselines matriciales con el mismo presupuesto de parámetros y se mide fuera de muestra."
      />
      <Card title="Configuración del experimento">
        <div className="fields">
          <Field label="Método">
            <select value={method} onChange={(e) => setMethod(e.target.value as 'cp' | 'tucker')}>
              <option value="cp">CP / PARAFAC (ALS)</option>
              <option value="tucker">Tucker (HOOI)</option>
            </select>
          </Field>
          <Field label="Ventana (días)" hint="10–365">
            <NumberInput value={windowDays} min={10} max={365} onChange={(v) => setWindowDays(Math.round(Math.max(10, Math.min(365, v))))} />
          </Field>
          <Field label="Fin de ventana">
            <input type="date" value={date(ds.labels.times[t1 - 1])} min={date(ds.labels.times[windowDays - 1])} max={date(ds.labels.times[T - 1])}
              onChange={(e) => { const i = ds.labels.times.indexOf(Date.parse(`${e.target.value}T00:00:00Z`)); if (i >= 0) setEndDate(i + 1); }} />
          </Field>
          <Field label="Corte de normalización" hint="fracción de la ventana usada para media/desv.">
            <NumberInput value={normCut} min={0.2} max={1} step={0.05} onChange={(v) => setNormCut(Math.max(0.2, Math.min(1, v)))} />
          </Field>
          {method === 'cp' ? (
            <>
              <Field label="Rango R" hint="1–8"><NumberInput value={cp.rank} min={1} max={8} onChange={(v) => setCp({ ...cp, rank: Math.round(Math.max(1, Math.min(8, v))) })} /></Field>
              <Field label="Ridge ρ"><NumberInput value={cp.ridge} min={0} step={0.0001} onChange={(v) => setCp({ ...cp, ridge: Math.max(0, v) })} /></Field>
              <Field label="Inicialización">
                <select value={cp.init} onChange={(e) => setCp({ ...cp, init: e.target.value as 'hosvd' | 'random' })}>
                  <option value="hosvd">HOSVD (determinista)</option>
                  <option value="random">Aleatoria (semilla)</option>
                </select>
              </Field>
              <Field label="Semilla"><NumberInput value={cp.seed} onChange={(v) => setCp({ ...cp, seed: Math.round(v) })} /></Field>
              <Field label="Iteraciones máx."><NumberInput value={cp.maxIter} min={5} max={500} onChange={(v) => setCp({ ...cp, maxIter: Math.round(Math.max(5, Math.min(500, v))) })} /></Field>
              <Field label="Tolerancia"><NumberInput value={cp.tol} min={0} step={0.000001} onChange={(v) => setCp({ ...cp, tol: Math.max(0, v) })} /></Field>
              <Field label="Semillas de estabilidad" hint="0–4 reinicios aleatorios"><NumberInput value={seeds} min={0} max={4} onChange={(v) => setSeeds(Math.round(Math.max(0, Math.min(4, v))))} /></Field>
            </>
          ) : (
            MODE_LABELS.map((m, i) => (
              <Field key={m} label={`Rango modo ${m}`} hint={`≤ ${shape[i]}`}>
                <NumberInput value={ranks[i]} min={1} max={shape[i]} onChange={(v) => setRanks(ranks.map((r, j) => (j === i ? Math.round(Math.max(1, Math.min(shape[i], v))) : r)))} />
              </Field>
            ))
          )}
        </div>
        <fieldset className="checks" style={{ border: 0, padding: 0, margin: '10px 0 0' }}>
          <legend className="small muted" style={{ marginBottom: 4 }}>Variables incluidas</legend>
          {ds.labels.features.map((f, i) => (
            <label key={f}>
              <input type="checkbox" checked={features.includes(i)} onChange={(e) => setFeatures((xs) => (e.target.checked ? [...xs, i].sort((a, b) => a - b) : xs.filter((x) => x !== i)))} />
              <code>{f}</code>
            </label>
          ))}
        </fieldset>
        <div className="row" style={{ marginTop: 12 }}>
          <button type="button" className="btn" onClick={run} disabled={busy || !canRun || features.length < 2}>{busy ? 'Calculando…' : 'Ejecutar experimento'}</button>
          <span className="small muted">Tensor {shape.join(' × ')} · {date(ds.labels.times[t0])} → {date(ds.labels.times[t1 - 1])} · normalización con datos hasta {date(ds.labels.times[selection.trainEnd - 1])}</span>
        </div>
        {!canRun && <div style={{ marginTop: 8 }}><Alert kind="warn">Tu rol ({app.actor.role}) no puede ejecutar experimentos. Cambia de rol en la cabecera.</Alert></div>}
        {features.length < 2 && <div style={{ marginTop: 8 }}><Alert kind="warn">Selecciona al menos 2 variables.</Alert></div>}
        {error && <div style={{ marginTop: 8 }}><Alert kind="error" title="El experimento no se pudo completar.">{error}</Alert></div>}
      </Card>
      <Card title="Qué calcula el modelo">{method === 'cp' ? <CpFormula shape={shape} rank={cp.rank} /> : <TuckerFormula shape={shape} ranks={ranks} />}</Card>
      {busy && <Loading label="Ajustando modelo, baselines y prueba fuera de muestra en segundo plano…" />}
      {rec && last && (
        <>
          <Card title={`Resultado · ${rec.method.toUpperCase()} · ${dateTime(rec.createdAt)}`} actions={<StatusBadge status={rec.dataStatus} />}>
            <ExperimentMetrics r={rec} />
          </Card>
          {cpRes && (
            <>
              <div className="grid cols-2">
                <Card><BarList title="Peso de cada componente (λ)" data={cpRes.lambdas.map((l, k) => ({ label: comp(k), value: l }))} format={(v) => num(v, 2)} demo caption="Escala del patrón; las columnas de cada factor tienen norma 1." /></Card>
                <Card><LineChart title="Convergencia ALS" x={cpRes.errorHistory.map((_, i) => i + 1)} series={[{ id: 'e', label: 'Error relativo', values: cpRes.errorHistory }]} xFormat={(v) => `it ${v}`} yFormat={(v) => pct(v)} height={180} /></Card>
              </div>
              <Card><Heatmap title="Variables × componentes (B)" rows={last.labels.features} cols={compNames} values={cpRes.factors[1]} format={(v) => num(v, 2)} demo caption="Cargas de cada variable. Signo y magnitud relativos dentro de la columna: azul negativo, rojo positivo." /></Card>
              <div className="grid cols-2">
                <Card><Heatmap title="Activos × componentes (A)" rows={last.labels.assets} cols={compNames} values={cpRes.factors[0]} format={(v) => num(v, 2)} demo /></Card>
                <Card><Heatmap title="Mercados × componentes (D)" rows={last.labels.venues} cols={compNames} values={cpRes.factors[3]} format={(v) => num(v, 2)} demo /></Card>
              </div>
              <Card>
                <LineChart title="Perfil temporal de cada componente (C)" x={last.labels.times} series={compNames.map((c, k) => ({ id: c, label: c, values: cpRes.factors[2].map((row) => row[k]) }))} xFormat={date} yFormat={(v) => num(v, 3)} zeroLine demo
                  caption="Intensidad del patrón en el tiempo. Un perfil que cambia de signo indica que el patrón se invierte en ese tramo." />
              </Card>
            </>
          )}
          {tk && (
            <>
              <div className="grid cols-2">
                <Card><Heatmap title="Variables × factores (B)" rows={last.labels.features} cols={tk.factors[1][0].map((_, k) => `F${k + 1}`)} values={cols(tk.factors[1], 6)} format={(v) => num(v, 2)} demo /></Card>
                <Card><Heatmap title="Activos × factores (A)" rows={last.labels.assets} cols={tk.factors[0][0].map((_, k) => `F${k + 1}`)} values={cols(tk.factors[0], 6)} format={(v) => num(v, 2)} demo /></Card>
              </div>
              <Card>
                <LineChart title="Factores temporales (C)" x={last.labels.times} series={tk.factors[2][0].map((_, k) => ({ id: `F${k + 1}`, label: `F${k + 1}`, values: tk.factors[2].map((row) => row[k]) }))} xFormat={date} yFormat={(v) => num(v, 3)} zeroLine demo />
                <p className="small muted">Energía capturada por el núcleo: {pct(tk.energyCaptured)} · núcleo {tk.core.shape.join(' × ')}.</p>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}

function specFromRecord(r: ExperimentRecord): { spec: ExperimentSpec; selection: TensorSelection } | null {
  const p = r.params as Record<string, unknown>;
  const selection = p.selection as TensorSelection | undefined;
  if (!selection) return null;
  if (r.method === 'cp') {
    const { stabilitySeeds, selection: _s, ...config } = p;
    void _s;
    return { spec: { method: 'cp', config: config as unknown as CPConfig, stabilitySeeds: (stabilitySeeds as number[]) ?? [] }, selection };
  }
  return { spec: { method: 'tucker', config: { ranks: p.ranks as number[], maxIter: p.maxIter as number, tol: p.tol as number } }, selection };
}

export function ExperimentHistory() {
  const app = useApp();
  const [selected, setSelected] = useState<number | null>(null);
  const [repro, setRepro] = useState<{ idx: number; status: 'running' | 'same' | 'different' | 'error'; detail: string } | null>(null);
  const rows = [...app.experiments].map((r, i) => ({ r, i })).reverse();
  const sel = selected !== null ? app.experiments[selected] : null;

  const reproduce = async (idx: number) => {
    const r = app.experiments[idx];
    const s = specFromRecord(r);
    if (!s) {
      setRepro({ idx, status: 'error', detail: 'El registro no guarda la selección del tensor; no es reproducible desde la UI.' });
      return;
    }
    setRepro({ idx, status: 'running', detail: '' });
    try {
      const out = await app.runExperiment(s.spec, s.selection, r.modeLabels);
      const same = out.record.resultHash === r.resultHash && out.record.datasetVersion === r.datasetVersion;
      setRepro({ idx, status: same ? 'same' : 'different', detail: `hash original ${r.resultHash} · nuevo ${out.record.resultHash}` });
    } catch (e) {
      setRepro({ idx, status: 'error', detail: errorMessage(e) });
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(app.experiments, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tensor-experiments-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="stack">
      <PageHeader title="Experiment History" lede="Registro de experimentos: versión del dataset, parámetros, semillas, error, estabilidad, coste, baselines y hash del resultado. Reproducir vuelve a ejecutar con los mismos parámetros y compara el hash." />
      <Card
        title={`Experimentos (${app.experiments.length})`}
        actions={
          <div className="row">
            <button type="button" className="btn secondary small" onClick={exportJson} disabled={!app.experiments.length}>Exportar JSON</button>
            <button type="button" className="btn secondary small" onClick={() => { if (window.confirm('¿Borrar el historial local de experimentos? La bitácora de auditoría no se borra.')) app.clearExperiments(); }} disabled={!app.experiments.length}>Borrar historial</button>
          </div>
        }
      >
        {app.experiments.length === 0 ? (
          <p className="muted">Aún no hay experimentos. Ejecuta uno en Factor Discovery.</p>
        ) : (
          <DataTable
            rows={rows}
            rowKey={({ r, i }) => `${r.id}-${i}`}
            onRowClick={({ i }) => setSelected(i)}
            selectedKey={selected !== null ? `${app.experiments[selected]?.id}-${selected}` : null}
            columns={[
              { key: 'd', label: 'Fecha', render: ({ r }) => dateTime(r.createdAt) },
              { key: 'm', label: 'Método', render: ({ r }) => r.method.toUpperCase() },
              { key: 'p', label: 'Rango', render: ({ r }) => (r.method === 'cp' ? `R=${String((r.params as { rank?: number }).rank)}` : String((r.params as { ranks?: number[] }).ranks?.join('×'))) },
              { key: 's', label: 'Forma', render: ({ r }) => r.shape.join('×') },
              { key: 'e', label: 'Error', numeric: true, render: ({ r }) => pct(r.metrics.relError) },
              { key: 'h', label: 'Fuera de muestra vs PCA', numeric: true, render: ({ r }) => `${pct(r.metrics.holdoutError)} / ${pct(r.holdoutBaselineError)}` },
              { key: 'st', label: 'Estab.', numeric: true, render: ({ r }) => (r.metrics.stabilityFms === null ? '—' : num(r.metrics.stabilityFms, 2)) },
              { key: 'x', label: 'Hash', render: ({ r }) => <code>{r.resultHash}</code> },
              { key: 'ds', label: 'Datos', render: ({ r }) => <StatusBadge status={r.dataStatus} /> },
            ]}
          />
        )}
      </Card>
      {sel && selected !== null && (
        <Card
          title={`Detalle · ${sel.id}`}
          actions={<button type="button" className="btn small" onClick={() => reproduce(selected)} disabled={repro?.status === 'running' || !app.allowed('run_experiment')}>Reproducir</button>}
        >
          {repro && repro.idx === selected && (
            <div style={{ marginBottom: 10 }}>
              {repro.status === 'running' && <Loading label="Reejecutando…" />}
              {repro.status === 'same' && <Badge severity="good">Reproducido: mismo hash ({repro.detail})</Badge>}
              {repro.status === 'different' && <Badge severity="critical">Hash distinto: {repro.detail}</Badge>}
              {repro.status === 'error' && <Alert kind="error">{repro.detail}</Alert>}
            </div>
          )}
          <ExperimentMetrics r={sel} />
          <details style={{ marginTop: 10 }}>
            <summary>Parámetros completos</summary>
            <pre className="mono small" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(sel.params, null, 2)}</pre>
          </details>
        </Card>
      )}
    </div>
  );
}
