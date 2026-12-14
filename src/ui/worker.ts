/**
 * Web Worker for the heavy, deterministic computations (decomposition
 * experiments and the walk-forward backtest study) so the UI stays responsive.
 */
import { normalizeDataset, selectSubtensor } from '../core/engine/normalize';
import type { TensorDataset } from '../core/engine/builder';
import { runExperiment, type ExperimentSpec, type ExperimentOutput } from '../core/research/experiment';
import { runStudy, type StudyConfig, type StudyResult } from '../core/backtest/study';
import { detectRegimes } from '../core/regime/regime';
import { loadDemoDataset, type TensorSelection } from './dataset';

export type WorkerRequest =
  | { readonly reqId: number; readonly type: 'experiment'; readonly spec: ExperimentSpec; readonly selection: TensorSelection; readonly modeLabels: readonly string[] }
  | { readonly reqId: number; readonly type: 'study'; readonly config: StudyConfig };

export type WorkerResponse =
  | { readonly reqId: number; readonly ok: true; readonly type: 'experiment'; readonly result: ExperimentOutput }
  | { readonly reqId: number; readonly ok: true; readonly type: 'study'; readonly result: StudyResult }
  | { readonly reqId: number; readonly ok: false; readonly error: string };

let cached: Promise<TensorDataset> | null = null;
const dataset = (): Promise<TensorDataset> => (cached ??= loadDemoDataset());

async function handle(req: WorkerRequest): Promise<WorkerResponse> {
  const ds = await dataset();
  if (req.type === 'experiment') {
    const s = req.selection;
    if (s.t1 - s.t0 < 10) throw new Error('La ventana temporal debe tener al menos 10 periodos.');
    if (!s.assets.length || !s.features.length || !s.venues.length) throw new Error('Selecciona al menos un activo, una variable y un mercado.');
    const norm = normalizeDataset(ds, { method: s.normalization, trainEnd: s.trainEnd });
    const times = Array.from({ length: s.t1 - s.t0 }, (_, i) => s.t0 + i);
    const x = selectSubtensor(norm.tensor, [s.assets, s.features, times, s.venues]);
    const result = runExperiment(x, req.spec, { datasetVersion: ds.version, dataStatus: ds.dataStatus, modeLabels: [...req.modeLabels], selection: { ...s } });
    return { reqId: req.reqId, ok: true, type: 'experiment', result };
  }
  const regime = detectRegimes(ds);
  const result = runStudy(ds, req.config, regime.estimates.map((e) => e.label));
  return { reqId: req.reqId, ok: true, type: 'study', result };
}

interface WorkerScope {
  onmessage: ((ev: MessageEvent<WorkerRequest>) => void) | null;
  postMessage(message: WorkerResponse): void;
}
const ctx = self as unknown as WorkerScope;
ctx.onmessage = (ev: MessageEvent<WorkerRequest>) => {
  const req = ev.data;
  handle(req)
    .then((res) => ctx.postMessage(res))
    .catch((e: unknown) => ctx.postMessage({ reqId: req.reqId, ok: false, error: e instanceof Error ? e.message : 'Error inesperado en el cálculo.' } satisfies WorkerResponse));
};
