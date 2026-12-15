/** Governance & Audit: roles, approvals (four-eyes), kill switch, config versions, agents, audit chain. */
import { useState } from 'react';
import { useApp } from '../store';
import { Alert, Badge, Card, DataTable, Field, NumberInput, PageHeader, SignalStatusBadge, StatusBadge } from '../components';
import { dateTime } from '../format';
import {
  decideApproval,
  requestApproval,
  rollbackConfig,
  saveConfigVersion,
  setPaused,
  ROLE_PERMISSIONS,
  type ApprovalPurpose,
  type Permission,
  type Role,
} from '../../core/governance/governance';
import { AGENT_SPECS, runAllAgents, supervise, type AgentRun, type SupervisorReport } from '../../core/agents/agents';

const ROLES = Object.keys(ROLE_PERMISSIONS) as Role[];
const PERMS: readonly Permission[] = ['view', 'run_experiment', 'create_signal', 'request_approval', 'approve', 'pause', 'rollback', 'edit_config'];
const PURPOSE_LABEL: Record<ApprovalPurpose, string> = { paper_trading: 'paper trading', activation: 'activación' };

function Feedback({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return <div style={{ marginTop: 8 }}><Alert kind={msg.ok ? 'info' : 'error'}>{msg.text}</Alert></div>;
}

function AgentsCard() {
  const app = useApp();
  const [runs, setRuns] = useState<readonly AgentRun[] | null>(null);
  const [report, setReport] = useState<SupervisorReport | null>(null);
  const run = () => {
    const ctx = { at: new Date().toISOString(), dataset: app.dataset, experiments: app.experiments, regime: app.regime, risk: app.risk, study: app.study, governance: app.governance };
    const rs = runAllAgents(ctx);
    const rep = supervise(rs, ctx);
    setRuns(rs);
    setReport(rep);
    app.audit('agents.run', 'supervisor', { consistent: rep.consistent, findings: rep.findings.length, runs: rs.map((r) => `${r.agentId}:${r.logHash}`) });
  };
  return (
    <Card title="Agentes especializados y supervisor" actions={<button type="button" className="btn small" onClick={run}>Ejecutar agentes</button>}>
      <p className="small muted">Agentes deterministas con contrato declarado. Ninguno inventa datos, aprueba señales ni envía órdenes; el supervisor verifica versión de dataset común, evidencia, integridad del registro y propagación de la etiqueta DEMO.</p>
      <details>
        <summary>Contratos de los agentes</summary>
        <DataTable rows={AGENT_SPECS} rowKey={(s) => s.id} columns={[
          { key: 'n', label: 'Agente', render: (s) => s.name },
          { key: 'o', label: 'Objetivo', render: (s) => s.objective },
          { key: 'i', label: 'Entradas', render: (s) => s.inputs.join(', ') },
          { key: 't', label: 'Herramientas permitidas', render: (s) => s.allowedTools.join(', ') },
          { key: 'out', label: 'Salida', render: (s) => <code>{s.outputs}</code> },
          { key: 'a', label: 'Se abstiene si', render: (s) => s.abstainWhen },
        ]} />
      </details>
      {report && (
        <div style={{ marginTop: 10 }}>
          {report.consistent ? <Badge severity="good">Supervisor: consistente</Badge> : <Badge severity="critical">Supervisor: hallazgos</Badge>}
          {report.findings.length > 0 && <ul>{report.findings.map((f) => <li key={f}>{f}</li>)}</ul>}
        </div>
      )}
      {runs && (
        <DataTable rows={runs} rowKey={(r) => r.agentId} columns={[
          { key: 'a', label: 'Agente', render: (r) => r.agentId },
          { key: 's', label: 'Estado', render: (r) => (r.abstained ? <Badge severity="neutral">se abstuvo</Badge> : <Badge severity="good">emitió</Badge>) },
          { key: 'o', label: 'Salida', render: (r) => (r.abstained ? r.abstainReason : <code className="small" style={{ overflowWrap: 'anywhere' }}>{JSON.stringify(r.output)}</code>) },
          { key: 'e', label: 'Evidencia', render: (r) => <span className="small">{r.evidence.join(' · ') || '—'}</span> },
          { key: 'h', label: 'Hash', render: (r) => <code>{r.logHash}</code> },
        ]} />
      )}
    </Card>
  );
}

export function GovernanceAudit() {
  const app = useApp();
  const g = app.governance;
  const [pauseReason, setPauseReason] = useState('');
  const [decisionReason, setDecisionReason] = useState('');
  const [note, setNote] = useState('');
  const [cpRank, setCpRank] = useState(3);
  const [feeBps, setFeeBps] = useState(10);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const done = (err: string | null, okText: string) => setMsg(err ? { ok: false, text: err } : { ok: true, text: okText });

  const exportAudit = () => {
    const blob = new Blob([JSON.stringify(g.auditLog, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="stack">
      <PageHeader
        title="Governance & Audit"
        lede="Roles, permisos, aprobación humana con regla de cuatro ojos, pausa de integraciones, versiones de configuración con rollback, agentes con contrato y bitácora encadenada por hash. Sesión local de demostración: los roles se simulan sin autenticación real."
      />
      <div className="row">
        <Badge severity="neutral">Actuando como: {app.actor.name} ({app.actor.role}{app.actor.kind === 'agent' ? ', agente' : ''})</Badge>
        {app.chainBreak === -1 ? <Badge severity="good">Cadena de auditoría íntegra · {g.auditLog.length} eventos</Badge> : <Badge severity="critical">Cadena rota en evento #{app.chainBreak + 1}</Badge>}
        {g.paused ? <Badge severity="critical">En pausa</Badge> : <Badge severity="good">Operativo (sin integraciones de ejecución)</Badge>}
      </div>
      <Feedback msg={msg} />

      <Card title="Pausa / kill switch">
        <p className="small muted">Pausar bloquea aprobaciones y cualquier integración operativa futura. Este sistema no tiene conexión de ejecución: la pausa es el control previsto para cuando exista.</p>
        <div className="fields">
          <Field label="Motivo (obligatorio)"><input value={pauseReason} onChange={(e) => setPauseReason(e.target.value)} placeholder="p. ej. revisión de datos" maxLength={200} /></Field>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          {g.paused ? (
            <button type="button" className="btn" disabled={!app.allowed('pause')} onClick={() => { done(app.transact((s, a, at) => setPaused(s, a, false, pauseReason, at)), 'Sistema reanudado.'); setPauseReason(''); }}>Reanudar</button>
          ) : (
            <button type="button" className="btn danger" disabled={!app.allowed('pause')} onClick={() => { done(app.transact((s, a, at) => setPaused(s, a, true, pauseReason, at)), 'Sistema en pausa.'); setPauseReason(''); }}>Pausar</button>
          )}
          {!app.allowed('pause') && <span className="small muted">Tu rol no puede pausar.</span>}
        </div>
      </Card>

      <Card title={`Señales registradas (${g.signals.length})`}>
        {g.signals.length === 0 ? (
          <p className="muted">No hay señales. Regístralas desde Backtesting.</p>
        ) : (
          <DataTable rows={g.signals} rowKey={(s) => s.id} columns={[
            { key: 'i', label: 'Id', render: (s) => <code>{s.id}</code> },
            { key: 's', label: 'Estado', render: (s) => <SignalStatusBadge status={s.status} /> },
            { key: 'd', label: 'Datos', render: (s) => <StatusBadge status={s.dataStatus} /> },
            { key: 'c', label: 'Creada por', render: (s) => s.createdBy },
            { key: 'a', label: 'Solicitar', render: (s) => (
              <div className="row">
                {(['paper_trading', 'activation'] as const).map((p) => (
                  <button key={p} type="button" className="btn secondary small" disabled={!app.allowed('request_approval')}
                    onClick={() => done(app.transact((st, a, at) => requestApproval(st, a, s.id, p, at)), `Solicitud de ${PURPOSE_LABEL[p]} creada.`)}>
                    {PURPOSE_LABEL[p]}
                  </button>
                ))}
              </div>
            ) },
          ]} />
        )}
      </Card>

      <Card title="Aprobaciones">
        <div className="fields" style={{ marginBottom: 8 }}>
          <Field label="Motivo de la decisión"><input value={decisionReason} onChange={(e) => setDecisionReason(e.target.value)} maxLength={200} placeholder="p. ej. evidencia insuficiente" /></Field>
        </div>
        {g.approvals.length === 0 ? (
          <p className="muted">Sin solicitudes.</p>
        ) : (
          <DataTable rows={[...g.approvals].reverse()} rowKey={(r) => r.id} columns={[
            { key: 's', label: 'Señal', render: (r) => <code>{r.signalId}</code> },
            { key: 'p', label: 'Propósito', render: (r) => PURPOSE_LABEL[r.purpose] },
            { key: 'r', label: 'Solicitó', render: (r) => `${r.requestedBy} · ${dateTime(r.requestedAt)}` },
            { key: 'e', label: 'Estado', render: (r) => <Badge severity={r.state === 'approved' ? 'good' : r.state === 'rejected' ? 'critical' : 'warning'}>{r.state === 'pending' ? 'pendiente' : r.state === 'approved' ? 'aprobada' : 'rechazada'}</Badge> },
            { key: 'd', label: 'Decisión', render: (r) => (r.state === 'pending' ? (
              <div className="row">
                <button type="button" className="btn small" onClick={() => done(app.transact((st, a, at) => decideApproval(st, a, r.id, 'approved', decisionReason || 'sin motivo', at)), 'Solicitud aprobada.')}>Aprobar</button>
                <button type="button" className="btn secondary small" onClick={() => done(app.transact((st, a, at) => decideApproval(st, a, r.id, 'rejected', decisionReason || 'sin motivo', at)), 'Solicitud rechazada.')}>Rechazar</button>
              </div>
            ) : <span className="small">{r.decidedBy} · {r.reason}</span>) },
          ]} />
        )}
        <p className="small muted" style={{ marginTop: 6 }}>Reglas: agentes no aprueban; quien crea o solicita no aprueba; nada se aprueba en pausa; activación solo para señales “validada” con datos no DEMO. Los intentos denegados también quedan en la bitácora.</p>
      </Card>

      <Card title="Versiones de configuración">
        <div className="fields">
          <Field label="Rango CP por defecto"><NumberInput value={cpRank} min={1} max={8} onChange={(v) => setCpRank(Math.round(Math.max(1, Math.min(8, v))))} /></Field>
          <Field label="Comisión (bps)"><NumberInput value={feeBps} min={0} max={100} onChange={(v) => setFeeBps(Math.max(0, Math.min(100, v)))} /></Field>
          <Field label="Nota del cambio"><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} /></Field>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="btn" disabled={!app.allowed('edit_config') || !note.trim()}
            onClick={() => {
              const base = g.configVersions.find((c) => c.version === g.activeConfigVersion)?.config ?? {};
              done(app.transact((s, a, at) => saveConfigVersion(s, a, { ...base, cpRank, costs: { feeBps, impactCoef: 0.7 } }, note.trim(), at)), 'Nueva versión guardada y activa.');
              setNote('');
            }}>Guardar versión</button>
          {!app.allowed('edit_config') && <span className="small muted">Tu rol no puede editar configuración.</span>}
        </div>
        <DataTable rows={[...g.configVersions].reverse()} rowKey={(c) => String(c.version)} columns={[
          { key: 'v', label: 'Versión', render: (c) => <>v{c.version} {c.version === g.activeConfigVersion && <Badge severity="good">activa</Badge>}</> },
          { key: 'n', label: 'Nota', render: (c) => c.note },
          { key: 'b', label: 'Autor', render: (c) => `${c.createdBy} · ${dateTime(c.createdAt)}` },
          { key: 'c', label: 'Config', render: (c) => <code className="small" style={{ overflowWrap: 'anywhere' }}>{JSON.stringify(c.config)}</code> },
          { key: 'r', label: '', render: (c) => (c.version !== g.activeConfigVersion ? (
            <button type="button" className="btn secondary small" disabled={!app.allowed('rollback')} onClick={() => done(app.transact((s, a, at) => rollbackConfig(s, a, c.version, at)), `Rollback a v${c.version}.`)}>Rollback</button>
          ) : null) },
        ]} />
      </Card>

      <AgentsCard />

      <Card title="Matriz de permisos">
        <DataTable rows={ROLES} rowKey={(r) => r} columns={[
          { key: 'r', label: 'Rol', render: (r) => <strong>{r}</strong> },
          ...PERMS.map((p) => ({ key: p, label: p, render: (r: Role) => (ROLE_PERMISSIONS[r].includes(p) ? <span aria-label="sí">✓</span> : <span className="muted" aria-label="no">—</span>) })),
        ]} />
      </Card>

      <Card title="Bitácora de auditoría (encadenada por hash)" actions={<button type="button" className="btn secondary small" onClick={exportAudit} disabled={!g.auditLog.length}>Exportar JSON</button>}>
        {g.auditLog.length === 0 ? (
          <p className="muted">Sin eventos todavía.</p>
        ) : (
          <DataTable rows={[...g.auditLog].reverse()} rowKey={(e) => String(e.seq)} maxRows={80} columns={[
            { key: 's', label: '#', numeric: true, render: (e) => e.seq },
            { key: 't', label: 'Fecha', render: (e) => dateTime(e.at) },
            { key: 'a', label: 'Actor', render: (e) => `${e.actor.id} (${e.actor.role}${e.actor.kind === 'agent' ? ', agente' : ''})` },
            { key: 'x', label: 'Acción', render: (e) => <code>{e.action}</code> },
            { key: 'o', label: 'Objeto', render: (e) => <span className="small" style={{ overflowWrap: 'anywhere' }}>{e.target}</span> },
            { key: 'h', label: 'Hash ← previo', render: (e) => <code className="small">{e.hash} ← {e.prevHash}</code> },
          ]} />
        )}
      </Card>
    </div>
  );
}
