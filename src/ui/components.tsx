/** Small presentational building blocks shared by every section. */
import { useState, type ReactNode } from 'react';
import type { DataStatus } from '../core/types';

export function Card({ title, children, actions, className }: { title?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`card ${className ?? ''}`}>
      {(title || actions) && (
        <div className="row between" style={{ marginBottom: 8 }}>
          {title ? <h2 style={{ margin: 0 }}>{title}</h2> : <span />}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="card stat">
      <span className="label">{label}</span>
      <span className="value">{value}</span>
      {sub && <span className="sub">{sub}</span>}
    </div>
  );
}

export function StatusBadge({ status }: { status: DataStatus | string }) {
  if (status === 'DEMO') return <span className="badge demo" title="Datos sintéticos generados por el simulador">◆ SIMULACIÓN DEMO</span>;
  if (status === 'ESTIMATED') return <span className="badge estimated" title="Valor estimado o reconstruido">≈ ESTIMADO</span>;
  if (status === 'REAL') return <span className="badge real" title="Dato observado de una fuente conectada">● REAL</span>;
  return <span className="badge neutral">{status}</span>;
}

export type Severity = 'good' | 'warning' | 'serious' | 'critical' | 'neutral';
const SEVERITY_ICON: Record<Severity, string> = { good: '✓', warning: '!', serious: '▲', critical: '✕', neutral: '•' };

export function Badge({ severity, children }: { severity: Severity; children: ReactNode }) {
  return (
    <span className={`badge ${severity}`}>
      <span aria-hidden="true">{SEVERITY_ICON[severity]}</span>
      {children}
    </span>
  );
}

export function SignalStatusBadge({ status }: { status: string }) {
  const sev: Severity = status === 'validada' ? 'good' : status === 'descartada' ? 'critical' : 'warning';
  return <Badge severity={sev}>{status}</Badge>;
}

export function Alert({ kind, title, children }: { kind: 'info' | 'warn' | 'error'; title?: string; children?: ReactNode }) {
  return (
    <div className={`alert ${kind}`} role={kind === 'error' ? 'alert' : 'note'}>
      {title && <strong>{title}</strong>}
      {title && children ? ' ' : null}
      {children}
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <p className="muted" aria-live="polite">
      <span className="spinner" aria-hidden="true" /> {label}
    </p>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <span className="small">{hint}</span>}
    </label>
  );
}

export function NumberInput({ value, onChange, min, max, step }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  const [text, setText] = useState(String(value));
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    setText(String(value));
  }
  return (
    <input
      type="number"
      inputMode="decimal"
      value={text}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        setText(e.target.value);
        const v = Number(e.target.value);
        if (e.target.value !== '' && Number.isFinite(v)) {
          setLast(v);
          onChange(v);
        }
      }}
    />
  );
}

export interface Column<T> {
  readonly key: string;
  readonly label: ReactNode;
  readonly render: (row: T, i: number) => ReactNode;
  readonly numeric?: boolean;
}

export function DataTable<T>({ rows, columns, caption, rowKey, onRowClick, selectedKey, maxRows }: {
  rows: readonly T[];
  columns: readonly Column<T>[];
  caption?: string;
  rowKey: (row: T, i: number) => string;
  onRowClick?: (row: T, i: number) => void;
  selectedKey?: string | null;
  maxRows?: number;
}) {
  const shown = maxRows ? rows.slice(0, maxRows) : rows;
  return (
    <div className="table-wrap">
      <table>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.numeric ? 'n' : undefined} scope="col">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((r, i) => {
            const k = rowKey(r, i);
            const cls = [onRowClick ? 'clickable' : '', selectedKey === k ? 'sel' : ''].join(' ').trim();
            return (
              <tr
                key={k}
                className={cls || undefined}
                onClick={onRowClick ? () => onRowClick(r, i) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={onRowClick ? (e) => (e.key === 'Enter' || e.key === ' ') && onRowClick(r, i) : undefined}
              >
                {columns.map((c) => (
                  <td key={c.key} className={c.numeric ? 'n' : undefined}>
                    {c.render(r, i)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {maxRows && rows.length > maxRows && <p className="small muted">Mostrando {maxRows} de {rows.length} filas.</p>}
    </div>
  );
}

export function PageHeader({ title, lede, status }: { title: string; lede: ReactNode; status?: DataStatus | string }) {
  return (
    <header style={{ marginBottom: 14 }}>
      <div className="row">
        <h1>{title}</h1>
        {status && <StatusBadge status={status} />}
      </div>
      <p className="lede">{lede}</p>
    </header>
  );
}
