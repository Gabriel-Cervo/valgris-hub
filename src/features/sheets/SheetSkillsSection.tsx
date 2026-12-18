import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Dices, Edit3, Plus, Search, X } from 'lucide-react';
import { ATTRIBUTES, DIE_SIDES, DIE_STEPS, SKILLS } from '../../lib/op2-rules';
import type { AttributeKey, CharacterSheet, DieStep, SkillId } from '../../types';
import { normalizeSearchText } from '../../lib/text';
import { buildSkillRollDraft, getSheetConditionReminders, type DiceRollDraft } from './sheet-utils';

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
  aptitude?: string;
  desc: string;
}

const orders = ['Perícia', 'Atributo', 'Dado'] as const;
const aptitudes = ['Artes', 'Erudição', 'Folclore', 'Guerra', 'Nobreza', 'Religião'];

export const SheetSkillsSection: React.FC<SheetSkillsSectionProps> = ({
  sheet,
  canEditStructural,
  open,
  onToggleOpen,
  onUpdateFullSheet,
  onOpenRoller,
  onQuickRoll,
}) => {
  const [order, setOrder] = useState<(typeof orders)[number]>('Perícia');
  const [descending, setDescending] = useState(false);
  const [searching, setSearching] = useState(false);
  const Arrow = descending ? ArrowDown : ArrowUp;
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
    setSearching(false);
    setSelected('');
    setNewSpecName('');
    dialog.current?.close();
  }, [sheet.id]);

  const sortedRows = useMemo<SkillRowItem[]>(() => {
    const items: SkillRowItem[] = [];
    for (const def of SKILLS) {
      if (def.id === 'aptidao') continue;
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
    const names = new Set(
      [...aptitudes, ...sheet.aptitudes.map((a) => a.name)].map(normalizeSearchText)
    );
    for (const key of names) {
      const idx = sheet.aptitudes.findIndex((a) => normalizeSearchText(a.name) === key);
      const spec = sheet.aptitudes[idx];
      const standard = aptitudes.find((name) => normalizeSearchText(name) === key);
      const name = standard ?? spec.name;
      items.push({
        key: `apt:${key}`,
        label: `Aptidão (${name})`,
        die: spec?.die ?? 'd4',
        attrDie: sheet.attributes.mente,
        attrLabel: ATTRIBUTES.mente.label,
        attribute: 'mente',
        skillId: 'aptidao',
        specKind: 'aptitude',
        specIndex: idx,
        aptitude: standard,
        desc: `Conhecimento específico em ${name}.`,
      });
    }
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
  matches.sort((a, b) => {
    const diff =
      order === 'Dado'
        ? DIE_SIDES[a.die] - DIE_SIDES[b.die]
        : order === 'Atributo'
          ? a.attrLabel.localeCompare(b.attrLabel, 'pt-BR')
          : a.label.localeCompare(b.label, 'pt-BR');
    return descending ? -diff : diff;
  });

  const handleAddSpec = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditStructural || !addingSpecKind || !newSpecName.trim()) return;
    const entry = { name: newSpecName.trim(), die: newSpecDie };
    onUpdateFullSheet((prev) =>
      addingSpecKind === 'aptitude'
        ? {
            ...prev,
            aptitudes: [
              ...prev.aptitudes.filter(
                (a) => normalizeSearchText(a.name) !== normalizeSearchText(entry.name)
              ),
              entry,
            ],
          }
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
          {open && (
            <button
              type="button"
              className="z-btn-ghost flex h-12 w-12 items-center justify-center"
              aria-label="Buscar perícia"
              aria-expanded={searching}
              onClick={() => {
                setSearching(!searching);
                setQuery('');
              }}
            >
              <Search size={20} aria-hidden="true" />
            </button>
          )}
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
          {searching && (
            <div className="flex items-center gap-3">
              <input
                type="search"
                autoFocus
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
          )}
          <div className="sheet-skills">
            <div role="group" aria-label="Ordenar perícias" className="skill-orders">
              {orders.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === order}
                  onClick={() => {
                    setDescending(name === order ? !descending : name === 'Dado');
                    setOrder(name);
                  }}
                >
                  {name}
                  {name === order && (
                    <>
                      <Arrow size={14} aria-hidden="true" />
                      <span className="sr-only">{descending ? 'decrescente' : 'crescente'}</span>
                    </>
                  )}
                </button>
              ))}
            </div>
            {!matches.length && <p className="mt-3">Nenhuma perícia encontrada.</p>}
            {matches.map((row) => (
              <div key={row.key} className="flex min-w-0 items-center gap-1">
                <button
                  type="button"
                  data-trained={DIE_SIDES[row.die] > 4}
                  onClick={() => {
                    setSelected(row.key);
                    dialog.current?.showModal();
                  }}
                  aria-haspopup="dialog"
                  title={`${row.desc} — ${row.attrLabel} (${row.attrDie}) + ${row.label} (${row.die})`}
                  className="zine-skill-btn"
                >
                  <span className="[overflow-wrap:anywhere]">{row.label}</span>
                  <span className="zine-skill-attr">{row.attrLabel}</span>
                  <span className="zine-skill-die" data-testid="skill-dice">
                    {row.die}
                  </span>
                </button>

                {!editingSkills ? (
                  <button
                    type="button"
                    onClick={() => handleRollRow(row)}
                    aria-label={`Rolar ${row.label} agora`}
                    title={`Rolagem rápida: ${row.attrDie} + ${row.die}`}
                    className="no-hit z-btn-ghost order-first flex min-h-[42px] w-8 shrink-0 items-center justify-center self-stretch p-0 text-z-ink3 hover:text-[var(--main)]"
                  >
                    <Dices className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}

                {canEditStructural && editingSkills ? (
                  row.specKind && !row.aptitude ? (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateFullSheet((prev) =>
                          row.specKind === 'aptitude'
                            ? {
                                ...prev,
                                aptitudes: prev.aptitudes.filter((_, i) => i !== row.specIndex),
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
                      onChange={(e) => {
                        const die = e.target.value as DieStep;
                        const name = row.aptitude;
                        onUpdateFullSheet((prev) => {
                          if (!name)
                            return { ...prev, skills: { ...prev.skills, [row.skillId]: die } };
                          const aptitudes = [...prev.aptitudes];
                          if (row.specIndex == null || row.specIndex === -1)
                            aptitudes.push({ name, die });
                          else aptitudes[row.specIndex] = { name, die };
                          return { ...prev, aptitudes };
                        });
                      }}
                      aria-label={`Editar dado de ${row.label}`}
                      className="z-input tabular-nums shrink-0 px-1 py-0.5 text-[16px]"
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
            ))}
          </div>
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
                <div className="border-2 border-z-rule bg-z-black p-3">
                  <p className="font-anton text-[13px] uppercase text-z-ink3">Dados físicos na mesa</p>
                  <p className="mt-1 font-anton text-[20px] uppercase text-z-paper tabular-nums">
                    {current.attrLabel} {current.attrDie} + perícia {current.die}
                    {sheet.dreadDie ? ` · Pavor ${sheet.dreadDie}` : ''}
                  </p>
                  {(() => {
                    const rem = getSheetConditionReminders(sheet);
                    if (rem.totalCount === 0) return null;
                    const first = rem.items[0];
                    return (
                      <p className="mt-1.5 font-typewriter text-[13px] text-z-app2">
                        Atenção: {first.name}
                        {first.effect ? ` — ${first.effect}` : ''}
                      </p>
                    );
                  })()}
                </div>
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
            <form
              onSubmit={handleAddSpec}
              className="z-panel mt-2 flex flex-wrap items-center gap-1.5 p-2.5"
            >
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
