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
      className="no-print fixed inset-0 z-50 bg-black/80 backdrop-blur-[4px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="inspect-card-title"
        className="dossier-frame dossier-modal-surface animate-dossier-in max-w-3xl w-full max-h-[92dvh] overflow-y-auto text-ink"
      >
        {/* Top elemental rule */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full"
          style={{ backgroundColor: palette.uiAccent }}
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-line">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[13px] text-ink-muted">
              <span
                aria-hidden="true"
                className="w-[6px] h-[6px] rounded-full shrink-0"
                style={{ backgroundColor: palette.uiAccent }}
              />
              <span>
                {CARD_TYPE_LABELS[card.tipo]} · {palette.label} · Dono:{' '}
                <strong className="font-medium text-ink">
                  {getCardOwnerLabel(card, sheets)}
                </strong>
              </span>
            </div>
            <h2
              id="inspect-card-title"
              className="font-display font-semibold text-[30px] leading-[1.08] tracking-[-0.02em] text-ink mt-1 truncate"
            >
              {card.titulo}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar visualização"
            className="btn-ghost p-2 text-ink-muted shrink-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 md:divide-x md:divide-line-subtle">
          {/* Physical Card Preview + Flip */}
          <div className="md:col-span-5 flex flex-col items-center justify-center gap-4 bg-void p-6">
            <button
              type="button"
              onClick={() => setShowBack((v) => !v)}
              title="Clique para virar a carta"
              aria-label={showBack ? 'Mostrar frente da carta' : 'Virar para o verso elemental'}
              className="relative rounded-[2px] overflow-hidden border border-line-strong cursor-pointer transition-transform duration-150 active:scale-[0.98]"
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
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium"
            >
              <FlipHorizontal2 size={14} aria-hidden="true" className="text-ink-muted" />
              <span>{showBack ? 'Mostrar frente' : 'Virar para verso elemental'}</span>
            </button>
          </div>

          {/* Details & Live Controls (separated by 1px rules, zero nested cards) */}
          <div className="md:col-span-7 flex flex-col justify-between p-6 gap-5">
            <div className="space-y-4">
              {card.subtitulo ? (
                <p className="text-[14px] text-ink-muted">{card.subtitulo}</p>
              ) : null}

              {card.custo ? (
                <div className="border-y border-line-subtle py-2.5 text-[14px] text-ink-secondary">
                  <span className="text-[13px] text-ink-muted block mb-0.5">
                    Uso / Custo
                  </span>
                  <RichText
                    text={card.custo}
                    codeBg="rgba(236, 230, 218, 0.08)"
                    codeColor="#ECE6DA"
                    codeScale="1em"
                  />
                </div>
              ) : null}

              <div className="text-[15px] leading-[1.6] text-ink">
                <RichText
                  text={card.tipo === 'ala' ? card.beneficio || card.efeito : card.efeito}
                  codeBg="rgba(236, 230, 218, 0.08)"
                  codeColor="#ECE6DA"
                  codeScale="1em"
                />
              </div>

              {card.tipo === 'ala' && card.preparo ? (
                <div className="pl-3.5 border-l-2 border-brass-line text-[14px] text-ink-secondary">
                  <div className="text-[13px] font-medium text-brass mb-0.5">
                    Vantagem de preparação (1×/jornada)
                  </div>
                  <RichText
                    text={card.preparo}
                    codeBg="rgba(236, 230, 218, 0.08)"
                    codeColor="#ECE6DA"
                    codeScale="1em"
                  />
                </div>
              ) : null}

              {card.flavor ? (
                <blockquote className="font-display italic text-[17px] leading-[1.35] text-ink-muted border-l border-line-strong pl-3.5">
                  “{card.flavor}”
                </blockquote>
              ) : null}

              {/* Interactive Charges Control */}
              {totalCharges > 0 ? (
                <div className="border-t border-line-subtle pt-4">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-[14px] font-medium text-ink">
                      Cargas ao vivo
                    </span>
                    <span className="text-[13px] text-ink-secondary tabular-nums font-medium">
                      {totalCharges - chargesUsed} de {totalCharges} disponíveis
                    </span>
                  </div>

                  {card.cargas === 'unico' ? (
                    <button
                      type="button"
                      disabled={!canToggleCharges}
                      onClick={() => onToggleCharge(card, chargesUsed > 0 ? 0 : 1)}
                      className={`w-full py-2 px-3 rounded-[2px] text-[13px] font-medium border ${
                        chargesUsed > 0
                          ? 'border-line bg-void text-ink-muted'
                          : 'border-crimson-line bg-crimson-wash text-ink'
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
                            className={`w-6 h-6 rounded-[2px] border ${
                              used
                                ? 'bg-crimson border-crimson-line'
                                : 'bg-void border-line-strong [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink'
                            } ${!canToggleCharges ? 'opacity-50 cursor-not-allowed' : ''}`}
                            aria-label={`Carga ${idx + 1} (${used ? 'gasta' : 'disponível'})`}
                          />
                        );
                      })}
                    </div>
                  )}
                  {!canToggleCharges ? (
                    <p className="text-[13px] text-ink-muted mt-2">
                      Apenas o portador ou o Mestre pode alterar as cargas desta carta.
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* DM Quick Controls */}
              {isDmView ? (
                <div className="border-t border-line-subtle pt-4 space-y-3 text-[13px]">
                  <div className="font-medium text-ink">Controles do Mestre</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {onQuickAssignOwner ? (
                      <label className="block">
                        <span className="text-ink-muted block mb-1">Atribuir dono</span>
                        <select
                          value={card.ownerSheetId ?? ''}
                          onChange={(e) =>
                            onQuickAssignOwner(card, e.target.value || null)
                          }
                          className="dossier-input w-full px-2.5 py-2 text-[13px]"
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
                          className={`btn-secondary w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[13px] font-medium ${
                            isHidden ? 'border-brass-line text-brass' : 'text-ink'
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
              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-line">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium"
                >
                  {copied ? (
                    <Check size={14} aria-hidden="true" className="text-[#4E9F6E]" />
                  ) : (
                    <Copy size={14} aria-hidden="true" className="text-ink-muted" />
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
                      className="btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-crimson-text"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Excluir</span>
                    </button>
                  ) : null}
                  {onEdit ? (
                    <button
                      type="button"
                      onClick={() => onEdit(card)}
                      className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium"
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
