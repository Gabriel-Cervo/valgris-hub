import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Dices, Droplet, Plus, Sparkles, Trash2 } from 'lucide-react';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import { ELEMENTS } from '../../lib/op2-rules';
import type { AbilityEntry, CardData, CharacterSheet } from '../../types';
import { InlineMarkdown } from './InlineMarkdown';
import {
  extractRitualCostPd,
  extractRitualDt,
  isRitualAbility,
  parseAbilityRollHint,
  type DiceRollDraft,
} from './sheet-utils';

/** Habilidades e rituais R3 em acordeão (só a 1ª começa aberta, "Expandir/Recolher todas", custo em #8FB0F5). */
interface SheetAbilitiesSectionProps {
  sheet: CharacterSheet;
  ritualCards: CardData[];
  canEditOperational: boolean;
  canEditStructural: boolean;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  handleSpendPd: (cost: number) => void;
  handleSpendPv?: (cost: number) => void;
}

export const SheetAbilitiesSection: React.FC<SheetAbilitiesSectionProps> = ({
  sheet,
  ritualCards,
  canEditOperational,
  canEditStructural,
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

  const allItemIds = useMemo(
    () => [
      ...sheet.abilities.map((a) => `ab:${a.id}`),
      ...ritualCards.map((c) => `rit:${c.id}`),
    ],
    [sheet.abilities, ritualCards]
  );

  // Só a primeira habilidade começa aberta (R3)
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() =>
    allItemIds[0] ? { [allItemIds[0]]: true } : {}
  );

  useEffect(() => {
    setAddingAbility(false);
    setPayWithLifeMap({});
    const firstId = sheet.abilities[0]
      ? `ab:${sheet.abilities[0].id}`
      : ritualCards[0]
        ? `rit:${ritualCards[0].id}`
        : null;
    setOpenMap(firstId ? { [firstId]: true } : {});
  }, [sheet.id, sheet.abilities, ritualCards]);

  const allOpen = allItemIds.length > 0 && allItemIds.every((id) => openMap[id]);

  const handleToggleAll = () => {
    if (allOpen) {
      setOpenMap({});
    } else {
      const next: Record<string, boolean> = {};
      for (const id of allItemIds) next[id] = true;
      setOpenMap(next);
    }
  };

  const handleToggleOne = (id: string) => {
    setOpenMap((prev) => ({ ...prev, [id]: !prev[id] }));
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
      id: `hab-${Date.now().toString(36)}`,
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
    setOpenMap((prev) => ({ ...prev, [`ab:${entry.id}`]: true }));
  };

  return (
    <section aria-labelledby="section-abilities" className="min-w-0 flex flex-col gap-2">
      <div className="mb-2 flex min-h-9 flex-wrap items-center justify-between gap-2">
        <h2 id="section-abilities" className="r3-ribbon">
          {ritualCards.length > 0 ? 'Habilidades e rituais' : 'Habilidades'}
        </h2>

        <div className="flex items-center gap-1.5">
          {allItemIds.length > 1 ? (
            <button type="button" onClick={handleToggleAll} className="r3-tg">
              {allOpen ? 'Recolher todas' : 'Expandir todas'}
            </button>
          ) : null}
          {canEditStructural ? (
            <button
              type="button"
              onClick={() => setAddingAbility((v) => !v)}
              className="r3-tg"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Nova
            </button>
          ) : null}
        </div>
      </div>

      <div>
        {sheet.abilities.map((ab) => {
          const itemKey = `ab:${ab.id}`;
          const isOpen = Boolean(openMap[itemKey]);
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
            <article key={ab.id} className="border-b border-line-subtle">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleOne(itemKey)}
                  aria-expanded={isOpen}
                  className="r3-ah flex-1"
                >
                  <span className="r3-bn r3-bn--plain">{ab.name}</span>
                  {!canEditOperational && ab.costPd && ab.costPd > 0 ? (
                    <span className="r3-cost ml-auto shrink-0">−{ab.costPd} PD</span>
                  ) : null}
                </button>

                {canEditOperational && ab.costPd !== undefined && ab.costPd > 0 ? (
                  <button
                    type="button"
                    disabled={sheet.pd.current < ab.costPd}
                    onClick={() => handleSpendPd(ab.costPd!)}
                    title={`Gastar ${ab.costPd} PD agora`}
                    className="r3-cost shrink-0 rounded-[4px] px-2 py-1 transition-colors duration-[120ms] [@media(hover:hover)]:hover:bg-[rgba(143,176,245,0.12)] disabled:cursor-default disabled:opacity-45"
                  >
                    −{ab.costPd} PD
                  </button>
                ) : null}

                <span
                  aria-hidden="true"
                  onClick={() => handleToggleOne(itemKey)}
                  className="flex h-7 w-6 shrink-0 cursor-pointer items-center justify-center text-ink-muted"
                >
                  <span
                    className="inline-block transition-transform duration-150"
                    style={{ transform: isOpen ? 'rotate(90deg)' : 'none' }}
                  >
                    ▸
                  </span>
                </span>
              </div>

              {isOpen ? (
                <div className="r3-accordion-body pb-4 pt-1">
                  <p className="m-0 max-w-[64ch] text-[15px] leading-[1.55] text-ink-secondary">
                    <InlineMarkdown text={ab.desc} />
                  </p>
                  {ritual || rollHint || canEditStructural ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {ritual ? (
                        <>
                          <button
                            type="button"
                            disabled={insufficientResource}
                            onClick={() =>
                              handleCastRitual(ab.name, ritualCost, ritualDt, payWithLife)
                            }
                            title={
                              canEditOperational && ritualCost > 0
                                ? payWithLife
                                  ? `Gasta ${ritualCost} PV (Pagar com a Vida) e rola Mente + Bruxaria (DT ${ritualDt})`
                                  : `Gasta ${ritualCost} PD e rola Mente + Bruxaria (DT ${ritualDt})`
                                : `Rolar Mente + Bruxaria (DT ${ritualDt})`
                            }
                            className={`r3-tg tabular-nums ${
                              payWithLife && ritualCost > 0
                                ? '!border-crimson-line !bg-crimson-wash !text-crimson-text'
                                : ''
                            }`}
                          >
                            <Sparkles
                              className={`h-3.5 w-3.5 ${
                                payWithLife ? 'text-crimson-text' : 'text-valgris-bright'
                              }`}
                              aria-hidden="true"
                            />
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
                              title="Usar PV em vez de PD para conjurar este ritual"
                              className={`r3-tg ${
                                payWithLife
                                  ? '!border-crimson-line !bg-crimson-wash !text-crimson-text'
                                  : ''
                              }`}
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
                          title={`Rolar ${rollHint.dice.join(' + ')}`}
                          className="r3-tg"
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
                          className="btn-ghost ctl-sm gap-1 text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remover</span>
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}

        {/* Rituais vinculados (via Cartas) no mesmo acordeão R3 */}
        {ritualCards.map((card) => {
          const itemKey = `rit:${card.id}`;
          const isOpen = Boolean(openMap[itemKey]);
          const elem = ELEMENTS[card.elemento];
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
            <article key={card.id} className="border-b border-line-subtle">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleOne(itemKey)}
                  aria-expanded={isOpen}
                  className="r3-ah flex-1"
                >
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: elem.color }}
                    />
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                    <span className="r3-bn r3-bn--plain truncate">{card.titulo}</span>
                  </span>
                  {!canEditOperational && pdCost > 0 ? (
                    <span className="r3-cost ml-auto shrink-0">−{pdCost} PD</span>
                  ) : null}
                </button>

                {canEditOperational && pdCost > 0 ? (
                  <button
                    type="button"
                    disabled={sheet.pd.current < pdCost}
                    onClick={() => handleSpendPd(pdCost)}
                    title={`Gastar ${pdCost} PD agora`}
                    className="r3-cost shrink-0 rounded-[4px] px-2 py-1 transition-colors duration-[120ms] [@media(hover:hover)]:hover:bg-[rgba(143,176,245,0.12)] disabled:cursor-default disabled:opacity-45"
                  >
                    −{pdCost} PD
                  </button>
                ) : null}

                <span
                  aria-hidden="true"
                  onClick={() => handleToggleOne(itemKey)}
                  className="flex h-7 w-6 shrink-0 cursor-pointer items-center justify-center text-ink-muted"
                >
                  <span
                    className="inline-block transition-transform duration-150"
                    style={{ transform: isOpen ? 'rotate(90deg)' : 'none' }}
                  >
                    ▸
                  </span>
                </span>
              </div>

              {isOpen ? (
                <div className="r3-accordion-body pb-4 pt-1">
                  <div className="font-ui mb-2 text-[13px] font-medium text-ink-muted">
                    {elem.label}
                    {card.circulo ? ` · ${card.circulo}` : ''}
                    {card.execucao ? ` · ${card.execucao}` : ''}
                    {card.alcance ? ` · ${card.alcance}` : ''}
                  </div>
                  <p className="m-0 max-w-[64ch] text-[15px] leading-[1.55] text-ink-secondary">
                    <InlineMarkdown text={card.efeito} />
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={insufficientResource}
                      onClick={() =>
                        handleCastRitual(card.titulo, pdCost, ritualDt, payWithLife)
                      }
                      title={
                        canEditOperational && pdCost > 0
                          ? payWithLife
                            ? `Gasta ${pdCost} PV (Pagar com a Vida) e rola Mente + Bruxaria (DT ${ritualDt})`
                            : `Gasta ${pdCost} PD e rola Mente + Bruxaria (DT ${ritualDt})`
                          : `Rolar Mente + Bruxaria (DT ${ritualDt})`
                      }
                      className={`r3-tg tabular-nums ${
                        payWithLife && pdCost > 0
                          ? '!border-crimson-line !bg-crimson-wash !text-crimson-text'
                          : ''
                      }`}
                    >
                      <Sparkles
                        className={`h-3.5 w-3.5 ${
                          payWithLife ? 'text-crimson-text' : 'text-valgris-bright'
                        }`}
                        aria-hidden="true"
                      />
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
                        title="Usar PV em vez de PD para conjurar este ritual"
                        className={`r3-tg ${
                          payWithLife
                            ? '!border-crimson-line !bg-crimson-wash !text-crimson-text'
                            : ''
                        }`}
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
          <p className="py-3 text-[14px] text-ink-muted">Nenhuma habilidade registrada.</p>
        ) : null}
      </div>

      {canEditStructural && addingAbility ? (
        <form onSubmit={handleAddAbility} className="dossier-surface mt-2 space-y-2.5 p-3.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <input
              type="text"
              value={newAbilityName}
              onChange={(e) => setNewAbilityName(e.target.value)}
              placeholder="Nome da habilidade ou ritual…"
              aria-label="Nome da habilidade"
              className="dossier-input px-2.5 py-1.5 text-[14px] sm:col-span-2"
              required
            />
            <select
              aria-label="Tipo de entrada"
              value={newAbilitySource}
              onChange={(e) => setNewAbilitySource(e.target.value as 'outro' | 'ritual')}
              className="dossier-input font-ui px-2.5 py-1.5 text-[13px]"
            >
              <option value="outro">Habilidade</option>
              <option value="ritual">Ritual</option>
            </select>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={20}
              value={newAbilityCost}
              onChange={(e) => setNewAbilityCost(e.target.value)}
              placeholder="PD"
              aria-label="Custo em PD"
              className="dossier-input tabular-nums px-2.5 py-1.5 text-[14px]"
            />
          </div>
          <textarea
            rows={2}
            value={newAbilityDesc}
            onChange={(e) => setNewAbilityDesc(e.target.value)}
            placeholder="Descrição mecânica…"
            aria-label="Descrição da habilidade"
            className="dossier-input w-full px-2.5 py-1.5 text-[14px]"
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setAddingAbility(false)}
              className="btn-ghost ctl-sm"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-secondary ctl-sm">
              Adicionar habilidade
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
};
