import { useDesktopSheet } from './useDesktopSheet';
import React, { useEffect, useState } from 'react';
import { newId } from '../../lib/id';
import { BookOpen, Dices, Droplet, Plus, Sparkles, Trash2 } from 'lucide-react';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import type { AbilityEntry, CardData, CharacterSheet, PlayerSheetPatch } from '../../types';
import {
  ABILITY_TRACK_MAX,
  abilityDisplayName,
  abilityTrackKey,
  getAbilityTrackFilled,
  toggleAbilityTrackSlot,
} from '../../lib/ability-track';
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
  /** Grava o preenchimento das barras de dons (jogador ou Mestre). */
  onUpdateOperational?: (patch: PlayerSheetPatch) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  handleSpendPd: (cost: number) => void;
  handleSpendPv?: (cost: number) => void;
}

function AbilityCost({ cost, life, available }: { cost: number; life: boolean; available: boolean }) {
  if (!cost) return null;
  return (
    <span
      className={`shrink-0 font-anton text-[15px] tabular-nums ${
        available ? 'text-z-paper' : 'text-z-app2'
      }`}
    >
      {cost} {life ? 'PV' : 'PD'}
      {!available && <span className="block text-[13px]">Insuficiente</span>}
    </span>
  );
}

interface AbilityTrackProps {
  name: string;
  max: number;
  filled: number;
  editable: boolean;
  onChange: (next: number) => void;
}

/**
 * Barra de espaços de um dom (ex.: Ímpeto, 5): sempre à vista, mesmo com o dom fechado.
 * Clicar num quadrado preenche até ele; +1 preenche, Usar gasta 1, Apagar esvazia (fim da cena).
 */
const AbilityTrack: React.FC<AbilityTrackProps> = ({ name, max, filled, editable, onChange }) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-l-[6px] border-[var(--main)] px-3 pb-2">
    <div role="group" aria-label={`${name}: ${filled} de ${max} espaços`} className="flex flex-wrap gap-1">
      {Array.from({ length: max }, (_, i) => {
        const on = i < filled;
        return (
          <button
            key={i}
            type="button"
            disabled={!editable}
            aria-pressed={on}
            aria-label={`${name}: espaço ${i + 1}`}
            onClick={() => onChange(toggleAbilityTrackSlot(filled, i, max))}
            className="zine-tal no-hit h-6 w-6 border-2 disabled:cursor-default"
            style={
              on
                ? { backgroundColor: 'var(--main)', borderColor: 'var(--main)' }
                : { backgroundColor: 'transparent', borderColor: 'var(--z-empty)' }
            }
          />
        );
      })}
    </div>
    <span aria-hidden="true" className="font-anton tabular-nums text-[18px] leading-none text-z-paper">
      {filled}
      <span className="text-[14px] text-z-ink3">/{max}</span>
    </span>
    {editable ? (
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={filled >= max}
          onClick={() => onChange(filled + 1)}
          aria-label={`Preencher 1 espaço de ${name}`}
          className="z-btn ctl-sm tabular-nums"
        >
          +1
        </button>
        <button
          type="button"
          disabled={filled <= 0}
          onClick={() => onChange(filled - 1)}
          aria-label={`Usar 1 espaço de ${name}`}
          className="z-btn ctl-sm"
        >
          Usar
        </button>
        <button
          type="button"
          disabled={filled <= 0}
          onClick={() => onChange(0)}
          aria-label={`Apagar a barra de ${name}`}
          className="z-btn-ghost ctl-sm"
        >
          Apagar
        </button>
      </div>
    ) : null}
  </div>
);

/** Dons e rituais Zine do Fim: título gótico recolhível + acordeão de 1 aberto por vez com borda esquerda 6px --main. */
export const SheetAbilitiesSection: React.FC<SheetAbilitiesSectionProps> = ({
  sheet,
  ritualCards,
  canEditOperational,
  canEditStructural,
  open,
  onToggleOpen,
  onUpdateFullSheet,
  onUpdateOperational,
  onOpenRoller,
  handleSpendPd,
  handleSpendPv,
}) => {
  const offerUndo = useUndoToast();
  const desktop = useDesktopSheet();
  const [addingAbility, setAddingAbility] = useState(false);
  const [newAbilityName, setNewAbilityName] = useState('');
  const [newAbilitySource, setNewAbilitySource] = useState<'outro' | 'ritual'>('outro');
  const [newAbilityCost, setNewAbilityCost] = useState('');
  const [newAbilityDesc, setNewAbilityDesc] = useState('');
  const [newAbilityTrack, setNewAbilityTrack] = useState('');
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

  const handleSetTrack = (ab: AbilityEntry, next: number) => {
    if (!canEditOperational || !onUpdateOperational || !ab.trackMax) return;
    const value = Math.max(0, Math.min(ab.trackMax, next));
    onUpdateOperational({
      cardChargesUsed: { ...sheet.cardChargesUsed, [abilityTrackKey(ab.id)]: value },
    });
  };

  const handleSetTrackMax = (abilityId: string, raw: string) => {
    if (!canEditStructural) return;
    const parsed = Number.parseInt(raw, 10);
    const trackMax =
      Number.isFinite(parsed) && parsed > 0 ? Math.min(ABILITY_TRACK_MAX, parsed) : undefined;
    onUpdateFullSheet((prev) => ({
      ...prev,
      abilities: prev.abilities.map((a) => (a.id === abilityId ? { ...a, trackMax } : a)),
    }));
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
    const track = newAbilityTrack.trim() ? Number.parseInt(newAbilityTrack, 10) : undefined;
    const entry: AbilityEntry = {
      id: newId('hab'),
      name: newAbilityName.trim(),
      source: newAbilitySource,
      costPd: cost && Number.isFinite(cost) && cost > 0 ? cost : undefined,
      trackMax:
        track && Number.isFinite(track) && track > 0 ? Math.min(ABILITY_TRACK_MAX, track) : undefined,
      desc: newAbilityDesc.trim(),
    };
    onUpdateFullSheet((prev) => ({ ...prev, abilities: [...prev.abilities, entry] }));
    setNewAbilityName('');
    setNewAbilitySource('outro');
    setNewAbilityCost('');
    setNewAbilityDesc('');
    setNewAbilityTrack('');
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
            const displayCost = ritual ? ritualCost : ab.costPd ?? 0;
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
                      {ab.trackMax ? abilityDisplayName(ab.name) : ab.name}
                    </span>
                    {desktop ? (
                      <AbilityCost
                        cost={displayCost}
                        life={ritual && payWithLife}
                        available={ritual && payWithLife ? sheet.pv.current > 0 : sheet.pd.current >= displayCost}
                      />
                    ) : ab.costPd && ab.costPd > 0 ? (
                      <span
                        className="font-typewriter tabular-nums shrink-0 text-[13px] lg:text-[14px]"
                        style={{ color: 'var(--main)' }}
                      >
                        −{ab.costPd} PD
                      </span>
                    ) : null}
                  </div>
                </button>

                {ab.trackMax ? (
                  <AbilityTrack
                    name={abilityDisplayName(ab.name)}
                    max={ab.trackMax}
                    filled={getAbilityTrackFilled(sheet, ab)}
                    editable={canEditOperational && Boolean(onUpdateOperational)}
                    onChange={(next) => handleSetTrack(ab, next)}
                  />
                ) : null}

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
                        <label className="inline-flex items-center gap-1.5 font-typewriter text-[13px] text-z-ink3">
                          barra
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={ABILITY_TRACK_MAX}
                            value={ab.trackMax ?? ''}
                            onChange={(e) => handleSetTrackMax(ab.id, e.target.value)}
                            placeholder="—"
                            aria-label={`Espaços da barra de ${ab.name}`}
                            className="z-input tabular-nums w-14 px-1.5 py-0.5 text-[16px]"
                          />
                          espaços
                        </label>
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
                    {desktop ? (
                      <AbilityCost
                        cost={pdCost}
                        life={payWithLife}
                        available={payWithLife ? sheet.pv.current > 0 : sheet.pd.current >= pdCost}
                      />
                    ) : pdCost > 0 ? (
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
              <div className="grid gap-2 sm:grid-cols-4">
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
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={ABILITY_TRACK_MAX}
                  value={newAbilityTrack}
                  onChange={(e) => setNewAbilityTrack(e.target.value)}
                  placeholder="Espaços"
                  title="Barra de espaços (ex.: Ímpeto, 5). Vazio = sem barra."
                  aria-label="Espaços da barra (vazio = sem barra)"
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
