import React, { useEffect, useMemo, useState } from 'react';
import { Check, Edit3, Plus, X } from 'lucide-react';
import { ATTRIBUTES, DIE_SIDES, DIE_STEPS, SKILLS } from '../../lib/op2-rules';
import type { AttributeKey, CharacterSheet, DieStep, SkillId } from '../../types';
import { normalizeSearchText } from '../../lib/text';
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

const orders = [
  ['A · Nome', 'Leia de A a Z, mesmo quando o dado muda.'],
  ['B · Atributo', 'Encontre o atributo e leia as perícias de A a Z.'],
  ['C · Dado', 'Veja primeiro os maiores dados de perícia.'],
] as const;

export const SheetSkillsSection: React.FC<SheetSkillsSectionProps> = ({
  sheet,
  canEditStructural,
  open,
  onToggleOpen,
  onUpdateFullSheet,
  onOpenRoller,
  onQuickRoll,
}) => {
  const [order, setOrder] = useState(1);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const dialog = React.useRef<HTMLDialogElement>(null);
  const [editingSkills, setEditingSkills] = useState(false);
  const [addingSpecKind, setAddingSpecKind] = useState<'aptitude' | 'craft' | null>(null);
  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecDie, setNewSpecDie] = useState<DieStep>('d6');

  useEffect(() => {
    setAddingSpecKind(null);
    setEditingSkills(false);
    setQuery('');
    setSelected('');
    setNewSpecName('');
    dialog.current?.close();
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

    return items.sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
  }, [sheet.skills, sheet.attributes, sheet.aptitudes, sheet.crafts]);

  const current = sortedRows.find((row) => row.key === selected);
  const search = normalizeSearchText(query);
  const matches = sortedRows.filter((row) =>
    normalizeSearchText([row.label, row.attrLabel, row.desc, row.die].join(' ')).includes(search)
  );
  const groups =
    order === 1
      ? Object.values(ATTRIBUTES).map(({ key, label }) => ({
          label,
          color: ATTR_COLOR[key],
          rows: matches.filter((row) => row.attribute === key),
        }))
      : order === 2
        ? [...DIE_STEPS].reverse().map((die) => ({
            label: die,
            color: 'var(--z-paper)',
            rows: matches.filter((row) => row.die === die),
          }))
        : ['A–F', 'G–M', 'N–Z'].map((label, index) => ({
            label,
            color: 'var(--z-paper)',
            rows: matches.filter((row) => {
              const name = normalizeSearchText(row.label);
              return index === (name < 'g' ? 0 : name < 'n' ? 1 : 2);
            }),
          }));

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
      onQuickRoll(
        `${row.label} (${row.die} + ${row.attrLabel} ${row.attrDie})`,
        [row.attrDie, row.die],
        `skill:${row.key}`
      );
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
        <button type="button" onClick={onToggleOpen} aria-expanded={open} className="zine-th">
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
          {canEditStructural && open ? (
            <button
              type="button"
              onClick={() => {
                setEditingSkills((v) => !v);
                setAddingSpecKind(null);
              }}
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
          <div
            role="group"
            aria-label="Ordenar perícias"
            className="skill-orders grid grid-cols-3 gap-1"
          >
            {orders.map(([name], index) => (
              <button
                key={name}
                type="button"
                aria-pressed={index === order}
                className="z-btn"
                onClick={() => setOrder(index)}
              >
                {name}
              </button>
            ))}
          </div>
          <p className="my-3 font-typewriter text-[15px] text-z-ink2">{orders[order][1]}</p>
          <div className="flex items-center gap-3">
            <input
              type="search"
              aria-label="Buscar perícia por nome ou ação"
              placeholder="Buscar nome ou ação…"
              className="z-input skill-search min-h-[42px] min-w-0 flex-1 p-2 font-typewriter text-[16px]"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <output className="font-typewriter text-z-ink2">
              {matches.length}/{sortedRows.length}
            </output>
          </div>
          {!matches.length && <p className="mt-3">Nenhuma perícia encontrada.</p>}
          {groups.map(
            ({ label, color, rows }) =>
              rows.length > 0 && (
                <div key={label} className="mt-[18px]">
                  <h3
                    style={{ color }}
                    className="mb-1 flex items-center justify-between border-b-2 border-current font-anton text-[15px] uppercase tracking-wider"
                  >
                    <span className="px-2 py-1 text-z-black" style={{ backgroundColor: color }}>
                      {label}
                    </span>
                    {rows.length}
                  </h3>
                  <div
                    className="sheet-skills"
                    style={{ '--rows': Math.ceil(rows.length / 2) } as React.CSSProperties}
                  >
                    {rows.map((row) => {
                      const isTrained = DIE_SIDES[row.die] > 4;
                      return (
                        <div key={row.key} className="flex min-w-0 items-center gap-1">
                          <button
                            type="button"
                            data-trained={isTrained}
                            onClick={() => {
                              setSelected(row.key);
                              dialog.current?.showModal();
                            }}
                            aria-haspopup="dialog"
                            title={`${row.desc} — ${row.attrLabel} (${row.attrDie}) + ${row.label} (${row.die})`}
                            className="zine-skill-btn"
                            style={
                              { '--attribute': ATTR_COLOR[row.attribute] } as React.CSSProperties
                            }
                          >
                            <span className="[overflow-wrap:anywhere]">{row.label}</span>
                            <span className="zine-skill-die shrink-0" data-testid="skill-dice">
                              <span className="zine-skill-attr">{row.attrDie}</span>
                              <span> + </span>
                              <span>{row.die}</span>
                            </span>
                          </button>

                          {canEditStructural && editingSkills ? (
                            row.specKind ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateFullSheet((prev) =>
                                    row.specKind === 'aptitude'
                                      ? {
                                          ...prev,
                                          aptitudes: prev.aptitudes.filter(
                                            (_, i) => i !== row.specIndex
                                          ),
                                        }
                                      : {
                                          ...prev,
                                          crafts: prev.crafts.filter((_, i) => i !== row.specIndex),
                                        }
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
                                    skills: {
                                      ...prev.skills,
                                      [row.skillId]: e.target.value as DieStep,
                                    },
                                  }))
                                }
                                aria-label={`Editar dado de ${row.label}`}
                                className="z-input tabular-nums w-[56px] shrink-0 px-1 py-0.5 text-[16px]"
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
                </div>
              )
          )}
          {matches.length > 0 && (
            <p className="mt-3 font-typewriter text-[15px] text-z-ink2">
              Dados em ordem de atributo + perícia. Toque na linha para consultar o teste.
            </p>
          )}
          <dialog
            ref={dialog}
            aria-labelledby="skill-name"
            className="z-panel m-auto w-[min(90vw,26rem)] p-4 text-z-paper backdrop:bg-z-black/80"
          >
            {current && (
              <>
                <h3 id="skill-name" className="font-anton text-xl [overflow-wrap:anywhere]">
                  {current.label}
                </h3>
                <p className="my-3 [overflow-wrap:anywhere]">{current.desc}</p>
                <p>
                  {current.attrLabel} {current.attrDie} + perícia {current.die}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="z-btn min-h-11 px-3"
                    onClick={() => dialog.current?.close()}
                  >
                    Voltar à lista
                  </button>
                  <button
                    type="button"
                    className="z-btn min-h-11 px-3"
                    onClick={() => {
                      dialog.current?.close();
                      handleRollRow(current);
                    }}
                  >
                    Rolar teste
                  </button>
                </div>
              </>
            )}
          </dialog>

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

          {canEditStructural && editingSkills && addingSpecKind ? (
            <form onSubmit={handleAddSpec} className="z-panel mt-2 flex flex-wrap items-center gap-1.5 p-2.5">
              <input
                type="text"
                value={newSpecName}
                onChange={(e) => setNewSpecName(e.target.value)}
                placeholder={addingSpecKind === 'aptitude' ? 'Ex.: Folclore…' : 'Ex.: Alquimia…'}
                aria-label="Nome da especialização"
                className="z-input min-w-0 flex-1 basis-36 px-2.5 py-1 text-[16px]"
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
