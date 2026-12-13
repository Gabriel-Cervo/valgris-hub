import React from 'react';
import { ATTRIBUTES, stepDie } from '../../lib/op2-rules';
import type { AttributeKey, CharacterSheet, DieStep } from '../../types';
import { PROFILE_ACCENTS } from './utils/profile';
import { DieSeal } from './DieSeal';
import type { DiceRollDraft } from './sheet-utils';

interface SheetAttributesBracketProps {
  sheet: CharacterSheet;
  canEditStructural: boolean;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  onQuickRoll?: (label: string, dice: DieStep[], rolledKey: string) => void;
  lastRolledKey?: string;
  rollTick?: number;
}

const ORDER: AttributeKey[] = ['fisico', 'mente', 'emocao'];

const ATTR_COLOR: Record<AttributeKey, string> = {
  fisico: 'var(--z-app-2)',
  mente: 'var(--z-mind)',
  emocao: PROFILE_ACCENTS.Vigilante,
};

/** Atributos Zine do Fim: 3 linhas grandes no desktop (3 colunas no celular), dado poligonal + nome Anton. */
export const SheetAttributesBracket: React.FC<SheetAttributesBracketProps> = ({
  sheet,
  canEditStructural,
  onUpdateFullSheet,
  onOpenRoller,
  onQuickRoll,
  lastRolledKey,
  rollTick = 0,
}) => {
  const changeDie = (key: AttributeKey, delta: 1 | -1) =>
    onUpdateFullSheet((prev) => ({
      ...prev,
      attributes: { ...prev.attributes, [key]: stepDie(prev.attributes[key], delta, true) },
    }));

  const handleRoll = (key: AttributeKey) => {
    const meta = ATTRIBUTES[key];
    const die = sheet.attributes[key];
    if (onQuickRoll) {
      onQuickRoll(meta.label, [die], `attr:${key}`);
    } else {
      onOpenRoller({
        label: `Teste de ${meta.label}`,
        dice: [die],
        useDreadDie: Boolean(sheet.dreadDie),
      });
    }
  };

  return (
    <section aria-label="Atributos" className="min-w-0">
      <div className="grid grid-cols-3 gap-1.5 lg:flex lg:flex-col lg:gap-1">
        {ORDER.map((key) => {
          const meta = ATTRIBUTES[key];
          const die = sheet.attributes[key];
          const color = ATTR_COLOR[key];
          const isRolled = lastRolledKey === `attr:${key}`;
          const spinClass = isRolled ? (rollTick % 2 === 1 ? 'zine-spin-a' : 'zine-spin-b') : '';

          return (
            <div
              key={key}
              className="flex flex-col items-center lg:flex-row lg:items-center lg:justify-between lg:border-b-[3px] lg:border-z-rule"
            >
              <button
                type="button"
                onClick={() => handleRoll(key)}
                data-rolled={isRolled ? 'true' : undefined}
                title={`${meta.desc} — Clique para rolar ${die}`}
                className="zine-attr-btn flex w-full flex-col items-center justify-center gap-1 py-1.5 lg:flex-row lg:justify-start lg:gap-3 lg:px-2 lg:py-1.5"
              >
                <span className="hidden lg:inline-flex">
                  <DieSeal step={die} size={64} fillColor={color} className={spinClass} />
                </span>
                <span className="inline-flex lg:hidden">
                  <DieSeal step={die} size={74} fillColor={color} className={spinClass} />
                </span>
                <span
                  className="font-anton text-[22px] leading-none lg:text-[32px] 2xl:text-[36px]"
                  style={{ color }}
                >
                  {meta.label}
                </span>
                <span className="sr-only"> ({die})</span>
              </button>

              {canEditStructural ? (
                <div className="mt-1 flex shrink-0 items-center gap-1 lg:mt-0 lg:pr-1">
                  <button
                    type="button"
                    onClick={() => changeDie(key, -1)}
                    aria-label={`Reduzir ${meta.label}`}
                    className="z-btn h-7 w-7 p-0 text-[15px]"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => changeDie(key, 1)}
                    aria-label={`Aumentar ${meta.label}`}
                    className="z-btn h-7 w-7 p-0 text-[15px]"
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
  );
};
