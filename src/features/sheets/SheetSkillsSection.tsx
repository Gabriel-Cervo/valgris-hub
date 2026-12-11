import React, { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { DieSeal } from './DieSeal';
import { ATTRIBUTES, DIE_STEPS, SKILLS } from '../../lib/op2-rules';
import type { CharacterSheet, DieStep } from '../../types';
import { buildSkillRollDraft, type DiceRollDraft } from './sheet-utils';

interface SheetSkillsSectionProps {
  sheet: CharacterSheet;
  canEditStructural: boolean;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
}

/** Perícias R3: fita "Perícias" + linhas limpas 34px (nome condensado à direita · selo · + · selo · atributo). */
export const SheetSkillsSection: React.FC<SheetSkillsSectionProps> = ({
  sheet,
  canEditStructural,
  onUpdateFullSheet,
  onOpenRoller,
}) => {
  const [skillFilter, setSkillFilter] = useState<'all' | 'trained'>('trained');
  const [skillSearch, setSkillSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [addingSpecKind, setAddingSpecKind] = useState<'aptitude' | 'craft' | null>(null);
  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecDie, setNewSpecDie] = useState<DieStep>('d6');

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
      const specHit =
        (def.id === 'aptidao' && sheet.aptitudes.some((s) => s.name.toLowerCase().includes(q))) ||
        (def.id === 'oficio' && sheet.crafts.some((s) => s.name.toLowerCase().includes(q)));
      return (
        specHit ||
        def.label.toLowerCase().includes(q) ||
        ATTRIBUTES[def.attribute].label.toLowerCase().includes(q)
      );
    });
  }, [skillFilter, skillSearch, sheet.skills, sheet.aptitudes, sheet.crafts]);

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
    <section aria-labelledby="section-skills" className="min-w-0 flex flex-col gap-2">
      <div className="mb-2 flex min-h-9 flex-wrap items-center justify-between gap-2">
        <h2 id="section-skills" className="r3-ribbon">
          Perícias
        </h2>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSkillFilter((f) => (f === 'trained' ? 'all' : 'trained'))}
            className="r3-tg"
            title={
              skillFilter === 'trained'
                ? 'Mostrando treinadas — clique para exibir todas as 20'
                : 'Mostrando todas — clique para exibir só treinadas'
            }
          >
            {skillFilter === 'trained' ? 'Todas (20)' : 'Só treinadas'}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSearch((v) => {
                if (v) setSkillSearch('');
                return !v;
              });
            }}
            aria-label="Filtrar perícias"
            aria-pressed={showSearch}
            className="r3-tg !w-7 !px-0"
            title="Buscar perícia"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {showSearch ? (
        <div className="relative mb-1">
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
            className="dossier-input w-full py-1.5 pl-8 pr-8 text-[14px]"
            autoFocus
          />
          {skillSearch ? (
            <button
              type="button"
              onClick={() => setSkillSearch('')}
              aria-label="Limpar busca de perícias"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted [@media(hover:hover)]:hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      <ul className="m-0 list-none space-y-0.5 p-0">
        {filteredSkills.map((def) => {
          const die = sheet.skills[def.id];
          const attr = ATTRIBUTES[def.attribute];
          const attrDie = sheet.attributes[def.attribute];
          const isTrained = die !== 'd4';
          const specs =
            def.id === 'aptidao'
              ? sheet.aptitudes
              : def.id === 'oficio'
                ? sheet.crafts
                : [];

          // Para Aptidão e Ofício com especializações cadastradas, mostra cada uma no formato R3:
          // "Aptidão (Folclore)" · selo · + · selo · MENTE
          const showBaseRow = specs.length === 0 || die !== 'd4' || canEditStructural;

          return (
            <React.Fragment key={def.id}>
              {showBaseRow ? (
                <li className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenRoller(buildSkillRollDraft(sheet, def.id))}
                    title={`${def.desc} — Clique para rolar ${attr.label} (${attrDie}) + ${def.label} (${die})`}
                    className="r3-skill-row min-w-0 flex-1 transition-colors duration-[120ms] [@media(hover:hover)]:hover:bg-[rgba(233,228,218,0.06)]"
                  >
                    <span
                      className={`r3-skill-name truncate ${
                        isTrained ? 'text-ink' : 'text-ink-secondary'
                      }`}
                    >
                      {def.label}
                    </span>
                    <DieSeal step={die} size={22} />
                    <span
                      aria-hidden="true"
                      className="font-ui text-center text-[13px] font-semibold text-ink-muted"
                    >
                      +
                    </span>
                    <DieSeal step={attrDie} size={22} />
                    <span className="sr-only">
                      {die} + {attrDie} {attr.label}
                    </span>
                    <span aria-hidden="true" className="r3-skill-attr hidden truncate text-left min-[480px]:inline">
                      {attr.label}
                    </span>
                  </button>

                  {canEditStructural ? (
                    <div className="flex w-[62px] shrink-0 items-center justify-end">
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
                        className={`dossier-input tabular-nums w-full px-1.5 py-0.5 text-[13px] ${
                          isTrained ? '!border-line-strong font-medium text-ink' : 'text-ink-muted'
                        }`}
                      >
                        {DIE_STEPS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                </li>
              ) : null}

              {specs.map((spec, idx) => (
                <li key={`${def.id}-${spec.name}-${idx}`} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenRoller({
                        label: `${def.label} (${spec.name}) — Mente`,
                        dice: [sheet.attributes.mente, spec.die],
                        useDreadDie: Boolean(sheet.dreadDie),
                      })
                    }
                    title={`Clique para rolar Mente (${sheet.attributes.mente}) + ${def.label} (${spec.name}) (${spec.die})`}
                    className="r3-skill-row min-w-0 flex-1 transition-colors duration-[120ms] [@media(hover:hover)]:hover:bg-[rgba(233,228,218,0.06)]"
                  >
                    <span className="r3-skill-name truncate text-ink">
                      {def.label} ({spec.name})
                    </span>
                    <DieSeal step={spec.die} size={22} />
                    <span
                      aria-hidden="true"
                      className="font-ui text-center text-[13px] font-semibold text-ink-muted"
                    >
                      +
                    </span>
                    <DieSeal step={sheet.attributes.mente} size={22} />
                    <span className="sr-only">
                      {spec.die} + {sheet.attributes.mente} Mente
                    </span>
                    <span aria-hidden="true" className="r3-skill-attr hidden truncate text-left min-[480px]:inline">
                      Mente
                    </span>
                  </button>

                  {canEditStructural ? (
                    <div className="flex w-[62px] shrink-0 items-center justify-end">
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
                        className="btn-ghost flex h-7 w-7 shrink-0 items-center justify-center text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </li>
              ))}

              {canEditStructural && (def.id === 'aptidao' || def.id === 'oficio') ? (
                <li className="flex justify-end pr-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setAddingSpecKind(def.id === 'aptidao' ? 'aptitude' : 'craft')
                    }
                    className="btn-ghost ctl-sm gap-1 text-ink-muted"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{def.id === 'aptidao' ? 'Aptidão' : 'Ofício'}</span>
                  </button>
                </li>
              ) : null}
            </React.Fragment>
          );
        })}
      </ul>

      {canEditStructural && addingSpecKind ? (
        <form
          onSubmit={handleAddSpec}
          className="dossier-surface mt-2 flex items-center gap-1.5 p-2.5"
        >
          <input
            type="text"
            value={newSpecName}
            onChange={(e) => setNewSpecName(e.target.value)}
            placeholder={addingSpecKind === 'aptitude' ? 'Ex.: Folclore…' : 'Ex.: Alquimia…'}
            aria-label="Nome da especialização"
            className="dossier-input min-w-0 flex-1 px-2.5 py-1 text-[14px]"
            autoFocus
            required
          />
          <select
            value={newSpecDie}
            onChange={(e) => setNewSpecDie(e.target.value as DieStep)}
            aria-label="Dado da especialização"
            className="dossier-input tabular-nums px-2 py-1 text-[13px]"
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
            className="btn-secondary flex h-8 w-8 items-center justify-center"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setAddingSpecKind(null)}
            aria-label="Cancelar"
            className="btn-ghost flex h-8 w-8 items-center justify-center text-ink-muted"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      ) : null}
    </section>
  );
};
