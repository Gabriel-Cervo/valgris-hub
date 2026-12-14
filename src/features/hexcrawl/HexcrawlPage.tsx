import { useCallback, useEffect, useMemo, useState } from 'react';
import { LocateFixed, Compass, Monitor } from 'lucide-react';
import { TravelPanel } from '../dm/travel/TravelPanel';
import { moveParty, travelAction } from '../../lib/travel';
import { displayUrl } from '../../lib/display-view';
import { getDefaultVosgesMap } from '@campaign-seed';
import { useCampaignState, useCampaignActions } from '../../lib/store';
import type { AtmospherePreset, AxialCoord, HexMapData, HexTile } from '../../types';
import { hexDistance, hexKey } from './hexMath';
import { HexMapScene } from './Scene3D/HexMapScene';
import { GmDrawer } from './UI/GmDrawer';
import { HexCard } from './UI/HexCard';
import { MapHudBar } from './UI/MapHudBar';
import { MapManagerModal } from './UI/MapManagerModal';

export function HexcrawlPage() {
  const { state, effectiveRole, saving } = useCampaignState();
  const { updateCampaign } = useCampaignActions();
  const isGmView = effectiveRole === 'dm';
  const map = state.hexcrawl;

  const [selectedKey, setSelectedKey] = useState<string | null>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches ? null : '0,0'
  );
  const [showLabels, setShowLabels] = useState(true);
  const [managerOpen, setManagerOpen] = useState(false);
  const [cameraResetTick, setCameraResetTick] = useState(0);
  const [travelOpen, setTravelOpen] = useState(false);

  // Fecha o gerenciador de mapas se o DM ativar "Ver Jogador" ou trocar para Jogador
  useEffect(() => {
    if (!isGmView && managerOpen) {
      setManagerOpen(false);
    }
  }, [isGmView, managerOpen]);

  // Atalho Escape para fechar modal ou desmarcar hexágono
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (managerOpen) {
        setManagerOpen(false);
      } else if (travelOpen) {
        setTravelOpen(false);
      } else if (selectedKey) {
        setSelectedKey(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [managerOpen, selectedKey, travelOpen]);

  const selectedHex = useMemo(() => {
    if (!map || !selectedKey) return null;
    return map.hexes.find((h) => hexKey(h.q, h.r) === selectedKey) ?? null;
  }, [map, selectedKey]);

  const fogStats = useMemo(() => {
    if (!map || !isGmView) return null;
    let revealed = 0;
    let rumored = 0;
    for (const h of map.hexes) {
      if (h.visibility === 'populated' || h.visibility === 'terrain') revealed++;
      else if (h.visibility === 'rumored') rumored++;
    }
    return { revealed, rumored, total: map.hexes.length };
  }, [map, isGmView]);

  const handleUpdateHex = useCallback(
    (q: number, r: number, patch: Partial<HexTile>) => {
      if (!isGmView) return;
      void updateCampaign((prev) => ({
        ...prev,
        hexcrawl: {
          ...prev.hexcrawl,
          hexes: prev.hexcrawl.hexes.map((h) =>
            h.q === q && h.r === r ? { ...h, ...patch } : h
          ),
        },
      }));
    },
    [isGmView, updateCampaign]
  );

  const handleMoveParty = useCallback(
    (coord: AxialCoord) => {
      if (!isGmView) return;
      setSelectedKey(null);
      setTravelOpen(true);
      void updateCampaign(travelAction((prev, roll) => moveParty(prev, coord, roll)));
    },
    [isGmView, updateCampaign]
  );

  const handleSetRegion = useCallback(
    (q: number, r: number, region: string) => {
      if (!isGmView) return;
      void updateCampaign((prev) => {
        if (!prev.dm) return prev;
        const next = { ...(prev.dm.hexRegions ?? {}) };
        if (region) next[`${q},${r}`] = region;
        else delete next[`${q},${r}`];
        return { ...prev, dm: { ...prev.dm, hexRegions: next } };
      });
    },
    [isGmView, updateCampaign]
  );

  const handleRevealNeighbors = useCallback(
    (coord: AxialCoord) => {
      if (!isGmView) return;
      void updateCampaign((prev) => ({
        ...prev,
        hexcrawl: {
          ...prev.hexcrawl,
          hexes: prev.hexcrawl.hexes.map((h) =>
            hexDistance(coord, h) === 1 && h.visibility === 'hidden'
              ? { ...h, visibility: 'terrain' }
              : h
          ),
        },
      }));
    },
    [isGmView, updateCampaign]
  );

  const handleChangeAtmosphere = useCallback(
    (preset: AtmospherePreset) => {
      if (!isGmView) return;
      void updateCampaign((prev) => ({
        ...prev,
        hexcrawl: {
          ...prev.hexcrawl,
          atmosphere: preset,
        },
      }));
    },
    [isGmView, updateCampaign]
  );

  const handleUpdateMeta = useCallback(
    (patch: Partial<Pick<HexMapData, 'title' | 'subtitle' | 'hexScaleKm'>>) => {
      if (!isGmView) return;
      void updateCampaign((prev) => ({
        ...prev,
        hexcrawl: {
          ...prev.hexcrawl,
          ...patch,
        },
      }));
    },
    [isGmView, updateCampaign]
  );

  const handleReplaceMap = useCallback(
    async (nextMap: HexMapData) => {
      if (!isGmView) return;
      await updateCampaign((prev) => ({
        ...prev,
        hexcrawl: nextMap,
      }));
      setTravelOpen(false);
      setSelectedKey(hexKey(nextMap.partyHex.q, nextMap.partyHex.r));
    },
    [isGmView, updateCampaign]
  );

  const handleResetVosges = useCallback(async () => {
    if (!isGmView) return;
    const fresh = getDefaultVosgesMap();
    await updateCampaign((prev) => ({
      ...prev,
      hexcrawl: {
        ...fresh,
        slug: prev.hexcrawl.slug || fresh.slug,
      },
    }));
    setSelectedKey('0,0');
  }, [isGmView, updateCampaign]);

  const handleSelectHex = useCallback(
    (h: HexTile | null) => {
      setTravelOpen(false);
      setSelectedKey(h ? hexKey(h.q, h.r) : null);
    },
    []
  );

  if (!map) {
    return (
      <div className="flex h-[calc(100dvh-var(--app-top-h)-var(--mobile-nav-h))] w-full items-center justify-center bg-z-black p-6">
        <div className="z-panel z-panel--shadow max-w-md p-6 text-center">
          <h1 className="z-title text-[28px]">mapa indisponível</h1>
          <p className="mt-2 text-[14px] text-z-ink2">
            Nenhum dado de mapa foi encontrado no estado atual da campanha.
          </p>
        </div>
      </div>
    );
  }

  const showPlayerCard = Boolean(
    selectedHex && !isGmView && selectedHex.visibility !== 'hidden'
  );

  return (
    <section
      aria-label="Mapa 3D Hexcrawl"
      className="relative h-[calc(100dvh-var(--app-top-h)-var(--mobile-nav-h))] w-full overflow-hidden bg-z-black"
    >
      <MapHudBar
        map={map}
        isGmView={isGmView}
        showLabels={showLabels}
        saving={saving}
        onToggleLabels={() => setShowLabels((v) => !v)}
        onChangeAtmosphere={handleChangeAtmosphere}
        onOpenManager={() => setManagerOpen(true)}
      />

      {/* Cena 3D Principal */}
      <HexMapScene
        map={map}
        isGmView={isGmView}
        selectedKey={selectedKey}
        showLabels={showLabels}
        suppressHtml={managerOpen}
        cameraResetTick={cameraResetTick}
        onSelectHex={handleSelectHex}
      />

      {/* Rodapé esquerdo Zine: Centralizar + etiquetas de revelados e rumores */}
      {!showPlayerCard ? (
        <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2 border-[3px] border-z-rule bg-z-black p-1.5 sm:bottom-4 sm:left-4">
          <button
            type="button"
            onClick={() => setCameraResetTick((t) => t + 1)}
            data-pressable=""
            className="z-btn min-h-[38px] gap-1.5 px-3 text-[14px]"
            title="Centralizar câmera e alinhar ao Norte"
          >
            <LocateFixed className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden="true" />
            <span className="text-z-app">N ↑</span>
            <span className="hidden sm:inline">Centralizar</span>
          </button>

          {isGmView && fogStats ? (
            <>
              <span className="hidden bg-z-app px-2.5 py-1 font-anton text-[15px] leading-none tabular-nums text-z-black md:inline-block">
                {fogStats.revealed} de {fogStats.total} revelados
              </span>
              {fogStats.rumored > 0 ? (
                <span className="hidden border-[2px] border-z-app2 px-2 py-0.5 font-anton text-[15px] leading-none tabular-nums text-z-app2 md:inline-block">
                  {fogStats.rumored} {fogStats.rumored === 1 ? 'rumor' : 'rumores'}
                </span>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}

      {/* Viagem e calendário (só Mestre) */}
      {isGmView && state.dm ? (
        <div className="absolute left-3 top-[calc(5.25rem+(var(--text-scale,1)-1)*9rem)] z-20 flex max-w-[calc(100%-1.5rem)] flex-col items-start gap-2 sm:left-4 sm:top-[calc(6.25rem+(var(--text-scale,1)-1)*9rem)]">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { setSelectedKey(null); setTravelOpen((v) => !v); }}
              aria-expanded={travelOpen}
              className="z-btn ctl-md gap-1.5 bg-z-black"
            >
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              {travelOpen ? 'Fechar viagem' : state.dm.travel?.pendingOptions?.length ? 'Viagem · encontro' : 'Viagem'}
            </button>
            <button
              type="button"
              onClick={() => window.open(displayUrl(), '_blank', 'noopener')}
              className="z-btn ctl-md gap-1.5 bg-z-black"
              title="Abre a tela da mesa (somente leitura) em outra janela"
            >
              <Monitor className="h-4 w-4 shrink-0" aria-hidden="true" />
              Tela da mesa
            </button>
          </div>
          {travelOpen ? (
            <div className="z-panel max-h-[calc(100dvh-var(--app-top-h)-var(--mobile-nav-h)-13rem)] w-[min(26rem,100%)] overflow-y-auto overscroll-contain border-z-paper bg-z-black p-4 shadow-[5px_5px_0_var(--z-app)]">
              <TravelPanel compact state={state} onUpdateState={(fn) => void updateCampaign(fn)} />
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Editor do Mestre (somente DM fora da prévia de jogador) */}
      {selectedHex && isGmView ? (
        <GmDrawer
          hex={selectedHex}
          scale={map.hexScaleKm}
          pending={Boolean(state.dm?.travel?.pendingOptions?.length)}
          partyHex={map.partyHex}
          onUpdateHex={handleUpdateHex}
          onMoveParty={handleMoveParty}
          onRevealNeighbors={handleRevealNeighbors}
          region={state.dm?.hexRegions?.[`${selectedHex.q},${selectedHex.r}`] ?? ''}
          onSetRegion={(r) => handleSetRegion(selectedHex.q, selectedHex.r, r)}
          onClose={() => setSelectedKey(null)}
        />
      ) : null}

      {/* Card público do Jogador (apenas para hexágonos não ocultos) */}
      {showPlayerCard && selectedHex ? (
        <HexCard
          hex={selectedHex}
          partyHex={map.partyHex}
          hexScaleKm={map.hexScaleKm}
          onClose={() => setSelectedKey(null)}
        />
      ) : null}

      {/* Modal de Mapas e JSON (somente DM) */}
      {managerOpen && isGmView ? (
        <MapManagerModal
          map={map}
          onUpdateMeta={handleUpdateMeta}
          onReplaceMap={handleReplaceMap}
          onResetVosges={handleResetVosges}
          onClose={() => setManagerOpen(false)}
        />
      ) : null}
    </section>
  );
}
