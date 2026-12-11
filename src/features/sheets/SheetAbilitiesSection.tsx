import React, { useEffect, useState } from 'react';
import { BookOpen, Dices, Plus, Trash2 } from 'lucide-react';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import { ELEMENTS } from '../../lib/op2-rules';
import type { AbilityEntry, CardData, CharacterSheet } from '../../types';
import { InlineMarkdown } from './InlineMarkdown';
import { parseAbilityRollHint, type DiceRollDraft } from './sheet-utils';

/** Habilidades do PJ (com custo em PD) e rituais vinculados por carta. */
interface SheetAbilitiesSectionProps {
  sheet: CharacterSheet;
  ritualCards: CardData[];
  canEditOperational: boolean;
  canEditStructural: boolean;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  handleSpendPd: (cost: number) => void;
}

export const SheetAbilitiesSection: React.FC<SheetAbilitiesSectionProps> = ({ sheet, ritualCards, canEditOperational, canEditStructural, onUpdateFullSheet, onOpenRoller, handleSpendPd }) => {
  const offerUndo = useUndoToast();
  const [addingAbility, setAddingAbility] = useState(false);
  const [newAbilityName, setNewAbilityName] = useState('');
  const [newAbilityCost, setNewAbilityCost] = useState('');
  const [newAbilityDesc, setNewAbilityDesc] = useState('');
  const handleAddAbility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditStructural || !newAbilityName.trim()) return;
    const cost = newAbilityCost.trim() ? Number.parseInt(newAbilityCost, 10) : undefined;
    const entry: AbilityEntry = {
      id: `hab-${Date.now().toString(36)}`,
      name: newAbilityName.trim(),
      source: 'outro',
      costPd: cost && Number.isFinite(cost) && cost > 0 ? cost : undefined,
      desc: newAbilityDesc.trim(),
    };
    onUpdateFullSheet((prev) => ({ ...prev, abilities: [...prev.abilities, entry] }));
    setNewAbilityName('');
    setNewAbilityCost('');
    setNewAbilityDesc('');
    setAddingAbility(false);
  };

  // Trocar de ficha fecha formulários e descarta rascunhos
  useEffect(() => {
    setAddingAbility(false);
     
  }, [sheet.id]);

  return (
    <section aria-labelledby="section-abilities">
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="section-abilities"
          className="font-display text-[22px] font-semibold leading-tight text-ink"
        >
          Habilidades e rituais
        </h2>
        {canEditStructural ? (
          <button
            type="button"
            onClick={() => setAddingAbility((v) => !v)}
            className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[13px] text-ink-secondary"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Nova
          </button>
        ) : null}
      </div>

      <div className="mt-2 divide-y divide-line-subtle">
        {sheet.abilities.map((ab) => {
          const rollHint = parseAbilityRollHint(sheet, ab);
          return (
            <article key={ab.id} className="py-3.5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[15px] font-medium text-ink">{ab.name}</h3>
                <div className="flex shrink-0 items-center gap-1.5">
                  {ab.costPd !== undefined && ab.costPd > 0 ? (
                    <button
                      type="button"
                      disabled={!canEditOperational || sheet.pd.current < ab.costPd}
                      onClick={() => handleSpendPd(ab.costPd!)}
                      title={
                        canEditOperational
                          ? `Gastar ${ab.costPd} PD agora`
                          : `Custo: ${ab.costPd} PD`
                      }
                      className="tabular-nums rounded-[2px] border border-valgris-line bg-valgris-wash px-2 py-0.5 text-[13px] font-medium text-valgris-bright disabled:cursor-default disabled:opacity-45"
                    >
                      −{ab.costPd} PD
                    </button>
                  ) : null}
                  {rollHint ? (
                    <button
                      type="button"
                      onClick={() => onOpenRoller(rollHint)}
                      title={`Rolar ${rollHint.dice.join(' + ')}`}
                      className="btn-secondary inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-[13px]"
                    >
                      <Dices className="h-3.5 w-3.5 text-crimson-text" aria-hidden="true" />
                      <span>Rolar</span>
                    </button>
                  ) : null}
                  {canEditStructural ? (
                    <button
                      type="button"
                      onClick={() => {
                        const index = sheet.abilities.findIndex((a) => a.id === ab.id);
                        onUpdateFullSheet((prev) => ({
                          ...prev,
                          abilities: prev.abilities.filter((a) => a.id !== ab.id),
                        }));
                        offerUndo(
                          <>
                            <strong className="font-medium">{ab.name}</strong> removida.
                          </>,
                          () =>
                            onUpdateFullSheet((prev) => ({
                              ...prev,
                              abilities: restoreAt(prev.abilities, index, ab),
                            }))
                        );
                      }}
                      aria-label={`Remover habilidade ${ab.name}`}
                      className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
              <p className="mt-1.5 max-w-[64ch] text-[14px] leading-[1.55] text-ink-secondary">
                <InlineMarkdown text={ab.desc} />
              </p>
            </article>
          );
        })}

        {/* Rituais vinculados (via Cartas) */}
        {ritualCards.map((card) => {
          const elem = ELEMENTS[card.elemento];
          const dtMatch = card.dt?.match(/\d+/);
          const costMatch = card.custo?.match(/(\d+)\s*PD/i);
          const pdCost = costMatch ? Number(costMatch[1]) : 0;
          return (
            <article
              key={card.id}
              className="border-l-2 py-3.5 pl-3"
              style={{ borderLeftColor: elem.color }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                    <h3 className="text-[15px] font-medium text-ink">{card.titulo}</h3>
                  </div>
                  <div className="mt-0.5 text-[13px] text-ink-muted">
                    {elem.label}
                    {card.circulo ? ` · ${card.circulo}` : ''}
                    {card.execucao ? ` · ${card.execucao}` : ''}
                    {card.alcance ? ` · ${card.alcance}` : ''}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {pdCost > 0 ? (
                    <button
                      type="button"
                      disabled={!canEditOperational || sheet.pd.current < pdCost}
                      onClick={() => handleSpendPd(pdCost)}
                      className="tabular-nums rounded-[2px] border border-valgris-line bg-valgris-wash px-2 py-0.5 text-[13px] font-medium text-valgris-bright disabled:opacity-45"
                    >
                      −{pdCost} PD
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      onOpenRoller({
                        label: `Ritual: ${card.titulo} (Mente + Bruxaria)`,
                        dice: [sheet.attributes.mente, sheet.skills.bruxaria],
                        dt: dtMatch ? Number(dtMatch[0]) : 7,
                        useDreadDie: Boolean(sheet.dreadDie),
                      })
                    }
                    className="btn-secondary inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-[13px]"
                  >
                    <Dices className="h-3.5 w-3.5 text-crimson-text" aria-hidden="true" />
                    <span>Conjurar</span>
                  </button>
                </div>
              </div>
              <p className="mt-1.5 max-w-[64ch] text-[14px] leading-[1.55] text-ink-secondary">
                <InlineMarkdown text={card.efeito} />
              </p>
            </article>
          );
        })}

        {sheet.abilities.length === 0 && ritualCards.length === 0 ? (
          <p className="py-3 text-[14px] text-ink-muted">Nenhuma habilidade registrada.</p>
        ) : null}
      </div>

      {canEditStructural && addingAbility ? (
        <form
          onSubmit={handleAddAbility}
          className="dossier-surface mt-3 space-y-2.5 p-3.5"
        >
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={newAbilityName}
              onChange={(e) => setNewAbilityName(e.target.value)}
              placeholder="Nome da habilidade…"
              aria-label="Nome da habilidade"
              className="dossier-input col-span-2 rounded-[2px] px-2.5 py-1.5 text-[14px]"
              required
            />
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={20}
              value={newAbilityCost}
              onChange={(e) => setNewAbilityCost(e.target.value)}
              placeholder="PD"
              aria-label="Custo em PD"
              className="dossier-input tabular-nums rounded-[2px] px-2.5 py-1.5 text-[14px]"
            />
          </div>
          <textarea
            rows={2}
            value={newAbilityDesc}
            onChange={(e) => setNewAbilityDesc(e.target.value)}
            placeholder="Descrição mecânica…"
            aria-label="Descrição da habilidade"
            className="dossier-input w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setAddingAbility(false)}
              className="btn-ghost rounded-[2px] px-2.5 py-1 text-[13px]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-secondary rounded-[2px] px-3 py-1 text-[13px] font-medium"
            >
              Adicionar habilidade
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
};
