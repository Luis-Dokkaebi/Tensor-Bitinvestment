/** App shell: brand header, persistent DEMO banner, mobile-first navigation. */
import { useEffect, useState, type ReactNode } from 'react';
import { ACTORS, useApp } from './store';
import { Alert, Loading } from './components';
import { Overview, TensorExplorer } from './sections/DataSections';
import { FactorDiscovery, ExperimentHistory } from './sections/ResearchSections';
import { RegimeDetection } from './sections/RegimeSection';
import { RiskEngine, ExecutionLab } from './sections/RiskSections';
import { PortfolioScenarios } from './sections/PortfolioSection';
import { Backtesting } from './sections/BacktestSection';
import { GovernanceAudit } from './sections/GovernanceSection';

interface SectionDef {
  readonly id: string;
  readonly label: string;
  readonly render: () => ReactNode;
}

const SECTIONS: readonly SectionDef[] = [
  { id: 'overview', label: 'Overview', render: () => <Overview /> },
  { id: 'tensor', label: 'Tensor Explorer', render: () => <TensorExplorer /> },
  { id: 'factors', label: 'Factor Discovery', render: () => <FactorDiscovery /> },
  { id: 'regimes', label: 'Regime Detection', render: () => <RegimeDetection /> },
  { id: 'risk', label: 'Risk Engine', render: () => <RiskEngine /> },
  { id: 'backtest', label: 'Backtesting', render: () => <Backtesting /> },
  { id: 'execution', label: 'Execution Lab', render: () => <ExecutionLab /> },
  { id: 'portfolio', label: 'Portfolio Scenarios', render: () => <PortfolioScenarios /> },
  { id: 'history', label: 'Experiment History', render: () => <ExperimentHistory /> },
  { id: 'governance', label: 'Governance & Audit', render: () => <GovernanceAudit /> },
];

const fromHash = (): string => {
  const h = window.location.hash.replace('#', '');
  return SECTIONS.some((s) => s.id === h) ? h : 'overview';
};

export function App() {
  const app = useApp();
  const [section, setSection] = useState(fromHash);

  useEffect(() => {
    const onHash = () => setSection(fromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (id: string) => {
    window.location.hash = id;
    setSection(id);
    window.scrollTo({ top: 0 });
  };

  const current = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];
  const isDemo = app.dataset?.dataStatus === 'DEMO' || !app.dataset;

  return (
    <div className="app">
      <header className="topbar">
        <img className="logo-mark" src="/brand/paymex-btc-mark-white.png" alt="PAYMEX BTC" width={23} height={30} />
        <img className="logo-word" src="/brand/paymex-btc-wordmark-white.png" alt="PAYMEX BTC" width={108} height={22} />
        <div className="title">
          <strong>BitInvestment Tensor Intelligence</strong>
          <span>Investigación cuantitativa · sin ejecución de órdenes</span>
        </div>
        <div className="spacer" />
        <label className="who">
          <span className="sr-only">Actuar como</span>
          <select value={app.actor.id} onChange={(e) => app.setActor(e.target.value)} aria-label="Actuar como (rol simulado)">
            {ACTORS.map((a) => (
              <option key={a.id} value={a.id}>{a.name} ({a.role}{a.kind === 'agent' ? ', agente' : ''})</option>
            ))}
          </select>
        </label>
      </header>

      {isDemo && (
        <div className="demo-banner" role="status">
          <span aria-hidden="true">◆</span> SIMULACIÓN DEMO — datos sintéticos generados localmente. No son precios reales, resultados históricos ni operaciones ejecutadas.
        </div>
      )}
      {app.governance.paused && (
        <div className="demo-banner paused" role="alert">
          <span aria-hidden="true">✕</span> Sistema en PAUSA: {app.governance.pauseReason}
        </div>
      )}

      <div className="layout">
        <nav className="nav" aria-label="Secciones">
          {SECTIONS.map((s, i) => (
            <button key={s.id} type="button" aria-current={s.id === current.id ? 'page' : undefined} onClick={() => go(s.id)}>
              <span className="num-badge">{String(i + 1).padStart(2, '0')}</span>
              {s.label}
            </button>
          ))}
        </nav>
        <main>
          {app.storageNotice && <Alert kind="warn" title="Almacenamiento local:">{app.storageNotice}</Alert>}
          {app.loadError ? (
            <Alert kind="error" title="No se pudo construir el dataset.">{app.loadError}</Alert>
          ) : !app.dataset ? (
            <Loading label="Construyendo tensor DEMO (5 activos × 13 variables × 730 días × 3 mercados)…" />
          ) : (
            current.render()
          )}
        </main>
      </div>

      <footer className="footer">
        <img src="/brand/paymex-btc-wordmark-ink.png" alt="PAYMEX BTC" width={88} height={18} />
        <span>BitInvestment · Tensor Intelligence. Herramienta de investigación: no es asesoría financiera, no promete rendimientos y no envía órdenes.</span>
        {app.dataset && <span className="mono">dataset {app.dataset.version}</span>}
      </footer>
    </div>
  );
}
