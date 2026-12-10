import { useCallback, useEffect, useMemo, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { getDefaultVosgesMap } from '../../lib/seed-campaign';
import { useCampaign } from '../../lib/store';
import type { AtmospherePreset, AxialCoord, HexMapData, HexTile } from '../../types';
import { hexDistance, hexKey } from './hexMath';
import { HexMapScene } from './Scene3D/HexMapScene';
import { GmDrawer } from './UI/GmDrawer';
import { HexCard } from './UI/HexCard';
import { MapHudBar } from './UI/MapHudBar';
import { MapManagerModal } from './UI/MapManagerModal';

export function HexcrawlPage() {
  const { state, effectiveRole, saving, updateCampaign } = useCampaign();
  const isGmView = effectiveRole === 'dm';
  const map = state.hexcrawl;

  const [selectedKey, setSelectedKey] = useState<string | null>('0,0');
  const [showLabels, setShowLabels] = useState(true);
  const [managerOpen, setManagerOpen] = useState(false);
  const [cameraResetTick, setCameraResetTick] = useState(0);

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
      } else if (selectedKey) {
        setSelectedKey(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [managerOpen, selectedKey]);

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
      void updateCampaign((prev) => ({
        ...prev,
        hexcrawl: {
          ...prev.hexcrawl,
          partyHex: { q: coord.q, r: coord.r },
        },
      }));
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

  if (!map) {
    return (
      <div className="flex h-[calc(100dvh-6.25rem)] w-full items-center justify-center bg-void p-6 md:h-[calc(100dvh-3.5rem)]">
        <div className="dossier-frame max-w-md rounded-[3px] p-6 text-center">
          <h1 className="font-display text-[22px] font-semibold text-ink">Mapa indisponível</h1>
          <p className="mt-2 text-[14px] text-ink-secondary">
            Nenhum dado de mapa foi encontrado no estado atual da campanha.
          </p>
        </div>
      </div>
    );
  }

  const showPlayerCard = Boolean(
    selectedHex && !isGmView && selectedHex.visibility !== 'hidden'
  );

  const rumorText =
    fogStats && fogStats.rumored > 0
      ? ` · ${fogStats.rumored} ${fogStats.rumored === 1 ? 'rumor' : 'rumores'}`
      : '';

  return (
    <section
      aria-label="Mapa 3D Hexcrawl"
      className="relative h-[calc(100dvh-6.25rem)] w-full overflow-hidden bg-void md:h-[calc(100dvh-3.5rem)]"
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
        onSelectHex={(h) => setSelectedKey(h ? hexKey(h.q, h.r) : null)}
      />

      {/* Rodapé esquerdo: faixa cartográfica seca (N↑ Centralizar + resumo discreto do DM) */}
      {!showPlayerCard ? (
        <div className="absolute bottom-4 left-4 z-20 flex items-stretch divide-x divide-line rounded-[2px] border border-line-strong bg-void/90 backdrop-blur-[6px]">
          <button
            type="button"
            onClick={() => setCameraResetTick((t) => t + 1)}
            data-pressable=""
            className="inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-surface-hover/75"
            title="Centralizar câmera e alinhar ao Norte"
          >
            <LocateFixed className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
            <span className="font-medium text-brass">N ↑</span>
            <span className="hidden text-ink-faint sm:inline">·</span>
            <span className="hidden sm:inline">Centralizar</span>
          </button>

          {isGmView && fogStats ? (
            <div className="hidden items-center px-3 py-1.5 text-[13px] tabular-nums text-ink-muted md:flex">
              {fogStats.revealed} de {fogStats.total} revelados{rumorText}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Editor do Mestre (somente DM fora da prévia de jogador) */}
      {selectedHex && isGmView ? (
        <GmDrawer
          hex={selectedHex}
          partyHex={map.partyHex}
          onUpdateHex={handleUpdateHex}
          onMoveParty={handleMoveParty}
          onRevealNeighbors={handleRevealNeighbors}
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
