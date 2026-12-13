import React, { useEffect, useMemo, useState } from 'react';
import { Check, Edit3, Plus, X } from 'lucide-react';
import { ATTRIBUTES, DIE_SIDES, DIE_STEPS, SKILLS } from '../../lib/op2-rules';
import type { AttributeKey, CharacterSheet, DieStep, SkillId } from '../../types';
import { useDesktopSheet } from './useDesktopSheet';
import { ATTR_COLOR } from './utils/profile';
import { buildSkillRollDraft, type DiceRollDraft } from './sheet-utils';

interface SheetSkillsSectionProps {
  sheet: CharacterSheet;
  canEditStructural: boolean;
  open: boolean;
  onToggleOpen: () => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  onQuickRoll?: (label: string, dice: DieStep[], rolledKey: string) => void;
}

interface SkillRowItem {
  key: string;
  label: string;
  die: DieStep;
  attrDie: DieStep;
  attrLabel: string;
  attribute: AttributeKey;
  skillId: SkillId;
  specKind?: 'aptitude' | 'craft';
  specIndex?: number;
  desc: string;
}

/** Perícias Zine do Fim: título gótico recolhível, grade de 2 colunas com todas as 20 perícias + aptidões/ofícios. */
export const SheetSkillsSection: React.FC<SheetSkillsSectionProps> = ({
  sheet,
  canEditStructural,
  open,
  onToggleOpen,
  onUpdateFullSheet,
  onOpenRoller,
  onQuickRoll,
}) => {
  const desktop = useDesktopSheet();
  const [editingSkills, setEditingSkills] = useState(false);
  const [addingSpecKind, setAddingSpecKind] = useState<'aptitude' | 'craft' | null>(null);
  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecDie, setNewSpecDie] = useState<DieStep>('d6');

  useEffect(() => {
    setAddingSpecKind(null);
    setEditingSkills(false);
  }, [sheet.id]);

  const sortedRows = useMemo<SkillRowItem[]>(() => {
    const items: SkillRowItem[] = [];
    for (const def of SKILLS) {
      const die = sheet.skills[def.id];
      const attr = ATTRIBUTES[def.attribute];
      const attrDie = sheet.attributes[def.attribute];
      items.push({
        key: def.id,
        label: def.label,
        die,
        attrDie,
        attrLabel: attr.label,
        attribute: def.attribute,
        skillId: def.id,
        desc: def.desc,
      });
    }
    sheet.aptitudes.forEach((spec, idx) => {
      items.push({
        key: `apt:${spec.name}:${idx}`,
        label: spec.name,
        die: spec.die,
        attrDie: sheet.attributes.mente,
        attrLabel: ATTRIBUTES.mente.label,
        attribute: 'mente',
        skillId: 'aptidao',
        specKind: 'aptitude',
        specIndex: idx,
        desc: `Aptidão (${spec.name})`,
      });
    });
    sheet.crafts.forEach((spec, idx) => {
      items.push({
        key: `crf:${spec.name}:${idx}`,
        label: spec.name,
        die: spec.die,
        attrDie: sheet.attributes.mente,
        attrLabel: ATTRIBUTES.mente.label,
        attribute: 'mente',
        skillId: 'oficio',
        specKind: 'craft',
        specIndex: idx,
        desc: `Ofício (${spec.name})`,
      });
    });

    items.sort((a, b) => {
      const diff = DIE_SIDES[b.die] - DIE_SIDES[a.die];
      if (diff !== 0) return diff;
      return a.label.localeCompare(b.label, 'pt-BR');
    });
    return items;
  }, [sheet.skills, sheet.attributes, sheet.aptitudes, sheet.crafts]);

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

  const handleRollRow = (row: SkillRowItem) => {
    if (onQuickRoll) {
      onQuickRoll(`${row.label} (${row.die} + ${row.attrLabel} ${row.attrDie})`, [row.attrDie, row.die], `skill:${row.key}`);
      return;
    }
    if (row.specKind) {
      onOpenRoller({
        label: `${row.label} — ${row.attrLabel}`,
        dice: [row.attrDie, row.die],
        useDreadDie: Boolean(sheet.dreadDie),
      });
    } else {
      onOpenRoller(buildSkillRollDraft(sheet, row.skillId));
    }
  };

  return (
    <section aria-labelledby="section-skills" className="min-w-0 flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          className="zine-th"
        >
          <h2 id="section-skills" className="z-title text-[46px] lg:text-[46px]">
            perícias
          </h2>
          <span
            aria-hidden="true"
            className="zine-th-arrow"
            style={{ transform: open ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          >
            ▾
          </span>
        </button>

        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap font-typewriter text-[13px] text-z-ink3 lg:text-[14px]">
            <span className="hidden sm:inline">clique para rolar</span>
            <span className="sm:hidden">toque para rolar</span>
          </span>
          {canEditStructural && open ? (
            <button
              type="button"
              onClick={() => setEditingSkills((v) => !v)}
              aria-pressed={editingSkills}
              className="z-btn ctl-sm"
              title="Editar dados das perícias"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{editingSkills ? 'Pronto' : 'Editar'}</span>
            </button>
          ) : null}
        </div>
      </div>

      {open ? (
        <div className="zine-drop">
          {/* Leitura da esquerda para a direita, em linhas (a ordem por passo segue por linha) */}
          <div className="sheet-skills grid grid-cols-2 gap-x-3 lg:gap-x-[18px]">
            {sortedRows.map((row) => {
              const sides = DIE_SIDES[row.die];
              const isTrained = sides > 4;
              const isHigh = sides >= 8;
              const nameColor = isTrained ? 'var(--z-paper)' : 'var(--z-muted-skill)';
              const dieColor = isTrained ? 'var(--main)' : 'var(--z-muted-skill)';
              const sizeClass = isHigh
                ? 'text-[18px] sm:text-[22px] lg:text-[18px] xl:text-[21px]'
                : 'text-[16px] sm:text-[18px] lg:text-[15px] xl:text-[17px]';

              return (
                <div key={row.key} className="flex min-w-0 items-center gap-1">
                  <button
                    type="button"
                    data-trained={isTrained}
                    onClick={() => handleRollRow(row)}
                    title={`${row.desc} — Rolar ${row.attrLabel} (${row.attrDie}) + ${row.label} (${row.die})`}
                    className={`zine-skill-btn min-h-[36px] lg:min-h-[32px] ${sizeClass}`}
                    style={{ color: nameColor }}
                  >
                    <span className="truncate md:whitespace-normal md:break-words md:leading-tight">{row.label}</span>
                    <span
                      className="zine-skill-die shrink-0 whitespace-nowrap"
                      style={{ color: dieColor, '--attribute': ATTR_COLOR[row.attribute] } as React.CSSProperties}
                      data-testid="skill-dice"
                    >
                      {/* Dado do atributo + dado da perícia: quem rola dados físicos sabe o que juntar */}
                      {desktop ? (
                        <>
                          <span className="zine-skill-attr">{row.attrDie}</span>
                          <span className="text-center"> + </span>
                          <span>{row.die}</span>
                        </>
                      ) : (
                        <>
                          <span className="zine-skill-attr">{row.attrDie} +</span> {row.die}
                        </>
                      )}
                    </span>
                  </button>

                  {canEditStructural && editingSkills ? (
                    row.specKind ? (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateFullSheet((prev) =>
                            row.specKind === 'aptitude'
                              ? { ...prev, aptitudes: prev.aptitudes.filter((_, i) => i !== row.specIndex) }
                              : { ...prev, crafts: prev.crafts.filter((_, i) => i !== row.specIndex) }
                          )
                        }
                        aria-label={`Remover ${row.label}`}
                        className="z-btn-ghost flex h-7 w-7 shrink-0 items-center justify-center p-0"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <select
                        value={row.die}
                        onChange={(e) =>
                          onUpdateFullSheet((prev) => ({
                            ...prev,
                            skills: { ...prev.skills, [row.skillId]: e.target.value as DieStep },
                          }))
                        }
                        aria-label={`Editar dado de ${row.label}`}
                        className="z-input tabular-nums w-[56px] shrink-0 px-1 py-0.5 text-[13px]"
                      >
                        {DIE_STEPS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    )
                  ) : null}
                </div>
              );
            })}
          </div>

          {canEditStructural && editingSkills ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t-[2px] border-z-rule pt-2.5">
              <button
                type="button"
                onClick={() => setAddingSpecKind('aptitude')}
                className="z-btn ctl-sm"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Aptidão
              </button>
              <button
                type="button"
                onClick={() => setAddingSpecKind('craft')}
                className="z-btn ctl-sm"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Ofício
              </button>
            </div>
          ) : null}

          {canEditStructural && addingSpecKind ? (
            <form
              onSubmit={handleAddSpec}
              className="z-panel mt-2 flex items-center gap-1.5 p-2.5"
            >
              <input
                type="text"
                value={newSpecName}
                onChange={(e) => setNewSpecName(e.target.value)}
                placeholder={addingSpecKind === 'aptitude' ? 'Ex.: Folclore…' : 'Ex.: Alquimia…'}
                aria-label="Nome da especialização"
                className="z-input min-w-0 flex-1 px-2.5 py-1 text-[16px]"
                autoFocus
                required
              />
              <select
                value={newSpecDie}
                onChange={(e) => setNewSpecDie(e.target.value as DieStep)}
                aria-label="Dado da especialização"
                className="z-input tabular-nums px-2 py-1 text-[16px]"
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
                className="z-btn h-8 w-8 p-0"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setAddingSpecKind(null)}
                aria-label="Cancelar"
                className="z-btn-ghost h-8 w-8 p-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          ) : null}
        </div>
      ) : null}
    </section>
  );
};
