import React from 'react';
import { ATTRIBUTES, DIE_LEVEL_LABELS, stepDie } from '../../lib/op2-rules';
import type { AttributeKey, CardData, CharacterSheet, DieStep, PartyResources, PlayerSheetPatch } from '../../types';
import { DieGlyph } from './DieGlyph';
import { SheetEquipmentSection } from './SheetEquipmentSection';
import { SheetAbilitiesSection } from './SheetAbilitiesSection';
import { SheetAttacksSection } from './SheetAttacksSection';
import { SheetMarksSection } from './SheetMarksSection';
import { SheetHeader } from './SheetHeader';
import { SheetSkillsSection } from './SheetSkillsSection';
import { VitalMeter } from './VitalMeter';
import { getCardChargesUsed, getCardMaxCharges, toggleCardChargePip, type DiceRollDraft } from './sheet-utils';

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







  return (
    <div className="space-y-6">
      {/* Cabeçalho Monumental de Dossiê (direto sobre o canvas, sem caixa SaaS) */}
      <SheetHeader
        sheet={sheet}
        canEditOperational={canEditOperational}
        canEditStructural={canEditStructural}
        onUpdateOperational={onUpdateOperational}
        onUpdateFullSheet={onUpdateFullSheet}
      />

      {/* Grade Editorial Assimétrica (3 colunas separadas por fios 1px, ZERO card dentro de card) */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* COLUNA 1 (Esquerda — 4 col): Atributos + Vitais + Marcas + Ataques */}
        <div className="min-w-0 space-y-7 lg:col-span-4">
          {/* Tríade de Atributos em grade contínua 1px */}
          <section aria-labelledby="section-attributes">
            <h2
              id="section-attributes"
              className="font-display mb-3 text-[22px] font-semibold leading-tight text-ink"
            >
              Atributos
            </h2>
            <div className="grid grid-cols-3 divide-x divide-line border-y border-line">
              {(['fisico', 'mente', 'emocao'] as AttributeKey[]).map((key) => {
                const meta = ATTRIBUTES[key];
                const die = sheet.attributes[key];
                return (
                  <div key={key} className="flex flex-col items-center py-3.5 px-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRoller({
                          label: `Teste de ${meta.label}`,
                          dice: [die],
                          useDreadDie: Boolean(sheet.dreadDie),
                        })
                      }
                      title={`${meta.desc} Clique para rolar ${die}`}
                      className="group flex w-full flex-col items-center rounded-[2px] py-1 [@media(hover:hover)]:hover:bg-surface-hover"
                    >
                      <span className="text-[13px] font-medium text-ink-secondary">
                        {meta.label}
                      </span>
                      <DieGlyph
                        step={die}
                        size={26}
                        className="mt-2 text-ink-muted [@media(hover:hover)]:group-hover:text-crimson-text"
                      />
                      <span className="font-display tabular-nums mt-1 text-[34px] font-semibold leading-none tracking-[-0.02em] text-ink">
                        {die}
                      </span>
                    </button>

                    {canEditStructural ? (
                      <div className="mt-2 flex items-center gap-1 border-t border-line-subtle pt-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateFullSheet((prev) => ({
                              ...prev,
                              attributes: {
                                ...prev.attributes,
                                [key]: stepDie(prev.attributes[key], -1, true),
                              },
                            }))
                          }
                          aria-label={`Reduzir ${meta.label}`}
                          className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-[14px] text-ink-muted"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateFullSheet((prev) => ({
                              ...prev,
                              attributes: {
                                ...prev.attributes,
                                [key]: stepDie(prev.attributes[key], 1, true),
                              },
                            }))
                          }
                          aria-label={`Aumentar ${meta.label}`}
                          className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-[14px] text-ink-muted"
                        >
                          +
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Medidores táteis PV / PD / PA */}
          <section aria-labelledby="section-vitals">
            <h2
              id="section-vitals"
              className="font-display text-[22px] font-semibold leading-tight text-ink"
            >
              Recursos vitais
            </h2>

            <div className="mt-1">
              <VitalMeter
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

              <VitalMeter
                label="Pontos de Armadura"
                shortLabel="PA"
                variant="pa"
                current={sheet.pa.current}
                max={sheet.pa.max}
                editable={canEditOperational}
                canEditMax={canEditOperational}
                onChange={(pa) => onUpdateOperational({ pa })}
              />
            </div>
          </section>

          {/* Lesões, Traumas & Condições ativas */}
          <SheetMarksSection
            sheet={sheet}
            canEditOperational={canEditOperational}
            onUpdateOperational={onUpdateOperational}
          />

          {/* Ataques */}
          <SheetAttacksSection
            sheet={sheet}
            canEditStructural={canEditStructural}
            onUpdateFullSheet={onUpdateFullSheet}
            onOpenRoller={onOpenRoller}
          />
        </div>

        {/* COLUNA 2 (Centro — 4 col): Perícias Beta 1.2 como Tabela Editorial Limpa */}
<SheetSkillsSection
          sheet={sheet}
          canEditStructural={canEditStructural}
          onUpdateFullSheet={onUpdateFullSheet}
          onOpenRoller={onOpenRoller}
        />

        {/* COLUNA 3 (Direita — 4 col): Habilidades & Rituais + Equipamento & Cartas */}
        <div className="min-w-0 space-y-8 lg:col-span-4">
          {/* Habilidades e rituais */}
          <SheetAbilitiesSection
            sheet={sheet}
            ritualCards={ritualCards}
            canEditOperational={canEditOperational}
            canEditStructural={canEditStructural}
            onUpdateFullSheet={onUpdateFullSheet}
            onOpenRoller={onOpenRoller}
            handleSpendPd={handleSpendPd}
          />

          {/* Equipamento, Carga & Cartas Vinculadas */}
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
