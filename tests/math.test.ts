import { cholesky, choleskySolve, matmul, symmetricEigen, topEigenSymmetric, transpose } from '../src/core/linalg';
import { createRng } from '../src/core/random';
import { fromFunction, modeProduct, relativeError, unfold } from '../src/core/engine/dense';
import { cpAls, cpReconstruct, factorMatchScore } from '../src/core/research/cp';
import { tuckerHooi } from '../src/core/research/tucker';
import { paramMatchedRank, runExperiment } from '../src/core/research/experiment';
import { unfoldedPca } from '../src/core/research/baseline';

/** Exact rank-R tensor built from known factors. */
function lowRankTensor(shape: number[], rank: number, seed: number) {
  const rng = createRng(seed);
  const factors = shape.map((d) => Array.from({ length: d }, () => Array.from({ length: rank }, () => rng.normal())));
  const lambdas = new Array(rank).fill(1);
  const data = cpReconstruct(shape, lambdas, factors);
  return { tensor: { shape, data, mask: new Uint8Array(data.length).fill(1) }, factors };
}

describe('linalg', () => {
  test('cholesky solves a symmetric positive definite system', () => {
    const a = [[4, 1, 0.5], [1, 3, 0.2], [0.5, 0.2, 2]];
    const x = choleskySolve(cholesky(a), [1, 2, 3]);
    const back = matmul(a, x.map((v) => [v])).map((r) => r[0]);
    back.forEach((v, i) => expect(v).toBeCloseTo([1, 2, 3][i], 10));
  });

  test('cholesky rejects non positive definite matrices', () => {
    expect(() => cholesky([[1, 2], [2, 1]])).toThrow(/positive/);
  });

  test('jacobi eigen decomposition reconstructs the matrix', () => {
    const a = [[2, 1, 0], [1, 2, 1], [0, 1, 2]];
    const { values, vectors } = symmetricEigen(a);
    const diag = values.map((v, i) => values.map((_, j) => (i === j ? v : 0)));
    const rebuilt = matmul(matmul(vectors, diag), transpose(vectors));
    rebuilt.forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(a[i][j], 8)));
    expect(values[0]).toBeGreaterThanOrEqual(values[1]);
  });

  test('subspace iteration finds the leading eigenvalues of a large matrix', () => {
    const rng = createRng(3);
    const x = Array.from({ length: 80 }, () => Array.from({ length: 20 }, () => rng.normal()));
    const m = matmul(x, transpose(x));
    const top = topEigenSymmetric(m, 3);
    const full = symmetricEigen(m);
    top.values.forEach((v, i) => expect(v).toBeCloseTo(full.values[i], 4));
  });
});

describe('tensor primitives', () => {
  test('unfold places each entry at (i_n, column of remaining indices)', () => {
    const t = fromFunction([2, 3, 4], ([i, j, k]) => 100 * i + 10 * j + k);
    const u1 = unfold(t.shape, t.data, 1);
    expect(u1.length).toBe(3);
    expect(u1[2][0]).toBe(20);
    expect(u1[1][5]).toBe(100 + 10 + 1);
  });

  test('mode product with identity is a no-op', () => {
    const t = fromFunction([2, 3, 2], ([i, j, k]) => i + 2 * j + 3 * k);
    const id = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    expect(Array.from(modeProduct(t.shape, t.data, id, 1).data)).toEqual(Array.from(t.data));
  });

  test('relative error ignores missing cells', () => {
    const t = { shape: [2], data: new Float64Array([1, 999]), mask: new Uint8Array([1, 0]) };
    expect(relativeError(t, new Float64Array([1, 0]))).toBe(0);
  });

  test('fromFunction marks null and non-finite values as missing', () => {
    const t = fromFunction([3], ([i]) => (i === 1 ? null : i === 2 ? Number.NaN : 5));
    expect(Array.from(t.mask)).toEqual([1, 0, 0]);
  });
});

describe('CP decomposition', () => {
  test('recovers an exact rank-2 tensor with near-zero error and matching factors', () => {
    const { tensor, factors } = lowRankTensor([6, 5, 8, 3], 2, 42);
    const res = cpAls(tensor, { rank: 2, maxIter: 500, tol: 1e-12, ridge: 1e-10, init: 'hosvd', seed: 1 });
    expect(res.relError).toBeLessThan(1e-3);
    expect(factorMatchScore(res.factors, factors)).toBeGreaterThan(0.99);
  });

  test('is reproducible: same seed gives identical λ', () => {
    const { tensor } = lowRankTensor([4, 4, 10], 2, 7);
    const cfg = { rank: 2, maxIter: 50, tol: 1e-9, ridge: 1e-8, init: 'random' as const, seed: 5 };
    expect(cpAls(tensor, cfg).lambdas).toEqual(cpAls(tensor, cfg).lambdas);
  });

  test('imputes missing cells instead of fitting them as zero', () => {
    const { tensor } = lowRankTensor([5, 4, 12], 1, 9);
    const mask = tensor.mask.slice();
    for (let i = 0; i < mask.length; i += 7) mask[i] = 0;
    const res = cpAls({ ...tensor, mask }, { rank: 1, maxIter: 300, tol: 1e-12, ridge: 1e-10, init: 'hosvd', seed: 1 });
    const recon = cpReconstruct(tensor.shape, res.lambdas, res.factors);
    const hidden = { ...tensor, mask: mask.map((m) => 1 - m) };
    expect(relativeError(hidden, recon)).toBeLessThan(1e-3);
  });

  test('rejects invalid rank', () => {
    const { tensor } = lowRankTensor([3, 3, 3], 1, 1);
    expect(() => cpAls(tensor, { rank: 0, maxIter: 1, tol: 0, ridge: 0, init: 'random', seed: 1 })).toThrow(/rango/i);
  });
});

describe('Tucker decomposition', () => {
  test('exact for a tensor with multilinear rank (2,2,2)', () => {
    const { tensor } = lowRankTensor([6, 5, 7], 2, 11);
    const res = tuckerHooi(tensor, { ranks: [2, 2, 2], maxIter: 30, tol: 1e-12 });
    expect(res.relError).toBeLessThan(1e-6);
    expect(res.energyCaptured).toBeGreaterThan(0.999);
    expect(res.paramCount).toBe(8 + 2 * (6 + 5 + 7));
  });

  test('validates ranks', () => {
    const { tensor } = lowRankTensor([3, 3, 3], 1, 1);
    expect(() => tuckerHooi(tensor, { ranks: [4, 1, 1], maxIter: 1, tol: 0 })).toThrow(/Rango/);
  });
});

describe('experiments and baselines', () => {
  test('param-matched PCA rank never exceeds the tensor model parameter budget', () => {
    const k = paramMatchedRank([5, 12, 180, 3], 2, 600);
    expect(k * (180 + 5 * 12 * 3)).toBeLessThanOrEqual(600);
  });

  test('PCA baseline is exact on a rank-1 unfolding', () => {
    const { tensor } = lowRankTensor([4, 3, 10], 1, 2);
    expect(unfoldedPca(tensor, 2, 1, 2).result.relError).toBeLessThan(1e-6);
  });

  test('experiment record is reproducible and carries parameters, metrics and baselines', () => {
    const { tensor } = lowRankTensor([4, 5, 30, 2], 2, 13);
    const spec = { method: 'cp' as const, config: { rank: 2, maxIter: 80, tol: 1e-9, ridge: 1e-8, init: 'hosvd' as const, seed: 3 }, stabilitySeeds: [1] };
    const meta = { datasetVersion: 'v-test', dataStatus: 'DEMO', modeLabels: ['a', 'f', 't', 'v'] };
    const a = runExperiment(tensor, spec, meta).record;
    const b = runExperiment(tensor, spec, meta).record;
    expect(a.resultHash).toBe(b.resultHash);
    expect(a.params.rank).toBe(2);
    expect(a.baselines.length).toBe(3);
    expect(a.metrics.stabilityFms).not.toBeNull();
    expect(a.conclusion).toMatch(/DEMO/);
  });
});
