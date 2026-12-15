import { computeMetrics, drawdownSeries, compound } from '../src/core/backtest/metrics';
import { LookAheadError, makePastView, type Panel } from '../src/core/backtest/panel';
import { simulate, DEFAULT_COSTS } from '../src/core/backtest/engine';
import { buyAndHold, ridgeRegression, topKWeights, type Strategy } from '../src/core/backtest/strategies';
import { chronologicalSplit } from '../src/core/backtest/study';
import { expandingZ, softmax } from '../src/core/regime/regime';
import { historicalVaR } from '../src/core/risk/risk';
import { reconstructBook, walkBook, sqrtImpactBps } from '../src/core/execution/microstructure';
import { analyzeFx, forwardRate, garmanKohlhagen, normCdf, validateFxInput, type FxInput } from '../src/core/fx/fxShield';

function flatPanel(T: number, A = 2, dailyReturn = 0.01): Panel {
  const close = Array.from({ length: A }, () => Float64Array.from({ length: T }, (_, t) => 100 * (1 + dailyReturn) ** t));
  const ret = close.map((c) => Float64Array.from(c, (x, t) => (t ? x / c[t - 1] - 1 : Number.NaN)));
  const fill = (v: number) => Array.from({ length: A }, () => new Float64Array(T).fill(v));
  return { assets: Array.from({ length: A }, (_, i) => `A${i}`), times: Array.from({ length: T }, (_, t) => t), tradeVenue: 'V', close, ret, spreadBps: fill(10), volumeUsd: fill(1e9), vol20: fill(0.5), featureIds: [], features: Array.from({ length: A }, () => []) };
}

describe('metrics', () => {
  test('drawdown and compounding', () => {
    expect(compound([0.1, -0.1])).toBeCloseTo(-0.01, 12);
    expect(Math.min(...drawdownSeries([0.1, -0.5, 0.2]))).toBeCloseTo(-0.5, 12);
  });

  test('sharpe uses the declared frequency and risk-free rate', () => {
    const net = Array.from({ length: 365 }, (_, i) => (i % 2 ? 0.02 : -0.01));
    const base = { net, gross: net, costs: net.map(() => 0), turnover: net.map(() => 0), exposure: net.map(() => 1), periodsPerYear: 365 };
    const m0 = computeMetrics({ ...base, riskFreeAnnual: 0 });
    const m5 = computeMetrics({ ...base, riskFreeAnnual: 0.05 });
    expect(m0.periodsPerYear).toBe(365);
    expect(m5.sharpe).toBeLessThan(m0.sharpe);
    expect(m0.hitRate).toBeCloseTo(182 / 365, 6);
    expect(m0.profitFactor).toBeCloseTo((182 * 0.02) / (183 * 0.01), 6);
  });
});

describe('backtest engine', () => {
  test('PastView forbids reading the future', () => {
    const view = makePastView(flatPanel(10), 5);
    expect(() => view.close(0, 6)).toThrow(LookAheadError);
    expect(view.close(0, 5)).toBeGreaterThan(0);
  });

  test('a strategy that peeks ahead crashes the simulation', () => {
    const cheater: Strategy = { id: 'cheat', name: 'cheat', entryRule: '', exitRule: '', rebalanceEvery: 1, decide: (v) => [v.ret(0, v.now + 1) > 0 ? 1 : 0, 0], refits: () => 0 };
    expect(() => simulate(flatPanel(20), cheater, 1, 10)).toThrow(LookAheadError);
  });

  test('costs make net returns lower than gross, and returns accrue from t to t+1', () => {
    const sim = simulate(flatPanel(30), buyAndHold(2), 5, 25, DEFAULT_COSTS);
    expect(sim.gross[0]).toBeCloseTo(0.01, 10);
    expect(sim.net[0]).toBeLessThan(sim.gross[0]);
    expect(sim.costs.slice(1).every((c) => c === 0)).toBe(true); // buy & hold: no rebalancing cost after entry
  });

  test('rejects leverage and short weights', () => {
    const lev: Strategy = { id: 'lev', name: 'lev', entryRule: '', exitRule: '', rebalanceEvery: 1, decide: () => [1, 1], refits: () => 0 };
    expect(() => simulate(flatPanel(10), lev, 1, 5)).toThrow(/apalancamiento/);
  });

  test('top-K weights are equal, long-only and respect the threshold', () => {
    expect(topKWeights([0.1, -0.2, 0.3, Number.NaN], 2, 0)).toEqual([0.5, 0, 0.5, 0]);
    expect(topKWeights([-1, -2], 2, 0)).toEqual([0, 0]);
  });

  test('ridge regression recovers a linear relation', () => {
    const x = Array.from({ length: 50 }, (_, i) => [1, i / 10]);
    const y = x.map(([, v]) => 2 + 3 * v);
    const b = ridgeRegression(x, y, 1e-9);
    expect(b[0]).toBeCloseTo(2, 5);
    expect(b[1]).toBeCloseTo(3, 5);
  });

  test('split is chronological and non-overlapping', () => {
    const s = chronologicalSplit(730, { warmup: 60, trainFrac: 0.4, validationFrac: 0.2 });
    expect(s.trainStart).toBeLessThan(s.trainEnd);
    expect(s.trainEnd).toBeLessThan(s.validationEnd);
    expect(s.validationEnd).toBeLessThan(s.testEnd);
    expect(() => chronologicalSplit(150, { warmup: 60, trainFrac: 0.4, validationFrac: 0.2 })).toThrow(/insuficiente/);
  });
});

describe('regime helpers', () => {
  test('expanding z-score at t ignores x[t] and later values', () => {
    const x = Float64Array.from({ length: 50 }, (_, i) => Math.sin(i));
    const y = x.slice();
    y[45] = 1000;
    const zx = expandingZ(x, 10);
    const zy = expandingZ(y, 10);
    for (let t = 0; t <= 45; t++) {
      if (t < 45) expect(Object.is(zx[t], zy[t]) || zx[t] === zy[t]).toBe(true);
    }
  });
  test('softmax is a probability vector', () => {
    const p = softmax([1, 2, 3], 1);
    expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    expect(p[2]).toBeGreaterThan(p[0]);
  });
});

describe('risk, execution and FX', () => {
  test('historical VaR / ES on a known sample', () => {
    const r = Array.from({ length: 100 }, (_, i) => (i - 50) / 1000);
    const { var: v, es } = historicalVaR(r, 0.95);
    expect(v).toBeCloseTo(0.046, 6);
    expect(es).toBeGreaterThan(v);
  });

  test('book walking: slippage grows with size and unfilled size is reported', () => {
    const book = reconstructBook(100, 10, 1e6, 1e6, 'test');
    const small = walkBook(book, 'buy', 1e4);
    const big = walkBook(book, 'buy', 9e5);
    expect(small.slippageBps).toBeGreaterThanOrEqual(5 - 1e-9);
    expect(big.slippageBps).toBeGreaterThan(small.slippageBps);
    const tooBig = walkBook(book, 'sell', 5e6);
    expect(tooBig.fullyFilled).toBe(false);
    expect(tooBig.filledUsd).toBeCloseTo(1e6, 6);
  });

  test('square-root impact scales with √size', () => {
    expect(sqrtImpactBps(4e6, 1e9, 0.03) / sqrtImpactBps(1e6, 1e9, 0.03)).toBeCloseTo(2, 10);
  });

  const fx: FxInput = { baseCcy: 'MXN', exposureCcy: 'USD', amount: 100000, direction: 'receivable', maturityDays: 90, spot: 17, volAnnual: 0.12, baseRate: 0.1, exposureRate: 0.05, hedgeRatio: 1, shocks: [-0.1, 0, 0.1] };

  test('forward follows covered interest parity', () => {
    expect(forwardRate(17, 0.1, 0.05, 0.25)).toBeCloseTo((17 * 1.025) / 1.0125, 12);
  });

  test('Garman–Kohlhagen satisfies put-call parity', () => {
    const [S, K, T, v, rd, rf] = [17, 17.2, 0.5, 0.15, 0.1, 0.05];
    const c = garmanKohlhagen('call', S, K, T, v, rd, rf);
    const p = garmanKohlhagen('put', S, K, T, v, rd, rf);
    expect(c - p).toBeCloseTo(S * Math.exp(-Math.log(1 + rf) * T) - K * Math.exp(-Math.log(1 + rd) * T), 6);
    expect(normCdf(0)).toBeCloseTo(0.5, 7);
  });

  test('full forward hedge locks the outcome across shocks', () => {
    const res = analyzeFx(fx);
    const locked = res.scenarios.map((s) => s.forwardHedgedPnl);
    locked.forEach((v) => expect(v).toBeCloseTo(locked[0], 6));
    expect(res.disclaimer).toMatch(/No ejecuta/);
  });

  test('validates FX inputs', () => {
    expect(validateFxInput({ ...fx, baseCcy: 'usd', spot: 0 }).length).toBeGreaterThanOrEqual(2);
    expect(() => analyzeFx({ ...fx, amount: -1 })).toThrow(/monto/);
  });
});
