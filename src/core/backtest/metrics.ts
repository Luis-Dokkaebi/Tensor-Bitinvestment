/**
 * Performance metrics. Frequency and risk-free rate are explicit inputs and
 * are echoed back in the result so every Sharpe/Sortino is interpretable.
 */

export interface MetricInputs {
  /** Net per-period returns (after costs). */
  readonly net: readonly number[];
  /** Gross per-period returns (before costs). */
  readonly gross: readonly number[];
  /** Cost per period as a fraction of equity. */
  readonly costs: readonly number[];
  /** One-way turnover per period (sum |Δw|). */
  readonly turnover: readonly number[];
  /** Gross exposure per period (sum |w|). */
  readonly exposure: readonly number[];
  readonly periodsPerYear: number;
  /** Annual risk-free rate used in Sharpe/Sortino. */
  readonly riskFreeAnnual: number;
}

export interface PerformanceMetrics {
  readonly periods: number;
  readonly periodsPerYear: number;
  readonly riskFreeAnnual: number;
  readonly grossReturn: number;
  readonly netReturn: number;
  readonly cagr: number;
  readonly annVol: number;
  readonly sharpe: number;
  readonly sharpeStdErr: number;
  readonly sharpeTStat: number;
  readonly sortino: number;
  readonly maxDrawdown: number;
  readonly calmar: number;
  readonly hitRate: number;
  readonly profitFactor: number;
  readonly annTurnover: number;
  readonly avgExposure: number;
  readonly totalCosts: number;
}

export const compound = (rs: readonly number[]): number => rs.reduce((e, r) => e * (1 + r), 1) - 1;

export function equityCurve(rs: readonly number[], start = 1): number[] {
  const out: number[] = [];
  let e = start;
  for (const r of rs) {
    e *= 1 + r;
    out.push(e);
  }
  return out;
}

export function drawdownSeries(rs: readonly number[]): number[] {
  let peak = 1;
  let e = 1;
  return rs.map((r) => {
    e *= 1 + r;
    peak = Math.max(peak, e);
    return e / peak - 1;
  });
}

export const meanOf = (xs: readonly number[]): number => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

export const stdOf = (xs: readonly number[]): number => {
  if (xs.length < 2) return 0;
  const m = meanOf(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
};

export function computeMetrics(inp: MetricInputs): PerformanceMetrics {
  const n = inp.net.length;
  const ppy = inp.periodsPerYear;
  const rfPeriod = Math.pow(1 + inp.riskFreeAnnual, 1 / ppy) - 1;
  const excess = inp.net.map((r) => r - rfPeriod);
  const sd = stdOf(inp.net);
  const srPeriod = sd > 0 ? meanOf(excess) / sd : 0;
  const downside = Math.sqrt(meanOf(excess.map((x) => Math.min(0, x) ** 2)));
  const netReturn = compound(inp.net);
  const years = n / ppy;
  const cagr = years > 0 && netReturn > -1 ? Math.pow(1 + netReturn, 1 / years) - 1 : -1;
  const mdd = Math.min(0, ...drawdownSeries(inp.net));
  const active = inp.net.filter((_, i) => inp.exposure[i] > 1e-9);
  const gains = inp.net.filter((r) => r > 0).reduce((s, r) => s + r, 0);
  const losses = -inp.net.filter((r) => r < 0).reduce((s, r) => s + r, 0);
  // Lo (2002) iid standard error of the Sharpe ratio.
  const se = n > 1 ? Math.sqrt((1 + 0.5 * srPeriod * srPeriod) / n) : Number.NaN;
  return {
    periods: n,
    periodsPerYear: ppy,
    riskFreeAnnual: inp.riskFreeAnnual,
    grossReturn: compound(inp.gross),
    netReturn,
    cagr,
    annVol: sd * Math.sqrt(ppy),
    sharpe: srPeriod * Math.sqrt(ppy),
    sharpeStdErr: se * Math.sqrt(ppy),
    sharpeTStat: se > 0 ? srPeriod / se : 0,
    sortino: downside > 0 ? (meanOf(excess) / downside) * Math.sqrt(ppy) : 0,
    maxDrawdown: mdd,
    calmar: mdd < 0 ? cagr / Math.abs(mdd) : 0,
    hitRate: active.length ? active.filter((r) => r > 0).length / active.length : 0,
    profitFactor: losses > 0 ? gains / losses : gains > 0 ? Number.POSITIVE_INFINITY : 0,
    annTurnover: meanOf(inp.turnover) * ppy,
    avgExposure: meanOf(inp.exposure),
    totalCosts: inp.costs.reduce((s, c) => s + c, 0),
  };
}
