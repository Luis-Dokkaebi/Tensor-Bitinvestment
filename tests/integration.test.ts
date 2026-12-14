/**
 * Integration: adapter → validation → tensor → normalisation → research →
 * regime → backtest → risk → portfolio → agents, on DEMO data.
 */
import { createDemoAdapter } from '../src/core/data/adapters';
import { DEFAULT_DEMO_CONFIG, DEMO_ASSETS, DEMO_VENUES, generateDemoMarket } from '../src/core/data/demo';
import { buildTensorDataset, coverage, getCell, type TensorBuildConfig } from '../src/core/engine/builder';
import { normalizeDataset, range, selectSubtensor } from '../src/core/engine/normalize';
import { FEATURES } from '../src/core/features/definitions';
import { runExperiment } from '../src/core/research/experiment';
import { detectRegimes } from '../src/core/regime/regime';
import { runStudy, DEFAULT_STUDY } from '../src/core/backtest/study';
import { computeRisk } from '../src/core/risk/risk';
import { proposePortfolio } from '../src/core/portfolio/portfolio';
import { compareVenues } from '../src/core/execution/microstructure';
import { runAllAgents, supervise } from '../src/core/agents/agents';
import { initialGovernance } from '../src/core/governance/governance';

const START = DEFAULT_DEMO_CONFIG.startMs;
const END = START + (DEFAULT_DEMO_CONFIG.days - 1) * 86_400_000;
const CONFIG: TensorBuildConfig = {
  assets: DEMO_ASSETS.map((a) => a.id),
  features: FEATURES.map((f) => f.id),
  venues: DEMO_VENUES.map((v) => v.id),
  frequency: '1d',
  startMs: START,
  endMs: END,
  excludeOutliers: true,
};

async function buildDataset() {
  const res = await createDemoAdapter().fetch({ assets: CONFIG.assets, startMs: START, endMs: END });
  if (!res.ok) throw new Error(res.error);
  return buildTensorDataset(res.value, DEMO_ASSETS, DEMO_VENUES, CONFIG);
}

describe('end-to-end DEMO pipeline', () => {
  test('dataset is DEMO-tagged, versioned and reproducible', async () => {
    const a = await buildDataset();
    const b = await buildDataset();
    expect(a.dataStatus).toBe('DEMO');
    expect(a.version).toBe(b.version);
    expect(a.tensor.shape).toEqual([5, FEATURES.length, 730, 3]);
  });

  test('cells carry full provenance; missing and not-applicable are not zero', async () => {
    const ds = await buildDataset();
    const cell = getCell(ds, 0, 0, 100, 0);
    expect(cell).toMatchObject({ asset: 'BTC', variable: 'close', venue: 'DEMO-SPOT-A', status: 'DEMO', datasetVersion: ds.version });
    expect(cell.sourceIds).toContain('demo-simulator-v1');
    const funding = FEATURES.findIndex((f) => f.id === 'funding_rate');
    const spotFunding = getCell(ds, 0, funding, 100, 0);
    expect(spotFunding.value).toBeNull();
    expect(spotFunding.quality).toBe('not_applicable');
    const solBeforeListing = getCell(ds, 2, 0, 10, 0);
    expect(solBeforeListing.value).toBeNull();
    const c = coverage(ds);
    expect(c.missing).toBeGreaterThan(0);
    expect(c.outliers).toBeGreaterThan(0);
    expect(ds.qualityReport.counts.duplicate).toBe(1);
  });

  test('alias XBT was normalised to BTC', async () => {
    const ds = await buildDataset();
    expect(getCell(ds, 0, 0, 100, 1).value).not.toBeNull();
    expect(ds.qualityReport.counts.unknown_symbol).toBe(0);
  });

  test('train-only normalisation does not depend on test values', async () => {
    const ds = await buildDataset();
    const n1 = normalizeDataset(ds, { method: 'zscore-train', trainEnd: 300 });
    const mutated = { ...ds, tensor: { ...ds.tensor, data: ds.tensor.data.map((v, i) => (Math.floor(i / 3) % 730 >= 300 ? v * 10 : v)) } };
    const n2 = normalizeDataset(mutated, { method: 'zscore-train', trainEnd: 300 });
    expect(n1.stats).toEqual(n2.stats);
  });

  test('reproducible CP experiment on a normalised window', async () => {
    const ds = await buildDataset();
    const norm = normalizeDataset(ds, { method: 'zscore-train', trainEnd: 400 });
    const x = selectSubtensor(norm.tensor, [range(0, 5), range(0, FEATURES.length), range(600, 690), range(0, 3)]);
    const spec = { method: 'cp' as const, config: { rank: 3, maxIter: 40, tol: 1e-6, ridge: 1e-6, init: 'hosvd' as const, seed: 7 }, stabilitySeeds: [] };
    const meta = { datasetVersion: ds.version, dataStatus: ds.dataStatus, modeLabels: ['activo', 'variable', 'tiempo', 'mercado'] };
    const r1 = runExperiment(x, spec, meta).record;
    const r2 = runExperiment(x, spec, meta).record;
    expect(r1.resultHash).toBe(r2.resultHash);
    expect(r1.metrics.relError).toBeLessThan(1);
    expect(r1.metrics.holdoutError).toBeGreaterThan(0);
  });

  test('backtest study, risk, portfolio and agents run consistently', async () => {
    const ds = await buildDataset();
    const truth = generateDemoMarket().trueRegimes;
    const regime = detectRegimes(ds, undefined, truth);
    expect(regime.groundTruth).not.toBeNull();
    const fastStudy = { ...DEFAULT_STUDY, candidateRanks: [2, 3], costMultipliers: [1] };
    const study = runStudy(ds, fastStudy, regime.estimates.map((e) => e.label));
    expect(study.split.validationEnd).toBeLessThan(study.split.testEnd);
    expect(study.test.tensor.metrics.periods).toBeGreaterThanOrEqual(252);
    expect(study.signal.status).not.toBe('validada'); // DEMO can never validate
    expect(study.signal.reasons.join(' ')).toMatch(/DEMO/);
    expect(study.test.tensor.metrics.totalCosts).toBeGreaterThan(0);

    const positions = ds.labels.assets.map((asset) => ({ asset, weight: 0.2 }));
    const risk = computeRisk(ds, { positions, venueAllocation: { 'DEMO-SPOT-A': 0.7, 'DEMO-SPOT-B': 0.3 }, portfolioUsd: 1e6, windowDays: 180, participationLimit: 0.01, maxVenueShare: 0.6, maxAssetWeight: 0.3 });
    expect(risk.scenarios.filter((s) => s.kind === 'synthetic').every((s) => s.label.startsWith('SINTÉTICO'))).toBe(true);
    expect(risk.alerts.join(' ')).toMatch(/DEMO-SPOT-A/);

    const proposal = proposePortfolio(ds, {
      profile: 'moderado',
      limits: { maxWeight: 0.35, maxGross: 1, minCash: 0.05, maxVenueShare: 0.6 },
      current: {},
      signals: [{ id: study.signal.id, status: study.signal.status, approved: false, favoured: ['BTC'], tilt: 0.5 }],
      lookbackDays: 90,
      portfolioUsd: 1e6,
      venueAllocation: { 'DEMO-SPOT-A': 0.5, 'DEMO-SPOT-B': 0.5 },
    });
    expect(Object.values(proposal.weights).every((w) => w <= 0.35 + 1e-12)).toBe(true);
    expect(proposal.cash).toBeGreaterThanOrEqual(0.05 - 1e-12);
    expect(proposal.alerts.join(' ')).toMatch(/ignorada/);

    const venues = compareVenues(ds, 0, ds.labels.times.length - 1, 'buy', 250_000);
    expect(venues.length).toBe(3);

    const ctx = { at: '2026-01-01T00:00:00Z', dataset: ds, experiments: [], regime, risk, study, governance: initialGovernance({}, '2026-01-01T00:00:00Z') };
    const runs = runAllAgents(ctx);
    const report = supervise(runs, ctx);
    expect(report.consistent).toBe(true);
  }, 60_000);
});
