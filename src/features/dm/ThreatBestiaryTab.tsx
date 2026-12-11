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
          <h2 className="font-display text-[20px] font-semibold text-ink">
            Bestiário ({filteredThreats.length})
          </h2>
          <button
            type="button"
            onClick={() => setEditing({ threat: createEmptyThreat(), isNew: true })}
            className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Nova ameaça
          </button>
        </div>

        {/* Busca */}
        <div className="relative mb-3">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Buscar criatura, perícia ou caso"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar criatura, perícia ou caso…"
            className="dossier-input w-full py-1.5 pl-8 pr-2.5 text-[13px]"
          />
        </div>

        {/* Filtro de elementos como links tipográficos limpos (sem pílulas) */}
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-y border-line-subtle py-2 text-[13px]">
          {ELEMENT_FILTERS.map((ef) => {
            const active = elementFilter === ef.id;
            const dotColor = ef.id === 'all' ? null : ELEMENT_STYLE_MAP[ef.id].accent;
            return (
              <button
                key={ef.id}
                type="button"
                aria-pressed={active}
                onClick={() => setElementFilter(ef.id)}
                className={`inline-flex items-center gap-1.5 border-b pb-0.5 ${
                  active
                    ? 'border-crimson font-medium text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {dotColor ? (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: dotColor }}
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
            className="dossier-input px-2 py-1.5 text-[13px]"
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
            className="dossier-input px-2 py-1.5 text-[13px]"
          >
            <option value="all">Todos casos</option>
            {caseOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Lista de Ameaças (linhas com divisórias 1px) */}
        <div className="flex-1 divide-y divide-line-subtle overflow-y-auto border-y border-line bg-surface">
          {filteredThreats.length === 0 ? (
            <div className="p-5 text-center text-[13px] text-ink-muted">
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
                  className={`flex w-full items-start gap-2.5 border-l-2 px-3 py-2.5 text-left ${
                    active
                      ? 'border-l-crimson bg-surface-hover text-ink'
                      : 'border-l-transparent text-ink-secondary hover:bg-surface-hover/60 hover:text-ink'
                  }`}
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: style.accent }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[14px] font-medium text-ink">
                        {threat.name}
                      </span>
                      <span className="shrink-0 font-mono text-[13px] tabular-nums text-crimson-text">
                        PV {threat.pv}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[13px] text-ink-muted">
                      {ELEMENTS[threat.element].label} · {THREAT_ROLE_LABELS[threat.role]} · Nv.{' '}
                      {threat.level}
                    </div>
                    {threat.caseName ? (
                      <div className="mt-0.5 truncate text-[13px] text-ink-muted">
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

      {/* Coluna direita: Folha Editorial da Ameaça (máx. 2 níveis de superfície) */}
      <section ref={detailRef} className="min-w-0 scroll-mt-20">
        {!selectedThreat ? (
          <div className="dossier-surface hidden min-h-[340px] flex-col items-center lg:flex justify-center p-8 text-center">
            <p className="font-display text-[22px] font-semibold text-ink">
              Nenhuma ameaça selecionada
            </p>
            <p className="mt-1.5 max-w-sm text-[14px] text-ink-muted">
              Selecione uma criatura na lista, crie uma nova ficha ou importe notas do Obsidian.
            </p>
          </div>
        ) : (
          <article className="dossier-surface overflow-hidden">
            {/* Filete fino do Elemento no topo (2px) */}
            <div className="h-[2px] w-full" style={{ backgroundColor: elemStyle.accent }} />

            {/* Cabeçalho da Ficha */}
            <div className="border-b border-line px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                {selectedThreat.imageUrl ? (
                  <img
                    src={selectedThreat.imageUrl}
                    alt={`Imagem de ${selectedThreat.name}`}
                    className="h-28 w-24 shrink-0 rounded-[2px] border border-line object-cover object-top"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: elemStyle.accent }}
                      aria-hidden="true"
                    />
                    <span className={`font-medium ${elemStyle.text}`}>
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
                  <h2 className="mt-1 font-display text-[28px] font-semibold leading-tight text-ink">
                    {selectedThreat.name}
                  </h2>
                </div>

                {/* Barra de ações (apenas 1 botão primário: + Encontro) */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-stretch rounded-[2px] border border-crimson-line">
                    <select
                      aria-label="Quantidade para adicionar ao encontro"
                      value={addCount}
                      onChange={(e) => setAddCount(Number(e.target.value))}
                      className="bg-input px-2 py-1.5 text-[13px] font-medium tabular-nums text-ink"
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
                      className="btn-primary inline-flex items-center gap-1.5 rounded-none border-0 px-3 py-1.5 text-[13px] font-medium"
                    >
                      <Swords className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      + Encontro
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditing({ threat: selectedThreat, isNew: false })}
                    className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium"
                  >
                    <Edit3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyMarkdown(selectedThreat)}
                    className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium"
                    title="Copiar Markdown no formato Template - Criatura.md"
                  >
                    {copiedId === selectedThreat.id ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#4E9F6E]" aria-hidden="true" />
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
                    className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium"
                    title="Baixar arquivo .md para o vault Obsidian"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    .md
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteThreat(selectedThreat.id)}
                    className="btn-ghost p-1.5 text-ink-muted hover:text-crimson-text"
                    title="Excluir criatura"
                    aria-label="Excluir criatura"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {addedFlash ? (
                <p role="status" aria-live="polite" className="mt-2.5 text-[13px] text-[#7FD39F]">
                  {addedFlash}
                </p>
              ) : null}
            </div>

            {/* Corpo da Ficha separado por fios 1px */}
            <div className="divide-y divide-line-subtle">
              {/* Descrição narrável em MAIÚSCULAS (convenção OP2) */}
              {selectedThreat.description ? (
                <div className="px-5 py-4">
                  <blockquote className="border-l-2 border-line-strong pl-4 text-[14px] leading-relaxed tracking-wide text-ink-secondary">
                    <p className="uppercase">{selectedThreat.description}</p>
                  </blockquote>
                </div>
              ) : null}

              {/* Faixa unificada de Estatísticas Vitais & Atributos */}
              <div className="grid grid-cols-1 divide-y divide-line-subtle md:grid-cols-4 md:divide-x md:divide-y-0">
                <div className="px-5 py-3.5">
                  <div className="text-[13px] text-ink-muted">PV</div>
                  <div className="mt-0.5 font-display text-[30px] font-semibold leading-none tabular-nums text-crimson-text">
                    {selectedThreat.pv}
                  </div>
                </div>
                <div className="px-5 py-3.5">
                  <div className="text-[13px] text-ink-muted">RD</div>
                  <div className="mt-1 text-[15px] font-medium text-ink">
                    {selectedThreat.rd || '—'}
                  </div>
                </div>
                <div className="px-5 py-3.5 md:col-span-2">
                  <div className="text-[13px] text-ink-muted">Atributos (FÍS · MEN · EMO)</div>
                  <div className="mt-0.5 flex items-baseline gap-3 font-display text-[26px] font-semibold leading-none tabular-nums text-ink">
                    <span title={ATTRIBUTES.fisico.label}>{selectedThreat.attributes.fisico}</span>
                    <span className="text-ink-faint">/</span>
                    <span title={ATTRIBUTES.mente.label}>{selectedThreat.attributes.mente}</span>
                    <span className="text-ink-faint">/</span>
                    <span title={ATTRIBUTES.emocao.label}>{selectedThreat.attributes.emocao}</span>
                  </div>
                </div>
              </div>

              {/* Presença, Perícias, Imunidades e Opressão */}
              <div className="space-y-2 px-5 py-4 text-[14px] leading-relaxed">
                <div>
                  <span className="font-medium text-ink-muted">Presença Perturbadora: </span>
                  <span className="text-ink">{selectedThreat.presence || '—'}</span>
                </div>
                <div>
                  <span className="font-medium text-ink-muted">Perícias: </span>
                  <span className="text-ink">{selectedThreat.skillsText || '—'}</span>
                </div>
                {selectedThreat.immunities && selectedThreat.immunities !== '—' ? (
                  <div>
                    <span className="font-medium text-ink-muted">Imunidades: </span>
                    <span className="text-ink">{selectedThreat.immunities}</span>
                  </div>
                ) : null}
                {selectedThreat.oppression && selectedThreat.oppression !== '—' ? (
                  <div>
                    <span className="font-medium text-brass">Opressão elemental: </span>
                    <span className="text-ink">{selectedThreat.oppression}</span>
                  </div>
                ) : null}
              </div>

              {/* Ataques com rolagem 1-clique (Secreto / Público) */}
              <div className="px-5 py-4">
                <h3 className="mb-3 text-[15px] font-medium text-ink">Ataques</h3>
                {selectedThreat.attacks.length === 0 ? (
                  <p className="text-[14px] text-ink-muted">Nenhum ataque listado.</p>
                ) : (
                  <div className="divide-y divide-line-subtle border-y border-line-subtle">
                    {selectedThreat.attacks.map((atk, idx) => {
                      const parsed = parseThreatAttackDice(atk, selectedThreat);
                      return (
                        <div
                          key={`${atk.name}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div className="min-w-[200px] flex-1">
                            <div className="flex flex-wrap items-baseline gap-2.5">
                              <span className="text-[15px] font-medium text-ink">{atk.name}</span>
                              <span className="font-mono text-[13px] text-ink-secondary">
                                {parsed.dice.join(' + ')}
                              </span>
                              {parsed.damageFormula ? (
                                <span className="text-[13px] font-medium text-crimson-text">
                                  · Dano {parsed.damageFormula}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-[14px] leading-relaxed text-ink-secondary">
                              {atk.desc}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onRollAttack(selectedThreat, atk, true)}
                              className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium"
                              title="Rolar ataque em segredo (visível apenas no Escudo do DM)"
                            >
                              <EyeOff className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
                              <Dices className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                              Secreto
                            </button>
                            <button
                              type="button"
                              onClick={() => onRollAttack(selectedThreat, atk, false)}
                              className="btn-ghost inline-flex items-center gap-1.5 border border-line px-2.5 py-1.5 text-[13px] font-medium text-ink"
                              title="Rolar ataque abertamente no histórico público"
                            >
                              <Eye className="h-3.5 w-3.5 shrink-0 text-crimson-text" aria-hidden="true" />
                              Público
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Habilidades e Estratégia lado a lado divididas por 1px */}
              <div className="grid grid-cols-1 divide-y divide-line-subtle md:grid-cols-2 md:divide-x md:divide-y-0">
                <div className="px-5 py-4">
                  <h3 className="mb-2.5 text-[15px] font-medium text-ink">Habilidades</h3>
                  {selectedThreat.abilities.length === 0 ? (
                    <p className="text-[14px] text-ink-muted">Sem habilidades especiais.</p>
                  ) : (
                    <ul className="space-y-2.5 text-[14px] leading-relaxed">
                      {selectedThreat.abilities.map((hab, idx) => (
                        <li key={idx}>
                          <span className="font-medium text-ink">{hab.name}: </span>
                          <span className="text-ink-secondary">{hab.desc}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="px-5 py-4">
                  <h3 className="mb-2.5 text-[15px] font-medium text-ink">
                    Estratégia e roteiro por rodada
                  </h3>
                  {selectedThreat.strategy.length === 0 ? (
                    <p className="text-[14px] text-ink-muted">Sem roteiro definido.</p>
                  ) : (
                    <ul className="space-y-2.5 text-[14px] leading-relaxed">
                      {selectedThreat.strategy.map((st, idx) => (
                        <li key={idx}>
                          <span className="font-medium text-ink">{st.name}: </span>
                          <span className="text-ink-secondary">{st.desc}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Lenda & Âncoras / Enigma de Medo */}
              {selectedThreat.legend || selectedThreat.anchors.length > 0 ? (
                <div className="border-l-2 border-l-brass px-5 py-4">
                  <h3 className="text-[15px] font-medium text-brass">
                    Lenda e Âncoras / Enigma de Medo
                  </h3>

                  {selectedThreat.legend ? (
                    <p className="mt-2 font-display text-[17px] italic leading-relaxed text-ink-secondary">
                      “{selectedThreat.legend}”
                    </p>
                  ) : null}

                  {selectedThreat.anchors.length > 0 ? (
                    <div className="mt-3 divide-y divide-line-subtle border-y border-line-subtle">
                      {selectedThreat.anchors.map((anc, idx) => {
                        const checked = Boolean(resolvedAnchors[`${selectedThreat.id}::${idx}`]);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleAnchor(selectedThreat.id, idx)}
                            className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-surface-hover/50"
                          >
                            {checked ? (
                              <CheckSquare
                                className="mt-0.5 h-4 w-4 shrink-0 text-[#4E9F6E]"
                                aria-hidden="true"
                              />
                            ) : (
                              <Square
                                className="mt-0.5 h-4 w-4 shrink-0 text-brass"
                                aria-hidden="true"
                              />
                            )}
                            <div className="min-w-0 flex-1 text-[14px]">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <span
                                  className={`font-medium ${
                                    checked ? 'line-through text-ink-muted' : 'text-ink'
                                  }`}
                                >
                                  {anc.name}
                                </span>
                                <span
                                  className={`text-[13px] font-medium ${
                                    checked ? 'text-[#7FD39F]' : 'text-brass'
                                  }`}
                                >
                                  {checked ? 'Destruída' : 'Ativa'}
                                </span>
                              </div>
                              {anc.desc ? (
                                <p className="mt-0.5 text-ink-secondary">{anc.desc}</p>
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
                    <summary className="cursor-pointer font-medium text-ink-secondary hover:text-ink">
                      Notas do Mestre e escala
                    </summary>
                    <p className="mt-2 whitespace-pre-wrap leading-relaxed text-ink-secondary">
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
