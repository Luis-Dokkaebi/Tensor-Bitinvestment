import {
  appendAudit,
  decideApproval,
  initialGovernance,
  registerSignal,
  requestApproval,
  rollbackConfig,
  saveConfigVersion,
  setPaused,
  verifyAuditChain,
  type Actor,
  type GovernanceState,
  type SignalRecord,
} from '../src/core/governance/governance';
import { runAllAgents, supervise, type AgentContext } from '../src/core/agents/agents';

const AT = '2026-01-01T00:00:00Z';
const researcher: Actor = { id: 'u-res', name: 'Investigador', role: 'researcher', kind: 'human' };
const approver: Actor = { id: 'u-apr', name: 'Aprobador', role: 'approver', kind: 'human' };
const admin: Actor = { id: 'u-adm', name: 'Admin', role: 'admin', kind: 'human' };
const bot: Actor = { id: 'agent-x', name: 'Bot', role: 'admin', kind: 'agent' };
const viewer: Actor = { id: 'u-view', name: 'Lector', role: 'viewer', kind: 'human' };

const signal = (over: Partial<SignalRecord> = {}): SignalRecord => ({ id: 'sig-1', createdBy: researcher.id, status: 'experimental', dataStatus: 'DEMO', datasetVersion: 'v1', summary: '', ...over });

function withRequest(sig: SignalRecord, purpose: 'paper_trading' | 'activation'): GovernanceState {
  let s = initialGovernance({}, AT);
  const r1 = registerSignal(s, researcher, sig, AT);
  s = r1.state;
  const r2 = requestApproval(s, researcher, sig.id, purpose, AT);
  expect(r2.ok).toBe(true);
  return r2.state;
}

describe('audit chain', () => {
  test('detects tampering', () => {
    let s = initialGovernance({}, AT);
    s = appendAudit(s, admin, 'a', 't', {}, AT);
    s = appendAudit(s, admin, 'b', 't', { x: 1 }, AT);
    expect(verifyAuditChain(s.auditLog)).toBe(-1);
    const tampered = s.auditLog.map((e, i) => (i === 0 ? { ...e, action: 'edited' } : e));
    expect(verifyAuditChain(tampered)).toBe(0);
  });
});

describe('approvals', () => {
  test('four-eyes rule: requester cannot approve', () => {
    const s = withRequest(signal(), 'paper_trading');
    const res = decideApproval(s, { ...researcher, role: 'admin' }, s.approvals[0].id, 'approved', 'ok', AT);
    expect(res.ok).toBe(false);
    expect(!res.ok && res.error).toMatch(/cuatro ojos/);
    expect(res.state.auditLog.at(-1)?.action).toBe('approval.denied_attempt');
  });

  test('agents can never approve', () => {
    const s = withRequest(signal(), 'paper_trading');
    const res = decideApproval(s, bot, s.approvals[0].id, 'approved', 'ok', AT);
    expect(!res.ok && res.error).toMatch(/agentes/i);
  });

  test('activation is blocked for DEMO or non-validated signals', () => {
    const s = withRequest(signal({ status: 'validada', dataStatus: 'DEMO' }), 'activation');
    expect(decideApproval(s, approver, s.approvals[0].id, 'approved', 'ok', AT).ok).toBe(false);
    const s2 = withRequest(signal({ status: 'experimental', dataStatus: 'REAL' }), 'activation');
    expect(decideApproval(s2, approver, s2.approvals[0].id, 'approved', 'ok', AT).ok).toBe(false);
  });

  test('a different human approver can approve paper trading', () => {
    const s = withRequest(signal(), 'paper_trading');
    const res = decideApproval(s, approver, s.approvals[0].id, 'approved', 'revisado', AT);
    expect(res.ok).toBe(true);
    expect(res.state.approvals[0].state).toBe('approved');
    expect(verifyAuditChain(res.state.auditLog)).toBe(-1);
  });

  test('pause blocks approvals; viewers cannot pause', () => {
    let s = withRequest(signal(), 'paper_trading');
    expect(setPaused(s, viewer, true, 'x', AT).ok).toBe(false);
    s = setPaused(s, approver, true, 'incidente de datos', AT).state;
    expect(s.paused).toBe(true);
    expect(decideApproval(s, approver, s.approvals[0].id, 'approved', 'ok', AT).ok).toBe(false);
  });

  test('config versions and rollback', () => {
    let s = initialGovernance({ a: 1 }, AT);
    s = saveConfigVersion(s, admin, { a: 2 }, 'cambio', AT).state;
    expect(s.activeConfigVersion).toBe(2);
    s = rollbackConfig(s, admin, 1, AT).state;
    expect(s.activeConfigVersion).toBe(1);
    expect(rollbackConfig(s, researcher, 2, AT).ok).toBe(false);
  });
});

describe('agents and supervisor', () => {
  const ctx: AgentContext = { at: AT, dataset: null, experiments: [], regime: null, risk: null, study: null, governance: initialGovernance({}, AT) };

  test('agents abstain without inputs; governance agent always runs', () => {
    const runs = runAllAgents(ctx);
    expect(runs.filter((r) => r.abstained).map((r) => r.agentId)).toEqual(['data-quality', 'tensor-research', 'regime', 'risk', 'backtesting', 'execution']);
    expect(runs.find((r) => r.agentId === 'governance')?.abstained).toBe(false);
    expect(supervise(runs, ctx).consistent).toBe(true);
  });

  test('supervisor detects altered agent logs', () => {
    const runs = runAllAgents(ctx).map((r) => (r.agentId === 'governance' ? { ...r, evidence: ['falsificado'] } : r));
    expect(supervise(runs, ctx).findings.join(' ')).toMatch(/alterado/);
  });
});
