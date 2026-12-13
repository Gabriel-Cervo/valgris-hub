import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clapperboard,
  Copy,
  Download,
  Edit3,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { readJson, writeJson } from '../../lib/storage';
import { exportPoiToMarkdown } from '../../lib/obsidian-exporter';
import type { PointOfInterestEntry } from '../../types';
import { ChallengeEditorModal } from './ChallengeEditorModal';
import {
  createEmptyChallenge,
  downloadMarkdownFile,
  CURRENT_SCENE,
  filterChallenges,
  groupChallengesByScene,
  type SceneTarget,
  normalizePoiState,
  poiFreeInformation,
  POI_STATES,
  readChecklistRecord,
  writeChecklistRecord,
} from './dm-utils';
import { PoiAccessChallenges } from './challenges-poi/PoiAccessChallenges';
import { PoiInformationBoard } from './challenges-poi/PoiInformationBoard';
import { PoiInteractionsResources } from './challenges-poi/PoiInteractionsResources';
import { PoiListItem } from './challenges-poi/PoiListItem';
import { PoiSecretContext } from './challenges-poi/PoiSecretContext';

interface ChallengesPoiTabProps {
  slug: string;
  challenges: PointOfInterestEntry[];
  onSaveChallenge: (poi: PointOfInterestEntry, isNew: boolean) => void;
  onDeleteChallenge: (poiId: string) => void;
  /** Cena atual (Encontro ao Vivo) primeiro, depois as cenas preparadas */
  scenes: SceneTarget[];
  /** Põe ou tira o desafio da cena escolhida (`CURRENT_SCENE` ou id da preparada) */
  onToggleInScene: (sceneId: string, poiId: string) => void;
  onOpenScene: () => void;
  /** Desafio a abrir ao chegar (vindo da cena) */
  focusId?: string | null;
}

/** Lista escondida ou à vista: preferência por aparelho. */
const LIST_HIDDEN_KEY = 'valgris-hub:dm-poi-list-hidden';

export const ChallengesPoiTab: React.FC<ChallengesPoiTabProps> = ({
  slug,
  challenges,
  onSaveChallenge,
  onDeleteChallenge,
  scenes,
  onToggleInScene,
  onOpenScene,
  focusId,
}) => {
  const [listHidden, setListHiddenState] = useState<boolean>(() =>
    readJson<boolean>(LIST_HIDDEN_KEY, false)
  );
  const setListHidden = (hidden: boolean) => {
    setListHiddenState(hidden);
    writeJson(LIST_HIDDEN_KEY, hidden);
  };
  const [onlyInScene, setOnlyInScene] = useState(false);
  // Cena de destino do "Pôr na cena" e do atalho da lista; some a cena preparada, volta à atual
  const [targetId, setTargetId] = useState<string>(CURRENT_SCENE);
  const target = scenes.find((sc) => sc.id === targetId) ?? scenes[0];
  const sceneIds = useMemo(() => new Set(target?.poiIds ?? []), [target]);
  const [sceneFlash, setSceneFlash] = useState('');
  const toggleInTarget = (poi: PointOfInterestEntry) => {
    if (!target) return;
    const removing = sceneIds.has(poi.id);
    onToggleInScene(target.id, poi.id);
    setSceneFlash(
      removing ? `${poi.name} saiu de “${target.name}”.` : `${poi.name} posto em “${target.name}”.`
    );
    window.setTimeout(() => setSceneFlash(''), 2200);
  };
  const [query, setQuery] = useState('');
  const [caseFilter, setCaseFilter] = useState('all');
  const [sceneFilter, setSceneFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string>(focusId || challenges[0]?.id || '');
  useEffect(() => {
    if (focusId) setSelectedId(focusId);
  }, [focusId]);
  // No celular a ficha fica abaixo da lista: ao escolher, rola até ela (o vazio "nada selecionado" nem aparece)
  const detailRef = useRef<HTMLElement>(null);
  const selectFromList = (id: string) => {
    setSelectedId(id);
    if (window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => detailRef.current?.scrollIntoView({ block: 'start' }));
    }
  };
  const [contextOpen, setContextOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ poi: PointOfInterestEntry; isNew: boolean } | null>(
    null
  );

  const accessStorageKey = `valgris-hub:dm-poi-access:${slug}`;
  const [resolvedAccess, setResolvedAccess] = useState<Record<string, boolean>>(() =>
    readChecklistRecord(accessStorageKey)
  );

  useEffect(() => {
    setResolvedAccess(readChecklistRecord(accessStorageKey));
  }, [accessStorageKey]);

  useEffect(() => {
    setContextOpen(false);
  }, [selectedId]);

  const caseOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of challenges) if (c.caseName) set.add(c.caseName);
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [challenges]);

  const sceneOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of challenges) {
      if (caseFilter !== 'all' && (c.caseName || '') !== caseFilter) continue;
      if (c.scene) set.add(c.scene);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [challenges, caseFilter]);

  const filteredChallenges = useMemo(
    () =>
      filterChallenges(challenges, {
        query,
        caseName: caseFilter,
        scene: sceneFilter,
        state: stateFilter,
      }),
    [challenges, query, caseFilter, sceneFilter, stateFilter]
  );

  const visibleChallenges = useMemo(
    () => (onlyInScene ? filteredChallenges.filter((c) => sceneIds.has(c.id)) : filteredChallenges),
    [filteredChallenges, onlyInScene, sceneIds]
  );

  const selectedPoi = useMemo(() => {
    return (
      visibleChallenges.find((c) => c.id === selectedId) ??
      challenges.find((c) => c.id === selectedId) ??
      visibleChallenges[0] ??
      null
    );
  }, [visibleChallenges, challenges, selectedId]);

  const selectedInScene = selectedPoi ? sceneIds.has(selectedPoi.id) : false;
  const selectedScenes = selectedPoi
    ? scenes.filter((sc) => sc.poiIds.includes(selectedPoi.id))
    : [];

  const groupedInfo = useMemo(
    () => (selectedPoi ? poiFreeInformation(selectedPoi) : []),
    [selectedPoi]
  );

  const toggleInfoRevealed = (poi: PointOfInterestEntry, infoIndex: number) => {
    const nextPoi: PointOfInterestEntry = {
      ...poi,
      information: poi.information.map((item, idx) =>
        idx === infoIndex ? { ...item, revealed: !item.revealed } : item
      ),
    };
    onSaveChallenge(nextPoi, false);
  };

  const setAllInfoRevealed = (poi: PointOfInterestEntry, revealed: boolean) => {
    const nextPoi: PointOfInterestEntry = {
      ...poi,
      information: poi.information.map((item) => ({ ...item, revealed })),
    };
    onSaveChallenge(nextPoi, false);
  };

  const toggleResourceTaken = (poi: PointOfInterestEntry, resourceIndex: number) => {
    const nextPoi: PointOfInterestEntry = {
      ...poi,
      resources: poi.resources.map((item, idx) =>
        idx === resourceIndex ? { ...item, taken: !item.taken } : item
      ),
    };
    onSaveChallenge(nextPoi, false);
  };

  const updatePoiState = (poi: PointOfInterestEntry, nextState: string) => {
    onSaveChallenge({ ...poi, state: nextState }, false);
  };

  const toggleAccessChallenge = (poiId: string, idx: number) => {
    const key = `${poiId}::${idx}`;
    setResolvedAccess((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      writeChecklistRecord(accessStorageKey, next);
      return next;
    });
  };

  const handleCopyMarkdown = async (poi: PointOfInterestEntry) => {
    try {
      await navigator.clipboard.writeText(exportPoiToMarkdown(poi));
      setCopiedId(poi.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      downloadMarkdownFile(`${poi.name}.md`, exportPoiToMarkdown(poi));
    }
  };

  const inSceneCount = challenges.filter((c) => sceneIds.has(c.id)).length;
  const groups = useMemo(() => groupChallengesByScene(visibleChallenges), [visibleChallenges]);

  return (
    <div
      className={`grid gap-6 ${
        listHidden ? 'lg:grid-cols-[44px_minmax(0,1fr)]' : 'lg:grid-cols-[320px_minmax(0,1fr)]'
      }`}
    >
      {listHidden ? (
        /* Lista recolhida: um trilho fino que devolve a lista com um clique */
        <button
          type="button"
          onClick={() => setListHidden(false)}
          aria-expanded={false}
          aria-controls="poi-index"
          className="z-btn ctl-md gap-2 lg:sticky lg:top-20 lg:h-auto lg:min-h-[240px] lg:flex-col lg:justify-start lg:px-0 lg:py-3"
        >
          <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="lg:[writing-mode:vertical-rl]">
            Mostrar lista ({visibleChallenges.length})
          </span>
        </button>
      ) : (
        <aside
          id="poi-index"
          aria-label="Lista de desafios"
          className="flex flex-col lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6.5rem)]"
        >
          <div className="flex items-center justify-between gap-2 pb-3">
            <h2 className="z-tag text-[14px]">Desafios ({visibleChallenges.length})</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditing({ poi: createEmptyChallenge(), isNew: true })}
                className="z-btn ctl-md gap-1.5"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Novo
              </button>
              <button
                type="button"
                onClick={() => setListHidden(true)}
                aria-expanded={true}
                aria-controls="poi-index"
                className="z-btn flex h-8 w-8 items-center justify-center p-0"
                aria-label="Esconder lista"
                title="Esconder lista"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Busca e "só o que está na cena" */}
          <div className="mb-2 flex gap-1.5">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-z-ink3"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Buscar ponto, pista ou perícia"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar…"
                className="z-input w-full py-1.5 pl-8 pr-2.5 text-[13px]"
              />
            </div>
            <button
              type="button"
              aria-pressed={onlyInScene}
              onClick={() => setOnlyInScene((v) => !v)}
              className={`z-btn ctl-md shrink-0 gap-1.5 ${onlyInScene ? 'is-active' : ''}`}
              title={`Mostrar só os desafios que estão em “${target?.name ?? ''}”`}
            >
              <Clapperboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Na cena ({inSceneCount})
            </button>
          </div>

          {/* Caso & Cena */}
          <div className="mb-2 grid grid-cols-2 gap-2">
            <select
              aria-label="Filtrar por caso"
              value={caseFilter}
              onChange={(e) => {
                setCaseFilter(e.target.value);
                setSceneFilter('all');
              }}
              className="z-input px-2 py-1.5 text-[13px]"
            >
              <option value="all">Todos casos</option>
              {caseOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Filtrar por cena"
              value={sceneFilter}
              onChange={(e) => setSceneFilter(e.target.value)}
              className="z-input px-2 py-1.5 text-[13px]"
            >
              <option value="all">Todas cenas</option>
              {sceneOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Estado e "na cena" */}
          <div
            role="group"
            aria-label="Filtrar por estado"
            className="mb-3 flex flex-wrap items-center gap-1 text-[13px]"
          >
            {(['all', ...POI_STATES] as const).map((st) => {
              const active = stateFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStateFilter(st)}
                  className={`z-btn ctl-sm ${active ? 'is-active' : ''}`}
                >
                  {st === 'all' ? 'Todos' : st}
                </button>
              );
            })}
          </div>

          {/* Lista de POIs agrupada por caso e cena */}
          <div className="flex-1 overflow-y-auto border-y-2 border-z-paper bg-[#1d1915]">
            {visibleChallenges.length === 0 ? (
              <div className="p-5 text-center font-typewriter text-[13px] text-z-ink3">
                {onlyInScene
                  ? `Nada em “${target?.name ?? ''}” ainda. Use “Pôr na cena”.`
                  : 'Nenhum ponto de interesse encontrado.'}
              </div>
            ) : (
              groups.map((group) => (
                <section key={group.label} aria-label={group.label}>
                  <h3 className="sticky top-0 z-[1] border-b-2 border-z-rule bg-[#1d1915] px-3 pb-1 pt-2.5 font-typewriter text-[12px] leading-snug text-z-ink3">
                    {group.label}
                  </h3>
                  <div className="divide-y divide-z-rule">
                    {group.items.map((poi) => (
                      <PoiListItem
                        key={poi.id}
                        poi={poi}
                        active={selectedPoi?.id === poi.id}
                        inScene={sceneIds.has(poi.id)}
                        sceneName={target?.name ?? ''}
                        onToggleScene={toggleInTarget}
                        onSelect={selectFromList}
                      />
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        </aside>
      )}

      {/* Coluna direita: Folha do Ponto de Interesse */}
      <section ref={detailRef} className="min-w-0 scroll-mt-20">
        {!selectedPoi ? (
          <div className="z-panel hidden min-h-[340px] flex-col items-center justify-center p-8 text-center lg:flex">
            <p className="z-title text-[26px] text-z-paper">
              Nenhum ponto de interesse selecionado
            </p>
            <p className="mt-1.5 max-w-sm font-typewriter text-[13px] text-z-ink3">
              Selecione um ponto na lista, crie um novo ou importe notas do Obsidian.
            </p>
          </div>
        ) : (
          <article className="z-panel overflow-hidden">
            {/* Cabeçalho: onde está, nome, e o que fazer com ele */}
            <div className="space-y-3 border-b-2 border-z-paper px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-typewriter text-[13px] text-z-ink3">
                    {[selectedPoi.caseName, selectedPoi.scene, selectedPoi.order]
                      .filter(Boolean)
                      .join(' · ') || 'Avulso'}
                  </div>
                  <h2 className="mt-1 font-anton text-[28px] uppercase leading-tight tracking-[0.03em] text-z-paper">
                    {selectedPoi.name}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label="Cena de destino"
                    value={target?.id ?? CURRENT_SCENE}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="z-input h-10 max-w-[240px] px-2 text-[13px]"
                  >
                    {scenes.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.id === CURRENT_SCENE
                          ? `Cena atual: ${sc.name}`
                          : `Preparada: ${sc.name}`}
                      </option>
                    ))}
                  </select>
                  {selectedInScene ? (
                    <button
                      type="button"
                      aria-pressed={true}
                      onClick={() => toggleInTarget(selectedPoi)}
                      className="z-btn is-active ctl-lg gap-2"
                      title={`Tirar de “${target?.name ?? ''}”`}
                    >
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Na cena
                    </button>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={false}
                      onClick={() => toggleInTarget(selectedPoi)}
                      className="z-btn-primary ctl-lg gap-2"
                    >
                      <Clapperboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Pôr na cena
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="group"
                  aria-label="Estado do ponto de interesse"
                  className="inline-flex flex-wrap gap-1"
                >
                  {POI_STATES.map((st) => {
                    const active = normalizePoiState(selectedPoi.state) === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updatePoiState(selectedPoi, st)}
                        className={`z-btn ctl-sm ${active ? 'is-active' : ''}`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing({ poi: selectedPoi, isNew: false })}
                    className="z-btn ctl-sm gap-1.5"
                  >
                    <Edit3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyMarkdown(selectedPoi)}
                    className="z-btn ctl-sm gap-1.5"
                  >
                    {copiedId === selectedPoi.id ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#6bbd7a]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="btn-swap-label">
                      <span className={copiedId === selectedPoi.id ? 'invisible' : ''}>
                        Copiar .md
                      </span>
                      <span className={copiedId === selectedPoi.id ? '' : 'invisible'}>
                        Copiado
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadMarkdownFile(
                        `${selectedPoi.name}.md`,
                        exportPoiToMarkdown(selectedPoi)
                      )
                    }
                    className="z-btn ctl-sm gap-1.5"
                    aria-label="Baixar .md"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    .md
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteChallenge(selectedPoi.id)}
                    className="z-btn-ghost flex h-7 w-7 items-center justify-center p-0 hover:text-z-app2"
                    aria-label="Excluir desafio"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {selectedScenes.length > 0 ? (
                <p className="flex flex-wrap items-center gap-x-2 font-typewriter text-[13px] text-z-ink2">
                  <span>
                    Está em{' '}
                    {selectedScenes.map((sc, i) => (
                      <React.Fragment key={sc.id}>
                        {i > 0 ? ', ' : ''}
                        <span className="text-z-paper">“{sc.name}”</span>
                        {sc.id === CURRENT_SCENE ? ' (atual)' : ''}
                      </React.Fragment>
                    ))}
                    .
                  </span>
                  {selectedScenes.some((sc) => sc.id === CURRENT_SCENE) ? (
                    <button
                      type="button"
                      onClick={onOpenScene}
                      className="text-z-app underline decoration-2 underline-offset-2 hover:text-z-paper"
                    >
                      Ver a cena
                    </button>
                  ) : null}
                </p>
              ) : null}
              {sceneFlash ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="font-typewriter text-[13px] text-[#6bbd7a]"
                >
                  {sceneFlash}
                </p>
              ) : null}
            </div>

            <div className="divide-y-2 divide-z-rule">
              {/* Descrição narrável */}
              {selectedPoi.description ? (
                <div className="px-5 py-4">
                  <blockquote className="border-l-4 border-z-paper pl-4 font-typewriter text-[15px] leading-relaxed text-z-paper">
                    <p>{selectedPoi.description}</p>
                  </blockquote>
                </div>
              ) : null}

              {/* Faixa Perícias · Peça da Solução · Relacionados */}
              <div className="grid grid-cols-1 divide-y-2 divide-z-rule md:grid-cols-3 md:divide-x-2 md:divide-y-0">
                <div className="px-5 py-3.5">
                  <div className="font-typewriter text-[12px] uppercase text-z-ink3">
                    Perícias disponíveis
                  </div>
                  <p className="mt-1 text-[14px] text-z-paper">{selectedPoi.skills || '—'}</p>
                </div>
                <div className="px-5 py-3.5">
                  <div className="font-typewriter text-[12px] uppercase text-z-app">
                    Peça da solução
                  </div>
                  <p className="mt-1 text-[14px] text-z-paper">
                    {selectedPoi.solutionPiece || '—'}
                  </p>
                </div>
                <div className="px-5 py-3.5">
                  <div className="font-typewriter text-[12px] uppercase text-z-ink3">
                    Pontos relacionados
                  </div>
                  <p className="mt-1 text-[14px] text-z-ink2">{selectedPoi.related || '—'}</p>
                </div>
              </div>

              {/* Desafios de Acesso, com as pistas que cada um tranca */}
              {selectedPoi.challenges.length > 0 ? (
                <PoiAccessChallenges
                  poi={selectedPoi}
                  resolvedAccess={resolvedAccess}
                  onToggle={toggleAccessChallenge}
                  onToggleInfoRevealed={toggleInfoRevealed}
                />
              ) : null}

              {/* Quadro de Informações (pistas livres) agrupado por Perícia e DT */}
              <PoiInformationBoard
                poi={selectedPoi}
                groupedInfo={groupedInfo}
                onToggleRevealed={toggleInfoRevealed}
                onSetAllRevealed={setAllInfoRevealed}
              />

              {/* Interações & Recursos */}
              {selectedPoi.interactions.length > 0 || selectedPoi.resources.length > 0 ? (
                <PoiInteractionsResources
                  poi={selectedPoi}
                  onToggleResourceTaken={toggleResourceTaken}
                />
              ) : null}

              {/* Callout recolhido de Contexto Secreto do Mestre */}
              {selectedPoi.context ? (
                <PoiSecretContext
                  poi={selectedPoi}
                  open={contextOpen}
                  onToggle={() => setContextOpen((v) => !v)}
                />
              ) : null}
            </div>
          </article>
        )}
      </section>

      {editing ? (
        <ChallengeEditorModal
          initialChallenge={editing.poi}
          isNew={editing.isNew}
          onSave={(saved) => {
            onSaveChallenge(saved, editing.isNew);
            setSelectedId(saved.id);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
};
