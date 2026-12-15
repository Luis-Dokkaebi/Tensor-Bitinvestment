/**
 * LAB 4 — Portfolio Decision Engine. Produces a PROPOSAL for human review.
 * It never moves capital. Signals tilt the allocation only when they are
 * 'validada' AND approved by a human; otherwise they are ignored with an alert.
 */
import type { TensorDataset } from '../engine/builder';
import type { SignalStatus } from '../backtest/study';
import { assetReturns, computeRisk, type RiskReport } from '../risk/risk';
import { meanOf } from '../backtest/metrics';

export type RiskProfile = 'conservador' | 'moderado' | 'agresivo';

export const TARGET_VOL: Record<RiskProfile, number> = { conservador: 0.2, moderado: 0.35, agresivo: 0.55 };

export interface PortfolioLimits {
  readonly maxWeight: number;
  readonly maxGross: number;
  readonly minCash: number;
  readonly maxVenueShare: number;
}

export interface SignalInput {
  readonly id: string;
  readonly status: SignalStatus;
  readonly approved: boolean;
  /** Assets the signal favours; tilt multiplies their base weight. */
  readonly favoured: readonly string[];
  readonly tilt: number;
}

export interface PortfolioInput {
  readonly profile: RiskProfile;
  readonly limits: PortfolioLimits;
  readonly current: Readonly<Record<string, number>>;
  readonly signals: readonly SignalInput[];
  readonly lookbackDays: number;
  readonly portfolioUsd: number;
  readonly venueAllocation: Readonly<Record<string, number>>;
}

export interface PortfolioProposal {
  readonly status: 'propuesta — requiere revisión humana';
  readonly weights: Readonly<Record<string, number>>;
  readonly cash: number;
  readonly trades: readonly { asset: string; from: number; to: number; delta: number }[];
  readonly exAnteVol: number;
  readonly targetVol: number;
  readonly riskContributions: Readonly<Record<string, number>>;
  readonly risk: RiskReport;
  readonly alerts: readonly string[];
  readonly method: string;
}

export function covariance(series: readonly (readonly number[])[]): number[][] {
  return series.map((x) =>
    series.map((y) => {
      const pairs = x.map((v, i) => [v, y[i]] as const).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
      if (pairs.length < 10) return Number.NaN;
      const mx = meanOf(pairs.map((p) => p[0]));
      const my = meanOf(pairs.map((p) => p[1]));
      return pairs.reduce((s, [a, b]) => s + (a - mx) * (b - my), 0) / (pairs.length - 1);
    }),
  );
}

export function portfolioVol(w: readonly number[], cov: readonly (readonly number[])[], periodsPerYear = 365): number {
  let v = 0;
  for (let i = 0; i < w.length; i++) for (let j = 0; j < w.length; j++) if (Number.isFinite(cov[i][j])) v += w[i] * w[j] * cov[i][j];
  return Math.sqrt(Math.max(v, 0) * periodsPerYear);
}

function applySignals(w: number[], assets: readonly string[], signals: readonly SignalInput[], alerts: string[]): number[] {
  let out = w;
  for (const s of signals) {
    if (s.status !== 'validada' || !s.approved) {
      alerts.push(`Señal ${s.id} ignorada (estado ${s.status}${s.approved ? '' : ', sin aprobación humana'}).`);
      continue;
    }
    out = out.map((x, i) => (s.favoured.includes(assets[i]) ? x * (1 + s.tilt) : x));
  }
  const sum = out.reduce((s, x) => s + x, 0);
  return sum > 0 ? out.map((x) => x / sum) : out;
}

export function proposePortfolio(ds: TensorDataset, input: PortfolioInput): PortfolioProposal {
  const assets = ds.labels.assets;
  const T = ds.labels.times.length;
  const t0 = Math.max(1, T - input.lookbackDays);
  const cov = covariance(assets.map((_, a) => assetReturns(ds, a, t0, T - 1)));
  const alerts: string[] = [];

  // 1) Inverse-volatility base weights (assets with enough history only).
  const base = cov.map((row, i) => {
    const s = Math.sqrt(row[i]);
    return Number.isFinite(s) && s > 0 ? 1 / s : 0;
  });
  assets.forEach((a, i) => base[i] === 0 && alerts.push(`${a}: historial insuficiente; excluido.`));
  // 2) Signal tilts: only validated + human-approved signals count.
  const tilted = applySignals(base, assets, input.signals, alerts);

  // 3) Scale to target vol, then cap. Excess goes to cash, never to leverage.
  const target = TARGET_VOL[input.profile];
  const vol = portfolioVol(tilted, cov);
  const maxGross = Math.min(input.limits.maxGross, 1 - input.limits.minCash);
  const scale = vol > 0 ? Math.min(target / vol, maxGross) : 0;
  if (vol > 0 && target / vol > maxGross) {
    alerts.push(`Volatilidad objetivo ${(target * 100).toFixed(0)}% no alcanzable sin superar la exposición máxima; se limita a ${(maxGross * 100).toFixed(0)}%.`);
  }
  const w = tilted.map((x) => Math.min(x * scale, input.limits.maxWeight));
  const gross = w.reduce((s, x) => s + x, 0);

  const marginal = assets.map((_, i) => assets.reduce((s, __, j) => s + (Number.isFinite(cov[i][j]) ? cov[i][j] * w[j] : 0), 0));
  const totalVar = w.reduce((s, x, i) => s + x * marginal[i], 0);
  const risk = computeRisk(ds, {
    positions: assets.map((a, i) => ({ asset: a, weight: w[i] })),
    venueAllocation: input.venueAllocation,
    portfolioUsd: input.portfolioUsd,
    windowDays: input.lookbackDays,
    participationLimit: 0.01,
    maxVenueShare: input.limits.maxVenueShare,
    maxAssetWeight: input.limits.maxWeight,
  });
  if (ds.dataStatus === 'DEMO') alerts.push('Propuesta calculada con datos SIMULACIÓN DEMO: no usar para decisiones reales.');
  return {
    status: 'propuesta — requiere revisión humana',
    weights: Object.fromEntries(assets.map((a, i) => [a, w[i]])),
    cash: 1 - gross,
    trades: assets
      .map((a, i) => ({ asset: a, from: input.current[a] ?? 0, to: w[i], delta: w[i] - (input.current[a] ?? 0) }))
      .filter((t) => Math.abs(t.delta) > 1e-6),
    exAnteVol: portfolioVol(w, cov),
    targetVol: target,
    riskContributions: Object.fromEntries(assets.map((a, i) => [a, totalVar > 0 ? (w[i] * marginal[i]) / totalVar : 0])),
    risk,
    alerts: [...alerts, ...risk.alerts],
    method: `Inverso de volatilidad (${input.lookbackDays}d) escalado a volatilidad objetivo ${(target * 100).toFixed(0)}% (${input.profile}), tope por activo ${(input.limits.maxWeight * 100).toFixed(0)}%, efectivo mínimo ${(input.limits.minCash * 100).toFixed(0)}%.`,
  };
}
