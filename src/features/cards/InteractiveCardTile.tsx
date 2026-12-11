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
import { CARD_TYPE_LABELS, ELEMENT_PALETTES } from './palettes';
import {
  computeNextChargesUsed,
  getCardOwnerLabel,
  getTotalCharges,
  isGroupCard,
} from './cardLogic';
import { CardIcon } from './CardIcon';
import { RichText } from './RichText';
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

  const palette = ELEMENT_PALETTES[card.elemento];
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
      className={`relative flex flex-col rounded-[4px] border bg-canvas/85 overflow-hidden transition-[border-color,box-shadow] duration-150 ease ${
        isHidden ? 'border-brass-line' : 'border-line'
      } [@media(hover:hover)_and_(pointer:fine)]:hover:border-line-strong [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_12px_24px_-10px_rgba(0,0,0,0.6)]`}
    >
      {/* Top 2px elemental hairline (flat, zero glow) */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full shrink-0"
        style={{ backgroundColor: palette.uiAccent }}
      />

      {/* Subtle printed card inner hairline frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[6px] top-[8px] bottom-[6px] border border-line-subtle rounded-[1px]"
      />

      {/* Card Face or Real Elemental Back */}
      {flipped ? (
        <button
          type="button"
          onClick={() => setFlipped(false)}
          title="Clique para voltar à frente da carta"
          className="relative z-10 flex-1 min-h-[312px] flex flex-col items-center justify-center gap-3 p-5 bg-void text-left cursor-pointer"
        >
          <div
            className="relative rounded-[2px] overflow-hidden border border-line-strong"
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
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary">
            <RotateCcw size={13} aria-hidden="true" />
            <span>Voltar para a frente</span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onInspect(card)}
          className="relative z-10 flex-1 min-h-[312px] flex flex-col justify-between p-4 text-left cursor-pointer"
        >
          <div>
            {/* Single clean top metadata line (no stacked pills) */}
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line-subtle text-[13px]">
              <span className="inline-flex items-center gap-1.5 min-w-0 text-ink-muted">
                <span
                  aria-hidden="true"
                  className="inline-block w-[6px] h-[6px] rounded-full shrink-0"
                  style={{ backgroundColor: palette.uiAccent }}
                />
                <span className="truncate">
                  {CARD_TYPE_LABELS[card.tipo]}
                  {card.elemento !== 'mundano' ? ` · ${palette.label}` : ''}
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5 shrink-0 truncate max-w-[140px]">
                {isHidden && isDmView ? (
                  <span className="font-medium text-brass">Só DM</span>
                ) : null}
                {isHidden && isDmView && ownerLabel !== 'Catálogo Geral' ? (
                  <span className="text-ink-faint" aria-hidden="true">
                    ·
                  </span>
                ) : null}
                {!(isHidden && isDmView && ownerLabel === 'Catálogo Geral') ? (
                  <span
                    className={`truncate ${
                      isGroup
                        ? 'text-ink font-medium'
                        : ownerLabel === 'Catálogo Geral'
                          ? 'text-ink-muted'
                          : 'text-ink-secondary font-medium'
                    }`}
                  >
                    {ownerLabel === 'Catálogo Geral' ? 'Catálogo' : ownerLabel}
                  </span>
                ) : null}
              </span>
            </div>

            {/* Title + bare engraved icon */}
            <div className="mt-3 flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <CardIcon
                  name={card.icone}
                  size={17}
                  strokeWidth={1.7}
                  className="shrink-0 mt-[3px] text-ink-secondary"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-display font-semibold text-[21px] leading-[1.12] tracking-[-0.015em] text-ink line-clamp-2">
                    {card.titulo}
                  </h3>
                  {card.subtitulo ? (
                    <p className="text-[13px] text-ink-muted truncate mt-0.5">
                      {card.subtitulo}
                    </p>
                  ) : null}
                </div>
              </div>

              {card.tipo === 'ritual' && card.circulo ? (
                <span className="shrink-0 text-[13px] font-medium text-ink-muted">
                  {card.circulo}
                </span>
              ) : null}
              {card.tipo === 'ala' ? (
                <span
                  className={`shrink-0 text-[13px] font-medium ${
                    card.ativa ? 'text-[#4E9F6E]' : 'text-ink-muted'
                  }`}
                >
                  {card.ativa ? 'Ativa' : 'Ruínas'}
                </span>
              ) : null}
              {card.tipo === 'condicao' && card.codigo ? (
                <span className="shrink-0 text-[13px] font-medium text-ink-muted tabular-nums">
                  {card.codigo}
                </span>
              ) : null}
            </div>

            {/* Ritual or Cost 1px ruled strip (zero nested dark boxes) */}
            {card.tipo === 'ritual' ? (
              <div className="mt-3 grid grid-cols-3 divide-x divide-line-subtle border-y border-line-subtle py-2 text-center text-[13px]">
                <div className="px-1">
                  <div className="text-ink-muted">Custo · DT</div>
                  <div className="font-medium text-ink tabular-nums">
                    {card.custo ?? '3 PD'} · {card.dt ?? 'DT 7'}
                  </div>
                </div>
                <div className="px-1 min-w-0">
                  <div className="text-ink-muted">Alcance</div>
                  <div className="font-medium text-ink truncate">
                    {card.alcance ?? 'Curto'}
                  </div>
                </div>
                <div className="px-1 min-w-0">
                  <div className="text-ink-muted">Duração</div>
                  <div className="font-medium text-ink truncate">
                    {card.duracao ?? 'Cena'}
                  </div>
                </div>
              </div>
            ) : card.custo ? (
              <div className="mt-3 border-y border-line-subtle py-2 text-[13px] text-ink-secondary leading-[1.4]">
                <RichText
                  text={card.custo}
                  codeBg="rgba(236, 230, 218, 0.08)"
                  codeColor="#ECE6DA"
                  codeScale="1em"
                />
              </div>
            ) : null}
          </div>

          {/* Rule Body */}
          <div className="my-3.5 flex-1 text-[14px] leading-[1.55] text-ink-secondary">
            {card.tipo === 'ala' ? (
              <div className="space-y-2.5">
                <div>
                  <div className="text-[13px] font-medium text-ink mb-0.5">
                    Benefício permanente
                  </div>
                  <p className="line-clamp-3">
                    <RichText
                      text={card.beneficio || card.efeito}
                      codeBg="rgba(236, 230, 218, 0.08)"
                      codeColor="#ECE6DA"
                      codeScale="1em"
                    />
                  </p>
                </div>
                {card.preparo ? (
                  <div className="pl-3 border-l-2 border-brass-line">
                    <div className="text-[13px] font-medium text-brass mb-0.5">
                      Preparo (1×/jornada)
                    </div>
                    <p className="line-clamp-2 text-[14px] text-ink-secondary">
                      <RichText
                        text={card.preparo}
                        codeBg="rgba(236, 230, 218, 0.08)"
                        codeColor="#ECE6DA"
                        codeScale="1em"
                      />
                    </p>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="line-clamp-5">
                <RichText
                  text={card.efeito}
                  codeBg="rgba(236, 230, 218, 0.08)"
                  codeColor="#ECE6DA"
                  codeScale="1em"
                />
              </p>
            )}
          </div>

          {/* Flavor Quote (EB Garamond nas cartas) */}
          {card.flavor ? (
            <p className="font-serif italic text-[15px] leading-[1.35] text-ink-muted border-t border-line-subtle pt-2.5 line-clamp-2">
              “{card.flavor}”
            </p>
          ) : null}
        </button>
      )}

      {/* Interactive Charges Bar (0ms instant toggle) */}
      {totalCharges > 0 ? (
        <div className="relative z-10 px-4 py-2.5 border-t border-line-subtle flex items-center justify-between gap-2">
          <span className="text-[13px] text-ink-muted">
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
              className={`px-2.5 py-1 rounded-[2px] text-[13px] font-medium tabular-nums border ${
                isSpentSingle
                  ? 'border-line text-ink-muted line-through'
                  : 'border-crimson-line bg-crimson-wash text-ink'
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
                      {/* Alvo de 24px (WCAG 2.2), desenho de 16px */}
                      <span
                        aria-hidden="true"
                        className={`h-4 w-4 rounded-[2px] border ${
                          isUsed
                            ? 'bg-crimson border-crimson-line'
                            : 'bg-void border-line-strong [@media(hover:hover)_and_(pointer:fine)]:group-hover/pip:border-ink'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="text-[13px] font-medium tabular-nums text-ink">
                {totalCharges - chargesUsed}/{totalCharges}
              </span>
            </div>
          )}
        </div>
      ) : null}

      {/* Utility Footer */}
      <div className="card-tile-footer relative z-10 border-t border-line-subtle px-3 py-2">
        <div className="flex min-w-0 items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setFlipped((v) => !v)}
            aria-label={flipped ? 'Frente' : 'Verso'}
            className="btn-ghost ctl-sm shrink-0 gap-1.5"
            title="Virar carta para ver o verso elemental"
          >
            <FlipHorizontal2 size={13} aria-hidden="true" className="text-ink-muted" />
            <span className="card-tile-label" aria-hidden="true">{flipped ? 'Frente' : 'Verso'}</span>
          </button>
          <button
            type="button"
            onClick={() => onInspect(card)}
            aria-label="Inspecionar"
            className="btn-ghost ctl-sm shrink-0 gap-1.5"
            title="Abrir visualizador detalhado"
          >
            <Maximize2 size={13} aria-hidden="true" className="text-ink-muted" />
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
                className={`btn-ghost p-1.5 ${
                  isHidden ? 'text-brass' : 'text-ink-muted'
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
                className="btn-ghost p-1.5 text-ink-muted"
              >
                {copied ? (
                  <Check size={14} aria-hidden="true" className="text-[#4E9F6E]" />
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
                className="btn-ghost ctl-sm text-ink-muted"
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
                className="btn-ghost p-1.5 text-ink-secondary"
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
