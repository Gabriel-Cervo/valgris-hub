import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { PlayerQuickRulesModal } from './components/PlayerQuickRulesModal';
import { ShortcutsDialog } from './components/ShortcutsDialog';
import { TAB_ORDER, isDmOnlyTab, setTabInUrl, tabFromUrl, useHotkeys } from './lib/hotkeys';
import { AppShell } from './components/AppShell';
import { isDisplayUrl } from './lib/display-view';
import { MODULE_LOADERS, preloadTab } from './lib/module-loaders';
import { CampaignProvider, useCampaignState } from './lib/store';
import type { AppTab } from './types';

// Cada módulo vira um chunk próprio, baixado só quando a aba é aberta (ou pré-carregado antes)
const DisplayView = lazy(() => import('./features/display/DisplayView').then((mod) => ({ default: mod.DisplayView })));
const SheetsPage = lazy(() => MODULE_LOADERS.sheets().then((mod) => ({ default: mod.SheetsPage })));
const CardsPage = lazy(() => MODULE_LOADERS.cards().then((mod) => ({ default: mod.CardsPage })));
const CastlePage = lazy(() => MODULE_LOADERS.castle().then((mod) => ({ default: mod.CastlePage })));
const DmScreenPage = lazy(() => MODULE_LOADERS.dm().then((mod) => ({ default: mod.DmScreenPage })));
const HexcrawlPage = lazy(() => MODULE_LOADERS.hexcrawl().then((mod) => ({ default: mod.HexcrawlPage })));

// Pré-carrega as abas leves quando o navegador estiver ocioso. O mestre também recebe o
// Mapa 3D (pesado, ~1 MB) de antemão, porque costuma abri-lo durante a sessão.
function preloadModules(isDm: boolean): void {
  preloadTab('sheets');
  preloadTab('castle');
  if (isDm) {
    preloadTab('cards');
    preloadTab('dm');
    preloadTab('hexcrawl');
  }
}

const ModuleFallback: React.FC = () => (
  <div className="flex min-h-[60dvh] items-center justify-center">
    <div
      role="status"
      aria-live="polite"
      className="z-panel px-6 py-4 text-[14px] text-z-ink3"
    >
      Carregando módulo…
    </div>
  </div>
);

const ThreeDFallback: React.FC = () => (
  <div className="flex h-[calc(100dvh-var(--app-top-h))] items-center justify-center p-6">
    <div
      role="status"
      aria-live="polite"
      className="z-panel flex items-center gap-3 px-6 py-4 text-[14px] text-z-ink2"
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
  const { effectiveRole, loading } = useCampaignState();
  const [activeTab, setActiveTabState] = useState<AppTab>(() => tabFromUrl() ?? 'sheets');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [quickRulesOpen, setQuickRulesOpen] = useState(false);

  const setActiveTab = useCallback((tab: AppTab) => {
    setActiveTabState(tab);
    setTabInUrl(tab);
  }, []);

  const openPalette = useCallback(() => {
    if (effectiveRole !== 'dm') return;
    setShortcutsOpen(false);
    setPaletteOpen(true);
  }, [effectiveRole]);

  // Alt+1…5 troca de aba; ? mostra a lista de atalhos
  useHotkeys({
    ...Object.fromEntries(
      TAB_ORDER.map((tab, index) => [
        `alt+${index + 1}`,
        () => {
          if (!isDmOnlyTab(tab) || effectiveRole === 'dm') setActiveTab(tab);
        },
      ])
    ),
    '?': () => setShortcutsOpen(true),
  });

  // Cmd+K / Ctrl+K: Mestre abre Paleta completa; Jogador abre Regras Rápidas OP2 (zero spoilers)
  useEffect(() => {
    if (effectiveRole !== 'dm') {
      setPaletteOpen(false);
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setShortcutsOpen(false);
        if (effectiveRole === 'dm') {
          setQuickRulesOpen(false);
          setPaletteOpen((prev) => !prev);
        } else {
          setQuickRulesOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [effectiveRole]);

  useEffect(() => {
    if (loading) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    idle(() => preloadModules(effectiveRole === 'dm'));
  }, [loading, effectiveRole]);

  // Impede que um jogador (ou DM em prévia) permaneça no Escudo DM ou no baralho de Cartas
  useEffect(() => {
    if (effectiveRole !== 'dm' && isDmOnlyTab(activeTab)) {
      setActiveTab('sheets');
    }
  }, [effectiveRole, activeTab, setActiveTab]);

  const renderActiveModule = () => {
    switch (activeTab) {
      case 'sheets':
        return <SheetsPage />;
      case 'cards':
        return effectiveRole === 'dm' ? <CardsPage /> : <SheetsPage />;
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
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onOpenCommandPalette={effectiveRole === 'dm' ? openPalette : undefined}
      onOpenQuickRules={() => {
        setShortcutsOpen(false);
        setPaletteOpen(false);
        setQuickRulesOpen(true);
      }}
    >
      {loading ? (
        <div className="flex min-h-[60dvh] items-center justify-center">
          <div
            role="status"
            aria-live="polite"
            className="z-panel px-6 py-4 text-[14px] text-z-ink3"
          >
            Carregando dossiê da campanha…
          </div>
        </div>
      ) : (
        <Suspense fallback={<ModuleFallback />}>{renderActiveModule()}</Suspense>
      )}
      {shortcutsOpen ? (
        <ShortcutsDialog isDm={effectiveRole === 'dm'} onClose={() => setShortcutsOpen(false)} />
      ) : null}
      {effectiveRole === 'dm' && paletteOpen ? (
        <CommandPaletteModal
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          onSelectTab={setActiveTab}
        />
      ) : null}
      <PlayerQuickRulesModal open={quickRulesOpen} onClose={() => setQuickRulesOpen(false)} />
    </AppShell>
  );
};

export const App: React.FC = () => {
  if (isDisplayUrl()) {
    return (
      <CampaignProvider>
        <Suspense fallback={<ModuleFallback />}>
          <DisplayView />
        </Suspense>
      </CampaignProvider>
    );
  }
  return (
    <CampaignProvider>
      <ValgrisWorkspace />
    </CampaignProvider>
  );
};

export default App;
