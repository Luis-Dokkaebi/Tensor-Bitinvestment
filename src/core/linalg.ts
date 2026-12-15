/**
 * Minimal dense linear algebra on row-major `number[][]` matrices.
 * Sizes in this module are small (ranks, assets, features), so clarity wins
 * over raw speed. All functions return new arrays; inputs are never mutated.
 */
export type Matrix = number[][];

export const zeros = (rows: number, cols: number): Matrix =>
  Array.from({ length: rows }, () => new Array<number>(cols).fill(0));

export const identity = (n: number): Matrix =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

export const transpose = (a: Matrix): Matrix =>
  a.length === 0 ? [] : a[0].map((_, j) => a.map((row) => row[j]));

export function matmul(a: Matrix, b: Matrix): Matrix {
  const n = a.length;
  const m = b[0]?.length ?? 0;
  const k = b.length;
  if ((a[0]?.length ?? 0) !== k) throw new Error(`matmul: shape mismatch ${n}x${a[0]?.length} * ${k}x${m}`);
  const out = zeros(n, m);
  for (let i = 0; i < n; i++) {
    const ai = a[i];
    const oi = out[i];
    for (let p = 0; p < k; p++) {
      const v = ai[p];
      if (v === 0) continue;
      const bp = b[p];
      for (let j = 0; j < m; j++) oi[j] += v * bp[j];
    }
  }
  return out;
}

/** A^T A without materialising A^T. */
export function gram(a: Matrix): Matrix {
  const r = a[0]?.length ?? 0;
  const out = zeros(r, r);
  for (const row of a) {
    for (let i = 0; i < r; i++) {
      const v = row[i];
      if (v === 0) continue;
      for (let j = i; j < r; j++) out[i][j] += v * row[j];
    }
  }
  for (let i = 0; i < r; i++) for (let j = 0; j < i; j++) out[i][j] = out[j][i];
  return out;
}

export const hadamard = (a: Matrix, b: Matrix): Matrix => a.map((row, i) => row.map((v, j) => v * b[i][j]));

export const frobenius = (a: Matrix): number => Math.sqrt(a.reduce((s, row) => s + row.reduce((t, v) => t + v * v, 0), 0));

/**
 * Solve X * G = B for X where G is symmetric positive (semi)definite (r x r)
 * and B is (n x r). Uses Cholesky with Tikhonov ridge `lambda` for stability.
 */
export function solveRightSPD(b: Matrix, g: Matrix, lambda = 1e-9): Matrix {
  const reg = g.map((row, i) => row.map((v, j) => (i === j ? v + lambda : v)));
  const l = cholesky(reg);
  return b.map((row) => choleskySolve(l, row));
}

export function cholesky(a: Matrix): Matrix {
  const n = a.length;
  const l = zeros(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = a[i][j];
      for (let k = 0; k < j; k++) s -= l[i][k] * l[j][k];
      if (i === j) {
        if (s <= 0) throw new Error('cholesky: matrix not positive definite (increase regularisation)');
        l[i][j] = Math.sqrt(s);
      } else {
        l[i][j] = s / l[j][j];
      }
    }
  }
  return l;
}

/** Solve L L^T x = b. */
export function choleskySolve(l: Matrix, b: number[]): number[] {
  const n = l.length;
  const y = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= l[i][k] * y[k];
    y[i] = s / l[i][i];
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let k = i + 1; k < n; k++) s -= l[k][i] * x[k];
    x[i] = s / l[i][i];
  }
  return x;
}

/** Modified Gram-Schmidt on the columns of `a` (n x k). Returns Q (n x k). */
export function orthonormalizeColumns(a: Matrix): Matrix {
  const n = a.length;
  const k = a[0]?.length ?? 0;
  const cols: number[][] = Array.from({ length: k }, (_, j) => a.map((row) => row[j]));
  for (let j = 0; j < k; j++) {
    for (let p = 0; p < j; p++) {
      const d = dot(cols[j], cols[p]);
      cols[j] = cols[j].map((v, i) => v - d * cols[p][i]);
    }
    const nrm = Math.sqrt(dot(cols[j], cols[j]));
    cols[j] = nrm > 1e-14 ? cols[j].map((v) => v / nrm) : cols[j].map((_, i) => (i === j % n ? 1 : 0));
  }
  return Array.from({ length: n }, (_, i) => cols.map((c) => c[i]));
}

export const dot = (a: readonly number[], b: readonly number[]): number => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};

export const norm = (a: readonly number[]): number => Math.sqrt(dot(a, a));

/**
 * Cyclic Jacobi eigen-decomposition of a small symmetric matrix.
 * Returns eigenvalues (descending) and eigenvectors as columns.
 */
export function symmetricEigen(a: Matrix, maxSweeps = 100, tol = 1e-12): { values: number[]; vectors: Matrix } {
  const n = a.length;
  const m = a.map((row) => [...row]);
  const v = identity(n);
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += m[p][q] * m[p][q];
    if (off < tol) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(m[p][q]) < 1e-300) continue;
        const theta = (m[q][q] - m[p][p]) / (2 * m[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const mkp = m[k][p];
          const mkq = m[k][q];
          m[k][p] = c * mkp - s * mkq;
          m[k][q] = s * mkp + c * mkq;
        }
        for (let k = 0; k < n; k++) {
          const mpk = m[p][k];
          const mqk = m[q][k];
          m[p][k] = c * mpk - s * mqk;
          m[q][k] = s * mpk + c * mqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = v[k][p];
          const vkq = v[k][q];
          v[k][p] = c * vkp - s * vkq;
          v[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  const order = m.map((row, i) => ({ val: row[i], i })).sort((x, y) => y.val - x.val);
  return {
    values: order.map((o) => o.val),
    vectors: v.map((row) => order.map((o) => row[o.i])),
  };
}

/**
 * Leading `k` eigenpairs of a symmetric PSD matrix via orthogonal (subspace)
 * iteration followed by Rayleigh-Ritz. Suitable for n up to a few thousand.
 */
export function topEigenSymmetric(a: Matrix, k: number, iterations = 200, seedMatrix?: Matrix): { values: number[]; vectors: Matrix } {
  const n = a.length;
  const kk = Math.min(k, n);
  if (n <= 64) {
    const full = symmetricEigen(a);
    return { values: full.values.slice(0, kk), vectors: full.vectors.map((row) => row.slice(0, kk)) };
  }
  let q = orthonormalizeColumns(
    seedMatrix ?? Array.from({ length: n }, (_, i) => Array.from({ length: kk }, (_, j) => Math.sin((i + 1) * (j + 1) * 0.7) + (i === j ? 1 : 0))),
  );
  for (let it = 0; it < iterations; it++) q = orthonormalizeColumns(matmul(a, q));
  const small = matmul(transpose(q), matmul(a, q));
  const eig = symmetricEigen(small);
  return { values: eig.values, vectors: matmul(q, eig.vectors) };
}
