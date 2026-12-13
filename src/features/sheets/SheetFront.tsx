import React, { useEffect, useRef, useState } from 'react';
import { readJson, writeJson } from '../../lib/storage';
import { createPortal } from 'react-dom';
import { executeOp2Roll } from '../../lib/op2-rules';
import type {
  CardData,
  CharacterSheet,
  DieStep,
  PlayerSheetPatch,
  RollResult,
} from '../../types';
import { SheetAttributesBracket } from './SheetAttributesBracket';
import { SheetEquipmentSection } from './SheetEquipmentSection';
import { SheetAbilitiesSection } from './SheetAbilitiesSection';
import { SheetAttacksSection } from './SheetAttacksSection';
import { SheetMarksSection } from './SheetMarksSection';
import { SheetHeader } from './SheetHeader';
import { SheetSkillsSection } from './SheetSkillsSection';
import { VitalMeter } from './VitalMeter';
import {
  getCardChargesUsed,
  getCardMaxCharges,
  profileAccent,
  toggleCardChargePip,
  type DiceRollDraft,
} from './sheet-utils';

const COLLAPSED_STORAGE_KEY = 'valgris-hub:zine:collapsed:v1';

/** Rastreia quais fichas já fizeram a entrada `slam` nesta sessão (não repete ao trocar abas). */
const slammedSheetIds = new Set<string>();

/** `true` = seção aberta (o nome antigo ficou pela chave já gravada nos aparelhos). */
interface CollapsedState {
  skills: boolean;
  abilities: boolean;
  attacks: boolean;
  equipment: boolean;
}

function loadCollapsedState(): CollapsedState {
  const parsed = readJson<Partial<CollapsedState>>(COLLAPSED_STORAGE_KEY, {});
  return {
    skills: parsed?.skills !== false,
    abilities: parsed?.abilities !== false,
    attacks: parsed?.attacks !== false,
    equipment: parsed?.equipment !== false,
  };
}

function saveCollapsedState(next: CollapsedState): void {
  writeJson(COLLAPSED_STORAGE_KEY, next);
}

interface StampDisplay {
  total: string;
  label: string;
}

function formatRollForStamp(roll: RollResult): StampDisplay {
  const normalDice = roll.dice.filter((d) => d.kind !== 'dread');
  const values = normalDice.map((d) => d.value).join('+');
  const suffix = roll.isCritSuccess
    ? ' · crítico'
    : roll.isCritFailure
      ? ' · falha crítica'
      : roll.success === true
        ? ' · passou'
        : roll.success === false
          ? ' · falhou'
          : '';
  return {
    total: String(roll.total),
    label: `${roll.label} (${values})${suffix}`,
  };
}

interface SheetFrontProps {
  sheet: CharacterSheet;
  allCards: CardData[];
  personalCards: CardData[];
  ritualCards: CardData[];
  partyCards: CardData[];
  canEditOperational: boolean;
  canEditStructural: boolean;
  latestRoll?: RollResult | null;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  onRollCommitted?: (entry: RollResult) => void;
  onOpenHistory?: () => void;
  onOpenOp2Modal: (mode: 'lesion' | 'trauma' | 'condition') => void;
  onCycleDread: () => void;
}

export const SheetFront: React.FC<SheetFrontProps> = ({
  sheet,
  allCards,
  personalCards,
  ritualCards,
  partyCards,
  canEditOperational,
  canEditStructural,
  latestRoll,
  onUpdateOperational,
  onUpdateFullSheet,
  onOpenRoller,
  onRollCommitted,
  onOpenHistory,
  onOpenOp2Modal,
  onCycleDread,
}) => {
  const [collapsed, setCollapsed] = useState<CollapsedState>(() => loadCollapsedState());
  const [stamp, setStamp] = useState<StampDisplay | null>(() =>
    latestRoll ? formatRollForStamp(latestRoll) : null
  );
  const [rollTick, setRollTick] = useState(0);
  const lastStampedRollIdRef = useRef<string | null>(latestRoll?.id ?? null);
  // No celular o carimbo some com um toque; reaparece na próxima rolagem
  const [mobileStampHidden, setMobileStampHidden] = useState(false);
  const [lastRolledKey, setLastRolledKey] = useState('');
  const [shouldSlam, setShouldSlam] = useState(() => !slammedSheetIds.has(sheet.id));

  useEffect(() => {
    if (!slammedSheetIds.has(sheet.id)) {
      slammedSheetIds.add(sheet.id);
      setShouldSlam(true);
    } else {
      setShouldSlam(false);
    }
    setLastRolledKey('');
  }, [sheet.id]);

  // Atualiza carimbo quando chega uma rolagem nova (ex.: via DiceRollerModal)
  // Só reage a uma rolagem de id novo: editar a ficha (ex.: marcar carga) recria os objetos
  // do histórico, mas a rolagem é a mesma e não deve repetir a animação.
  useEffect(() => {
    if (!latestRoll || latestRoll.id === lastStampedRollIdRef.current) return;
    lastStampedRollIdRef.current = latestRoll.id;
    setStamp(formatRollForStamp(latestRoll));
    setRollTick((n) => n + 1);
    setMobileStampHidden(false);
  }, [latestRoll]);

  const toggleSection = (key: keyof CollapsedState) => {
    setCollapsed((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      saveCollapsedState(next);
      return next;
    });
  };

  const handleQuickRoll = (label: string, dice: DieStep[], rolledKey: string) => {
    const result = executeOp2Roll({
      actorName: sheet.name,
      sheetId: sheet.id,
      label,
      dice,
      dreadDie: sheet.dreadDie,
      dt: dice.length >= 2 ? 7 : undefined,
    });
    lastStampedRollIdRef.current = result.id;
    setStamp(formatRollForStamp(result));
    setLastRolledKey(rolledKey);
    setRollTick((n) => n + 1);
    onRollCommitted?.(result);
    if (result.dreadCleared && canEditOperational) {
      onUpdateOperational({ dreadDie: null });
    }
  };

  const handleToggleCardCharge = (card: CardData, pipIndex: number) => {
    if (!canEditOperational) return;
    const max = getCardMaxCharges(card);
    if (max === 0) return;
    const currentUsed = getCardChargesUsed(sheet, card);
    const nextUsed = toggleCardChargePip(currentUsed, pipIndex, max);
    onUpdateOperational({
      cardChargesUsed: {
        ...sheet.cardChargesUsed,
        [card.id]: nextUsed,
      },
    });
  };

  const handleSpendPd = (cost: number) => {
    if (!canEditOperational || cost <= 0) return;
    const nextCurrent = Math.max(0, sheet.pd.current - cost);
    onUpdateOperational({ pd: { ...sheet.pd, current: nextCurrent } });
  };

  const handleSpendPv = (cost: number) => {
    if (!canEditOperational || cost <= 0) return;
    const nextCurrent = Math.max(0, sheet.pv.current - cost);
    onUpdateOperational({ pv: { ...sheet.pv, current: nextCurrent } });
  };

  const accent = profileAccent(sheet.profile);
  const stampAnimClass =
    stamp && rollTick > 0 ? (rollTick % 2 === 1 ? 'zine-stamp-a' : 'zine-stamp-b') : '';
  const slamClass = shouldSlam ? 'zine-col-slam' : '';

  return (
    <div
      style={{ '--main': accent } as React.CSSProperties}
      className="zine-sheet pb-24 lg:pb-8"
    >
      {/* Carimbo de rolagem (celular): vai para o <body> para ficar fixo na parte visível da tela
          (dentro das colunas animadas, `fixed` seguia a coluna e aparecia no fim da página). Um toque dispensa. */}
      {!mobileStampHidden && stamp && typeof document !== 'undefined'
        ? createPortal(
            <div className="fixed bottom-[76px] right-3.5 z-30 lg:hidden" style={{ '--main': accent } as React.CSSProperties}>
              <button
                type="button"
                onClick={() => setMobileStampHidden(true)}
                title="Toque para fechar"
                className={`zine-stamp px-3.5 py-1.5 ${stampAnimClass}`}
              >
                <span className="font-anton tabular-nums text-[42px] leading-none">
                  {stamp ? stamp.total : '?'}
                </span>
                <span className="max-w-[160px] font-typewriter text-[14px] leading-snug">
                  {stamp ? stamp.label : 'clique num dado ou perícia'}
                </span>
                <span className="sr-only"> — fechar resultado</span>
              </button>
            </div>,
            document.body
          )
        : null}

      {/* Grade Zine: 3 colunas no desktop (330px | 380px | 1fr), 1 coluna no celular */}
      <div className="grid grid-cols-1 gap-7 px-4 pt-6 lg:grid-cols-[280px_330px_minmax(0,1fr)] lg:gap-7 lg:px-6 lg:pt-8 2xl:grid-cols-[330px_380px_minmax(0,1fr)] 2xl:gap-9 xl:px-10">
        {/* Coluna 1 — Identidade (bloco --main torto + retrato em retícula + nome gótico) */}
        <div className={`min-w-0 ${slamClass}`}>
          <SheetHeader
            sheet={sheet}
            canEditOperational={canEditOperational}
            canEditStructural={canEditStructural}
            onUpdateOperational={onUpdateOperational}
            onUpdateFullSheet={onUpdateFullSheet}
          />
        </div>

        {/* Coluna 2 — Mecânica (Atributos, PV, PD, PA, Ataques + Pavor/DT, Alforge) */}
        <div
          className={`flex min-w-0 flex-col gap-5 ${slamClass}`}
          style={shouldSlam ? { animationDelay: '120ms' } : undefined}
        >
          <SheetAttributesBracket
            sheet={sheet}
            canEditStructural={canEditStructural}
            onUpdateFullSheet={onUpdateFullSheet}
            onOpenRoller={onOpenRoller}
            onQuickRoll={handleQuickRoll}
            lastRolledKey={lastRolledKey}
            rollTick={rollTick}
          />

          <section aria-label="Recursos vitais" className="flex flex-col gap-4">
            {/* Vida em rosa-sangue (zona própria), Determinação em papel, Armadura na cor da atribuição */}
            <div className="zine-zone-life">
              <VitalMeter
                layout="zine"
                label="Pontos de Vida"
                shortLabel="PV"
                variant="pv"
                current={sheet.pv.current}
                max={sheet.pv.max}
                nonLethal={sheet.pv.nonLethal}
                editable={canEditOperational}
                canEditMax={canEditOperational}
                onChange={(pv) => onUpdateOperational({ pv })}
                onTriggerZero={() => onOpenOp2Modal('lesion')}
                zeroActionLabel="Rolar lesão"
              />
            </div>
            <VitalMeter
              layout="zine"
              label="Pontos de Determinação"
              shortLabel="PD"
              variant="pd"
              current={sheet.pd.current}
              max={sheet.pd.max}
              editable={canEditOperational}
              canEditMax={canEditOperational}
              onChange={(pd) => onUpdateOperational({ pd })}
              onTriggerZero={() => onOpenOp2Modal('trauma')}
              zeroActionLabel="Rolar trauma"
            />
            {sheet.pa.max > 0 ? (
              <VitalMeter
                layout="zine"
                label="Pontos de Armadura"
                shortLabel="PA"
                variant="pa"
                current={sheet.pa.current}
                max={sheet.pa.max}
                editable={canEditOperational}
                canEditMax={canEditOperational}
                onChange={(pa) => onUpdateOperational({ pa })}
              />
            ) : null}
          </section>

          <SheetAttacksSection
            sheet={sheet}
            canEditOperational={canEditOperational}
            canEditStructural={canEditStructural}
            open={collapsed.attacks}
            onToggleOpen={() => toggleSection('attacks')}
            onUpdateFullSheet={onUpdateFullSheet}
            onOpenRoller={onOpenRoller}
            onCycleDread={onCycleDread}
          />

          <SheetEquipmentSection
            sheet={sheet}
            allCards={allCards}
            personalCards={personalCards}
            partyCards={partyCards}
            canEditOperational={canEditOperational}
            canEditStructural={canEditStructural}
            open={collapsed.equipment}
            onToggleOpen={() => toggleSection('equipment')}
            onUpdateOperational={onUpdateOperational}
            onUpdateFullSheet={onUpdateFullSheet}
            handleToggleCardCharge={handleToggleCardCharge}
          />
        </div>

        {/* Coluna 3 — Perícias, Dons e Carimbo de Rolagem */}
        <div
          className={`flex min-w-0 flex-col gap-4 ${slamClass}`}
          style={shouldSlam ? { animationDelay: '240ms' } : undefined}
        >
          <SheetSkillsSection
            sheet={sheet}
            canEditStructural={canEditStructural}
            open={collapsed.skills}
            onToggleOpen={() => toggleSection('skills')}
            onUpdateFullSheet={onUpdateFullSheet}
            onOpenRoller={onOpenRoller}
            onQuickRoll={handleQuickRoll}
          />

          <SheetAbilitiesSection
            sheet={sheet}
            ritualCards={ritualCards}
            canEditOperational={canEditOperational}
            canEditStructural={canEditStructural}
            open={collapsed.abilities}
            onToggleOpen={() => toggleSection('abilities')}
            onUpdateFullSheet={onUpdateFullSheet}
            onUpdateOperational={onUpdateOperational}
            onOpenRoller={onOpenRoller}
            handleSpendPd={handleSpendPd}
            handleSpendPv={handleSpendPv}
          />

          {/* Carimbo de rolagem (desktop): canto inferior direito da coluna */}
          <div className="hidden lg:static lg:mt-auto lg:block lg:self-end lg:pt-4">
            <button
              type="button"
              onClick={() => onOpenHistory?.()}
              title="Abrir histórico de rolagens"
              className={`zine-stamp px-4 py-2 ${stampAnimClass}`}
            >
              <span className="font-anton tabular-nums text-[56px] leading-none">
                {stamp ? stamp.total : '?'}
              </span>
              <span className="max-w-[220px] font-typewriter text-[16px] leading-snug">
                {stamp ? stamp.label : 'clique num dado ou perícia'}
              </span>
              <span className="sr-only"> — abrir histórico</span>
            </button>
          </div>
        </div>

        {/* Rodapé de etiquetas (condições, lesões, traumas + botões de ação) */}
        <div className="lg:col-span-3">
          <SheetMarksSection
            sheet={sheet}
            canEditOperational={canEditOperational}
            onUpdateOperational={onUpdateOperational}
            onOpenOp2Modal={onOpenOp2Modal}
            onCycleDread={onCycleDread}
          />
        </div>
      </div>
    </div>
  );
};
