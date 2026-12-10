import React, { Suspense, lazy, useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { CardsPage } from './features/cards';
import { CastlePage } from './features/castle';
import { DmScreenPage } from './features/dm';
import { SheetsPage } from './features/sheets';
import { CampaignProvider, useCampaign } from './lib/store';
import type { AppTab } from './types';

// Lazy-load do módulo 3D para manter o bundle Three.js / R3F separado das demais abas
const HexcrawlPage = lazy(() =>
  import('./features/hexcrawl').then((mod) => ({ default: mod.HexcrawlPage }))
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
        renderActiveModule()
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
