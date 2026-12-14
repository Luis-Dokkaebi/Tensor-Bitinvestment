/**
 * Specialised agents as deterministic, rule-based functions (no LLM). The
 * project had no agent runtime, so we add contracts + functions instead of a
 * multi-agent framework. Agents cannot invent data, alter results, approve
 * their own signals or move capital. A supervisor checks consistency and
 * traceability across runs.
 */
import { fnv1a } from '../random';
import type { TensorDataset } from '../engine/builder';
import { coverage } from '../engine/builder';
import type { ExperimentRecord } from '../research/experiment';
import type { RegimeSummary } from '../regime/regime';
import { REGIME_LABELS } from '../regime/regime';
import type { RiskReport } from '../risk/risk';
import type { StudyResult } from '../backtest/study';
import { verifyAuditChain, type GovernanceState } from '../governance/governance';

export interface AgentSpec {
  readonly id: string;
  readonly name: string;
  readonly objective: string;
  readonly inputs: readonly string[];
  readonly allowedTools: readonly string[];
  readonly outputs: string;
  readonly limits: readonly string[];
  readonly abstainWhen: string;
}

export interface AgentRun {
  readonly agentId: string;
  readonly at: string;
  readonly datasetVersion: string | null;
  readonly abstained: boolean;
  readonly abstainReason?: string;
  readonly output: Readonly<Record<string, unknown>>;
  readonly evidence: readonly string[];
  readonly logHash: string;
}

export interface AgentContext {
  readonly at: string;
  readonly dataset: TensorDataset | null;
  readonly experiments: readonly ExperimentRecord[];
  readonly regime: RegimeSummary | null;
  readonly risk: RiskReport | null;
  readonly study: StudyResult | null;
  readonly governance: GovernanceState;
}

const COMMON_LIMITS = ['No inventa datos ni altera resultados.', 'No aprueba señales (ni propias ni ajenas).', 'No envía órdenes ni mueve capital.'];

export const AGENT_SPECS: readonly AgentSpec[] = [
  { id: 'data-quality', name: 'Data Quality Agent', objective: 'Validar datos y procedencia del tensor.', inputs: ['TensorDataset', 'QualityReport'], allowedTools: ['coverage()', 'qualityReport'], outputs: '{observedShare, issues, dataStatus}', limits: COMMON_LIMITS, abstainWhen: 'No hay dataset construido.' },
  { id: 'tensor-research', name: 'Tensor Research Agent', objective: 'Proponer descomposición y rango según evidencia de experimentos.', inputs: ['ExperimentRecord[]'], allowedTools: ['registro de experimentos (solo lectura)'], outputs: '{proposal, experimentId, holdoutError, baselineHoldoutError}', limits: COMMON_LIMITS, abstainWhen: 'No hay experimentos sobre la versión actual del dataset.' },
  { id: 'regime', name: 'Regime Agent', objective: 'Resumir el régimen estimado y su estabilidad.', inputs: ['RegimeSummary'], allowedTools: ['salida de detectRegimes()'], outputs: '{label, confidence, recentSwitches}', limits: COMMON_LIMITS, abstainWhen: 'Sin estimación de régimen disponible.' },
  { id: 'risk', name: 'Risk Agent', objective: 'Revisar exposición, cola y escenarios.', inputs: ['RiskReport'], allowedTools: ['salida de computeRisk()'], outputs: '{alerts, var95, es95, worstScenario}', limits: COMMON_LIMITS, abstainWhen: 'Sin informe de riesgo.' },
  { id: 'backtesting', name: 'Backtesting Agent', objective: 'Resumir pruebas reproducibles y su estado.', inputs: ['StudyResult'], allowedTools: ['salida de runStudy()'], outputs: '{status, evidence, reasons}', limits: COMMON_LIMITS, abstainWhen: 'No se ha ejecutado un backtest.' },
  { id: 'execution', name: 'Execution Agent', objective: 'Analizar costes y liquidez estimados.', inputs: ['RiskReport.assets'], allowedTools: ['liquidez y slippage estimados'], outputs: '{illiquidAssets, maxSlippageBps}', limits: COMMON_LIMITS, abstainWhen: 'Sin datos de liquidez.' },
  { id: 'governance', name: 'Governance Agent', objective: 'Verificar permisos, evidencia y reglas.', inputs: ['GovernanceState'], allowedTools: ['verifyAuditChain()', 'aprobaciones (solo lectura)'], outputs: '{chainIntact, pending, violations}', limits: COMMON_LIMITS, abstainWhen: 'Nunca: siempre puede auditar.' },
];

interface RunBody {
  readonly abstained: boolean;
  readonly abstainReason?: string;
  readonly output: Record<string, unknown>;
  readonly evidence: string[];
}

const runHash = (agentId: string, at: string, datasetVersion: string | null, body: RunBody): string =>
  fnv1a(JSON.stringify([agentId, at, datasetVersion, body.abstained, body.abstainReason ?? null, body.output, body.evidence]));

function finish(agentId: string, ctx: AgentContext, body: RunBody): AgentRun {
  const datasetVersion = ctx.dataset?.version ?? null;
  return { agentId, at: ctx.at, datasetVersion, ...body, logHash: runHash(agentId, ctx.at, datasetVersion, body) };
}

const abstain = (agentId: string, ctx: AgentContext, reason: string): AgentRun => finish(agentId, ctx, { abstained: true, abstainReason: reason, output: {}, evidence: [] });

export function dataQualityAgent(ctx: AgentContext): AgentRun {
  const ds = ctx.dataset;
  if (!ds) return abstain('data-quality', ctx, 'No hay dataset construido.');
  const c = coverage(ds);
  const applicable = Math.max(1, c.cells - c.notApplicable);
  return finish('data-quality', ctx, {
    abstained: false,
    output: { observedShare: c.observed / applicable, issues: ds.qualityReport.counts, dataStatus: ds.dataStatus },
    evidence: [
      `${c.observed}/${applicable} celdas aplicables observadas (${((c.observed / applicable) * 100).toFixed(1)}%).`,
      `Incidencias: ${Object.entries(ds.qualityReport.counts).map(([k, v]) => `${k}=${v}`).join(', ')}.`,
      ds.dataStatus === 'DEMO' ? 'Origen: SIMULACIÓN DEMO.' : `Origen: ${ds.dataStatus}.`,
    ],
  });
}

export function tensorResearchAgent(ctx: AgentContext): AgentRun {
  const ex = ctx.experiments.filter((e) => e.datasetVersion === ctx.dataset?.version);
  if (ex.length === 0) return abstain('tensor-research', ctx, 'No hay experimentos sobre la versión actual del dataset.');
  const best = ex.filter((e) => e.metrics.holdoutError < e.holdoutBaselineError).sort((a, b) => a.metrics.holdoutError - b.metrics.holdoutError)[0];
  const output = best
    ? { proposal: `${best.method.toUpperCase()} ${JSON.stringify(best.params.rank ?? best.params.ranks)}`, experimentId: best.id, holdoutError: best.metrics.holdoutError, baselineHoldoutError: best.holdoutBaselineError }
    : { proposal: 'ninguna', reason: 'Ningún experimento supera al baseline PCA con presupuesto comparable fuera de muestra.' };
  return finish('tensor-research', ctx, {
    abstained: false,
    output,
    evidence: ex.map((e) => `${e.id}: holdout ${(e.metrics.holdoutError * 100).toFixed(1)}% vs PCA ${(e.holdoutBaselineError * 100).toFixed(1)}%`),
  });
}

export function regimeAgent(ctx: AgentContext): AgentRun {
  const labelled = ctx.regime?.estimates.filter((e) => e.label) ?? [];
  const last = labelled[labelled.length - 1];
  if (!ctx.regime || !last?.label || last.confidence === null) return abstain('regime', ctx, 'Sin estimación de régimen disponible.');
  const window = ctx.regime.estimates.slice(-30);
  const recent = window.filter((e, i) => i > 0 && e.label && window[i - 1].label && e.label !== window[i - 1].label).length;
  return finish('regime', ctx, {
    abstained: false,
    output: { label: last.label, confidence: last.confidence, recentSwitches: recent, lowConfidence: last.confidence < 0.5 },
    evidence: [
      `Estimación (no hecho): ${REGIME_LABELS[last.label]} con confianza ${(last.confidence * 100).toFixed(0)}%.`,
      `${recent} cambio(s) en los últimos 30 periodos; ${ctx.regime.flipFlops} reversión(es) rápidas en total.`,
    ],
  });
}

export function riskAgent(ctx: AgentContext): AgentRun {
  const r = ctx.risk;
  if (!r) return abstain('risk', ctx, 'Sin informe de riesgo.');
  const worst = [...r.scenarios].sort((a, b) => a.pnlPct - b.pnlPct)[0];
  return finish('risk', ctx, {
    abstained: false,
    output: { alerts: [...r.alerts], var95: r.portfolio.var95, es95: r.portfolio.es95, worstScenario: worst?.id ?? null },
    evidence: [
      `VaR95 1d ${(r.portfolio.var95 * 100).toFixed(2)}%, ES95 ${(r.portfolio.es95 * 100).toFixed(2)}% (datos ${r.dataStatus}).`,
      worst ? `Peor escenario: ${worst.label} (${(worst.pnlPct * 100).toFixed(1)}%).` : 'Sin escenarios.',
      ...r.alerts,
    ],
  });
}

export function backtestingAgent(ctx: AgentContext): AgentRun {
  const s = ctx.study;
  if (!s) return abstain('backtesting', ctx, 'No se ha ejecutado un backtest.');
  const m = s.test.tensor.metrics;
  return finish('backtesting', ctx, {
    abstained: false,
    output: { status: s.signal.status, evidence: s.signal.evidence, reasons: [...s.signal.reasons] },
    evidence: [
      `Rango elegido en validación: R=${s.chosenRank}.`,
      `Sharpe neto test ${m.sharpe.toFixed(2)} (t=${m.sharpeTStat.toFixed(2)}) vs buy & hold ${s.test.buyHold.metrics.sharpe.toFixed(2)}.`,
      ...s.signal.reasons,
    ],
  });
}

export function executionAgent(ctx: AgentContext): AgentRun {
  const r = ctx.risk;
  if (!r) return abstain('execution', ctx, 'Sin datos de liquidez.');
  const illiquid = r.assets.filter((a) => a.daysToLiquidate > 1).map((a) => a.asset);
  const maxSlip = Math.max(0, ...r.assets.map((a) => (Number.isFinite(a.liquidationSlippageBps) ? a.liquidationSlippageBps : 0)));
  return finish('execution', ctx, {
    abstained: false,
    output: { illiquidAssets: illiquid, maxSlippageBps: maxSlip },
    evidence: [
      `Slippage estimado máximo de liquidación: ${maxSlip.toFixed(1)} bps (estimación, no ejecución).`,
      illiquid.length ? `Activos con >1 día de liquidación: ${illiquid.join(', ')}.` : 'Todas las posiciones liquidables en ≤1 día al límite de participación.',
    ],
  });
}

export function governanceAgent(ctx: AgentContext): AgentRun {
  const g = ctx.governance;
  const broken = verifyAuditChain(g.auditLog);
  const agentDecisions = g.auditLog.filter((e) => e.actor.kind === 'agent' && /^approval\.(approved|rejected)$/.test(e.action));
  const demoActivations = g.approvals.filter((a) => a.purpose === 'activation' && a.state === 'approved' && g.signals.find((s) => s.id === a.signalId)?.dataStatus === 'DEMO');
  const violations = [
    ...(broken >= 0 ? [`Cadena de auditoría rota en el evento #${broken + 1}.`] : []),
    ...agentDecisions.map((e) => `Decisión de aprobación tomada por agente (${e.actor.id}).`),
    ...demoActivations.map((a) => `Activación aprobada sobre datos DEMO (${a.signalId}).`),
  ];
  return finish('governance', ctx, {
    abstained: false,
    output: { chainIntact: broken < 0, pending: g.approvals.filter((a) => a.state === 'pending').length, paused: g.paused, violations },
    evidence: [`${g.auditLog.length} eventos auditados; cadena ${broken < 0 ? 'íntegra' : 'ROTA'}.`, `Sistema ${g.paused ? 'EN PAUSA' : 'activo'}; configuración v${g.activeConfigVersion}.`, ...violations],
  });
}

export const AGENT_RUNNERS: Readonly<Record<string, (ctx: AgentContext) => AgentRun>> = {
  'data-quality': dataQualityAgent,
  'tensor-research': tensorResearchAgent,
  regime: regimeAgent,
  risk: riskAgent,
  backtesting: backtestingAgent,
  execution: executionAgent,
  governance: governanceAgent,
};

export function runAllAgents(ctx: AgentContext): AgentRun[] {
  return AGENT_SPECS.map((s) => AGENT_RUNNERS[s.id](ctx));
}

export interface SupervisorReport {
  readonly consistent: boolean;
  readonly findings: readonly string[];
}

/** Supervisor: same dataset version, evidence present, untampered logs, no agent approvals, DEMO flag propagated. */
export function supervise(runs: readonly AgentRun[], ctx: AgentContext): SupervisorReport {
  const findings: string[] = [];
  const versions = new Set(runs.filter((r) => !r.abstained).map((r) => r.datasetVersion));
  if (versions.size > 1) findings.push(`Agentes trabajaron sobre versiones distintas del dataset: ${[...versions].join(', ')}.`);
  for (const r of runs) {
    if (!r.abstained && r.evidence.length === 0) findings.push(`${r.agentId} emitió salida sin evidencia.`);
    const body: RunBody = { abstained: r.abstained, abstainReason: r.abstainReason, output: { ...r.output }, evidence: [...r.evidence] };
    if (r.logHash !== runHash(r.agentId, r.at, r.datasetVersion, body)) findings.push(`${r.agentId}: registro alterado (hash no coincide).`);
  }
  if (ctx.dataset?.dataStatus === 'DEMO' && !runs.some((r) => r.evidence.some((e) => e.includes('DEMO')))) findings.push('Ningún agente declaró que los datos son DEMO.');
  const violations = runs.find((r) => r.agentId === 'governance')?.output.violations;
  if (Array.isArray(violations)) findings.push(...violations.map(String));
  return { consistent: findings.length === 0, findings };
}
