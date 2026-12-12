import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { exportPoiToMarkdown } from '../../lib/obsidian-exporter';
import type { PointOfInterestEntry } from '../../types';
import { ChallengeEditorModal } from './ChallengeEditorModal';
import {
  createEmptyChallenge,
  downloadMarkdownFile,
  filterChallenges,
  groupPoiInformationBySkill,
  normalizePoiState,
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
}

export const ChallengesPoiTab: React.FC<ChallengesPoiTabProps> = ({
  slug,
  challenges,
  onSaveChallenge,
  onDeleteChallenge,
}) => {
  const [query, setQuery] = useState('');
  const [caseFilter, setCaseFilter] = useState('all');
  const [sceneFilter, setSceneFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string>(challenges[0]?.id ?? '');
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
  const [editing, setEditing] = useState<{ poi: PointOfInterestEntry; isNew: boolean } | null>(null);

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

  const selectedPoi = useMemo(() => {
    return (
      filteredChallenges.find((c) => c.id === selectedId) ??
      challenges.find((c) => c.id === selectedId) ??
      filteredChallenges[0] ??
      null
    );
  }, [filteredChallenges, challenges, selectedId]);

  const groupedInfo = useMemo(
    () => (selectedPoi ? groupPoiInformationBySkill(selectedPoi.information) : []),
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

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      {/* Coluna esquerda: Índice de Desafios e Pontos de Interesse */}
      <aside className="flex flex-col lg:max-h-[calc(100dvh-12rem)]">
        <div className="flex items-center justify-between gap-2 pb-3">
          <h2 className="z-tag text-[14px]">
            Desafios ({filteredChallenges.length})
          </h2>
          <button
            type="button"
            onClick={() => setEditing({ poi: createEmptyChallenge(), isNew: true })}
            className="z-btn-primary ctl-md gap-1.5"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Novo desafio
          </button>
        </div>

        {/* Busca */}
        <div className="relative mb-3">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-z-ink3"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Buscar ponto, pista ou perícia"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ponto, pista ou perícia…"
            className="z-input w-full py-1.5 pl-8 pr-2.5 text-[13px]"
          />
        </div>

        {/* Filtro de Estado */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5 border-y-2 border-z-rule py-2 text-[13px]">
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

        {/* Caso & Cena */}
        <div className="mb-3 grid grid-cols-2 gap-2">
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

        {/* Lista de POIs */}
        <div className="flex-1 divide-y divide-z-rule overflow-y-auto border-y-2 border-z-paper bg-[#1d1915]">
          {filteredChallenges.length === 0 ? (
            <div className="p-5 text-center font-typewriter text-[13px] text-z-ink3">
              Nenhum ponto de interesse encontrado.
            </div>
          ) : (
            filteredChallenges.map((poi) => (
              <PoiListItem
                key={poi.id}
                poi={poi}
                active={selectedPoi?.id === poi.id}
                onSelect={selectFromList}
              />
            ))
          )}
        </div>
      </aside>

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
            {/* Cabeçalho */}
            <div className="border-b-2 border-z-paper px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-typewriter text-[13px] text-z-ink3">
                    {selectedPoi.caseName ? <span>{selectedPoi.caseName}</span> : null}
                    {selectedPoi.scene ? (
                      <>
                        {selectedPoi.caseName ? <span>·</span> : null}
                        <span>{selectedPoi.scene}</span>
                      </>
                    ) : null}
                    {selectedPoi.order ? (
                      <>
                        <span>·</span>
                        <span>{selectedPoi.order}</span>
                      </>
                    ) : null}
                  </div>
                  <h2 className="mt-1 font-anton text-[28px] uppercase leading-tight tracking-[0.03em] text-z-paper">
                    {selectedPoi.name}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Seletor de estado */}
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

                  <button
                    type="button"
                    onClick={() => setEditing({ poi: selectedPoi, isNew: false })}
                    className="z-btn ctl-md gap-1.5"
                  >
                    <Edit3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyMarkdown(selectedPoi)}
                    className="z-btn ctl-md gap-1.5"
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
                    className="z-btn ctl-md gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    .md
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteChallenge(selectedPoi.id)}
                    className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0 hover:text-z-app2"
                    aria-label="Excluir desafio"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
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
                  <p className="mt-1 text-[14px] text-z-paper">
                    {selectedPoi.skills || '—'}
                  </p>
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
                  <p className="mt-1 text-[14px] text-z-ink2">
                    {selectedPoi.related || '—'}
                  </p>
                </div>
              </div>

              {/* Quadro de Informações agrupado por Perícia e DT */}
              <PoiInformationBoard
                poi={selectedPoi}
                groupedInfo={groupedInfo}
                onToggleRevealed={toggleInfoRevealed}
                onSetAllRevealed={setAllInfoRevealed}
              />

              {/* Desafios de Acesso */}
              {selectedPoi.challenges.length > 0 ? (
                <PoiAccessChallenges
                  poi={selectedPoi}
                  resolvedAccess={resolvedAccess}
                  onToggle={toggleAccessChallenge}
                />
              ) : null}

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
