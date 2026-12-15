/**
 * Governance & Audit. Pure, immutable state transitions:
 * - role-based permissions;
 * - hash-chained, append-only audit log (tampering breaks the chain);
 * - approval workflow: humans only, four-eyes (approver ≠ requester/creator),
 *   activation requires a validated signal on non-DEMO data;
 * - global pause (kill switch) and config versioning with rollback.
 * This module records decisions; it has no connection to any execution venue.
 */
import { fnv1a } from '../random';

export type Role = 'viewer' | 'researcher' | 'risk_manager' | 'approver' | 'admin';
export type Permission = 'view' | 'run_experiment' | 'create_signal' | 'request_approval' | 'approve' | 'pause' | 'rollback' | 'edit_config';

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  viewer: ['view'],
  researcher: ['view', 'run_experiment', 'create_signal', 'request_approval'],
  risk_manager: ['view', 'run_experiment', 'pause', 'edit_config', 'request_approval'],
  approver: ['view', 'approve', 'pause'],
  admin: ['view', 'run_experiment', 'create_signal', 'request_approval', 'approve', 'pause', 'rollback', 'edit_config'],
};

export interface Actor {
  readonly id: string;
  readonly name: string;
  readonly role: Role;
  readonly kind: 'human' | 'agent';
}

export interface AuditEvent {
  readonly seq: number;
  readonly at: string;
  readonly actor: Pick<Actor, 'id' | 'role' | 'kind'>;
  readonly action: string;
  readonly target: string;
  readonly details: Readonly<Record<string, unknown>>;
  readonly prevHash: string;
  readonly hash: string;
}

export interface SignalRecord {
  readonly id: string;
  readonly createdBy: string;
  readonly status: 'experimental' | 'validada' | 'descartada';
  readonly dataStatus: string;
  readonly datasetVersion: string;
  readonly summary: string;
}

export type ApprovalPurpose = 'paper_trading' | 'activation';

export interface ApprovalRequest {
  readonly id: string;
  readonly signalId: string;
  readonly purpose: ApprovalPurpose;
  readonly requestedBy: string;
  readonly requestedAt: string;
  readonly state: 'pending' | 'approved' | 'rejected';
  readonly decidedBy?: string;
  readonly decidedAt?: string;
  readonly reason?: string;
}

export interface ConfigVersion {
  readonly version: number;
  readonly config: Readonly<Record<string, unknown>>;
  readonly createdAt: string;
  readonly createdBy: string;
  readonly note: string;
}

export interface GovernanceState {
  readonly auditLog: readonly AuditEvent[];
  readonly signals: readonly SignalRecord[];
  readonly approvals: readonly ApprovalRequest[];
  readonly paused: boolean;
  readonly pauseReason: string;
  readonly configVersions: readonly ConfigVersion[];
  readonly activeConfigVersion: number;
}

export type Transition =
  | { readonly ok: true; readonly state: GovernanceState }
  | { readonly ok: false; readonly error: string; readonly state: GovernanceState };

export const GENESIS_HASH = '00000000';

export function initialGovernance(config: Readonly<Record<string, unknown>>, at: string): GovernanceState {
  return {
    auditLog: [],
    signals: [],
    approvals: [],
    paused: false,
    pauseReason: '',
    configVersions: [{ version: 1, config, createdAt: at, createdBy: 'system', note: 'Configuración inicial' }],
    activeConfigVersion: 1,
  };
}

export const can = (actor: Actor, perm: Permission): boolean => ROLE_PERMISSIONS[actor.role].includes(perm);

const eventHash = (e: Omit<AuditEvent, 'hash'>): string => fnv1a(JSON.stringify([e.seq, e.at, e.actor, e.action, e.target, e.details, e.prevHash]));

export function appendAudit(state: GovernanceState, actor: Actor, action: string, target: string, details: Record<string, unknown>, at: string): GovernanceState {
  const prev = state.auditLog[state.auditLog.length - 1];
  const base = {
    seq: (prev?.seq ?? 0) + 1,
    at,
    actor: { id: actor.id, role: actor.role, kind: actor.kind },
    action,
    target,
    details,
    prevHash: prev?.hash ?? GENESIS_HASH,
  };
  return { ...state, auditLog: [...state.auditLog, { ...base, hash: eventHash(base) }] };
}

/** Returns -1 when the chain is intact, otherwise the index of the first broken event. */
export function verifyAuditChain(log: readonly AuditEvent[]): number {
  let prev = GENESIS_HASH;
  for (let i = 0; i < log.length; i++) {
    const { hash, ...rest } = log[i];
    if (rest.prevHash !== prev || eventHash(rest) !== hash) return i;
    prev = hash;
  }
  return -1;
}

const deny = (state: GovernanceState, error: string): Transition => ({ ok: false, error, state });

export function registerSignal(state: GovernanceState, actor: Actor, signal: SignalRecord, at: string): Transition {
  if (!can(actor, 'create_signal')) return deny(state, `El rol ${actor.role} no puede registrar señales.`);
  const exists = state.signals.some((s) => s.id === signal.id);
  const signals = exists ? state.signals.map((s) => (s.id === signal.id ? signal : s)) : [...state.signals, signal];
  const details = { status: signal.status, dataStatus: signal.dataStatus, datasetVersion: signal.datasetVersion };
  return { ok: true, state: appendAudit({ ...state, signals }, actor, exists ? 'signal.updated' : 'signal.registered', signal.id, details, at) };
}

export function requestApproval(state: GovernanceState, actor: Actor, signalId: string, purpose: ApprovalPurpose, at: string): Transition {
  if (!can(actor, 'request_approval')) return deny(state, `El rol ${actor.role} no puede solicitar aprobaciones.`);
  const signal = state.signals.find((s) => s.id === signalId);
  if (!signal) return deny(state, `Señal ${signalId} no registrada.`);
  if (signal.status === 'descartada') return deny(state, 'Una señal descartada no puede solicitar aprobación.');
  if (state.approvals.some((a) => a.signalId === signalId && a.purpose === purpose && a.state === 'pending')) {
    return deny(state, 'Ya existe una solicitud pendiente para esta señal y propósito.');
  }
  const req: ApprovalRequest = { id: `apr-${fnv1a(signalId + purpose + at)}`, signalId, purpose, requestedBy: actor.id, requestedAt: at, state: 'pending' };
  return { ok: true, state: appendAudit({ ...state, approvals: [...state.approvals, req] }, actor, 'approval.requested', signalId, { purpose, requestId: req.id }, at) };
}

/** Why an approval decision is not allowed, or null if it is. */
export function approvalBlocker(state: GovernanceState, actor: Actor, req: ApprovalRequest, decision: 'approved' | 'rejected'): string | null {
  const signal = state.signals.find((s) => s.id === req.signalId);
  if (actor.kind !== 'human') return 'Los agentes no pueden aprobar ni rechazar señales.';
  if (!can(actor, 'approve')) return `El rol ${actor.role} no tiene permiso de aprobación.`;
  if (req.state !== 'pending') return 'La solicitud ya fue resuelta.';
  if (actor.id === req.requestedBy || actor.id === signal?.createdBy) return 'Regla de cuatro ojos: quien crea o solicita no puede aprobar.';
  if (decision === 'approved' && state.paused) return 'El sistema está en pausa: no se aprueban activaciones.';
  if (decision === 'approved' && req.purpose === 'activation') {
    if (signal?.status !== 'validada') return 'Solo señales en estado "validada" pueden activarse.';
    if (signal.dataStatus === 'DEMO') return 'No se activan señales evaluadas con datos DEMO.';
  }
  return null;
}

export function decideApproval(state: GovernanceState, actor: Actor, requestId: string, decision: 'approved' | 'rejected', reason: string, at: string): Transition {
  const req = state.approvals.find((a) => a.id === requestId);
  if (!req) return deny(state, `Solicitud ${requestId} no encontrada.`);
  const blocker = approvalBlocker(state, actor, req, decision);
  if (blocker) {
    return { ok: false, error: blocker, state: appendAudit(state, actor, 'approval.denied_attempt', req.signalId, { requestId, decision, blocker }, at) };
  }
  const approvals = state.approvals.map((a) => (a.id === requestId ? { ...a, state: decision, decidedBy: actor.id, decidedAt: at, reason } : a));
  return { ok: true, state: appendAudit({ ...state, approvals }, actor, `approval.${decision}`, req.signalId, { requestId, purpose: req.purpose, reason }, at) };
}

export function setPaused(state: GovernanceState, actor: Actor, paused: boolean, reason: string, at: string): Transition {
  if (!can(actor, 'pause')) return deny(state, `El rol ${actor.role} no puede pausar el sistema.`);
  if (!reason.trim()) return deny(state, 'Indica el motivo de la pausa o reanudación.');
  const next = { ...state, paused, pauseReason: paused ? reason : '' };
  return { ok: true, state: appendAudit(next, actor, paused ? 'system.paused' : 'system.resumed', 'operational-integrations', { reason }, at) };
}

export function saveConfigVersion(state: GovernanceState, actor: Actor, config: Readonly<Record<string, unknown>>, note: string, at: string): Transition {
  if (!can(actor, 'edit_config')) return deny(state, `El rol ${actor.role} no puede editar la configuración.`);
  const version = Math.max(...state.configVersions.map((c) => c.version)) + 1;
  const next = { ...state, configVersions: [...state.configVersions, { version, config, createdAt: at, createdBy: actor.id, note }], activeConfigVersion: version };
  return { ok: true, state: appendAudit(next, actor, 'config.saved', `v${version}`, { note }, at) };
}

export function rollbackConfig(state: GovernanceState, actor: Actor, version: number, at: string): Transition {
  if (!can(actor, 'rollback')) return deny(state, `El rol ${actor.role} no puede hacer rollback.`);
  if (!state.configVersions.some((c) => c.version === version)) return deny(state, `Versión v${version} inexistente.`);
  return { ok: true, state: appendAudit({ ...state, activeConfigVersion: version }, actor, 'config.rollback', `v${version}`, { from: state.activeConfigVersion }, at) };
}

/** Persistence boundary; the UI uses localStorage, tests use memory. */
export interface GovernanceRepository {
  load(): GovernanceState | null;
  save(state: GovernanceState): void;
}

export function memoryRepository(): GovernanceRepository {
  let stored: GovernanceState | null = null;
  return {
    load: () => stored,
    save: (s) => {
      stored = s;
    },
  };
}
