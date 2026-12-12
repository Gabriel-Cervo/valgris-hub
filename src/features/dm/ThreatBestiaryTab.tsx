import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Edit3, Plus, Search, Swords, Trash2 } from 'lucide-react';
import { exportThreatToMarkdown } from '../../lib/obsidian-exporter';
import { ELEMENTS } from '../../lib/op2-rules';
import type { ElementType, NamedDescription, ThreatEntry, ThreatRole } from '../../types';
import {
  createEmptyThreat,
  downloadMarkdownFile,
  ELEMENT_STYLE_MAP,
  filterThreats,
  readChecklistRecord,
  THREAT_ROLE_LABELS,
  writeChecklistRecord,
} from './dm-utils';
import { ThreatEditorModal } from './ThreatEditorModal';
import { ELEMENT_FILTERS, ROLE_FILTERS } from './threat-bestiary/filters';
import { ThreatAbilitiesStrategy } from './threat-bestiary/ThreatAbilitiesStrategy';
import { ThreatAttacksSection } from './threat-bestiary/ThreatAttacksSection';
import { ThreatLegendAnchors } from './threat-bestiary/ThreatLegendAnchors';
import { ThreatListItem } from './threat-bestiary/ThreatListItem';
import { ThreatVitalStats } from './threat-bestiary/ThreatVitalStats';

interface ThreatBestiaryTabProps {
  slug: string;
  threats: ThreatEntry[];
  onSaveThreat: (threat: ThreatEntry, isNew: boolean) => void;
  onDeleteThreat: (threatId: string) => void;
  onAddToEncounter: (threat: ThreatEntry, count: number) => void;
  onRollAttack: (threat: ThreatEntry, attack: NamedDescription, secret: boolean) => void;
}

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
  const [addedFlash, setAddedFlash] = useState<{ text: string; from: 'detail' | 'list' } | null>(
    null
  );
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

  const handleAddClick = (
    threat: ThreatEntry,
    count = addCount,
    from: 'detail' | 'list' = 'detail'
  ) => {
    onAddToEncounter(threat, count);
    setAddedFlash({ text: `${count}× ${threat.name} adicionado ao encontro.`, from });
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

        <p
          role="status"
          aria-live="polite"
          className={
            addedFlash?.from === 'list' ? 'mb-2 font-typewriter text-[13px] text-[#6bbd7a]' : 'sr-only'
          }
        >
          {addedFlash?.from === 'list' ? addedFlash.text : ''}
        </p>

        {/* Lista de Ameaças */}
        <div className="flex-1 divide-y divide-z-rule overflow-y-auto border-y-2 border-z-paper bg-[#1d1915]">
          {filteredThreats.length === 0 ? (
            <div className="p-5 text-center font-typewriter text-[13px] text-z-ink3">
              Nenhuma ameaça corresponde aos filtros.
            </div>
          ) : (
            filteredThreats.map((threat) => (
              <ThreatListItem
                key={threat.id}
                threat={threat}
                active={selectedThreat?.id === threat.id}
                onSelect={selectFromList}
                onQuickAdd={(t) => handleAddClick(t, 1, 'list')}
              />
            ))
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

              {addedFlash?.from === 'detail' ? (
                <p role="status" aria-live="polite" className="mt-2.5 font-typewriter text-[13px] text-[#6bbd7a]">
                  {addedFlash.text}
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
              <ThreatVitalStats threat={selectedThreat} />

              {/* Ataques com rolagem 1-clique (Secreto / Público) */}
              <ThreatAttacksSection threat={selectedThreat} onRollAttack={onRollAttack} />

              {/* Habilidades e Estratégia lado a lado */}
              <ThreatAbilitiesStrategy threat={selectedThreat} />

              {/* Lenda & Âncoras / Enigma de Medo */}
              {selectedThreat.legend || selectedThreat.anchors.length > 0 ? (
                <ThreatLegendAnchors
                  threat={selectedThreat}
                  resolvedAnchors={resolvedAnchors}
                  onToggleAnchor={toggleAnchor}
                />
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
