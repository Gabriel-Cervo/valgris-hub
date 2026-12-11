import React, { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { DieGlyph } from './DieGlyph';
import { ATTRIBUTES, DIE_STEPS, SKILLS } from '../../lib/op2-rules';
import type { CharacterSheet, DieStep } from '../../types';
import { buildSkillRollDraft, type DiceRollDraft } from './sheet-utils';

interface SheetSkillsSectionProps {
  sheet: CharacterSheet;
  canEditStructural: boolean;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
}

/** Coluna central da ficha: perícias do Beta 1.2 com filtro, busca, Aptidões e Ofícios. */
export const SheetSkillsSection: React.FC<SheetSkillsSectionProps> = ({
  sheet,
  canEditStructural,
  onUpdateFullSheet,
  onOpenRoller,
}) => {
  const [skillFilter, setSkillFilter] = useState<'all' | 'trained'>('all');
  const [skillSearch, setSkillSearch] = useState('');
  const [addingSpecKind, setAddingSpecKind] = useState<'aptitude' | 'craft' | null>(null);
  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecDie, setNewSpecDie] = useState<DieStep>('d6');

  // Trocar de ficha fecha o mini-formulário aberto
  useEffect(() => {
    setAddingSpecKind(null);
  }, [sheet.id]);

  const filteredSkills = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    return SKILLS.filter((def) => {
      const die = sheet.skills[def.id];
      const hasSpecs =
        (def.id === 'aptidao' && sheet.aptitudes.length > 0) ||
        (def.id === 'oficio' && sheet.crafts.length > 0);
      if (skillFilter === 'trained' && die === 'd4' && !hasSpecs) return false;
      if (!q) return true;
      return (
        def.label.toLowerCase().includes(q) ||
        ATTRIBUTES[def.attribute].label.toLowerCase().includes(q)
      );
    });
  }, [skillFilter, skillSearch, sheet.skills, sheet.aptitudes.length, sheet.crafts.length]);

  const handleAddSpec = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditStructural || !addingSpecKind || !newSpecName.trim()) return;
    const entry = { name: newSpecName.trim(), die: newSpecDie };
    onUpdateFullSheet((prev) =>
      addingSpecKind === 'aptitude'
        ? { ...prev, aptitudes: [...prev.aptitudes, entry] }
        : { ...prev, crafts: [...prev.crafts, entry] }
    );
    setNewSpecName('');
    setAddingSpecKind(null);
  };

  return (
    <section
      aria-labelledby="section-skills"
      className="min-w-0 lg:col-span-4 lg:border-x lg:border-line-subtle lg:px-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="section-skills"
          className="font-display text-[22px] font-semibold leading-tight text-ink"
        >
          Perícias
        </h2>
        <div className="inline-flex divide-x divide-line rounded-[2px] border border-line text-[13px]">
          <button
            type="button"
            onClick={() => setSkillFilter('all')}
            className={`px-2.5 py-1 font-medium ${
              skillFilter === 'all'
                ? 'bg-surface text-ink'
                : 'bg-canvas text-ink-muted [@media(hover:hover)]:hover:text-ink'
            }`}
          >
            Todas (20)
          </button>
          <button
            type="button"
            onClick={() => setSkillFilter('trained')}
            className={`px-2.5 py-1 font-medium ${
              skillFilter === 'trained'
                ? 'bg-surface text-ink'
                : 'bg-canvas text-ink-muted [@media(hover:hover)]:hover:text-ink'
            }`}
          >
            Treinadas
          </button>
        </div>
      </div>

      <div className="relative mt-3">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <input
          type="text"
          value={skillSearch}
          onChange={(e) => setSkillSearch(e.target.value)}
          placeholder="Filtrar perícia ou atributo…"
          aria-label="Filtrar perícias"
          className="dossier-input w-full rounded-[2px] py-1.5 pl-8 pr-3 text-[14px]"
        />
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sr-only">
            <tr>
              <th>Perícia</th>
              <th>Atributo</th>
              <th>Dado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-subtle">
            {filteredSkills.map((def) => {
              const die = sheet.skills[def.id];
              const attr = ATTRIBUTES[def.attribute];
              const isTrained = die !== 'd4';
              const specs =
                def.id === 'aptidao'
                  ? sheet.aptitudes
                  : def.id === 'oficio'
                    ? sheet.crafts
                    : [];

              return (
                <tr key={def.id}>
                  <td colSpan={3} className="p-0">
                    <div className="flex items-center justify-between gap-2 py-1">
                      <button
                        type="button"
                        onClick={() => onOpenRoller(buildSkillRollDraft(sheet, def.id))}
                        title={`${def.desc} — Clique para rolar ${attr.label} (${sheet.attributes[def.attribute]}) + ${def.label} (${die})`}
                        className="group flex min-w-0 flex-1 items-center justify-between gap-2 rounded-[2px] px-1.5 py-1.5 text-left transition-colors duration-[120ms] [@media(hover:hover)]:hover:bg-surface-hover"
                      >
                        <span className="flex min-w-0 items-baseline gap-2">
                          <span
                            className={`truncate text-[14px] ${
                              isTrained ? 'font-medium text-ink' : 'text-ink-muted'
                            }`}
                          >
                            {def.label}
                          </span>
                        </span>

                        {/* Dado da perícia + dado do atributo (o que de fato se rola) */}
                        <span className="flex shrink-0 items-center gap-2">
                          {/* Quem edita vê o dado só no seletor ao lado; o selo fica para a leitura */}
                          {canEditStructural ? null : (
                            <span
                              className={`tabular-nums inline-flex min-w-[40px] items-center justify-center rounded-[2px] px-1.5 py-0.5 text-[13px] ${
                                isTrained
                                  ? 'border border-line-strong bg-surface font-medium text-ink'
                                  : 'text-ink-muted'
                              }`}
                            >
                              <DieGlyph step={die} size={14} className="mr-1 text-current opacity-70" />
                              {die}
                            </span>
                          )}
                          <span className="tabular-nums whitespace-nowrap text-[13px] text-ink-muted">
                            + {sheet.attributes[def.attribute]}{' '}
                            <span className="tracking-[0.04em]">{attr.short}</span>
                          </span>
                        </span>
                      </button>

                      {canEditStructural ? (
                        <select
                          value={die}
                          onChange={(e) =>
                            onUpdateFullSheet((prev) => ({
                              ...prev,
                              skills: {
                                ...prev.skills,
                                [def.id]: e.target.value as DieStep,
                              },
                            }))
                          }
                          aria-label={`Editar dado de ${def.label}`}
                          className={`dossier-input tabular-nums rounded-[2px] px-1.5 py-1 text-[13px] ${
                            isTrained ? '!border-line-strong font-medium text-ink' : 'text-ink-muted'
                          }`}
                        >
                          {DIE_STEPS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      ) : null}
                    </div>

                    {/* Sub-itens de Aptidão e Ofício indentados com fio vertical 1px */}
                    {(def.id === 'aptidao' || def.id === 'oficio') &&
                    (specs.length > 0 || canEditStructural) ? (
                      <div className="mb-2 ml-3 space-y-0.5 border-l border-line pl-3">
                        {specs.map((spec, idx) => (
                          <div
                            key={`${spec.name}-${idx}`}
                            className="flex items-center justify-between gap-1.5"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                onOpenRoller({
                                  label: `${def.label}: ${spec.name} (Mente)`,
                                  dice: [sheet.attributes.mente, spec.die],
                                  useDreadDie: Boolean(sheet.dreadDie),
                                })
                              }
                              className="flex min-w-0 flex-1 items-center justify-between rounded-[2px] px-1.5 py-1 text-[13px] text-ink-secondary transition-colors duration-[120ms] [@media(hover:hover)]:hover:bg-surface-hover [@media(hover:hover)]:hover:text-ink"
                            >
                              <span className="truncate">{spec.name}</span>
                              <span className="tabular-nums font-medium text-ink">
                                {spec.die}
                              </span>
                            </button>
                            {canEditStructural ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateFullSheet((prev) =>
                                    def.id === 'aptidao'
                                      ? {
                                          ...prev,
                                          aptitudes: prev.aptitudes.filter((_, i) => i !== idx),
                                        }
                                      : {
                                          ...prev,
                                          crafts: prev.crafts.filter((_, i) => i !== idx),
                                        }
                                  )
                                }
                                aria-label={`Remover ${spec.name}`}
                                className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            ) : null}
                          </div>
                        ))}

                        {canEditStructural ? (
                          <button
                            type="button"
                            onClick={() =>
                              setAddingSpecKind(def.id === 'aptidao' ? 'aptitude' : 'craft')
                            }
                            className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-1.5 py-1 text-[13px] text-ink-muted"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              Adicionar {def.id === 'aptidao' ? 'Aptidão' : 'Ofício'}
                            </span>
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mini-form para adicionar Aptidão / Ofício (DM) */}
      {canEditStructural && addingSpecKind ? (
        <form
          onSubmit={handleAddSpec}
          className="dossier-surface mt-3 flex items-center gap-1.5 p-2.5"
        >
          <input
            type="text"
            value={newSpecName}
            onChange={(e) => setNewSpecName(e.target.value)}
            placeholder={addingSpecKind === 'aptitude' ? 'Ex.: Folclore…' : 'Ex.: Alquimia…'}
            aria-label="Nome da especialização"
            className="dossier-input min-w-0 flex-1 rounded-[2px] px-2.5 py-1 text-[14px]"
            autoFocus
            required
          />
          <select
            value={newSpecDie}
            onChange={(e) => setNewSpecDie(e.target.value as DieStep)}
            aria-label="Dado da especialização"
            className="dossier-input tabular-nums rounded-[2px] px-2 py-1 text-[13px]"
          >
            {DIE_STEPS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="submit"
            aria-label="Confirmar especialização"
            className="btn-secondary flex h-8 w-8 items-center justify-center rounded-[2px]"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setAddingSpecKind(null)}
            aria-label="Cancelar"
            className="btn-ghost flex h-8 w-8 items-center justify-center rounded-[2px] text-ink-muted"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      ) : null}
    </section>
  );
};
