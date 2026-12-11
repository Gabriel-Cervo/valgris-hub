import React from 'react';
import { ATTRIBUTES, stepDie } from '../../lib/op2-rules';
import type { AttributeKey, CharacterSheet } from '../../types';
import { DieSeal } from './DieSeal';
import type { DiceRollDraft } from './sheet-utils';

interface SheetAttributesBracketProps {
  sheet: CharacterSheet;
  canEditStructural: boolean;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
}

const ORDER: AttributeKey[] = ['fisico', 'mente', 'emocao'];

/** Atributos R3: fita "Atributos" + chave ‹ SVG (preserveAspectRatio=none) + grade alinhada (nome · selo). */
export const SheetAttributesBracket: React.FC<SheetAttributesBracketProps> = ({
  sheet,
  canEditStructural,
  onUpdateFullSheet,
  onOpenRoller,
}) => {
  const changeDie = (key: AttributeKey, delta: 1 | -1) =>
    onUpdateFullSheet((prev) => ({
      ...prev,
      attributes: { ...prev.attributes, [key]: stepDie(prev.attributes[key], delta, true) },
    }));

  return (
    <section
      aria-labelledby="section-attributes"
      className="flex shrink-0 flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6"
    >
      <h2 id="section-attributes" className="r3-ribbon shrink-0">
        Atributos
      </h2>

      <div className="flex items-stretch gap-3.5">
        {/* Chave ‹ exata do R3: vai do topo do 1º ao pé do 3º atributo */}
        <svg
          aria-hidden="true"
          width="16"
          viewBox="0 0 16 100"
          preserveAspectRatio="none"
          className="h-auto shrink-0 self-stretch"
        >
          <polyline
            points="15,2 1,50 15,98"
            fill="none"
            stroke="rgba(233,228,218,0.55)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <ul className="m-0 list-none space-y-1 p-0">
          {ORDER.map((key) => {
            const meta = ATTRIBUTES[key];
            const die = sheet.attributes[key];
            return (
              <li key={key} className="flex items-center gap-2">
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
                  className="grid grid-cols-[7.75rem_22px] items-center gap-x-3 rounded-[4px] px-1 py-0.5 text-left transition-colors duration-[120ms] [@media(hover:hover)]:hover:bg-[rgba(233,228,218,0.06)]"
                >
                  <span className="font-display text-[26px] font-semibold leading-[34px] text-ink sm:text-[28px] sm:leading-[36px]">
                    {meta.label}
                  </span>
                  <DieSeal step={die} size={22} />
                  <span className="sr-only">{die}</span>
                </button>

                {canEditStructural ? (
                  <span className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => changeDie(key, -1)}
                      aria-label={`Reduzir ${meta.label}`}
                      className="btn-ghost flex h-7 w-7 items-center justify-center text-[14px] text-ink-muted"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => changeDie(key, 1)}
                      aria-label={`Aumentar ${meta.label}`}
                      className="btn-ghost flex h-7 w-7 items-center justify-center text-[14px] text-ink-muted"
                    >
                      +
                    </button>
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
