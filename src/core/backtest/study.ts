/**
 * Full backtest study with chronological train / validation / test split.
 *
 *  [warm-up | train ........ | validation .... | test ..........]
 *
 * - Model hyper-parameters (CP rank) are chosen on VALIDATION only.
 * - The TEST period is touched once with the chosen parameters (walk-forward,
 *   models refit on a rolling window of strictly past data).
 * - Sensitivity tables over rank and cost are reported for transparency, not
 *   used for selection.
 * - A signal is never "validated" on DEMO data or without human approval.
 */
import type { TensorDataset } from '../engine/builder';
import type { RegimeId } from '../data/demo';
import { buildPanel, type Panel } from './panel';
import { simulate, DEFAULT_COSTS, type CostModel, type SimulationResult } from './engine';
import { buyAndHold, momentumTopK, tensorCpRegression, DEFAULT_TENSOR_STRATEGY, type TensorStrategyConfig } from './strategies';
import { computeMetrics, compound, meanOf, stdOf, type PerformanceMetrics } from './metrics';
import { PERIODS_PER_YEAR } from '../types';

export interface StudyConfig {
  readonly tradeVenue: string;
  readonly warmup: number;
  readonly trainFrac: number;
  readonly validationFrac: number;
  readonly riskFreeAnnual: number;
  readonly costs: CostModel;
  readonly tensor: TensorStrategyConfig;
  readonly candidateRanks: readonly number[];
  readonly costMultipliers: readonly number[];
}

export const DEFAULT_STUDY: StudyConfig = {
  tradeVenue: 'DEMO-SPOT-A',
  warmup: 60,
  trainFrac: 0.4,
  validationFrac: 0.2,
  riskFreeAnnual: 0,
  costs: DEFAULT_COSTS,
  tensor: DEFAULT_TENSOR_STRATEGY,
  candidateRanks: [2, 3, 4],
  costMultipliers: [0.5, 1, 2],
};

export interface Split {
  readonly trainStart: number;
  readonly trainEnd: number;
  readonly validationEnd: number;
  readonly testEnd: number;
}

export interface StrategyReport {
  readonly sim: SimulationResult;
  readonly metrics: PerformanceMetrics;
}

export interface FoldResult {
  readonly from: number;
  readonly to: number;
  readonly netReturn: number;
  readonly benchmarkReturn: number;
}

export type SignalStatus = 'experimental' | 'validada' | 'descartada';
export type Evidence = 'inconcluso' | 'positivo' | 'negativo';

export interface SignalHypothesis {
  readonly id: string;
  readonly hypothesis: string;
  readonly assets: readonly string[];
  readonly universe: string;
  readonly variables: readonly string[];
  readonly trainPeriod: readonly [number, number];
  readonly validationPeriod: readonly [number, number];
  readonly testPeriod: readonly [number, number];
  readonly frequency: string;
  readonly entryRule: string;
  readonly exitRule: string;
  readonly costs: string;
  readonly metrics: PerformanceMetrics;
  readonly limitations: readonly string[];
  readonly status: SignalStatus;
  readonly evidence: Evidence;
  readonly reasons: readonly string[];
}

export interface StudyResult {
  readonly split: Split;
  readonly datasetVersion: string;
  readonly dataStatus: string;
  readonly chosenRank: number;
  readonly validationSharpeByRank: readonly { rank: number; sharpe: number }[];
  readonly test: { readonly tensor: StrategyReport; readonly momentum: StrategyReport; readonly buyHold: StrategyReport };
  readonly sensitivity: readonly { rank: number; costMultiplier: number; sharpe: number; netReturn: number }[];
  readonly folds: readonly FoldResult[];
  readonly regimeBreakdown: readonly { regime: RegimeId; periods: number; tensorMean: number; benchmarkMean: number }[];
  readonly signal: SignalHypothesis;
}

export function chronologicalSplit(T: number, cfg: Pick<StudyConfig, 'warmup' | 'trainFrac' | 'validationFrac'>): Split {
  const usable = T - 1 - cfg.warmup;
  if (usable < 200) throw new Error(`Muestra insuficiente para separar train/validation/test (${usable} periodos útiles; mínimo 200).`);
  const trainEnd = cfg.warmup + Math.floor(usable * cfg.trainFrac);
  const validationEnd = trainEnd + Math.floor(usable * cfg.validationFrac);
  return { trainStart: cfg.warmup, trainEnd, validationEnd, testEnd: T - 1 };
}

function report(sim: SimulationResult, rf: number): StrategyReport {
  return {
    sim,
    metrics: computeMetrics({ ...sim, periodsPerYear: PERIODS_PER_YEAR['1d'], riskFreeAnnual: rf }),
  };
}

export function runStudy(ds: TensorDataset, cfg: StudyConfig = DEFAULT_STUDY, regimeLabels?: readonly (RegimeId | null)[]): StudyResult {
  const panel = buildPanel(ds, cfg.tradeVenue);
  const A = panel.assets.length;
  const split = chronologicalSplit(panel.times.length, cfg);
  if (split.trainEnd - cfg.tensor.trainWindow < 0) throw new Error('La ventana de entrenamiento excede los datos disponibles antes de validación.');

  // 1) Model selection on VALIDATION only.
  const validationSharpeByRank = cfg.candidateRanks.map((rank) => {
    const sim = simulate(panel, tensorCpRegression(A, { ...cfg.tensor, rank }), split.trainEnd, split.validationEnd, cfg.costs);
    return { rank, sharpe: report(sim, cfg.riskFreeAnnual).metrics.sharpe };
  });
  const chosenRank = validationSharpeByRank.reduce((b, x) => (x.sharpe > b.sharpe ? x : b)).rank;

  // 2) Single pass on TEST with the chosen configuration + benchmarks.
  const tensorCfg = { ...cfg.tensor, rank: chosenRank };
  const tensor = report(simulate(panel, tensorCpRegression(A, tensorCfg), split.validationEnd, split.testEnd, cfg.costs), cfg.riskFreeAnnual);
  const momentum = report(simulate(panel, momentumTopK(A, cfg.tensor.topK, 20, cfg.tensor.rebalanceEvery), split.validationEnd, split.testEnd, cfg.costs), cfg.riskFreeAnnual);
  const buyHold = report(simulate(panel, buyAndHold(A), split.validationEnd, split.testEnd, cfg.costs), cfg.riskFreeAnnual);

  // 3) Sensitivity (reported, not used for selection).
  const sensitivity = cfg.candidateRanks.flatMap((rank) =>
    cfg.costMultipliers.map((m) => {
      const sim = simulate(panel, tensorCpRegression(A, { ...cfg.tensor, rank }), split.validationEnd, split.testEnd, { ...cfg.costs, multiplier: m });
      const met = report(sim, cfg.riskFreeAnnual).metrics;
      return { rank, costMultiplier: m, sharpe: met.sharpe, netReturn: met.netReturn };
    }),
  );

  const folds = walkForwardFolds(tensor.sim, buyHold.sim, cfg.tensor.refitEvery);
  const regimeBreakdown = regimeSplit(tensor.sim, buyHold.sim, regimeLabels);
  const signal = evaluateSignal(ds, panel, split, tensorCfg, cfg, tensor, [momentum, buyHold], folds);
  return {
    split,
    datasetVersion: ds.version,
    dataStatus: ds.dataStatus,
    chosenRank,
    validationSharpeByRank,
    test: { tensor, momentum, buyHold },
    sensitivity,
    folds,
    regimeBreakdown,
    signal,
  };
}

export function walkForwardFolds(sim: SimulationResult, bench: SimulationResult, foldLength: number): FoldResult[] {
  const out: FoldResult[] = [];
  for (let i = 0; i < sim.net.length; i += foldLength) {
    const j = Math.min(sim.net.length, i + foldLength);
    out.push({ from: sim.dates[i], to: sim.dates[j - 1], netReturn: compound(sim.net.slice(i, j)), benchmarkReturn: compound(bench.net.slice(i, j)) });
  }
  return out;
}

function regimeSplit(sim: SimulationResult, bench: SimulationResult, labels?: readonly (RegimeId | null)[]): StudyResult['regimeBreakdown'] {
  if (!labels) return [];
  const groups = new Map<RegimeId, { s: number[]; b: number[] }>();
  sim.decisionT.forEach((t, i) => {
    const l = labels[t]; // label known at decision time (causal detector)
    if (!l) return;
    const g = groups.get(l) ?? { s: [], b: [] };
    g.s.push(sim.net[i]);
    g.b.push(bench.net[i]);
    groups.set(l, g);
  });
  return [...groups.entries()].map(([regime, g]) => ({ regime, periods: g.s.length, tensorMean: meanOf(g.s), benchmarkMean: meanOf(g.b) }));
}

const MIN_TEST_PERIODS = 252;
const T_STAT_REQUIRED = 2;
const FOLD_HIT_REQUIRED = 0.6;

function evaluateSignal(
  ds: TensorDataset,
  panel: Panel,
  split: Split,
  tensorCfg: TensorStrategyConfig,
  cfg: StudyConfig,
  tensor: StrategyReport,
  benchmarks: readonly StrategyReport[],
  folds: readonly FoldResult[],
): SignalHypothesis {
  const m = tensor.metrics;
  const reasons: string[] = [];
  const beatsAll = benchmarks.every((b) => m.sharpe > b.metrics.sharpe);
  const foldHit = folds.length ? folds.filter((f) => f.netReturn > f.benchmarkReturn).length / folds.length : 0;
  if (m.periods < MIN_TEST_PERIODS) reasons.push(`Prueba de ${m.periods} periodos < ${MIN_TEST_PERIODS} requeridos.`);
  if (Math.abs(m.sharpeTStat) < T_STAT_REQUIRED) reasons.push(`t-stat del Sharpe ${m.sharpeTStat.toFixed(2)} < ${T_STAT_REQUIRED}: no distinguible de cero.`);
  if (!beatsAll) reasons.push('No supera a todos los benchmarks (momentum, buy & hold) en Sharpe neto.');
  if (foldHit < FOLD_HIT_REQUIRED) reasons.push(`Solo ${(foldHit * 100).toFixed(0)}% de folds walk-forward superan al benchmark (< ${FOLD_HIT_REQUIRED * 100}%).`);
  if (ds.dataStatus === 'DEMO') reasons.push('Datos SIMULACIÓN DEMO: no puede validarse una señal con datos sintéticos.');
  reasons.push('Paper trading obligatorio y aprobación humana antes de cualquier uso operativo.');

  const strongNegative = m.sharpe < 0 && m.sharpeTStat < -T_STAT_REQUIRED;
  const evidence: Evidence = strongNegative ? 'negativo' : reasons.length === 1 && beatsAll ? 'positivo' : 'inconcluso';
  const status: SignalStatus = strongNegative ? 'descartada' : evidence === 'positivo' && ds.dataStatus !== 'DEMO' ? 'validada' : 'experimental';
  return {
    id: `sig-tensor-cp-${ds.version}`,
    hypothesis: 'Los factores latentes de características (CP sobre activo × variable × tiempo) contienen información sobre el retorno del siguiente periodo que no captura el momentum simple.',
    assets: panel.assets,
    universe: `${panel.assets.length} activos cripto, long-only, venue ${panel.tradeVenue}`,
    variables: panel.featureIds,
    trainPeriod: [panel.times[split.trainStart], panel.times[split.trainEnd - 1]],
    validationPeriod: [panel.times[split.trainEnd], panel.times[split.validationEnd - 1]],
    testPeriod: [panel.times[split.validationEnd], panel.times[split.testEnd - 1]],
    frequency: `diaria; rebalanceo cada ${tensorCfg.rebalanceEvery}p; reajuste del modelo cada ${tensorCfg.refitEvery}p con ventana móvil de ${tensorCfg.trainWindow}p`,
    entryRule: tensorCpRegression(panel.assets.length, tensorCfg).entryRule,
    exitRule: tensorCpRegression(panel.assets.length, tensorCfg).exitRule,
    costs: `comisión ${cfg.costs.feeBps} bps + medio spread observado + impacto √ (k=${cfg.costs.impactCoef}, AUM ${cfg.costs.aumUsd.toLocaleString('es')} USD)`,
    metrics: m,
    limitations: [
      'Supone ejecución al cierre sin latencia; el impacto es un modelo, no una ejecución real.',
      'Sin shorts, sin apalancamiento, sin funding de posiciones.',
      'Universo fijo: riesgo de sesgo de supervivencia si se usa con activos actuales; aquí el listado tardío (SOL) se modela como ausente.',
      `Sharpe con frecuencia diaria (365 periodos/año) y tasa libre de riesgo ${(cfg.riskFreeAnnual * 100).toFixed(2)}% anual.`,
      'Correlación con retornos futuros no implica causalidad.',
    ],
    status,
    evidence,
    reasons,
  };
}

/** Stability of fold returns, used in reporting. */
export function foldStability(folds: readonly FoldResult[]): { positiveShare: number; meanExcess: number; stdExcess: number } {
  const ex = folds.map((f) => f.netReturn - f.benchmarkReturn);
  return { positiveShare: folds.length ? ex.filter((x) => x > 0).length / folds.length : 0, meanExcess: meanOf(ex), stdExcess: stdOf(ex) };
}
