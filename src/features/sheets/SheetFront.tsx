import React from 'react';
import { DIE_LEVEL_LABELS } from '../../lib/op2-rules';
import type {
  CardData,
  CharacterSheet,
  DieStep,
  PartyResources,
  PlayerSheetPatch,
} from '../../types';
import { ImagePicker } from '../../components/ImagePicker';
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
  getCharacterMonogram,
  getSheetVitalState,
  toggleCardChargePip,
  type DiceRollDraft,
} from './sheet-utils';

interface SheetFrontProps {
  sheet: CharacterSheet;
  allCards: CardData[];
  personalCards: CardData[];
  ritualCards: CardData[];
  partyCards: CardData[];
  resources: PartyResources;
  canEditOperational: boolean;
  canEditStructural: boolean;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  onOpenOp2Modal: (mode: 'lesion' | 'trauma' | 'condition') => void;
  onCycleDread: () => void;
}

export const SheetFront: React.FC<SheetFrontProps> = ({
  sheet,
  allCards,
  personalCards,
  ritualCards,
  partyCards,
  resources,
  canEditOperational,
  canEditStructural,
  onUpdateOperational,
  onUpdateFullSheet,
  onOpenRoller,
  onOpenOp2Modal,
  onCycleDread,
}) => {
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

  const vitalState = getSheetVitalState(sheet);
  const showPortraitSlot = Boolean(sheet.avatarUrl) || canEditOperational;

  return (
    <div className="sheet-dossier flex flex-col gap-8">
      {/* Cabeçalho R3: Nome monumental Cinzel 900 à esquerda · Perfil ◆ Vocação · Nível à direita */}
      <SheetHeader
        sheet={sheet}
        canEditOperational={canEditOperational}
        canEditStructural={canEditStructural}
        onUpdateOperational={onUpdateOperational}
        onUpdateFullSheet={onUpdateFullSheet}
      />

      {/* Composição principal R3: conteúdo fluindo sobre a névoa à esquerda · Retrato grande recortado à direita */}
      <div
        className={
          showPortraitSlot
            ? 'grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_250px] xl:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_390px]'
            : 'block'
        }
      >
        <div className="min-w-0 flex flex-col gap-8">
          {/* Faixa 1: Atributos (fita + chave ‹) + Recursos (PV / PD / PA) lado a lado */}
          <div className="flex flex-wrap items-center gap-x-10 gap-y-6 xl:gap-x-12">
            <SheetAttributesBracket
              sheet={sheet}
              canEditStructural={canEditStructural}
              onUpdateFullSheet={onUpdateFullSheet}
              onOpenRoller={onOpenRoller}
            />

            <section aria-label="Recursos vitais" className="flex flex-col gap-3.5">
              <VitalMeter
                layout="medallion"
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
              <VitalMeter
                layout="medallion"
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
                  layout="medallion"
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
          </div>

          {/* Lesões, traumas e condições ativas (só aparece se houver) */}
          <SheetMarksSection
            sheet={sheet}
            canEditOperational={canEditOperational}
            onUpdateOperational={onUpdateOperational}
          />

          {/* Faixa 2: Perícias + Habilidades (acordeão) & Ataques com 56px entre colunas */}
          <div
            className={`grid items-start gap-10 xl:gap-12 ${
              canEditStructural
                ? 'md:grid-cols-[minmax(320px,372px)_minmax(0,1fr)]'
                : 'md:grid-cols-[minmax(284px,324px)_minmax(0,1fr)]'
            }`}
          >
            <SheetSkillsSection
              sheet={sheet}
              canEditStructural={canEditStructural}
              onUpdateFullSheet={onUpdateFullSheet}
              onOpenRoller={onOpenRoller}
            />

            <div className="min-w-0 flex flex-col gap-8">
              <SheetAbilitiesSection
                sheet={sheet}
                ritualCards={ritualCards}
                canEditOperational={canEditOperational}
                canEditStructural={canEditStructural}
                onUpdateFullSheet={onUpdateFullSheet}
                onOpenRoller={onOpenRoller}
                handleSpendPd={handleSpendPd}
                handleSpendPv={handleSpendPv}
              />

              <SheetAttacksSection
                sheet={sheet}
                canEditStructural={canEditStructural}
                onUpdateFullSheet={onUpdateFullSheet}
                onOpenRoller={onOpenRoller}
              />
            </div>
          </div>

          {/* Faixa 3: Equipamento (botões 36px com popover de carta real + pratas e bálsamos) */}
          <SheetEquipmentSection
            sheet={sheet}
            allCards={allCards}
            personalCards={personalCards}
            partyCards={partyCards}
            resources={resources}
            canEditOperational={canEditOperational}
            canEditStructural={canEditStructural}
            onUpdateOperational={onUpdateOperational}
            onUpdateFullSheet={onUpdateFullSheet}
            handleToggleCardCharge={handleToggleCardCharge}
          />
        </div>

        {/* Retrato grande à direita, recortado, sem moldura, dissolvendo embaixo */}
        {showPortraitSlot ? (
          <aside className="flex min-w-0 flex-col items-center gap-3 lg:sticky lg:top-20">
            {sheet.avatarUrl ? (
              <figure
                data-vital-state={vitalState}
                className="sheet-portrait m-0 h-[320px] w-full lg:h-[540px] xl:h-[640px]"
              >
                <img
                  src={sheet.avatarUrl}
                  alt={`Retrato de ${sheet.name}`}
                  className="h-full w-full object-contain object-top"
                />
              </figure>
            ) : (
              <div
                data-vital-state={vitalState}
                className="sheet-portrait sheet-portrait--empty flex h-[220px] w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-[rgba(233,228,218,0.06)] to-transparent px-4 text-center lg:h-[440px]"
              >
                <span className="font-display text-[48px] font-bold leading-none text-ink-muted/60">
                  {getCharacterMonogram(sheet.name)}
                </span>
                <span className="font-ui text-[13px] font-medium text-ink-muted">
                  Retrato recortado (sem moldura)
                </span>
              </div>
            )}
            {canEditOperational ? (
              <ImagePicker
                value={sheet.avatarUrl}
                subject={`retrato de ${sheet.name}`}
                onChange={(avatarUrl) => onUpdateOperational({ avatarUrl })}
              />
            ) : null}
          </aside>
        ) : null}
      </div>

      {/* Rodapé R3: referência OP2 à esquerda · pílulas flutuantes (+ Pavor, Lesões, Traumas, Condições) à direita */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line-subtle pt-4">
        <span className="font-ui text-[13px] text-ink-muted">
          Passos OP2:{' '}
          {(['d4', 'd6', 'd8', 'd10', 'd12'] as DieStep[])
            .map((s) => `${s} ${DIE_LEVEL_LABELS[s].split('/')[0].trim()}`)
            .join(' · ')}
        </span>

        <div
          role="group"
          aria-label="Ações de pavor, lesões, traumas e condições"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            disabled={!canEditOperational}
            onClick={onCycleDread}
            title={
              canEditOperational
                ? 'Alternar Dado de Pavor (desligado → d6 → d8 → d10 → d12)'
                : 'Dado de Pavor atual'
            }
            className={`r3-pill tabular-nums ${
              sheet.dreadDie ? '!border-brass-line !bg-brass-wash !text-brass' : ''
            }`}
          >
            {sheet.dreadDie ? `Pavor: ${sheet.dreadDie}` : '+ Pavor'}
          </button>

          <button
            type="button"
            onClick={() => onOpenOp2Modal('lesion')}
            className={`r3-pill tabular-nums ${
              sheet.lesions.length > 0 ? '!border-crimson-line !text-crimson-text' : ''
            }`}
          >
            Lesões ({sheet.lesions.length})
          </button>

          <button
            type="button"
            onClick={() => onOpenOp2Modal('trauma')}
            className={`r3-pill tabular-nums ${
              sheet.traumas.length > 0 ? '!border-valgris-line !text-valgris-bright' : ''
            }`}
          >
            Traumas ({sheet.traumas.length})
          </button>

          {sheet.conditions.length > 0 || canEditOperational ? (
            <button
              type="button"
              onClick={() => onOpenOp2Modal('condition')}
              className={`r3-pill tabular-nums ${
                sheet.conditions.length > 0 ? '!border-brass-line !text-brass' : ''
              }`}
            >
              Condições ({sheet.conditions.length})
            </button>
          ) : null}
        </div>
      </footer>
    </div>
  );
};
