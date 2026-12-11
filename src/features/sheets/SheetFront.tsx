import React from 'react';
import { DIE_LEVEL_LABELS } from '../../lib/op2-rules';
import type { CardData, CharacterSheet, DieStep, PartyResources, PlayerSheetPatch } from '../../types';
import { ImagePicker } from '../../components/ImagePicker';
import { SheetAttributesBracket } from './SheetAttributesBracket';
import { SheetEquipmentSection } from './SheetEquipmentSection';
import { SheetAbilitiesSection } from './SheetAbilitiesSection';
import { SheetAttacksSection } from './SheetAttacksSection';
import { SheetMarksSection } from './SheetMarksSection';
import { SheetHeader } from './SheetHeader';
import { SheetSkillsSection } from './SheetSkillsSection';
import { VitalMeter } from './VitalMeter';
import { getCardChargesUsed, getCharacterMonogram, getCardMaxCharges, toggleCardChargePip, type DiceRollDraft } from './sheet-utils';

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
}) => {

  // DM structural add forms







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







  const showPortraitSlot = Boolean(sheet.avatarUrl) || canEditOperational;

  return (
    <div className="sheet-dossier space-y-6">
      {/* Cabeçalho Monumental de Dossiê (direto sobre o canvas, sem caixa SaaS) */}
      <SheetHeader
        sheet={sheet}
        canEditOperational={canEditOperational}
        canEditStructural={canEditStructural}
        onUpdateOperational={onUpdateOperational}
        onUpdateFullSheet={onUpdateFullSheet}
      />

      {/* Faixa do topo (dossiê): atributos na chave ‹, PV/PD/PA em medalhões e, se houver, o retrato */}
      <div
        className={`grid gap-x-8 gap-y-6 border-b border-line pb-6 lg:items-start ${
          showPortraitSlot
            ? 'lg:grid-cols-[minmax(0,5fr)_minmax(0,5fr)_minmax(0,3fr)]'
            : 'lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'
        }`}
      >
        <SheetAttributesBracket
          sheet={sheet}
          canEditStructural={canEditStructural}
          onUpdateFullSheet={onUpdateFullSheet}
          onOpenRoller={onOpenRoller}
        />

        <section aria-labelledby="section-vitals" className="min-w-0">
          <div className="mb-2 flex min-h-9 items-center">
            <h2 id="section-vitals" className="sheet-banner">
              Recursos
            </h2>
          </div>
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
          {sheet.pa.max > 0 || canEditOperational ? (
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

        {/* Retrato grande à direita. Dono da ficha e Mestre podem enviar ou trocar. */}
        {showPortraitSlot ? (
          <div className="flex min-w-0 flex-col items-start gap-2">
            {sheet.avatarUrl ? (
              <figure className="sheet-portrait h-[300px] w-full lg:h-[280px]">
                <img
                  src={sheet.avatarUrl}
                  alt={`Retrato de ${sheet.name}`}
                  className="h-full w-full object-contain object-top"
                />
              </figure>
            ) : (
              <div className="flex h-[200px] w-full flex-col items-center justify-center gap-1.5 rounded-[2px] border border-dashed border-line px-4 text-center lg:h-[280px]">
                <span className="font-display text-[40px] font-semibold leading-none text-ink-muted">
                  {getCharacterMonogram(sheet.name)}
                </span>
                <span className="text-[13px] text-ink-muted">Sem retrato</span>
              </div>
            )}
            {canEditOperational ? (
              <ImagePicker
                value={sheet.avatarUrl}
                subject={`retrato de ${sheet.name}`}
                onChange={(avatarUrl) => onUpdateOperational({ avatarUrl })}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Lesões, traumas e condições ativas (só aparece se houver) */}
      <SheetMarksSection
        sheet={sheet}
        canEditOperational={canEditOperational}
        onUpdateOperational={onUpdateOperational}
      />

      {/* Corpo: perícias à esquerda, habilidades e ataques no centro, equipamento à direita */}
      <div className="grid gap-8 lg:grid-cols-12">
        <SheetSkillsSection
          sheet={sheet}
          canEditStructural={canEditStructural}
          onUpdateFullSheet={onUpdateFullSheet}
          onOpenRoller={onOpenRoller}
        />

        <div className="min-w-0 space-y-8 lg:col-span-5">
          <SheetAbilitiesSection
            sheet={sheet}
            ritualCards={ritualCards}
            canEditOperational={canEditOperational}
            canEditStructural={canEditStructural}
            onUpdateFullSheet={onUpdateFullSheet}
            onOpenRoller={onOpenRoller}
            handleSpendPd={handleSpendPd}
          />

          <SheetAttacksSection
            sheet={sheet}
            canEditStructural={canEditStructural}
            onUpdateFullSheet={onUpdateFullSheet}
            onOpenRoller={onOpenRoller}
          />
        </div>

        <div className="min-w-0 lg:col-span-3">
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
      </div>

      {/* Rodapé de referência OP2 (>= 13px) */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-4 text-[13px] text-ink-muted">
        <span>
          Passos OP2:{' '}
          {(['d4', 'd6', 'd8', 'd10', 'd12'] as DieStep[])
            .map((s) => `${s} ${DIE_LEVEL_LABELS[s].split('/')[0].trim()}`)
            .join(' · ')}
        </span>
        <span>Clique em qualquer atributo, perícia ou ataque para rolar</span>
      </footer>
    </div>
  );
};
