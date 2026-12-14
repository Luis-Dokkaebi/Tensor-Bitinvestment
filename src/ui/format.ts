/** Display formatting helpers (es-MX locale, UTC dates). Presentation only. */

const nf = (digits: number): Intl.NumberFormat =>
  new Intl.NumberFormat('es-MX', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const CACHE = new Map<number, Intl.NumberFormat>();
const fmtDigits = (digits: number): Intl.NumberFormat => {
  let f = CACHE.get(digits);
  if (!f) {
    f = nf(digits);
    CACHE.set(digits, f);
  }
  return f;
};

export const isNum = (x: number | null | undefined): x is number => typeof x === 'number' && Number.isFinite(x);

export function num(x: number | null | undefined, digits = 2): string {
  return isNum(x) ? fmtDigits(digits).format(x) : '—';
}

export function pct(x: number | null | undefined, digits = 1): string {
  return isNum(x) ? `${fmtDigits(digits).format(x * 100)} %` : '—';
}

export function signedPct(x: number | null | undefined, digits = 1): string {
  if (!isNum(x)) return '—';
  const s = fmtDigits(digits).format(x * 100);
  return `${x > 0 ? '+' : ''}${s} %`;
}

export function bps(x: number | null | undefined, digits = 1): string {
  return isNum(x) ? `${fmtDigits(digits).format(x)} bps` : '—';
}

export function compact(x: number | null | undefined): string {
  if (!isNum(x)) return '—';
  const abs = Math.abs(x);
  if (abs >= 1e9) return `${fmtDigits(2).format(x / 1e9)} B`;
  if (abs >= 1e6) return `${fmtDigits(2).format(x / 1e6)} M`;
  if (abs >= 1e3) return `${fmtDigits(1).format(x / 1e3)} k`;
  return fmtDigits(abs < 10 ? 3 : 1).format(x);
}

export function usd(x: number | null | undefined): string {
  return isNum(x) ? `$${compact(x)}` : '—';
}

export function date(ms: number | null | undefined): string {
  if (!isNum(ms)) return '—';
  return new Date(ms).toISOString().slice(0, 10);
}

export function dateTime(iso: string | number | null | undefined): string {
  if (iso === null || iso === undefined) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === 'string') return e;
  return 'Error inesperado.';
}
