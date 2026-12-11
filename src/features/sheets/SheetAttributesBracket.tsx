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
    <section aria-labelledby="section-attributes" className="min-w-0">
      <div className="flex min-h-9 items-center">
        <h2 id="section-attributes" className="sheet-banner">
          Atributos
        </h2>
      </div>

      <div className="mt-4 flex items-stretch gap-3">
      {/* Chave ‹ em fio claro, ligando os três atributos */}
      <svg width="16" viewBox="0 0 16 150" preserveAspectRatio="none" aria-hidden="true" className="shrink-0 text-line-strong">
        <path d="M15 2 Q 7 60 1.5 75 Q 7 90 15 148" fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
      </svg>

      <ul className="min-w-0 flex-1 space-y-1">
        {ORDER.map((key) => {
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
                className="group grid h-12 w-full max-w-[15rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[2px] px-2 text-left [@media(hover:hover)]:hover:bg-surface-hover"
              >
                <span className="sheet-caps truncate text-[24px] leading-none text-ink sm:text-[28px]">{meta.label}</span>
                <DieSeal step={die} size={32} />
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
      </div>
    </section>
  );
};
