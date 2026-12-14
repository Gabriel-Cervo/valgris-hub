import React, { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Maximize2,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import type { CardData, CharacterSheet, ElementType } from '../../types';
import { CARD_SIZE_SPECS } from './printLayout';
import {
  computeNextChargesUsed,
  getCardOwnerLabel,
  getTotalCharges,
  isGroupCard,
} from './cardLogic';
import { CardFace } from './CardFace';
import { CardBack } from './CardBack';
import type { ElementBackStyles } from './RitualCardBack';

interface InteractiveCardTileProps {
  card: CardData;
  sheets: CharacterSheet[];
  chargesUsed: number;
  canToggleCharges: boolean;
  isDmView: boolean;
  customRitualBacks?: Partial<Record<ElementType, string>>;
  ritualBackVariants?: ElementBackStyles;
  onToggleCharge: (card: CardData, nextUsed: number) => void;
  onInspect: (card: CardData) => void;
  onEdit?: (card: CardData) => void;
  onDuplicate?: (card: CardData) => void;
  onToggleVisibility?: (card: CardData) => void;
  onCopyMarkdown?: (card: CardData) => void;
}

export const InteractiveCardTile: React.FC<InteractiveCardTileProps> = ({
  card,
  sheets,
  chargesUsed,
  canToggleCharges,
  isDmView,
  customRitualBacks,
  ritualBackVariants,
  onToggleCharge,
  onInspect,
  onEdit,
  onDuplicate,
  onToggleVisibility,
  onCopyMarkdown,
}) => {
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);

  const size = CARD_SIZE_SPECS[card.tamanho];
  const totalCharges = getTotalCharges(card);
  const isSpentSingle = card.cargas === 'unico' && chargesUsed >= 1;
  const ownerLabel = getCardOwnerLabel(card, sheets);
  const isHidden = card.visibility === 'dm_only' || card.hidden === true;
  const isGroup = isGroupCard(card);

  const handleCopy = () => {
    onCopyMarkdown?.(card);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <article
      className={`relative flex flex-col border-[3px] bg-[#1d1915] overflow-hidden transition-[border-color,box-shadow] duration-150 ${
        isHidden ? 'border-z-app2' : 'border-z-rule'
      } [@media(hover:hover)_and_(pointer:fine)]:hover:border-z-app [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[4px_4px_0_#e8b83c]`}
    >
      {/* Card Face or Real Elemental Back */}
      {flipped ? (
        <button
          type="button"
          onClick={() => setFlipped(false)}
          title="Clique para voltar à frente da carta"
          className="relative z-10 flex-1 min-h-[312px] flex flex-col items-center justify-center gap-3 p-5 bg-z-black text-left cursor-pointer"
        >
          <div
            className="relative overflow-hidden border-[2px] border-z-rule"
            style={{
              width: card.tamanho === 'tarot' ? '156px' : '168px',
              height: card.tamanho === 'tarot' ? '262px' : '234px',
            }}
          >
            <CardBack
              card={card}
              customRitualBacks={customRitualBacks}
              ritualBackVariants={ritualBackVariants}
            />
          </div>
          <span className="inline-flex items-center gap-1.5 font-anton text-[14px] text-z-app">
            <RotateCcw size={13} aria-hidden="true" />
            <span>Voltar para a frente</span>
          </span>
        </button>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-between">
          <button
            type="button"
            className="block w-full max-w-[360px]"
            style={{ aspectRatio: `${size.widthMm} / ${size.heightMm}` }}
            onClick={() => onInspect(card)}
          >
            <CardFace card={card} chargesUsed={chargesUsed} />
          </button>
          <div className="flex w-full items-center justify-between gap-2 px-3 py-2 text-[13px] text-z-ink2">
            <span className={isGroup ? 'text-z-app' : undefined}>{ownerLabel}</span>
            {isHidden && isDmView && <span className="font-anton text-z-app2">Só Mestre</span>}
          </div>
        </div>
      )}

      {/* Interactive Charges Bar (0ms instant toggle) */}
      {totalCharges > 0 ? (
        <div className="relative z-10 px-4 py-2.5 border-t-[2px] border-z-rule flex items-center justify-between gap-2 bg-z-black">
          <span className="text-[13px] text-z-ink3">
            {card.cargas === 'unico' ? 'Consumível' : 'Cargas'}
          </span>

          {card.cargas === 'unico' ? (
            <button
              type="button"
              disabled={!canToggleCharges}
              onClick={() => onToggleCharge(card, isSpentSingle ? 0 : 1)}
              title={
                canToggleCharges
                  ? isSpentSingle
                    ? 'Clique para restaurar uso único'
                    : 'Clique para marcar como usado'
                  : 'Vincule sua ficha para marcar cargas deste item'
              }
              className={`px-2.5 py-1 font-anton text-[13px] tabular-nums border-[2px] ${
                isSpentSingle
                  ? 'border-z-rule text-z-ink3 line-through'
                  : 'border-z-app bg-z-app text-z-black'
              } ${!canToggleCharges ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {isSpentSingle ? 'Usado (0/1)' : 'Uso único (1/1)'}
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="flex items-center" role="group" aria-label={`Cargas de ${card.titulo}`}>
                {Array.from({ length: totalCharges }).map((_, idx) => {
                  const isUsed = idx < chargesUsed;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canToggleCharges}
                      aria-pressed={isUsed}
                      aria-label={`Carga ${idx + 1} de ${totalCharges} (${isUsed ? 'gasta' : 'disponível'})`}
                      title={
                        canToggleCharges
                          ? isUsed
                            ? 'Carga gasta — clique para ajustar'
                            : 'Carga disponível — clique para gastar'
                          : 'Apenas o portador ou o Mestre pode alterar cargas'
                      }
                      onClick={() =>
                        onToggleCharge(
                          card,
                          computeNextChargesUsed(chargesUsed, idx, totalCharges)
                        )
                      }
                      className={`no-hit group/pip flex h-6 w-6 items-center justify-center ${
                        !canToggleCharges ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-4 w-4 border-[2px] ${
                          isUsed
                            ? 'bg-transparent border-z-empty'
                            : 'bg-z-app border-z-app'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="font-anton text-[14px] tabular-nums text-z-paper">
                {totalCharges - chargesUsed}/{totalCharges}
              </span>
            </div>
          )}
        </div>
      ) : null}

      {/* Utility Footer */}
      <div className="card-tile-footer relative z-10 border-t-[2px] border-z-rule bg-z-black px-3 py-2">
        <div className="flex min-w-0 items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setFlipped((v) => !v)}
              aria-label={flipped ? 'Frente' : 'Verso'}
              className="z-btn-ghost ctl-sm shrink-0 gap-1.5"
              title="Virar carta para ver o verso elemental"
            >
              <FlipHorizontal2 size={13} aria-hidden="true" />
              <span className="card-tile-label" aria-hidden="true">{flipped ? 'Frente' : 'Verso'}</span>
            </button>
            <button
              type="button"
              onClick={() => onInspect(card)}
              aria-label="Inspecionar"
              className="z-btn-ghost ctl-sm shrink-0 gap-1.5"
              title="Abrir visualizador detalhado"
            >
              <Maximize2 size={13} aria-hidden="true" />
              <span className="card-tile-label" aria-hidden="true">Inspecionar</span>
            </button>
          </div>

          {isDmView ? (
            <div className="flex shrink-0 items-center gap-0.5">
              {onToggleVisibility ? (
                <button
                  type="button"
                  onClick={() => onToggleVisibility(card)}
                  aria-label={
                    isHidden
                      ? `Liberar ${card.titulo} para jogadores`
                      : `Ocultar ${card.titulo} (Só DM)`
                  }
                  title={
                    isHidden
                      ? 'Oculta dos jogadores — clique para liberar na mesa'
                      : 'Visível aos jogadores — clique para ocultar (Só DM)'
                  }
                  className={`z-btn-ghost p-1.5 ${
                    isHidden ? 'text-z-app2' : 'text-z-ink3'
                  }`}
                >
                  {isHidden ? (
                    <EyeOff size={14} aria-hidden="true" />
                  ) : (
                    <Eye size={14} aria-hidden="true" />
                  )}
                </button>
              ) : null}
              {onCopyMarkdown ? (
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={`Copiar bloco card de ${card.titulo}`}
                  title="Copiar bloco ```card (Obsidian)"
                  className="z-btn-ghost p-1.5"
                >
                  {copied ? (
                    <Check size={14} aria-hidden="true" className="text-z-app" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                </button>
              ) : null}
              {onDuplicate ? (
                <button
                  type="button"
                  onClick={() => onDuplicate(card)}
                  aria-label={`2× — duplicar ${card.titulo}`}
                  title="Duplicar carta"
                  className="z-btn-ghost ctl-sm"
                >
                  2×
                </button>
              ) : null}
              {onEdit ? (
                <button
                  type="button"
                  onClick={() => onEdit(card)}
                  aria-label={`Editar ${card.titulo}`}
                  title="Editar carta"
                  className="z-btn-ghost p-1.5 text-z-ink2"
                >
                  <Pencil size={14} aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
};
