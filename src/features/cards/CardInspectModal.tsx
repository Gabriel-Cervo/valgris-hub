import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type { CardData, CharacterSheet, ElementType } from '../../types';
import { exportCardToMarkdown } from '../../lib/obsidian-exporter';
import { CARD_TYPE_LABELS, ELEMENT_PALETTES } from './palettes';
import {
  computeNextChargesUsed,
  formatSheetLabel,
  getCardOwnerLabel,
  getTotalCharges,
  GROUP_OWNER_ID,
} from './cardLogic';
import { CardFace } from './CardFace';
import { CardBack } from './CardBack';
import { RichText } from './RichText';
import type { ElementBackStyles } from './RitualCardBack';

interface CardInspectModalProps {
  card: CardData;
  sheets: CharacterSheet[];
  chargesUsed: number;
  canToggleCharges: boolean;
  isDmView: boolean;
  customRitualBacks?: Partial<Record<ElementType, string>>;
  ritualBackVariants?: ElementBackStyles;
  onToggleCharge: (card: CardData, nextUsed: number) => void;
  onQuickAssignOwner?: (card: CardData, nextOwnerId: string | null) => void;
  onToggleVisibility?: (card: CardData) => void;
  onEdit?: (card: CardData) => void;
  onDelete?: (card: CardData) => void;
  onClose: () => void;
}

export const CardInspectModal: React.FC<CardInspectModalProps> = ({
  card,
  sheets,
  chargesUsed,
  canToggleCharges,
  isDmView,
  customRitualBacks,
  ritualBackVariants,
  onToggleCharge,
  onQuickAssignOwner,
  onToggleVisibility,
  onEdit,
  onDelete,
  onClose,
}) => {
  const [showBack, setShowBack] = useState(false);
  const [copied, setCopied] = useState(false);

  const palette = ELEMENT_PALETTES[card.elemento];
  const totalCharges = getTotalCharges(card);
  const isHidden = card.visibility === 'dm_only' || card.hidden === true;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(exportCardToMarkdown(card));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="inspect-card-title"
        className="z-panel z-panel--shadow max-w-3xl w-full max-h-[92dvh] overflow-y-auto text-z-paper"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b-[3px] border-z-rule">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-z-ink3">
              <span className="font-anton text-[13px] text-z-ink3">
                {CARD_TYPE_LABELS[card.tipo]}
              </span>
              {card.elemento !== 'mundano' ? (
                <span
                  className="z-tag px-1.5 py-0 text-[13px]"
                  style={{
                    backgroundColor: palette.uiAccent,
                    borderColor: palette.uiAccent,
                    color: '#14110f',
                  }}
                >
                  {palette.label}
                </span>
              ) : null}
              <span>
                · Dono:{' '}
                <strong className="font-anton text-z-paper">
                  {getCardOwnerLabel(card, sheets)}
                </strong>
              </span>
            </div>
            <h2
              id="inspect-card-title"
              className="font-anton text-[30px] leading-[1.08] text-z-paper mt-1.5 truncate"
            >
              {card.titulo}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar visualização"
            className="z-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center p-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 md:divide-x-[3px] md:divide-z-rule">
          {/* Physical Card Preview + Flip */}
          <div className="md:col-span-5 flex flex-col items-center justify-center gap-4 bg-z-black p-6">
            <button
              type="button"
              onClick={() => setShowBack((v) => !v)}
              title="Clique para virar a carta"
              aria-label={showBack ? 'Mostrar frente da carta' : 'Virar para o verso elemental'}
              className="relative overflow-hidden border-[3px] border-z-rule cursor-pointer"
              style={{
                width:
                  card.tamanho === 'tarot'
                    ? '70mm'
                    : card.tamanho === 'mini'
                      ? '54mm'
                      : '63mm',
                height:
                  card.tamanho === 'tarot'
                    ? '120mm'
                    : card.tamanho === 'mini'
                      ? '81.6mm'
                      : '88mm',
              }}
            >
              {showBack ? (
                <CardBack
                  card={card}
                  customRitualBacks={customRitualBacks}
                  ritualBackVariants={ritualBackVariants}
                />
              ) : (
                <CardFace card={card} chargesUsed={chargesUsed} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowBack((v) => !v)}
              className="z-btn ctl-md gap-1.5"
            >
              <FlipHorizontal2 size={14} aria-hidden="true" />
              <span>{showBack ? 'Mostrar frente' : 'Virar para verso elemental'}</span>
            </button>
          </div>

          {/* Details & Live Controls */}
          <div className="md:col-span-7 flex flex-col justify-between p-6 gap-5">
            <div className="space-y-4">
              {card.subtitulo ? (
                <p className="text-[14px] text-z-ink3">{card.subtitulo}</p>
              ) : null}

              {card.custo ? (
                <div className="border-y-[2px] border-z-rule py-2.5 text-[14px] text-z-ink2">
                  <span className="text-[13px] text-z-ink3 block mb-0.5">
                    Uso / Custo
                  </span>
                  <RichText
                    text={card.custo}
                    codeBg="rgba(232, 184, 60, 0.14)"
                    codeColor="#e8b83c"
                    codeScale="1em"
                  />
                </div>
              ) : null}

              <div className="text-[15px] leading-[1.6] text-z-paper">
                <RichText
                  text={card.tipo === 'ala' ? card.beneficio || card.efeito : card.efeito}
                  codeBg="rgba(232, 184, 60, 0.14)"
                  codeColor="#e8b83c"
                  codeScale="1em"
                />
              </div>

              {card.tipo === 'ala' && card.preparo ? (
                <div className="pl-3.5 border-l-[4px] border-z-app2 text-[14px] text-z-ink2">
                  <div className="font-anton text-[13px] text-z-app2 mb-0.5">
                    Vantagem de preparação (1×/jornada)
                  </div>
                  <RichText
                    text={card.preparo}
                    codeBg="rgba(232, 184, 60, 0.14)"
                    codeColor="#e8b83c"
                    codeScale="1em"
                  />
                </div>
              ) : null}

              {card.flavor ? (
                <blockquote className="font-typewriter italic text-[14px] leading-[1.45] text-z-ink3 border-l-[3px] border-z-rule pl-3.5">
                  “{card.flavor}”
                </blockquote>
              ) : null}

              {/* Interactive Charges Control */}
              {totalCharges > 0 ? (
                <div className="border-t-[2px] border-z-rule pt-4">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="font-anton text-[15px] text-z-paper">
                      Cargas ao vivo
                    </span>
                    <span className="text-[13px] text-z-ink2 tabular-nums">
                      {totalCharges - chargesUsed} de {totalCharges} disponíveis
                    </span>
                  </div>

                  {card.cargas === 'unico' ? (
                    <button
                      type="button"
                      disabled={!canToggleCharges}
                      onClick={() => onToggleCharge(card, chargesUsed > 0 ? 0 : 1)}
                      className={`w-full py-2 px-3 font-anton text-[14px] border-[2px] ${
                        chargesUsed > 0
                          ? 'border-z-rule bg-z-black text-z-ink3 line-through'
                          : 'border-z-app bg-z-app text-z-black'
                      } ${!canToggleCharges ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {chargesUsed > 0
                        ? 'Item gasto — clique para restaurar'
                        : 'Marcar uso único como gasto'}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      {Array.from({ length: totalCharges }).map((_, idx) => {
                        const used = idx < chargesUsed;
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={!canToggleCharges}
                            onClick={() =>
                              onToggleCharge(
                                card,
                                computeNextChargesUsed(chargesUsed, idx, totalCharges)
                              )
                            }
                            className={`no-hit w-6 h-6 border-[2px] ${
                              used
                                ? 'bg-transparent border-z-empty'
                                : 'bg-z-app border-z-app'
                            } ${!canToggleCharges ? 'opacity-50 cursor-not-allowed' : ''}`}
                            aria-label={`Carga ${idx + 1} (${used ? 'gasta' : 'disponível'})`}
                          />
                        );
                      })}
                    </div>
                  )}
                  {!canToggleCharges ? (
                    <p className="text-[13px] text-z-ink3 mt-2">
                      Apenas o portador ou o Mestre pode alterar as cargas desta carta.
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* DM Quick Controls */}
              {isDmView ? (
                <div className="border-t-[2px] border-z-rule pt-4 space-y-3 text-[13px]">
                  <div className="font-anton text-[15px] text-z-app">Controles do Mestre</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {onQuickAssignOwner ? (
                      <label className="block">
                        <span className="text-z-ink3 block mb-1">Atribuir dono</span>
                        <select
                          value={card.ownerSheetId ?? ''}
                          onChange={(e) =>
                            onQuickAssignOwner(card, e.target.value || null)
                          }
                          className="z-input w-full px-2.5 py-2 text-[13px]"
                        >
                          <option value="">Catálogo geral</option>
                          <option value={GROUP_OWNER_ID}>Grupo (compartilhado)</option>
                          {sheets.map((s) => (
                            <option key={s.id} value={s.id}>
                              {formatSheetLabel(s)}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : null}

                    {onToggleVisibility ? (
                      <div className="flex flex-col justify-end">
                        <button
                          type="button"
                          onClick={() => onToggleVisibility(card)}
                          className={`z-btn ctl-lg w-full gap-1.5 ${
                            isHidden ? 'border-z-app2 text-z-app2' : ''
                          }`}
                        >
                          {isHidden ? (
                            <EyeOff size={14} aria-hidden="true" />
                          ) : (
                            <Eye size={14} aria-hidden="true" />
                          )}
                          <span>
                            {isHidden ? 'Oculta (Só DM)' : 'Visível aos jogadores'}
                          </span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            {isDmView ? (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t-[3px] border-z-rule">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="z-btn ctl-md gap-1.5"
                >
                  {copied ? (
                    <Check size={14} aria-hidden="true" className="text-z-app" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                  <span className="btn-swap-label">
                    <span className={copied ? 'invisible' : undefined}>Copiar card</span>
                    <span className={copied ? undefined : 'invisible'}>Copiado</span>
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  {onDelete ? (
                    <button
                      type="button"
                      onClick={() => onDelete(card)}
                      className="z-btn-ghost ctl-md gap-1.5 text-z-app2"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Excluir</span>
                    </button>
                  ) : null}
                  {onEdit ? (
                    <button
                      type="button"
                      onClick={() => onEdit(card)}
                      className="z-btn-primary ctl-md gap-1.5"
                    >
                      <Pencil size={14} aria-hidden="true" />
                      <span>Editar carta</span>
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
