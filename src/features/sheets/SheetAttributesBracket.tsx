import React from 'react';
import { ATTRIBUTES, stepDie } from '../../lib/op2-rules';
import type { AttributeKey, CharacterSheet } from '../../types';
import { DieGlyph } from './DieGlyph';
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
    <section aria-labelledby="section-attributes" className="flex items-center gap-3 sm:gap-4">
      <h2
        id="section-attributes"
        className="font-display shrink-0 text-[22px] font-semibold leading-tight text-ink"
      >
        Atributos
      </h2>

      {/* Chave ‹ em fio fino, ligando o rótulo aos três atributos */}
      <svg width="16" height="132" viewBox="0 0 16 132" aria-hidden="true" className="shrink-0 text-line-strong">
        <path d="M15 2 L2 66 L15 130" fill="none" stroke="currentColor" strokeWidth="1.2" />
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
                className="group flex min-w-0 flex-1 items-center gap-3 rounded-[2px] px-1.5 py-1 text-left [@media(hover:hover)]:hover:bg-surface-hover"
              >
                <span className="font-display min-w-[5.5rem] text-[26px] font-semibold leading-none tracking-[-0.01em] text-ink">
                  {meta.label}
                </span>
                <DieGlyph
                  step={die}
                  size={22}
                  className="text-ink-muted [@media(hover:hover)]:group-hover:text-crimson-text"
                />
                <span className="font-display tabular-nums text-[26px] font-semibold leading-none text-ink">
                  {die}
                </span>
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
