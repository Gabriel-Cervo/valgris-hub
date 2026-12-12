import React, { useEffect, useState } from 'react';
import { newId } from '../../lib/id';
import { BookOpen, Dices, Droplet, Plus, Sparkles, Trash2 } from 'lucide-react';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import type { AbilityEntry, CardData, CharacterSheet } from '../../types';
import { InlineMarkdown } from './InlineMarkdown';
import {
  extractRitualCostPd,
  extractRitualDt,
  isRitualAbility,
  parseAbilityRollHint,
  type DiceRollDraft,
} from './sheet-utils';

interface SheetAbilitiesSectionProps {
  sheet: CharacterSheet;
  ritualCards: CardData[];
  canEditOperational: boolean;
  canEditStructural: boolean;
  open: boolean;
  onToggleOpen: () => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  handleSpendPd: (cost: number) => void;
  handleSpendPv?: (cost: number) => void;
}

/** Dons e rituais Zine do Fim: título gótico recolhível + acordeão de 1 aberto por vez com borda esquerda 6px --main. */
export const SheetAbilitiesSection: React.FC<SheetAbilitiesSectionProps> = ({
  sheet,
  ritualCards,
  canEditOperational,
  canEditStructural,
  open,
  onToggleOpen,
  onUpdateFullSheet,
  onOpenRoller,
  handleSpendPd,
  handleSpendPv,
}) => {
  const offerUndo = useUndoToast();
  const [addingAbility, setAddingAbility] = useState(false);
  const [newAbilityName, setNewAbilityName] = useState('');
  const [newAbilitySource, setNewAbilitySource] = useState<'outro' | 'ritual'>('outro');
  const [newAbilityCost, setNewAbilityCost] = useState('');
  const [newAbilityDesc, setNewAbilityDesc] = useState('');
  const [payWithLifeMap, setPayWithLifeMap] = useState<Record<string, boolean>>({});

  const firstKey = sheet.abilities[0]
    ? `ab:${sheet.abilities[0].id}`
    : ritualCards[0]
      ? `rit:${ritualCards[0].id}`
      : null;

  // Acordeão Zine: uma aberta por vez (decisão do mestre §8.3)
  const [openKey, setOpenKey] = useState<string | null>(firstKey);

  useEffect(() => {
    setAddingAbility(false);
    setPayWithLifeMap({});
    setOpenKey(firstKey);
  }, [sheet.id, firstKey]);

  const handleToggleOne = (id: string) => {
    setOpenKey((prev) => (prev === id ? null : id));
  };

  const handleTogglePayWithLife = (key: string) => {
    setPayWithLifeMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCastRitual = (title: string, cost: number, dt: number, payWithLife: boolean) => {
    let sourceNote: string | undefined;
    if (canEditOperational && cost > 0) {
      if (payWithLife && handleSpendPv) {
        handleSpendPv(cost);
        sourceNote = `Pagar com a Vida (−${cost} PV · role 1d10 em O Preço do Outro Lado)`;
      } else {
        handleSpendPd(cost);
        sourceNote = `Custo pago: −${cost} PD`;
      }
    }
    onOpenRoller({
      label: `Ritual: ${title} (Mente + Bruxaria)`,
      dice: [sheet.attributes.mente, sheet.skills.bruxaria],
      dt,
      useDreadDie: Boolean(sheet.dreadDie),
      sourceNote,
    });
  };

  const handleAddAbility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditStructural || !newAbilityName.trim()) return;
    const cost = newAbilityCost.trim() ? Number.parseInt(newAbilityCost, 10) : undefined;
    const entry: AbilityEntry = {
      id: newId('hab'),
      name: newAbilityName.trim(),
      source: newAbilitySource,
      costPd: cost && Number.isFinite(cost) && cost > 0 ? cost : undefined,
      desc: newAbilityDesc.trim(),
    };
    onUpdateFullSheet((prev) => ({ ...prev, abilities: [...prev.abilities, entry] }));
    setNewAbilityName('');
    setNewAbilitySource('outro');
    setNewAbilityCost('');
    setNewAbilityDesc('');
    setAddingAbility(false);
    setOpenKey(`ab:${entry.id}`);
  };

  return (
    <section aria-labelledby="section-abilities" className="min-w-0 flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          className="zine-th"
        >
          <h2 id="section-abilities" className="z-title text-[38px] lg:text-[40px]">
            dons
          </h2>
          <span
            aria-hidden="true"
            className="zine-th-arrow"
            style={{ transform: open ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          >
            ▾
          </span>
        </button>

        {canEditStructural && open ? (
          <button
            type="button"
            onClick={() => setAddingAbility((v) => !v)}
            className="z-btn ctl-sm"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Novo dom
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="zine-drop flex flex-col gap-2">
          {sheet.abilities.map((ab) => {
            const itemKey = `ab:${ab.id}`;
            const isOpen = openKey === itemKey;
            const rollHint = parseAbilityRollHint(sheet, ab);
            const ritual = isRitualAbility(ab);
            const ritualCost = ritual ? extractRitualCostPd(ab) : 0;
            const ritualDt = ritual ? extractRitualDt(ab.desc, 7) : 7;
            const payWithLife = Boolean(payWithLifeMap[itemKey]);
            const insufficientResource =
              canEditOperational &&
              ritualCost > 0 &&
              (payWithLife ? sheet.pv.current <= 0 : sheet.pd.current < ritualCost);

            return (
              <article key={ab.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => handleToggleOne(itemKey)}
                  aria-expanded={isOpen}
                  className="zine-ability-btn min-h-[44px]"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-anton text-[19px] leading-tight text-z-paper lg:text-[20px]">
                      {ab.name}
                    </span>
                    {ab.costPd && ab.costPd > 0 ? (
                      <span
                        className="font-typewriter tabular-nums shrink-0 text-[13px] lg:text-[14px]"
                        style={{ color: 'var(--main)' }}
                      >
                        −{ab.costPd} PD
                      </span>
                    ) : null}
                  </div>
                </button>

                {isOpen ? (
                  <div className="zine-drop border-l-[6px] border-[var(--main)] pb-2 pl-3 pr-2 pt-1">
                    <p className="m-0 font-typewriter text-[15px] leading-[1.45] text-z-ink2">
                      <InlineMarkdown text={ab.desc} />
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {canEditOperational && ab.costPd !== undefined && ab.costPd > 0 && !ritual ? (
                        <button
                          type="button"
                          disabled={sheet.pd.current < ab.costPd}
                          onClick={() => handleSpendPd(ab.costPd!)}
                          title={`Gastar ${ab.costPd} PD agora`}
                          className="z-btn ctl-sm tabular-nums"
                        >
                          Gastar −{ab.costPd} PD
                        </button>
                      ) : null}

                      {ritual ? (
                        <>
                          <button
                            type="button"
                            disabled={insufficientResource}
                            onClick={() =>
                              handleCastRitual(ab.name, ritualCost, ritualDt, payWithLife)
                            }
                            className="z-btn ctl-sm tabular-nums"
                          >
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              Conjurar
                              {canEditOperational && ritualCost > 0
                                ? ` (−${ritualCost} ${payWithLife ? 'PV' : 'PD'})`
                                : ''}
                            </span>
                          </button>
                          {canEditOperational && ritualCost > 0 && handleSpendPv ? (
                            <button
                              type="button"
                              role="switch"
                              aria-checked={payWithLife}
                              onClick={() => handleTogglePayWithLife(itemKey)}
                              className={`z-btn ctl-sm ${payWithLife ? 'is-active' : ''}`}
                            >
                              <Droplet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>Pagar com a Vida</span>
                            </button>
                          ) : null}
                        </>
                      ) : null}

                      {rollHint && (!ritual || !rollHint.label.toLowerCase().includes('bruxaria')) ? (
                        <button
                          type="button"
                          onClick={() => onOpenRoller(rollHint)}
                          className="z-btn ctl-sm"
                        >
                          <Dices className="h-3.5 w-3.5" aria-hidden="true" />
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
                                <strong>{ab.name}</strong> removida.
                              </>,
                              () =>
                                onUpdateFullSheet((prev) => ({
                                  ...prev,
                                  abilities: restoreAt(prev.abilities, index, ab),
                                }))
                            );
                          }}
                          aria-label={`Remover habilidade ${ab.name}`}
                          className="z-btn-ghost ctl-sm gap-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remover</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}

          {/* Rituais vinculados (via Cartas) no mesmo acordeão */}
          {ritualCards.map((card) => {
            const itemKey = `rit:${card.id}`;
            const isOpen = openKey === itemKey;
            const dtMatch = card.dt?.match(/\d+/);
            const ritualDt = dtMatch ? Number(dtMatch[0]) : 7;
            const costMatch = card.custo?.match(/(\d+)\s*PD/i);
            const pdCost = costMatch ? Number(costMatch[1]) : 0;
            const payWithLife = Boolean(payWithLifeMap[itemKey]);
            const insufficientResource =
              canEditOperational &&
              pdCost > 0 &&
              (payWithLife ? sheet.pv.current <= 0 : sheet.pd.current < pdCost);

            return (
              <article key={card.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => handleToggleOne(itemKey)}
                  aria-expanded={isOpen}
                  className="zine-ability-btn min-h-[44px]"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="inline-flex min-w-0 items-center gap-2 font-anton text-[19px] leading-tight text-z-paper lg:text-[20px]">
                      <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--main)' }} aria-hidden="true" />
                      <span className="truncate">{card.titulo}</span>
                    </span>
                    {pdCost > 0 ? (
                      <span
                        className="font-typewriter tabular-nums shrink-0 text-[13px] lg:text-[14px]"
                        style={{ color: 'var(--main)' }}
                      >
                        −{pdCost} PD
                      </span>
                    ) : null}
                  </div>
                </button>

                {isOpen ? (
                  <div className="zine-drop border-l-[6px] border-[var(--main)] pb-2 pl-3 pr-2 pt-1">
                    {card.efeito ? (
                      <p className="m-0 font-typewriter text-[15px] leading-[1.45] text-z-ink2">
                        <InlineMarkdown text={card.efeito} />
                      </p>
                    ) : null}
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={insufficientResource}
                        onClick={() => handleCastRitual(card.titulo, pdCost, ritualDt, payWithLife)}
                        className="z-btn ctl-sm tabular-nums"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          Conjurar
                          {canEditOperational && pdCost > 0
                            ? ` (−${pdCost} ${payWithLife ? 'PV' : 'PD'})`
                            : ''}
                        </span>
                      </button>
                      {canEditOperational && pdCost > 0 && handleSpendPv ? (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={payWithLife}
                          onClick={() => handleTogglePayWithLife(itemKey)}
                          className={`z-btn ctl-sm ${payWithLife ? 'is-active' : ''}`}
                        >
                          <Droplet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Pagar com a Vida</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}

          {sheet.abilities.length === 0 && ritualCards.length === 0 ? (
            <p className="font-typewriter text-[14px] text-z-ink3">nenhum dom registrado.</p>
          ) : null}

          {canEditStructural && addingAbility ? (
            <form onSubmit={handleAddAbility} className="z-panel mt-2 space-y-2.5 p-3">
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={newAbilityName}
                  onChange={(e) => setNewAbilityName(e.target.value)}
                  placeholder="Nome do dom…"
                  aria-label="Nome da habilidade"
                  className="z-input px-2.5 py-1.5 text-[16px] sm:col-span-2"
                  required
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={20}
                  value={newAbilityCost}
                  onChange={(e) => setNewAbilityCost(e.target.value)}
                  placeholder="Custo PD"
                  aria-label="Custo em PD"
                  className="z-input tabular-nums px-2.5 py-1.5 text-[16px]"
                />
              </div>
              <select
                value={newAbilitySource}
                onChange={(e) => setNewAbilitySource(e.target.value as 'outro' | 'ritual')}
                aria-label="Origem da habilidade"
                className="z-input w-full px-2.5 py-1.5 text-[16px]"
              >
                <option value="outro">Habilidade / Dom</option>
                <option value="ritual">Ritual</option>
              </select>
              <textarea
                value={newAbilityDesc}
                onChange={(e) => setNewAbilityDesc(e.target.value)}
                rows={3}
                placeholder="Efeito e gatilho…"
                aria-label="Descrição da habilidade"
                className="z-input w-full px-2.5 py-1.5 text-[16px]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddingAbility(false)}
                  className="z-btn-ghost ctl-sm"
                >
                  Cancelar
                </button>
                <button type="submit" className="z-btn ctl-sm">
                  Adicionar
                </button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}
    </section>
  );
};
