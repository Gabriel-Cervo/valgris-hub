import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  Lock,
  Plus,
  Search,
  Square,
  Trash2,
  Unlock,
} from 'lucide-react';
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

interface ChallengesPoiTabProps {
  slug: string;
  challenges: PointOfInterestEntry[];
  onSaveChallenge: (poi: PointOfInterestEntry, isNew: boolean) => void;
  onDeleteChallenge: (poiId: string) => void;
}

const STATE_TEXT_CLASS: Record<string, string> = {
  Intacto: 'text-z-ink2',
  Investigado: 'text-z-app',
  Esgotado: 'text-[#6bbd7a]',
};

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
            filteredChallenges.map((poi) => {
              const active = selectedPoi?.id === poi.id;
              const normState = normalizePoiState(poi.state);
              const revealedCount = poi.information.filter((i) => i.revealed).length;
              const totalInfo = poi.information.length;
              return (
                <button
                  key={poi.id}
                  type="button"
                  onClick={() => selectFromList(poi.id)}
                  className={`w-full border-l-4 px-3 py-2.5 text-left ${
                    active
                      ? 'border-l-z-app bg-z-black text-z-paper'
                      : 'border-l-transparent text-z-ink2 hover:bg-z-black/60 hover:text-z-paper'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 truncate font-anton text-[15px] uppercase tracking-[0.03em] text-z-paper">
                      {poi.name}
                    </span>
                    <span
                      className={`shrink-0 font-typewriter text-[12px] ${
                        STATE_TEXT_CLASS[normState] ?? 'text-z-ink3'
                      }`}
                    >
                      {normState}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-[12px] text-z-ink3">
                    <span className="min-w-0 truncate">
                      {[poi.caseName, poi.scene].filter(Boolean).join(' · ') || 'Avulso'}
                    </span>
                    {totalInfo > 0 ? (
                      <span className="shrink-0 font-mono tabular-nums text-z-ink2">
                        {revealedCount}/{totalInfo}
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })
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
              <div className="px-5 py-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <h3 className="font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
                      Quadro de Informações
                    </h3>
                    <span className="font-mono text-[13px] tabular-nums text-z-ink3">
                      {selectedPoi.information.filter((i) => i.revealed).length}/
                      {selectedPoi.information.length} entregues
                    </span>
                  </div>
                  {selectedPoi.information.length > 0 ? (
                    <div className="flex items-center gap-2 text-[13px]">
                      <button
                        type="button"
                        onClick={() => setAllInfoRevealed(selectedPoi, true)}
                        className="z-btn ctl-sm"
                      >
                        Marcar todas
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllInfoRevealed(selectedPoi, false)}
                        className="z-btn-ghost ctl-sm"
                      >
                        Resetar
                      </button>
                    </div>
                  ) : null}
                </div>

                {groupedInfo.length === 0 ? (
                  <p className="text-[14px] text-z-ink3">
                    Nenhuma pista cadastrada neste ponto.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {groupedInfo.map((group) => (
                      <div key={group.skill}>
                        <div className="mb-1.5 font-anton text-[13px] uppercase tracking-[0.05em] text-z-ink3">
                          {group.skill}
                        </div>
                        <div className="divide-y divide-z-rule border-y-2 border-z-rule">
                          {group.entries.map(({ entry, index, dt }) => {
                            const revealed = Boolean(entry.revealed);
                            return (
                              <button
                                key={index}
                                type="button"
                                onClick={() => toggleInfoRevealed(selectedPoi, index)}
                                className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-[#14110f]"
                              >
                                {revealed ? (
                                  <CheckSquare
                                    className="mt-0.5 h-4 w-4 shrink-0 text-[#6bbd7a]"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Square
                                    className="mt-0.5 h-4 w-4 shrink-0 text-z-ink3"
                                    aria-hidden="true"
                                  />
                                )}
                                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-2.5">
                                  {dt !== null ? (
                                    <span className="shrink-0 font-mono text-[13px] tabular-nums text-z-app">
                                      DT {dt}
                                    </span>
                                  ) : null}
                                  <span
                                    className={`text-[14px] leading-relaxed ${
                                      revealed ? 'line-through text-z-ink3' : 'text-z-paper'
                                    }`}
                                  >
                                    {entry.desc}
                                  </span>
                                </div>
                                <span
                                  className={`shrink-0 font-anton text-[12px] uppercase tracking-[0.04em] ${
                                    revealed ? 'text-[#6bbd7a]' : 'text-z-ink3'
                                  }`}
                                >
                                  {revealed ? 'Entregue' : 'Oculta'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Desafios de Acesso */}
              {selectedPoi.challenges.length > 0 ? (
                <div className="px-5 py-4">
                  <h3 className="mb-2.5 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
                    Desafios de Acesso
                  </h3>
                  <div className="divide-y divide-z-rule border-y-2 border-z-rule">
                    {selectedPoi.challenges.map((ch, idx) => {
                      const solved = Boolean(resolvedAccess[`${selectedPoi.id}::${idx}`]);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleAccessChallenge(selectedPoi.id, idx)}
                          className="flex w-full items-start justify-between gap-3 py-2.5 text-left hover:bg-[#14110f]"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            {solved ? (
                              <Unlock
                                className="mt-0.5 h-4 w-4 shrink-0 text-[#6bbd7a]"
                                aria-hidden="true"
                              />
                            ) : (
                              <Lock
                                className="mt-0.5 h-4 w-4 shrink-0 text-z-app"
                                aria-hidden="true"
                              />
                            )}
                            <div className="min-w-0">
                              <div
                                className={`text-[14px] font-medium ${
                                  solved ? 'line-through text-z-ink3' : 'text-z-paper'
                                }`}
                              >
                                {ch.name}
                              </div>
                              {ch.desc ? (
                                <p className="mt-0.5 text-[14px] text-z-ink2">{ch.desc}</p>
                              ) : null}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 font-anton text-[12px] uppercase tracking-[0.04em] ${
                              solved ? 'text-[#6bbd7a]' : 'text-z-app'
                            }`}
                          >
                            {solved ? 'Resolvido' : 'Bloqueado'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Interações & Recursos */}
              {selectedPoi.interactions.length > 0 || selectedPoi.resources.length > 0 ? (
                <div className="grid grid-cols-1 divide-y-2 divide-z-rule md:grid-cols-2 md:divide-x-2 md:divide-y-0">
                  {selectedPoi.interactions.length > 0 ? (
                    <div className="px-5 py-4">
                      <h3 className="mb-2.5 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
                        Interações e ferramentas
                      </h3>
                      <ul className="space-y-2.5 text-[14px] leading-relaxed">
                        {selectedPoi.interactions.map((it, idx) => (
                          <li key={idx}>
                            <span className="font-medium text-z-paper">{it.name}: </span>
                            <span className="text-z-ink2">{it.desc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {selectedPoi.resources.length > 0 ? (
                    <div className="px-5 py-4">
                      <h3 className="mb-2.5 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
                        Recursos coletáveis
                      </h3>
                      <div className="divide-y divide-z-rule border-y-2 border-z-rule">
                        {selectedPoi.resources.map((res, idx) => {
                          const taken = Boolean(res.taken);
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => toggleResourceTaken(selectedPoi, idx)}
                              className="flex w-full items-start gap-2.5 py-2.5 text-left text-[14px] hover:bg-[#14110f]"
                            >
                              {taken ? (
                                <CheckSquare
                                  className="mt-0.5 h-4 w-4 shrink-0 text-[#6bbd7a]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Square
                                  className="mt-0.5 h-4 w-4 shrink-0 text-z-ink3"
                                  aria-hidden="true"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <span
                                  className={`font-medium ${
                                    taken ? 'line-through text-z-ink3' : 'text-z-paper'
                                  }`}
                                >
                                  {res.name}
                                </span>
                                {res.desc ? (
                                  <p className="mt-0.5 text-z-ink2">{res.desc}</p>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Callout recolhido de Contexto Secreto do Mestre */}
              {selectedPoi.context ? (
                <div className="border-l-[6px] border-l-z-app2 bg-[#140a10]">
                  <button
                    type="button"
                    onClick={() => setContextOpen((v) => !v)}
                    aria-expanded={contextOpen}
                    className="flex w-full items-center justify-between gap-2 px-5 py-3 text-left font-anton text-[14px] uppercase tracking-[0.04em] text-z-app2 hover:bg-[#1c0e17]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Contexto secreto do Mestre (recolhido por padrão)
                    </span>
                    {contextOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                  {contextOpen ? (
                    <div className="border-t-2 border-z-app2/40 px-5 py-3.5 text-[14px] leading-relaxed text-z-paper">
                      <p className="whitespace-pre-wrap">{selectedPoi.context}</p>
                      {selectedPoi.persistentState ? (
                        <div className="mt-3 border-t border-z-rule pt-2.5 text-z-ink2">
                          <span className="font-medium text-z-paper">Estado persistente: </span>
                          {selectedPoi.persistentState}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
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
