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

/** Atributos na faixa do topo: rótulo, chave "‹" e os três atributos empilhados (clique rola o dado). */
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
    <section aria-labelledby="section-attributes" className="flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
      <h2 id="section-attributes" className="sheet-banner shrink-0">
        Atributos
      </h2>

      {/* Chave ‹ em fio claro, ligando o rótulo aos três atributos */}
      <svg width="22" height="150" viewBox="0 0 22 150" aria-hidden="true" className="hidden shrink-0 text-ink sm:block">
        <path d="M20 2 Q 9 60 2 75 Q 9 90 20 148" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>

      <ul className="w-full min-w-0 flex-1 space-y-0.5">
        {ORDER.map((key, index) => {
          const meta = ATTRIBUTES[key];
          const die = sheet.attributes[key];
          return (
            <li key={key} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenRoller({ label: `Teste de ${meta.label}`, dice: [die], useDreadDie: Boolean(sheet.dreadDie) })
                }
                title={`${meta.desc} Clique para rolar ${die}`}
                className={`group flex min-w-0 flex-1 items-center gap-3 rounded-[2px] px-1.5 py-0.5 text-left [@media(hover:hover)]:hover:bg-surface-hover ${
                  index === 1 ? '' : 'pl-6'
                }`}
              >
                <span className="sheet-caps text-[26px] leading-none text-ink sm:text-[32px]">{meta.label}</span>
                <DieSeal step={die} size={34} />
                <span className="sr-only">{die}</span>
              </button>

              {canEditStructural ? (
                <span className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => changeDie(key, -1)}
                    aria-label={`Reduzir ${meta.label}`}
                    className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-[14px] text-ink-muted"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => changeDie(key, 1)}
                    aria-label={`Aumentar ${meta.label}`}
                    className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-[14px] text-ink-muted"
                  >
                    +
                  </button>
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
