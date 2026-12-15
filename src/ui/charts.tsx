/**
 * Dependency-free SVG charts following the dataviz method:
 * fixed categorical order, one y-axis, 2px lines, recessive grid,
 * legend for ≥2 series, crosshair tooltip, and a table view toggle.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isNum } from './format';

export const SERIES_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'] as const;
const DIV_NEG = [14, 61, 126];
const DIV_MID = [239, 239, 239];
const DIV_POS = [168, 38, 42];
const SEQ_LOW = [204, 227, 253];
const SEQ_HIGH = [14, 61, 126];

const mix = (a: readonly number[], b: readonly number[], t: number): string => {
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

/** Diverging scale for values in [-1, 1]: blue ↔ gray ↔ red. */
export function divergingColor(v: number): string {
  if (!isNum(v)) return '#f7f7f7';
  const x = Math.max(-1, Math.min(1, v));
  return x < 0 ? mix(DIV_MID, DIV_NEG, -x) : mix(DIV_MID, DIV_POS, x);
}

/** Sequential single-hue scale for values in [0, 1]. */
export function sequentialColor(v: number): string {
  if (!isNum(v)) return '#f7f7f7';
  return mix(SEQ_LOW, SEQ_HIGH, Math.max(0, Math.min(1, v)));
}

function useWidth<T extends HTMLElement>(): [React.RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setW(Math.max(260, Math.floor(el.getBoundingClientRect().width)));
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

function niceTicks(min: number, max: number, count = 4): number[] {
  if (!isNum(min) || !isNum(max)) return [];
  if (min === max) return [min];
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const norm = step0 / mag;
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

export interface Series {
  readonly id: string;
  readonly label: string;
  readonly values: readonly (number | null)[];
  readonly color?: string;
  readonly dashed?: boolean;
}

export interface Band {
  readonly from: number;
  readonly to: number;
  readonly label: string;
  readonly fill: string;
}

export function Legend({ items }: { items: readonly { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="legend" aria-hidden="true">
      {items.map((s) => (
        <span key={s.label}>
          <span className="sw" style={{ background: s.dashed ? 'transparent' : s.color, border: s.dashed ? `2px dashed ${s.color}` : undefined }} />
          {s.label}
        </span>
      ))}
    </div>
  );
}

function ChartFrame({ title, caption, demo, table, children }: { title?: string; caption?: ReactNode; demo?: boolean; table?: ReactNode; children: ReactNode }) {
  const [showTable, setShowTable] = useState(false);
  return (
    <figure style={{ margin: 0 }}>
      <div className="row between" style={{ marginBottom: 4 }}>
        {title ? <h3 style={{ margin: 0 }}>{title}</h3> : <span />}
        <div className="row">
          {demo && <span className="watermark">SIMULACIÓN DEMO</span>}
          {table && (
            <button type="button" className="btn secondary small" onClick={() => setShowTable((v) => !v)} aria-pressed={showTable}>
              {showTable ? 'Ver gráfico' : 'Ver tabla'}
            </button>
          )}
        </div>
      </div>
      {showTable && table ? table : <div className="chart">{children}</div>}
      {caption && <figcaption className="chart-caption">{caption}</figcaption>}
    </figure>
  );
}

interface LineChartProps {
  readonly x: readonly number[];
  readonly series: readonly Series[];
  readonly height?: number;
  readonly title?: string;
  readonly caption?: ReactNode;
  readonly demo?: boolean;
  readonly xFormat: (x: number) => string;
  readonly yFormat: (y: number) => string;
  readonly bands?: readonly Band[];
  readonly zeroLine?: boolean;
  readonly yDomain?: readonly [number, number];
  readonly area?: boolean;
}

const M = { top: 10, right: 12, bottom: 24, left: 52 };

export function LineChart({ x, series, height = 220, title, caption, demo, xFormat, yFormat, bands, zeroLine, yDomain, area }: LineChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const colored = series.map((s, i) => ({ ...s, color: s.color ?? SERIES_COLORS[i % SERIES_COLORS.length] }));
  const n = x.length;

  const [y0, y1] = useMemo(() => {
    if (yDomain) return yDomain;
    let lo = Infinity;
    let hi = -Infinity;
    for (const s of series) for (const v of s.values) if (isNum(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    if (!isNum(lo)) return [0, 1] as const;
    if (zeroLine) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    const pad = (hi - lo) * 0.06 || Math.abs(hi) * 0.1 || 1;
    return [lo - pad, hi + pad] as const;
  }, [series, yDomain, zeroLine]);

  const iw = width - M.left - M.right;
  const ih = height - M.top - M.bottom;
  const sx = (i: number) => M.left + (n <= 1 ? 0 : (i / (n - 1)) * iw);
  const sy = (v: number) => M.top + ih - ((v - y0) / (y1 - y0 || 1)) * ih;
  const xIndexOf = (xv: number) => {
    let best = 0;
    for (let i = 0; i < n; i++) if (Math.abs(x[i] - xv) < Math.abs(x[best] - xv)) best = i;
    return best;
  };

  const paths = colored.map((s) => {
    let d = '';
    let pen = false;
    s.values.forEach((v, i) => {
      if (!isNum(v)) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`;
      pen = true;
    });
    return { ...s, d };
  });

  const yTicks = niceTicks(y0, y1, 4);
  const xTickIdx = n <= 1 ? [0] : iw < 420 ? [0, Math.floor((n - 1) / 2), n - 1] : [0, Math.floor((n - 1) / 3), Math.floor((2 * (n - 1)) / 3), n - 1];

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const i = Math.round((px / rect.width) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const table = (
    <div className="table-wrap" style={{ maxHeight: 320, overflowY: 'auto' }}>
      <table>
        <thead><tr><th scope="col">Fecha</th>{colored.map((s) => <th key={s.id} className="n" scope="col">{s.label}</th>)}</tr></thead>
        <tbody>
          {x.map((xv, i) => (i % Math.max(1, Math.floor(n / 120)) === 0 || i === n - 1) && (
            <tr key={xv}><td>{xFormat(xv)}</td>{colored.map((s) => <td key={s.id} className="n">{isNum(s.values[i]) ? yFormat(s.values[i] as number) : '—'}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <ChartFrame title={title} caption={caption} demo={demo} table={table}>
      {colored.length >= 2 && <Legend items={colored} />}
      <div ref={ref} style={{ position: 'relative' }}>
        <svg width={width} height={height} role="img" aria-label={title ?? 'Gráfico de líneas'}>
          {bands?.map((b) => {
            const a = sx(xIndexOf(b.from));
            const z = sx(xIndexOf(b.to));
            return (
              <g key={b.label}>
                <rect x={a} y={M.top} width={Math.max(0, z - a)} height={ih} fill={b.fill} />
                <text x={a + 4} y={M.top + 12} fontSize={11} fill="#5b6472">{b.label}</text>
              </g>
            );
          })}
          <g className="axis">
            {yTicks.map((t) => (
              <g key={t}>
                <line className={t === 0 && zeroLine ? 'zero-line' : 'grid-line'} x1={M.left} x2={width - M.right} y1={sy(t)} y2={sy(t)} />
                <text x={M.left - 6} y={sy(t) + 4} textAnchor="end">{yFormat(t)}</text>
              </g>
            ))}
            {xTickIdx.map((i, k) => (
              <text key={k} x={sx(i)} y={height - 6} textAnchor={k === 0 ? 'start' : k === xTickIdx.length - 1 ? 'end' : 'middle'}>{xFormat(x[i])}</text>
            ))}
          </g>
          {area && paths.length === 1 && paths[0].d && (
            <path d={`${paths[0].d}L${sx(n - 1)},${sy(Math.max(y0, 0))}L${sx(0)},${sy(Math.max(y0, 0))}Z`} fill={paths[0].color} opacity={0.12} />
          )}
          {paths.map((p) => (
            <path key={p.id} d={p.d} fill="none" stroke={p.color} strokeWidth={2} strokeDasharray={p.dashed ? '5 4' : undefined} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {hover !== null && (
            <g>
              <line x1={sx(hover)} x2={sx(hover)} y1={M.top} y2={M.top + ih} stroke="#8a94a3" strokeWidth={1} />
              {paths.map((p) => isNum(p.values[hover]) && (
                <circle key={p.id} cx={sx(hover)} cy={sy(p.values[hover] as number)} r={4.5} fill={p.color} stroke="#fff" strokeWidth={2} />
              ))}
            </g>
          )}
          <rect x={M.left} y={M.top} width={iw} height={ih} fill="transparent" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
        {hover !== null && (
          <div className="tooltip" style={{ left: Math.min(Math.max(sx(hover), 90), width - 90), top: M.top + 8 }}>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>{xFormat(x[hover])}</div>
            {paths.map((p) => (
              <div key={p.id}><span className="sw" style={{ background: p.color }} />{p.label}: {isNum(p.values[hover]) ? yFormat(p.values[hover] as number) : 'sin dato'}</div>
            ))}
          </div>
        )}
      </div>
    </ChartFrame>
  );
}

/** Stacked probability areas (values per series sum to ~1 at each x). */
export function StackedArea({ x, series, height = 200, title, caption, demo, xFormat }: { x: readonly number[]; series: readonly Series[]; height?: number; title?: string; caption?: ReactNode; demo?: boolean; xFormat: (x: number) => string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const colored = series.map((s, i) => ({ ...s, color: s.color ?? SERIES_COLORS[i % SERIES_COLORS.length] }));
  const n = x.length;
  const iw = width - M.left - M.right;
  const ih = height - M.top - M.bottom;
  const sx = (i: number) => M.left + (n <= 1 ? 0 : (i / (n - 1)) * iw);
  const sy = (v: number) => M.top + ih - v * ih;
  const valid = (i: number) => colored.every((s) => isNum(s.values[i]));

  const layers = useMemo(() => {
    const cum = new Array<number>(n).fill(0);
    return colored.map((s) => {
      const lower = [...cum];
      const upper = cum.map((c, i) => c + (isNum(s.values[i]) ? (s.values[i] as number) : 0));
      for (let i = 0; i < n; i++) cum[i] = upper[i];
      let d = '';
      let start = -1;
      const flush = (end: number) => {
        if (start < 0) return;
        let seg = '';
        for (let i = start; i <= end; i++) seg += `${i === start ? 'M' : 'L'}${sx(i).toFixed(1)},${sy(upper[i]).toFixed(1)}`;
        for (let i = end; i >= start; i--) seg += `L${sx(i).toFixed(1)},${sy(lower[i]).toFixed(1)}`;
        d += `${seg}Z`;
        start = -1;
      };
      for (let i = 0; i < n; i++) {
        if (valid(i)) { if (start < 0) start = i; } else flush(i - 1);
      }
      flush(n - 1);
      return { ...s, d };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, width, height]);

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - rect.left) / rect.width) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const xTickIdx = iw < 420 ? [0, Math.floor((n - 1) / 2), n - 1] : [0, Math.floor((n - 1) / 3), Math.floor((2 * (n - 1)) / 3), n - 1];
  return (
    <ChartFrame title={title} caption={caption} demo={demo}>
      <Legend items={colored} />
      <div ref={ref} style={{ position: 'relative' }}>
        <svg width={width} height={height} role="img" aria-label={title ?? 'Probabilidades apiladas'}>
          <g className="axis">
            {[0, 0.5, 1].map((t) => (
              <g key={t}>
                <line className="grid-line" x1={M.left} x2={width - M.right} y1={sy(t)} y2={sy(t)} />
                <text x={M.left - 6} y={sy(t) + 4} textAnchor="end">{Math.round(t * 100)} %</text>
              </g>
            ))}
            {xTickIdx.map((i, k) => (
              <text key={k} x={sx(i)} y={height - 6} textAnchor={k === 0 ? 'start' : k === xTickIdx.length - 1 ? 'end' : 'middle'}>{xFormat(x[i])}</text>
            ))}
          </g>
          {layers.map((l) => <path key={l.id} d={l.d} fill={l.color} stroke="#fff" strokeWidth={0.5} />)}
          {hover !== null && <line x1={sx(hover)} x2={sx(hover)} y1={M.top} y2={M.top + ih} stroke="#0b1220" strokeWidth={1} />}
          <rect x={M.left} y={M.top} width={iw} height={ih} fill="transparent" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
        {hover !== null && (
          <div className="tooltip" style={{ left: Math.min(Math.max(sx(hover), 90), width - 90), top: M.top + 8 }}>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>{xFormat(x[hover])}</div>
            {valid(hover)
              ? colored.map((s) => <div key={s.id}><span className="sw" style={{ background: s.color }} />{s.label}: {Math.round((s.values[hover] as number) * 100)} %</div>)
              : <div>Sin estimación (historia insuficiente)</div>}
          </div>
        )}
      </div>
    </ChartFrame>
  );
}

export interface BarDatum {
  readonly label: string;
  readonly value: number;
  readonly color?: string;
  readonly note?: string;
}

/** Horizontal bars, labelled directly; handles negative values around a zero line. */
export function BarList({ data, format, title, caption, demo, color = SERIES_COLORS[0] }: { data: readonly BarDatum[]; format: (v: number) => string; title?: string; caption?: ReactNode; demo?: boolean; color?: string }) {
  const finite = data.filter((d) => isNum(d.value));
  const maxAbs = Math.max(1e-12, ...finite.map((d) => Math.abs(d.value)));
  const hasNeg = finite.some((d) => d.value < 0);
  return (
    <ChartFrame title={title} caption={caption} demo={demo}>
      <div role="list" style={{ display: 'grid', gap: 4 }}>
        {data.map((d) => {
          const w = isNum(d.value) ? (Math.abs(d.value) / maxAbs) * (hasNeg ? 50 : 100) : 0;
          const left = hasNeg ? (d.value < 0 ? 50 - w : 50) : 0;
          return (
            <div key={d.label} role="listitem" title={`${d.label}: ${isNum(d.value) ? format(d.value) : 'sin dato'}${d.note ? ` — ${d.note}` : ''}`}
              style={{ display: 'grid', gridTemplateColumns: 'minmax(70px, 34%) 1fr minmax(64px, auto)', gap: 8, alignItems: 'center', fontSize: 13 }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.label}</span>
              <span style={{ position: 'relative', height: 14, background: '#f3f5f8', borderRadius: 4 }}>
                {hasNeg && <span style={{ position: 'absolute', left: '50%', top: -2, bottom: -2, width: 1, background: '#b8c0cc' }} />}
                <span style={{ position: 'absolute', left: `${left}%`, width: `${w}%`, top: 0, bottom: 0, background: d.color ?? color, borderRadius: 4 }} />
              </span>
              <span className="num" style={{ textAlign: 'right' }}>{isNum(d.value) ? format(d.value) : '—'}</span>
            </div>
          );
        })}
      </div>
    </ChartFrame>
  );
}

/** Matrix heatmap (diverging by default) with per-cell hover and visible values. */
export function Heatmap({ rows, cols, values, title, caption, demo, format, scale = 'diverging', domain }: {
  rows: readonly string[];
  cols: readonly string[];
  values: readonly (readonly number[])[];
  title?: string;
  caption?: ReactNode;
  demo?: boolean;
  format: (v: number) => string;
  scale?: 'diverging' | 'sequential';
  domain?: readonly [number, number];
}) {
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);
  const flat = values.flat().filter(isNum);
  const lo = domain ? domain[0] : Math.min(...flat);
  const hi = domain ? domain[1] : Math.max(...flat);
  const maxAbs = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
  const color = (v: number) => (scale === 'diverging' ? divergingColor(v / maxAbs) : sequentialColor((v - lo) / (hi - lo || 1)));
  const dark = (v: number) => (scale === 'diverging' ? Math.abs(v / maxAbs) > 0.55 : (v - lo) / (hi - lo || 1) > 0.55);
  const table = (
    <div className="table-wrap">
      <table>
        <thead><tr><th />{cols.map((c) => <th key={c} className="n" scope="col">{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r}><th scope="row">{r}</th>{cols.map((c, j) => <td key={c} className="n">{format(values[i][j])}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
  return (
    <ChartFrame title={title} caption={caption} demo={demo} table={table}>
      <div className="table-wrap">
        <div style={{ display: 'grid', gridTemplateColumns: `minmax(64px, auto) repeat(${cols.length}, minmax(44px, 1fr))`, gap: 2, fontSize: 12, minWidth: 64 + cols.length * 46 }}>
          <span />
          {cols.map((c) => <span key={c} style={{ textAlign: 'center', color: '#5b6472', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c}>{c}</span>)}
          {rows.map((r, i) => (
            <div key={r} style={{ display: 'contents' }}>
              <span style={{ color: '#5b6472', alignSelf: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r}>{r}</span>
              {cols.map((c, j) => {
                const v = values[i][j];
                const active = hover?.r === i && hover?.c === j;
                return (
                  <span key={c} onPointerEnter={() => setHover({ r: i, c: j })} onPointerLeave={() => setHover(null)} title={`${r} × ${c}: ${format(v)}`}
                    style={{ background: color(v), color: dark(v) ? '#fff' : '#191919', textAlign: 'center', padding: '7px 2px', borderRadius: 4, fontVariantNumeric: 'tabular-nums', outline: active ? '2px solid #0b1220' : undefined }}>
                    {format(v)}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {hover && <p className="small muted" aria-live="polite" style={{ margin: '6px 0 0' }}>{rows[hover.r]} × {cols[hover.c]}: <strong>{format(values[hover.r][hover.c])}</strong></p>}
    </ChartFrame>
  );
}

/** Categorical strip (e.g. regime label per period) with hover readout. */
export function CategoryStrip({ x, labels, colors, names, xFormat, title }: { x: readonly number[]; labels: readonly (string | null)[]; colors: Readonly<Record<string, string>>; names: Readonly<Record<string, string>>; xFormat: (x: number) => string; title?: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = labels.length;
  const iw = width - M.left - M.right;
  const bw = iw / Math.max(1, n);
  return (
    <ChartFrame title={title}>
      <div ref={ref} style={{ position: 'relative' }}>
        <svg width={width} height={34} role="img" aria-label={title ?? 'Etiquetas por periodo'}>
          <text x={M.left - 6} y={20} textAnchor="end" fontSize={11} fill="#5b6472">Etiqueta</text>
          {labels.map((l, i) => <rect key={i} x={M.left + i * bw} y={6} width={bw + 0.5} height={20} fill={l ? colors[l] : '#e9edf2'} />)}
          <rect x={M.left} y={6} width={iw} height={20} fill="transparent"
            onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)))); }}
            onPointerLeave={() => setHover(null)} />
        </svg>
        {hover !== null && (
          <div className="tooltip" style={{ left: Math.min(Math.max(M.left + hover * bw, 90), width - 90), top: 4 }}>
            {xFormat(x[hover])}: {labels[hover] ? names[labels[hover] as string] : 'sin estimación'}
          </div>
        )}
      </div>
    </ChartFrame>
  );
}
