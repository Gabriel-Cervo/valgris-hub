import React, { Suspense, lazy, useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { CampaignProvider, useCampaign } from './lib/store';
import type { AppTab } from './types';

// Cada módulo vira um chunk próprio, baixado só quando a aba é aberta.
// Import direto do arquivo da página (não do barrel) para não arrastar o módulo inteiro.
const SheetsPage = lazy(() =>
  import('./features/sheets/SheetsPage').then((mod) => ({ default: mod.SheetsPage }))
);
const CardsPage = lazy(() =>
  import('./features/cards/CardsPage').then((mod) => ({ default: mod.CardsPage }))
);
const CastlePage = lazy(() =>
  import('./features/castle/CastlePage').then((mod) => ({ default: mod.CastlePage }))
);
const DmScreenPage = lazy(() =>
  import('./features/dm/DmScreenPage').then((mod) => ({ default: mod.DmScreenPage }))
);
const HexcrawlPage = lazy(() =>
  import('./features/hexcrawl/HexcrawlPage').then((mod) => ({ default: mod.HexcrawlPage }))
);

// Pré-carrega as abas restantes quando o navegador estiver ocioso, para a troca seguir instantânea
function preloadModules(): void {
  void import('./features/sheets/SheetsPage');
  void import('./features/cards/CardsPage');
  void import('./features/castle/CastlePage');
}

const ModuleFallback: React.FC = () => (
  <div className="flex min-h-[60dvh] items-center justify-center">
    <div
      role="status"
      aria-live="polite"
      className="dossier-surface px-6 py-4 text-[14px] text-ink-muted"
    >
      Carregando módulo…
    </div>
  </div>
);

const ThreeDFallback: React.FC = () => (
  <div className="flex h-[calc(100dvh-3.5rem)] items-center justify-center p-6">
    <div
      role="status"
      aria-live="polite"
      className="dossier-frame flex items-center gap-3 px-6 py-4 text-[14px] text-ink-secondary"
    >
      <span
        aria-hidden="true"
        className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-crimson border-t-transparent"
      />
      <span>Carregando mapa 3D dos Vosges…</span>
    </div>
  </div>
);

const ValgrisWorkspace: React.FC = () => {
  const { effectiveRole, loading } = useCampaign();
  const [activeTab, setActiveTab] = useState<AppTab>('sheets');

  useEffect(() => {
    if (loading) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    idle(() => preloadModules());
  }, [loading]);

  // Impede que um jogador (ou DM em prévia) permaneça na aba Escudo DM
  useEffect(() => {
    if (effectiveRole !== 'dm' && activeTab === 'dm') {
      setActiveTab('sheets');
    }
  }, [effectiveRole, activeTab]);

  const renderActiveModule = () => {
    switch (activeTab) {
      case 'sheets':
        return <SheetsPage />;
      case 'cards':
        return <CardsPage />;
      case 'castle':
        return <CastlePage />;
      case 'hexcrawl':
        return (
          <Suspense fallback={<ThreeDFallback />}>
            <HexcrawlPage />
          </Suspense>
        );
      case 'dm':
        return effectiveRole === 'dm' ? <DmScreenPage /> : <SheetsPage />;
    }
  };

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {loading ? (
        <div className="flex min-h-[60dvh] items-center justify-center">
          <div
            role="status"
            aria-live="polite"
            className="dossier-surface px-6 py-4 text-[14px] text-ink-muted"
          >
            Carregando dossiê da campanha…
          </div>
        </div>
      ) : (
        <Suspense fallback={<ModuleFallback />}>{renderActiveModule()}</Suspense>
      )}
    </AppShell>
  );
};

export const App: React.FC = () => {
  return (
    <CampaignProvider>
      <ValgrisWorkspace />
    </CampaignProvider>
  );
};

export default App;
