import { useEffect, useId, useRef, useState } from 'react';
import { Compass, Eye, Lock, MapPin, RotateCw, X } from 'lucide-react';
import type { AxialCoord, HexTile, VisibilityState } from '../../../types';
import { deriveRegion, planTrip, REGION_OPTIONS } from '../../../lib/travel';
import {
  BASE_TILES,
  POI_MODELS,
  TERRAIN_FEATURES,
  type AssetCatalogItem,
} from '../catalog';

interface GmDrawerProps {
  hex: HexTile;
  partyHex: AxialCoord;
  pending: boolean;
  onUpdateHex: (q: number, r: number, patch: Partial<HexTile>) => void;
  onMoveParty: (coord: AxialCoord) => void;
  onRevealNeighbors: (coord: AxialCoord) => void;
  /** Terreno de viagem do hex (vazio = deduzido do tile) */
  region?: string;
  onSetRegion?: (region: string) => void;
  onClose: () => void;
}

const VISIBILITY_OPTIONS: Array<{
  state: VisibilityState;
  label: string;
}> = [
  {
    state: 'hidden',
    label: 'Oculto',
  },
  {
    state: 'rumored',
    label: 'Rumor',
  },
  {
    state: 'terrain',
    label: 'Terreno',
  },
  {
    state: 'populated',
    label: 'Populado',
  },
];

interface TextDraft {
  title: string;
  description: string;
  rumorTitle: string;
  rumorDescription: string;
  secretNotes: string;
}

function GroupedSelect({
  id,
  label,
  value,
  items,
  allowNone,
  onChange,
  onRotate,
  rotationDeg,
}: {
  id: string;
  label: string;
  value: string;
  items: AssetCatalogItem[];
  allowNone?: boolean;
  onChange: (val: string) => void;
  onRotate: () => void;
  rotationDeg: number;
}) {
  const groups = Array.from(new Set(items.map((i) => i.group)));

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-z-ink2">
          {label}
        </label>
        <button
          type="button"
          onClick={onRotate}
          className="z-btn-ghost ctl-sm gap-1 tabular-nums"
          title="Girar peça em 60°"
        >
          <RotateCw className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden="true" />
          <span>{rotationDeg}°</span>
        </button>
      </div>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="z-input w-full px-3 py-2 text-[16px] sm:text-[14px]"
      >
        {allowNone ? <option value="">Nenhum</option> : null}
        {groups.map((grp) => (
          <optgroup key={grp} label={grp}>
            {items
              .filter((i) => i.group === grp)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

export function GmDrawer({
  hex,
  partyHex,
  pending,
  onUpdateHex,
  onMoveParty,
  onRevealNeighbors,
  region = '',
  onSetRegion,
  onClose,
}: GmDrawerProps) {
  const baseId = useId();
  const [tab, setTab] = useState<'info' | '3d'>('info');
  const terrain = region || deriveRegion(hex);
  const trip = planTrip(partyHex, hex);
  const isPartyHere = partyHex.q === hex.q && partyHex.r === hex.r;

  const [draft, setDraft] = useState<TextDraft>(() => ({
    title: hex.title,
    description: hex.description,
    rumorTitle: hex.rumorTitle ?? '',
    rumorDescription: hex.rumorDescription ?? '',
    secretNotes: hex.secretNotes ?? '',
  }));

  const pendingTimerRef = useRef<number | null>(null);
  const pendingPatchRef = useRef<{ q: number; r: number; patch: Partial<HexTile> } | null>(null);
  const onUpdateHexRef = useRef(onUpdateHex);
  onUpdateHexRef.current = onUpdateHex;

  const flushPending = () => {
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    if (pendingPatchRef.current) {
      const { q, r, patch } = pendingPatchRef.current;
      pendingPatchRef.current = null;
      onUpdateHexRef.current(q, r, patch);
    }
  };

  // Sincroniza rascunho ao trocar de hexágono (salvando pendentes do anterior)
  const hexCoordKey = `${hex.q},${hex.r}`;
  useEffect(() => {
    setDraft({
      title: hex.title,
      description: hex.description,
      rumorTitle: hex.rumorTitle ?? '',
      rumorDescription: hex.rumorDescription ?? '',
      secretNotes: hex.secretNotes ?? '',
    });
    return () => {
      flushPending();
    };
    // Só reinicia o rascunho ao trocar de hex; mudanças remotas do mesmo hex não apagam o que se digita
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hexCoordKey]);

  // Se o mapa foi restaurado/substituído externamente sem mudar o hex selecionado
  useEffect(() => {
    if (!pendingPatchRef.current) {
      setDraft({
        title: hex.title,
        description: hex.description,
        rumorTitle: hex.rumorTitle ?? '',
        rumorDescription: hex.rumorDescription ?? '',
        secretNotes: hex.secretNotes ?? '',
      });
    }
  }, [hex.title, hex.description, hex.rumorTitle, hex.rumorDescription, hex.secretNotes]);

  const patchImmediate = (updates: Partial<HexTile>) => {
    flushPending();
    onUpdateHex(hex.q, hex.r, updates);
  };

  const handleTextChange = (field: keyof TextDraft, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    const existing = pendingPatchRef.current;
    if (existing && (existing.q !== hex.q || existing.r !== hex.r)) {
      flushPending();
    }
    pendingPatchRef.current = {
      q: hex.q,
      r: hex.r,
      patch: { ...(pendingPatchRef.current?.patch ?? {}), [field]: value },
    };
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
    }
    pendingTimerRef.current = window.setTimeout(() => {
      flushPending();
    }, 280);
  };

  return (
    <aside
      aria-label="Editor do hexágono"
      className="zine-drop z-panel absolute bottom-3 right-3 top-[4.75rem] z-20 flex w-[calc(100%-1.5rem)] max-w-sm flex-col overflow-y-auto border-z-paper bg-z-black shadow-[-6px_6px_0_var(--z-app)]"
    >
      {/* Cabeçalho Zine */}
      <div className="flex items-start justify-between gap-3 border-b-[3px] border-z-rule px-4 pb-3 pt-4">
        <div className="min-w-0">
          <h2 className="truncate font-gothic text-[30px] leading-none text-z-paper">
            {(draft.title || `hex (${hex.q}, ${hex.r})`).toLowerCase()}
          </h2>
          <p className="mt-1 text-[13px] tabular-nums text-z-ink3">
            hex ({hex.q}, {hex.r}) · {hex.elevationMeters} m de altitude
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            flushPending();
            onClose();
          }}
          className="z-btn flex h-10 w-10 shrink-0 items-center justify-center p-0"
          aria-label="Fechar editor do hexágono"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Fog of War em grupo Zine de 4 estados */}
      <div className="space-y-3 px-4 py-3.5">
        <div className="flex items-center gap-1.5 text-[13px] text-z-ink3">
          <Eye className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden="true" />
          <span>o que os jogadores veem</span>
        </div>

        <div
          className="grid grid-cols-4 border-[2px] border-z-rule divide-x-[2px] divide-z-rule bg-z-black"
          role="group"
          aria-label="Estado de visibilidade do hexágono"
        >
          {VISIBILITY_OPTIONS.map((opt) => {
            const active = hex.visibility === opt.state;
            return (
              <button
                key={opt.state}
                type="button"
                onClick={() => patchImmediate({ visibility: opt.state })}
                className={`min-h-[40px] px-1 py-1.5 text-center font-anton text-[13px] ${
                  active
                    ? 'bg-z-app text-z-black'
                    : 'text-z-ink3 hover:text-z-paper'
                }`}
                aria-pressed={active}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="border-l-4 border-z-app pl-3 text-[14px] tabular-nums text-z-paper">
          <p className="font-anton uppercase tracking-wide text-z-app">
            {isPartyHere ? 'Grupo aqui' : trip.hexes + (trip.hexes === 1 ? ' hex' : ' hexes')} · {terrain}
          </p>
          {!isPartyHere && (
            <p className="text-[13px] text-z-ink2">
              Suprimento · {trip.hexes === 1 ? '1 teste' : trip.hexes + ' testes'}. {trip.risk ? 'Encontro em 1–2 no d6.' : 'Local marcado, sem sorteio.'}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <button
            type="button"
            onClick={() => onRevealNeighbors({ q: hex.q, r: hex.r })}
            className="z-btn ctl-md min-h-[40px] gap-1.5"
            title="Revela o terreno dos 6 hexágonos vizinhos ainda ocultos"
          >
            <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Revelar vizinhos</span>
          </button>

          <button
            type="button"
            onClick={() => { flushPending(); onMoveParty({ q: hex.q, r: hex.r }); }}
            disabled={isPartyHere && !pending}
            className="z-btn-primary ctl-md min-h-[40px] gap-1.5"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{pending ? 'Ver encontro' : isPartyHere ? 'Grupo aqui' : 'Viajar'}</span>
          </button>

          {onSetRegion ? (
            <label className="col-span-2 flex flex-wrap items-center gap-2 font-typewriter text-[13px] text-z-ink2">
              Terreno de viagem
              <select
                value={region}
                onChange={(e) => onSetRegion(e.target.value)}
                className="z-input min-h-[40px] px-2 text-[16px] sm:text-[14px]"
              >
                <option value="">Auto · {deriveRegion(hex)}</option>
                {REGION_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      </div>

      {/* Abas com sublinhado amarelo */}
      <div className="grid grid-cols-2 border-y-[3px] border-z-rule bg-z-black">
        <button
          type="button"
          onClick={() => setTab('info')}
          className={`min-h-[40px] border-b-[4px] py-2 text-center font-anton text-[14px] ${
            tab === 'info' ? 'border-z-app text-z-paper' : 'border-transparent text-z-ink3 hover:text-z-paper'
          }`}
          aria-pressed={tab === 'info'}
        >
          Texto e notas
        </button>
        <button
          type="button"
          onClick={() => setTab('3d')}
          className={`min-h-[40px] border-b-[4px] py-2 text-center font-anton text-[14px] ${
            tab === '3d' ? 'border-z-app text-z-paper' : 'border-transparent text-z-ink3 hover:text-z-paper'
          }`}
          aria-pressed={tab === '3d'}
        >
          Peças 3D
        </button>
      </div>

      {/* Conteúdo rolável com overscroll contido */}
      <div className="shrink-0 space-y-4 p-4">
        {tab === 'info' ? (
          <>
            <div>
              <label
                htmlFor={`${baseId}-title`}
                className="mb-1.5 block text-[13px] text-z-ink3"
              >
                nome do local (público em populado)
              </label>
              <input
                id={`${baseId}-title`}
                type="text"
                value={draft.title}
                onChange={(e) => handleTextChange('title', e.target.value)}
                onBlur={flushPending}
                placeholder="Castelo de Valgris…"
                className="z-input w-full px-3 py-2 text-[16px] sm:text-[14px]"
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-desc`}
                className="mb-1.5 block text-[13px] text-z-ink3"
              >
                descrição pública
              </label>
              <textarea
                id={`${baseId}-desc`}
                rows={3}
                value={draft.description}
                onChange={(e) => handleTextChange('description', e.target.value)}
                onBlur={flushPending}
                placeholder="Descrição exibida aos jogadores ao descobrir o local…"
                className="z-input w-full resize-none px-3 py-2 text-[16px] sm:text-[14px] leading-relaxed"
              />
            </div>

            <div className="border-t-[3px] border-z-rule pt-3 space-y-3">
              <span className="z-tag z-tag--pink text-[14px]">quando for rumor</span>
              <div>
                <label
                  htmlFor={`${baseId}-rumor-title`}
                  className="mb-1.5 block text-[13px] text-z-ink3"
                >
                  título do rumor
                </label>
                <input
                  id={`${baseId}-rumor-title`}
                  type="text"
                  value={draft.rumorTitle}
                  onChange={(e) => handleTextChange('rumorTitle', e.target.value)}
                  onBlur={flushPending}
                  placeholder="Ruínas ao sudeste?…"
                  className="z-input w-full px-3 py-2 text-[16px] sm:text-[14px]"
                />
              </div>
              <div>
                <label
                  htmlFor={`${baseId}-rumor-desc`}
                  className="mb-1.5 block text-[13px] text-z-ink3"
                >
                  boato ouvido pelo grupo
                </label>
                <textarea
                  id={`${baseId}-rumor-desc`}
                  rows={2}
                  value={draft.rumorDescription}
                  onChange={(e) => handleTextChange('rumorDescription', e.target.value)}
                  onBlur={flushPending}
                  placeholder="O que ouviram falar antes de chegar lá…"
                  className="z-input w-full resize-none px-3 py-2 text-[16px] sm:text-[14px] leading-relaxed"
                />
              </div>
            </div>

            <div className="space-y-1.5 border-[2px] border-dashed border-z-app2 bg-z-black p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`${baseId}-secret`}
                  className="flex items-center gap-1.5 font-anton text-[14px] text-z-app2"
                >
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Só o mestre vê · notas secretas</span>
                </label>
                {draft.secretNotes.trim() ? (
                  <button
                    type="button"
                    onClick={() => {
                      const secret = draft.secretNotes.trim();
                      const nextDesc = draft.description.trim()
                        ? `${draft.description.trim()}\n${secret}`
                        : secret;
                      const nextVis =
                        hex.visibility === 'hidden' || hex.visibility === 'rumored'
                          ? 'populated'
                          : hex.visibility;
                      setDraft((prev) => ({
                        ...prev,
                        description: nextDesc,
                        secretNotes: '',
                      }));
                      onUpdateHex(hex.q, hex.r, {
                        description: nextDesc,
                        secretNotes: '',
                        visibility: nextVis,
                      });
                    }}
                    className="z-btn ctl-sm gap-1"
                    title="Move as notas secretas para a descrição pública do hex"
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Promover para jogadores</span>
                  </button>
                ) : null}
              </div>
              <textarea
                id={`${baseId}-secret`}
                rows={3}
                value={draft.secretNotes}
                onChange={(e) => handleTextChange('secretNotes', e.target.value)}
                onBlur={flushPending}
                placeholder="Armadilhas, criaturas, ganchos e segredos ocultos dos jogadores…"
                className="z-input w-full resize-none px-3 py-2 text-[16px] sm:text-[14px] leading-relaxed"
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[13px]">
                <label htmlFor={`${baseId}-height`} className="text-z-ink2">
                  Altura do relevo
                </label>
                <span className="tabular-nums font-anton text-[14px] text-z-app">
                  Nível {hex.heightLevel} · {hex.elevationMeters} m
                </span>
              </div>
              <input
                id={`${baseId}-height`}
                type="range"
                min={0}
                max={6}
                step={1}
                value={hex.heightLevel}
                onChange={(e) => patchImmediate({ heightLevel: Number(e.target.value) })}
                className="w-full accent-z-app"
              />
            </div>

            <div className="border-t-[3px] border-z-rule" />

            <GroupedSelect
              id={`${baseId}-base`}
              label="Terreno base"
              value={hex.baseTile}
              items={BASE_TILES}
              onChange={(val) => patchImmediate({ baseTile: val })}
              onRotate={() => patchImmediate({ baseRotation: (hex.baseRotation + 1) % 6 })}
              rotationDeg={hex.baseRotation * 60}
            />

            <GroupedSelect
              id={`${baseId}-terrain`}
              label="Natureza e relevo (visível em Terreno)"
              value={hex.terrainFeature ?? ''}
              items={TERRAIN_FEATURES}
              allowNone
              onChange={(val) => patchImmediate({ terrainFeature: val || null })}
              onRotate={() => patchImmediate({ terrainRotation: (hex.terrainRotation + 1) % 6 })}
              rotationDeg={hex.terrainRotation * 60}
            />

            <GroupedSelect
              id={`${baseId}-poi`}
              label="Miniatura do local (visível em Populado)"
              value={hex.poiModel ?? ''}
              items={POI_MODELS}
              allowNone
              onChange={(val) => patchImmediate({ poiModel: val || null })}
              onRotate={() => patchImmediate({ poiRotation: (hex.poiRotation + 1) % 6 })}
              rotationDeg={hex.poiRotation * 60}
            />

            {hex.poiModel ? (
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <label htmlFor={`${baseId}-scale`} className="text-z-ink2">
                    Escala da miniatura
                  </label>
                  <span className="tabular-nums font-anton text-[14px] text-z-app">
                    {(hex.poiScale ?? 0.85).toFixed(2)}x
                  </span>
                </div>
                <input
                  id={`${baseId}-scale`}
                  type="range"
                  min={0.5}
                  max={1.4}
                  step={0.05}
                  value={hex.poiScale ?? 0.85}
                  onChange={(e) => patchImmediate({ poiScale: Number(e.target.value) })}
                  className="w-full accent-z-app"
                />
              </div>
            ) : null}
          </>
        )}
      </div>
    </aside>
  );
}
