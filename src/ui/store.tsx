/**
 * Application state: DEMO dataset, derived analytics, experiment registry,
 * governance (persisted in localStorage) and the worker client.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { TensorDataset } from '../core/engine/builder';
import { generateDemoMarket, type RegimeId } from '../core/data/demo';
import { detectRegimes, type RegimeSummary } from '../core/regime/regime';
import { computeRisk, type RiskConfig, type RiskReport } from '../core/risk/risk';
import type { ExperimentOutput, ExperimentRecord, ExperimentSpec } from '../core/research/experiment';
import type { StudyConfig, StudyResult } from '../core/backtest/study';
import {
  appendAudit,
  can,
  initialGovernance,
  verifyAuditChain,
  type Actor,
  type GovernanceRepository,
  type GovernanceState,
  type Permission,
  type Transition,
} from '../core/governance/governance';
import { loadDemoDataset, type TensorSelection } from './dataset';
import type { WorkerRequest, WorkerResponse } from './worker';
import { errorMessage } from './format';

export const ACTORS: readonly Actor[] = [
  { id: 'u-ana', name: 'Ana · Investigación', role: 'researcher', kind: 'human' },
  { id: 'u-bruno', name: 'Bruno · Riesgo', role: 'risk_manager', kind: 'human' },
  { id: 'u-carla', name: 'Carla · Aprobación', role: 'approver', kind: 'human' },
  { id: 'u-admin', name: 'Admin', role: 'admin', kind: 'human' },
  { id: 'u-obs', name: 'Observador', role: 'viewer', kind: 'human' },
  { id: 'agent-backtesting', name: 'Agente Backtesting', role: 'researcher', kind: 'agent' },
];

export const DEFAULT_RISK_CONFIG: Omit<RiskConfig, 'positions'> = {
  venueAllocation: { 'DEMO-SPOT-A': 0.65, 'DEMO-SPOT-B': 0.35 },
  portfolioUsd: 1_000_000,
  windowDays: 180,
  participationLimit: 0.01,
  maxVenueShare: 0.6,
  maxAssetWeight: 0.3,
};

export const INITIAL_CONFIG = {
  tensor: 'X[activo, variable, tiempo, mercado] · 1d',
  normalization: 'zscore-train',
  cpRank: 3,
  costs: { feeBps: 10, impactCoef: 0.7 },
  riskLimits: { maxVenueShare: 0.6, maxAssetWeight: 0.3 },
} as const;

const GOV_KEY = 'tbi.governance.v1';
const EXP_KEY = 'tbi.experiments.v1';
const ACTOR_KEY = 'tbi.actor.v1';
const nowIso = (): string => new Date().toISOString();

function isGovernanceState(x: unknown): x is GovernanceState {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  return Array.isArray(o.auditLog) && Array.isArray(o.signals) && Array.isArray(o.approvals) && Array.isArray(o.configVersions) && typeof o.paused === 'boolean';
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): string | null {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return null;
  } catch (e) {
    return `No se pudo guardar en el almacenamiento local: ${errorMessage(e)}`;
  }
}

/** localStorage-backed repository; rejects malformed state instead of trusting it. */
export function localStorageRepository(key = GOV_KEY): GovernanceRepository {
  return {
    load: () => {
      const v = readJson(key);
      return isGovernanceState(v) ? v : null;
    },
    save: (s) => {
      const e = writeJson(key, s);
      if (e) throw new Error(e);
    },
  };
}

function loadExperiments(): ExperimentRecord[] {
  const v = readJson(EXP_KEY);
  if (!Array.isArray(v)) return [];
  return v.filter((r): r is ExperimentRecord => !!r && typeof r === 'object' && typeof (r as ExperimentRecord).id === 'string' && typeof (r as ExperimentRecord).resultHash === 'string');
}

export interface LastExperiment {
  readonly output: ExperimentOutput;
  readonly selection: TensorSelection;
  readonly labels: { readonly assets: readonly string[]; readonly features: readonly string[]; readonly times: readonly number[]; readonly venues: readonly string[] };
}

interface AppState {
  readonly dataset: TensorDataset | null;
  readonly loadError: string | null;
  readonly truth: readonly RegimeId[];
  readonly regime: RegimeSummary | null;
  readonly risk: RiskReport | null;
  readonly experiments: readonly ExperimentRecord[];
  readonly lastExperiment: LastExperiment | null;
  readonly study: StudyResult | null;
  readonly studyConfig: StudyConfig | null;
  readonly governance: GovernanceState;
  readonly chainBreak: number;
  readonly actor: Actor;
  readonly storageNotice: string | null;
  setActor(id: string): void;
  allowed(perm: Permission): boolean;
  /** Applies a governance transition; returns an error message or null. */
  transact(fn: (state: GovernanceState, actor: Actor, at: string) => Transition): string | null;
  audit(action: string, target: string, details: Record<string, unknown>): void;
  runExperiment(spec: ExperimentSpec, selection: TensorSelection, modeLabels: readonly string[]): Promise<ExperimentOutput>;
  runStudy(config: StudyConfig): Promise<StudyResult>;
  clearExperiments(): void;
}

const Ctx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp debe usarse dentro de <AppProvider>.');
  return v;
}

type RequestBody = WorkerRequest extends infer R ? (R extends WorkerRequest ? Omit<R, 'reqId'> : never) : never;

function useWorker() {
  const ref = useRef<Worker | null>(null);
  const pending = useRef(new Map<number, { resolve: (r: WorkerResponse) => void; reject: (e: Error) => void }>());
  const seq = useRef(0);
  useEffect(() => {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const waiting = pending.current;
    w.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      const p = waiting.get(ev.data.reqId);
      if (!p) return;
      waiting.delete(ev.data.reqId);
      p.resolve(ev.data);
    };
    w.onerror = (ev) => {
      for (const p of waiting.values()) p.reject(new Error(`El cálculo en segundo plano falló: ${ev.message || 'error desconocido'}.`));
      waiting.clear();
    };
    ref.current = w;
    return () => {
      w.terminate();
      ref.current = null;
    };
  }, []);
  return useCallback((req: RequestBody): Promise<WorkerResponse> => {
    const w = ref.current;
    if (!w) return Promise.reject(new Error('El motor de cálculo no está disponible.'));
    const reqId = ++seq.current;
    return new Promise((resolve, reject) => {
      pending.current.set(reqId, { resolve, reject });
      w.postMessage({ ...req, reqId } as WorkerRequest);
    });
  }, []);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const repo = useMemo(() => localStorageRepository(), []);
  const [dataset, setDataset] = useState<TensorDataset | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [governance, setGovernance] = useState<GovernanceState>(() => repo.load() ?? initialGovernance({ ...INITIAL_CONFIG }, nowIso()));
  const [actorId, setActorId] = useState<string>(() => {
    const v = readJson(ACTOR_KEY);
    return typeof v === 'string' && ACTORS.some((a) => a.id === v) ? v : 'u-ana';
  });
  const [experiments, setExperiments] = useState<ExperimentRecord[]>(loadExperiments);
  const [lastExperiment, setLastExperiment] = useState<LastExperiment | null>(null);
  const [study, setStudy] = useState<StudyResult | null>(null);
  const [studyConfig, setStudyConfig] = useState<StudyConfig | null>(null);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const call = useWorker();
  const actor = ACTORS.find((a) => a.id === actorId) ?? ACTORS[0];

  useEffect(() => {
    let alive = true;
    loadDemoDataset()
      .then((ds) => alive && setDataset(ds))
      .catch((e: unknown) => alive && setLoadError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    try {
      repo.save(governance);
    } catch (e) {
      setStorageNotice(errorMessage(e));
    }
  }, [governance, repo]);

  useEffect(() => {
    const e = writeJson(EXP_KEY, experiments.slice(-100));
    if (e) setStorageNotice(e);
  }, [experiments]);

  const truth = useMemo(() => (dataset ? generateDemoMarket().trueRegimes : []), [dataset]);
  const regime = useMemo(() => (dataset ? detectRegimes(dataset, undefined, truth) : null), [dataset, truth]);
  const risk = useMemo(
    () => (dataset ? computeRisk(dataset, { ...DEFAULT_RISK_CONFIG, positions: dataset.labels.assets.map((asset) => ({ asset, weight: 0.18 })) }) : null),
    [dataset],
  );
  const chainBreak = useMemo(() => verifyAuditChain(governance.auditLog), [governance.auditLog]);

  const value: AppState = {
    dataset,
    loadError,
    truth,
    regime,
    risk,
    experiments,
    lastExperiment,
    study,
    studyConfig,
    governance,
    chainBreak,
    actor,
    storageNotice,
    setActor: (id) => {
      setActorId(id);
      writeJson(ACTOR_KEY, id);
    },
    allowed: (perm) => can(actor, perm),
    transact: (fn) => {
      const t = fn(governance, actor, nowIso());
      setGovernance(t.state);
      return t.ok ? null : t.error;
    },
    audit: (action, target, details) => setGovernance((g) => appendAudit(g, actor, action, target, details, nowIso())),
    runExperiment: async (spec, selection, modeLabels) => {
      if (!can(actor, 'run_experiment')) throw new Error(`El rol ${actor.role} no puede ejecutar experimentos.`);
      const res = await call({ type: 'experiment', spec, selection, modeLabels });
      if (!res.ok) throw new Error(res.error);
      if (res.type !== 'experiment') throw new Error('Respuesta inesperada del motor de cálculo.');
      const record = res.result.record;
      if (dataset && record.datasetVersion !== dataset.version) throw new Error('El motor de cálculo usó otra versión del dataset; resultado descartado.');
      setExperiments((xs) => [...xs, record]);
      if (dataset) {
        const L = dataset.labels;
        setLastExperiment({
          output: res.result,
          selection,
          labels: {
            assets: selection.assets.map((i) => L.assets[i]),
            features: selection.features.map((i) => L.features[i]),
            times: L.times.slice(selection.t0, selection.t1),
            venues: selection.venues.map((i) => L.venues[i]),
          },
        });
      }
      setGovernance((g) => appendAudit(g, actor, 'experiment.run', record.id, { method: record.method, resultHash: record.resultHash, datasetVersion: record.datasetVersion }, nowIso()));
      return res.result;
    },
    runStudy: async (config) => {
      if (!can(actor, 'run_experiment')) throw new Error(`El rol ${actor.role} no puede ejecutar backtests.`);
      const res = await call({ type: 'study', config });
      if (!res.ok) throw new Error(res.error);
      if (res.type !== 'study') throw new Error('Respuesta inesperada del motor de cálculo.');
      setStudy(res.result);
      setStudyConfig(config);
      setGovernance((g) => appendAudit(g, actor, 'backtest.run', res.result.signal.id, { status: res.result.signal.status, evidence: res.result.signal.evidence, datasetVersion: res.result.datasetVersion }, nowIso()));
      return res.result;
    },
    clearExperiments: () => {
      setExperiments([]);
      setLastExperiment(null);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
