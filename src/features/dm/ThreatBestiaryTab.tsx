import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  Dices,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Square,
  Swords,
  Trash2,
} from 'lucide-react';
import { exportThreatToMarkdown } from '../../lib/obsidian-exporter';
import { ATTRIBUTES, ELEMENTS } from '../../lib/op2-rules';
import type { ElementType, NamedDescription, ThreatEntry, ThreatRole } from '../../types';
import {
  createEmptyThreat,
  downloadMarkdownFile,
  ELEMENT_STYLE_MAP,
  filterThreats,
  parseThreatAttackDice,
  readChecklistRecord,
  THREAT_ROLE_LABELS,
  writeChecklistRecord,
} from './dm-utils';
import { ThreatEditorModal } from './ThreatEditorModal';

interface ThreatBestiaryTabProps {
  slug: string;
  threats: ThreatEntry[];
  onSaveThreat: (threat: ThreatEntry, isNew: boolean) => void;
  onDeleteThreat: (threatId: string) => void;
  onAddToEncounter: (threat: ThreatEntry, count: number) => void;
  onRollAttack: (threat: ThreatEntry, attack: NamedDescription, secret: boolean) => void;
}

const ELEMENT_FILTERS: Array<{ id: ElementType | 'all'; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'mundano', label: 'Mundano' },
  { id: 'sangue', label: 'Sangue' },
  { id: 'morte', label: 'Morte' },
  { id: 'conhecimento', label: 'Conhecimento' },
  { id: 'energia', label: 'Energia' },
  { id: 'medo', label: 'Medo' },
];

const ROLE_FILTERS: Array<{ id: ThreatRole | 'all'; label: string }> = [
  { id: 'all', label: 'Todos papéis' },
  { id: 'lacaio', label: 'Lacaio' },
  { id: 'chefe', label: 'Chefe' },
  { id: 'forca-invencivel', label: 'Força Invencível' },
  { id: 'npc', label: 'NPC' },
];

export const ThreatBestiaryTab: React.FC<ThreatBestiaryTabProps> = ({
  slug,
  threats,
  onSaveThreat,
  onDeleteThreat,
  onAddToEncounter,
  onRollAttack,
}) => {
  const [query, setQuery] = useState('');
  const [elementFilter, setElementFilter] = useState<ElementType | 'all'>('all');
  const [roleFilter, setRoleFilter] = useState<ThreatRole | 'all'>('all');
  const [caseFilter, setCaseFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string>(threats[0]?.id ?? '');
  // No celular a ficha fica abaixo da lista: ao escolher, rola até ela (o vazio "nada selecionado" nem aparece)
  const detailRef = useRef<HTMLElement>(null);
  const selectFromList = (id: string) => {
    setSelectedId(id);
    if (window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => detailRef.current?.scrollIntoView({ block: 'start' }));
    }
  };
  const [addCount, setAddCount] = useState<number>(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [addedFlash, setAddedFlash] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ threat: ThreatEntry; isNew: boolean } | null>(null);

  const anchorStorageKey = `valgris-hub:dm-anchors:${slug}`;
  const [resolvedAnchors, setResolvedAnchors] = useState<Record<string, boolean>>(() =>
    readChecklistRecord(anchorStorageKey)
  );

  useEffect(() => {
    setResolvedAnchors(readChecklistRecord(anchorStorageKey));
  }, [anchorStorageKey]);

  const caseOptions = useMemo(() => {
    const set = new Set<string>();
    for (const t of threats) {
      if (t.caseName) set.add(t.caseName);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [threats]);

  const filteredThreats = useMemo(
    () =>
      filterThreats(threats, {
        query,
        element: elementFilter,
        role: roleFilter,
        caseName: caseFilter,
      }),
    [threats, query, elementFilter, roleFilter, caseFilter]
  );

  const selectedThreat = useMemo(() => {
    return (
      filteredThreats.find((t) => t.id === selectedId) ??
      threats.find((t) => t.id === selectedId) ??
      filteredThreats[0] ??
      null
    );
  }, [filteredThreats, threats, selectedId]);

  const toggleAnchor = (threatId: string, anchorIdx: number) => {
    const key = `${threatId}::${anchorIdx}`;
    setResolvedAnchors((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      writeChecklistRecord(anchorStorageKey, next);
      return next;
    });
  };

  const handleCopyMarkdown = async (threat: ThreatEntry) => {
    try {
      const md = exportThreatToMarkdown(threat);
      await navigator.clipboard.writeText(md);
      setCopiedId(threat.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      downloadMarkdownFile(`${threat.name}.md`, exportThreatToMarkdown(threat));
    }
  };

  const handleAddClick = (threat: ThreatEntry) => {
    onAddToEncounter(threat, addCount);
    setAddedFlash(`${addCount}× ${threat.name} adicionado ao encontro.`);
    window.setTimeout(() => setAddedFlash(null), 2200);
  };

  const elemStyle = selectedThreat
    ? ELEMENT_STYLE_MAP[selectedThreat.element]
    : ELEMENT_STYLE_MAP.mundano;

  return (
    <div className="grid gap-6 lg:grid-cols-[310px_minmax(0,1fr)]">
      {/* Coluna esquerda: Índice seco de Ameaças */}
      <aside className="flex flex-col lg:max-h-[calc(100dvh-12rem)]">
        <div className="flex items-center justify-between gap-2 pb-3">
          <h2 className="z-tag text-[14px]">
            Bestiário ({filteredThreats.length})
          </h2>
          <button
            type="button"
            onClick={() => setEditing({ threat: createEmptyThreat(), isNew: true })}
            className="z-btn ctl-md gap-1.5"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Nova ameaça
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
            aria-label="Buscar criatura, perícia ou caso"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar criatura, perícia ou caso…"
            className="z-input w-full py-1.5 pl-8 pr-2.5 text-[13px]"
          />
        </div>

        {/* Filtro de elementos */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5 border-y-2 border-z-rule py-2 text-[13px]">
          {ELEMENT_FILTERS.map((ef) => {
            const active = elementFilter === ef.id;
            const dotColor = ef.id === 'all' ? null : ELEMENT_STYLE_MAP[ef.id].accent;
            return (
              <button
                key={ef.id}
                type="button"
                aria-pressed={active}
                onClick={() => setElementFilter(ef.id)}
                className={`z-btn ctl-sm gap-1.5 ${active ? 'is-active' : ''}`}
              >
                {dotColor ? (
                  <span
                    className="h-2 w-2 shrink-0"
                    style={{ backgroundColor: active ? '#14110f' : dotColor }}
                    aria-hidden="true"
                  />
                ) : null}
                <span>{ef.label}</span>
              </button>
            );
          })}
        </div>

        {/* Papel & Caso */}
        <div className="mb-3 grid grid-cols-2 gap-2">
          <select
            aria-label="Filtrar por papel"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as ThreatRole | 'all')}
            className="z-input px-2 py-1.5 text-[13px]"
          >
            {ROLE_FILTERS.map((rf) => (
              <option key={rf.id} value={rf.id}>
                {rf.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por caso"
            value={caseFilter}
            onChange={(e) => setCaseFilter(e.target.value)}
            className="z-input px-2 py-1.5 text-[13px]"
          >
            <option value="all">Todos casos</option>
            {caseOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Lista de Ameaças */}
        <div className="flex-1 divide-y divide-z-rule overflow-y-auto border-y-2 border-z-paper bg-[#1d1915]">
          {filteredThreats.length === 0 ? (
            <div className="p-5 text-center font-typewriter text-[13px] text-z-ink3">
              Nenhuma ameaça corresponde aos filtros.
            </div>
          ) : (
            filteredThreats.map((threat) => {
              const active = selectedThreat?.id === threat.id;
              const style = ELEMENT_STYLE_MAP[threat.element];
              return (
                <button
                  key={threat.id}
                  type="button"
                  onClick={() => selectFromList(threat.id)}
                  className={`flex w-full items-start gap-2.5 border-l-4 px-3 py-2.5 text-left ${
                    active
                      ? 'border-l-z-app bg-z-black text-z-paper'
                      : 'border-l-transparent text-z-ink2 hover:bg-z-black/60 hover:text-z-paper'
                  }`}
                >
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0"
                    style={{ backgroundColor: style.accent }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-anton text-[15px] uppercase tracking-[0.03em] text-z-paper">
                        {threat.name}
                      </span>
                      <span className="shrink-0 font-mono text-[13px] tabular-nums text-z-app2">
                        PV {threat.pv}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate font-typewriter text-[12px] text-z-ink3">
                      {ELEMENTS[threat.element].label} · {THREAT_ROLE_LABELS[threat.role]} · Nv.{' '}
                      {threat.level}
                    </div>
                    {threat.caseName ? (
                      <div className="mt-0.5 truncate text-[12px] text-z-ink3">
                        {threat.caseName}
                      </div>
                    ) : null}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Coluna direita: Folha da Ameaça */}
      <section ref={detailRef} className="min-w-0 scroll-mt-20">
        {!selectedThreat ? (
          <div className="z-panel hidden min-h-[340px] flex-col items-center justify-center p-8 text-center lg:flex">
            <p className="z-title text-[26px] text-z-paper">
              Nenhuma ameaça selecionada
            </p>
            <p className="mt-1.5 max-w-sm font-typewriter text-[13px] text-z-ink3">
              Selecione uma criatura na lista, crie uma nova ficha ou importe notas do Obsidian.
            </p>
          </div>
        ) : (
          <article className="z-panel overflow-hidden">
            {/* Filete do Elemento no topo */}
            <div className="h-1.5 w-full" style={{ backgroundColor: elemStyle.accent }} />

            {/* Cabeçalho da Ficha */}
            <div className="border-b-2 border-z-paper px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                {selectedThreat.imageUrl ? (
                  <img
                    src={selectedThreat.imageUrl}
                    decoding="async"
                    loading="lazy"
                    alt={`Imagem de ${selectedThreat.name}`}
                    className="h-28 w-24 shrink-0 border-2 border-z-paper object-cover object-top"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-typewriter text-[13px] text-z-ink3">
                    <span
                      className="h-2.5 w-2.5 shrink-0"
                      style={{ backgroundColor: elemStyle.accent }}
                      aria-hidden="true"
                    />
                    <span className="text-z-paper">
                      {ELEMENTS[selectedThreat.element].label}
                    </span>
                    <span>·</span>
                    <span>{THREAT_ROLE_LABELS[selectedThreat.role]}</span>
                    <span>·</span>
                    <span className="tabular-nums">Nível {selectedThreat.level}</span>
                    {selectedThreat.caseName ? (
                      <>
                        <span>·</span>
                        <span>{selectedThreat.caseName}</span>
                      </>
                    ) : null}
                  </div>
                  <h2 className="mt-1 font-anton text-[28px] uppercase leading-tight tracking-[0.03em] text-z-paper">
                    {selectedThreat.name}
                  </h2>
                </div>

                {/* Barra de ações (apenas 1 botão primário: + Encontro) */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-stretch">
                    <select
                      aria-label="Quantidade para adicionar ao encontro"
                      value={addCount}
                      onChange={(e) => setAddCount(Number(e.target.value))}
                      className="z-input border-r-0 px-2 py-1.5 text-[13px] tabular-nums"
                    >
                      {[1, 2, 3, 4, 6].map((n) => (
                        <option key={n} value={n}>
                          ×{n}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleAddClick(selectedThreat)}
                      className="z-btn-primary ctl-md gap-1.5"
                    >
                      <Swords className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      + Encontro
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditing({ threat: selectedThreat, isNew: false })}
                    className="z-btn ctl-md gap-1.5"
                  >
                    <Edit3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyMarkdown(selectedThreat)}
                    className="z-btn ctl-md gap-1.5"
                    title="Copiar Markdown no formato Template - Criatura.md"
                  >
                    {copiedId === selectedThreat.id ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#6bbd7a]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="btn-swap-label">
                      <span className={copiedId === selectedThreat.id ? 'invisible' : ''}>
                        Copiar .md
                      </span>
                      <span className={copiedId === selectedThreat.id ? '' : 'invisible'}>
                        Copiado
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadMarkdownFile(
                        `${selectedThreat.name}.md`,
                        exportThreatToMarkdown(selectedThreat)
                      )
                    }
                    className="z-btn ctl-md gap-1.5"
                    title="Baixar arquivo .md para o vault Obsidian"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    .md
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteThreat(selectedThreat.id)}
                    className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0 hover:text-z-app2"
                    title="Excluir criatura"
                    aria-label="Excluir criatura"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {addedFlash ? (
                <p role="status" aria-live="polite" className="mt-2.5 font-typewriter text-[13px] text-[#6bbd7a]">
                  {addedFlash}
                </p>
              ) : null}
            </div>

            {/* Corpo da Ficha */}
            <div className="divide-y-2 divide-z-rule">
              {/* Descrição narrável em MAIÚSCULAS (convenção OP2) */}
              {selectedThreat.description ? (
                <div className="px-5 py-4">
                  <blockquote className="border-l-4 border-z-paper pl-4 font-typewriter text-[14px] leading-relaxed tracking-wide text-z-ink2">
                    <p className="uppercase">{selectedThreat.description}</p>
                  </blockquote>
                </div>
              ) : null}

              {/* Faixa unificada de Estatísticas Vitais & Atributos */}
              <div className="grid grid-cols-1 divide-y-2 divide-z-rule md:grid-cols-4 md:divide-x-2 md:divide-y-0">
                <div className="px-5 py-3.5">
                  <div className="font-typewriter text-[12px] uppercase text-z-ink3">PV</div>
                  <div className="mt-0.5 font-anton text-[34px] leading-none tabular-nums text-z-app2">
                    {selectedThreat.pv}
                  </div>
                </div>
                <div className="px-5 py-3.5">
                  <div className="font-typewriter text-[12px] uppercase text-z-ink3">RD</div>
                  <div className="mt-1 font-anton text-[20px] leading-none text-z-paper">
                    {selectedThreat.rd || '—'}
                  </div>
                </div>
                <div className="px-5 py-3.5 md:col-span-2">
                  <div className="font-typewriter text-[12px] uppercase text-z-ink3">
                    Atributos (FÍS · MEN · EMO)
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-3 font-anton text-[28px] leading-none tabular-nums text-z-app">
                    <span title={ATTRIBUTES.fisico.label}>{selectedThreat.attributes.fisico}</span>
                    <span className="text-z-ink3">/</span>
                    <span title={ATTRIBUTES.mente.label}>{selectedThreat.attributes.mente}</span>
                    <span className="text-z-ink3">/</span>
                    <span title={ATTRIBUTES.emocao.label}>{selectedThreat.attributes.emocao}</span>
                  </div>
                </div>
              </div>

              {/* Presença, Perícias, Imunidades e Opressão */}
              <div className="space-y-2 px-5 py-4 text-[14px] leading-relaxed">
                <div>
                  <span className="font-typewriter text-z-ink3">Presença Perturbadora: </span>
                  <span className="text-z-paper">{selectedThreat.presence || '—'}</span>
                </div>
                <div>
                  <span className="font-typewriter text-z-ink3">Perícias: </span>
                  <span className="text-z-paper">{selectedThreat.skillsText || '—'}</span>
                </div>
                {selectedThreat.immunities && selectedThreat.immunities !== '—' ? (
                  <div>
                    <span className="font-typewriter text-z-ink3">Imunidades: </span>
                    <span className="text-z-paper">{selectedThreat.immunities}</span>
                  </div>
                ) : null}
                {selectedThreat.oppression && selectedThreat.oppression !== '—' ? (
                  <div>
                    <span className="font-typewriter text-z-app">Opressão elemental: </span>
                    <span className="text-z-paper">{selectedThreat.oppression}</span>
                  </div>
                ) : null}
              </div>

              {/* Ataques com rolagem 1-clique (Secreto / Público) */}
              <div className="px-5 py-4">
                <h3 className="mb-3 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
                  Ataques
                </h3>
                {selectedThreat.attacks.length === 0 ? (
                  <p className="text-[14px] text-z-ink3">Nenhum ataque listado.</p>
                ) : (
                  <div className="divide-y divide-z-rule border-y-2 border-z-rule">
                    {selectedThreat.attacks.map((atk, idx) => {
                      const parsed = parseThreatAttackDice(atk, selectedThreat);
                      return (
                        <div
                          key={`${atk.name}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div className="min-w-[200px] flex-1">
                            <div className="flex flex-wrap items-baseline gap-2.5">
                              <span className="font-anton text-[16px] uppercase tracking-[0.03em] text-z-paper">
                                {atk.name}
                              </span>
                              <span className="font-mono text-[13px] text-z-app">
                                {parsed.dice.join(' + ')}
                              </span>
                              {parsed.damageFormula ? (
                                <span className="font-mono text-[13px] text-z-app2">
                                  · Dano {parsed.damageFormula}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-[14px] leading-relaxed text-z-ink2">
                              {atk.desc}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onRollAttack(selectedThreat, atk, true)}
                              className="z-btn ctl-md gap-1.5"
                              title="Rolar ataque em segredo (visível apenas no Escudo do DM)"
                            >
                              <EyeOff className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden="true" />
                              <Dices className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              Secreto
                            </button>
                            <button
                              type="button"
                              onClick={() => onRollAttack(selectedThreat, atk, false)}
                              className="z-btn ctl-md gap-1.5"
                              title="Rolar ataque abertamente no histórico público"
                            >
                              <Eye className="h-3.5 w-3.5 shrink-0 text-z-app2" aria-hidden="true" />
                              Público
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Habilidades e Estratégia lado a lado */}
              <div className="grid grid-cols-1 divide-y-2 divide-z-rule md:grid-cols-2 md:divide-x-2 md:divide-y-0">
                <div className="px-5 py-4">
                  <h3 className="mb-2.5 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
                    Habilidades
                  </h3>
                  {selectedThreat.abilities.length === 0 ? (
                    <p className="text-[14px] text-z-ink3">Sem habilidades especiais.</p>
                  ) : (
                    <ul className="space-y-2.5 text-[14px] leading-relaxed">
                      {selectedThreat.abilities.map((hab, idx) => (
                        <li key={idx}>
                          <span className="font-medium text-z-paper">{hab.name}: </span>
                          <span className="text-z-ink2">{hab.desc}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="px-5 py-4">
                  <h3 className="mb-2.5 font-anton text-[16px] uppercase tracking-[0.05em] text-z-paper">
                    Estratégia e roteiro por rodada
                  </h3>
                  {selectedThreat.strategy.length === 0 ? (
                    <p className="text-[14px] text-z-ink3">Sem roteiro definido.</p>
                  ) : (
                    <ul className="space-y-2.5 text-[14px] leading-relaxed">
                      {selectedThreat.strategy.map((st, idx) => (
                        <li key={idx}>
                          <span className="font-medium text-z-paper">{st.name}: </span>
                          <span className="text-z-ink2">{st.desc}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Lenda & Âncoras / Enigma de Medo */}
              {selectedThreat.legend || selectedThreat.anchors.length > 0 ? (
                <div className="border-l-[6px] border-l-z-app px-5 py-4">
                  <h3 className="font-anton text-[16px] uppercase tracking-[0.05em] text-z-app">
                    Lenda e Âncoras / Enigma de Medo
                  </h3>

                  {selectedThreat.legend ? (
                    <p className="mt-2 font-typewriter text-[15px] italic leading-relaxed text-z-ink2">
                      “{selectedThreat.legend}”
                    </p>
                  ) : null}

                  {selectedThreat.anchors.length > 0 ? (
                    <div className="mt-3 divide-y divide-z-rule border-y-2 border-z-rule">
                      {selectedThreat.anchors.map((anc, idx) => {
                        const checked = Boolean(resolvedAnchors[`${selectedThreat.id}::${idx}`]);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleAnchor(selectedThreat.id, idx)}
                            className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-[#14110f]"
                          >
                            {checked ? (
                              <CheckSquare
                                className="mt-0.5 h-4 w-4 shrink-0 text-[#6bbd7a]"
                                aria-hidden="true"
                              />
                            ) : (
                              <Square
                                className="mt-0.5 h-4 w-4 shrink-0 text-z-app"
                                aria-hidden="true"
                              />
                            )}
                            <div className="min-w-0 flex-1 text-[14px]">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <span
                                  className={`font-medium ${
                                    checked ? 'line-through text-z-ink3' : 'text-z-paper'
                                  }`}
                                >
                                  {anc.name}
                                </span>
                                <span
                                  className={`font-anton text-[12px] uppercase tracking-[0.05em] ${
                                    checked ? 'text-[#6bbd7a]' : 'text-z-app'
                                  }`}
                                >
                                  {checked ? 'Destruída' : 'Ativa'}
                                </span>
                              </div>
                              {anc.desc ? (
                                <p className="mt-0.5 text-z-ink2">{anc.desc}</p>
                              ) : null}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Notas do Mestre */}
              {selectedThreat.dmNotes ? (
                <div className="px-5 py-3.5">
                  <details className="text-[14px]">
                    <summary className="cursor-pointer font-anton text-[14px] uppercase tracking-[0.04em] text-z-ink2 hover:text-z-paper">
                      Notas do Mestre e escala
                    </summary>
                    <p className="mt-2 whitespace-pre-wrap leading-relaxed text-z-ink2">
                      {selectedThreat.dmNotes}
                    </p>
                  </details>
                </div>
              ) : null}
            </div>
          </article>
        )}
      </section>

      {editing ? (
        <ThreatEditorModal
          initialThreat={editing.threat}
          isNew={editing.isNew}
          onSave={(saved) => {
            onSaveThreat(saved, editing.isNew);
            setSelectedId(saved.id);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
};
