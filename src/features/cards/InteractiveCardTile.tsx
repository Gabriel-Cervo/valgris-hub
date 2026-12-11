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
      className={`relative flex flex-col border-[3px] bg-[#111111] overflow-hidden transition-[border-color,box-shadow] duration-150 ${
        isHidden ? 'border-z-app2' : 'border-z-rule'
      } [@media(hover:hover)_and_(pointer:fine)]:hover:border-z-app [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[4px_4px_0_#ffe600]`}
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
        <button
          type="button"
          onClick={() => onInspect(card)}
          className="relative z-10 flex-1 min-h-[312px] flex flex-col justify-between p-4 text-left cursor-pointer"
        >
          <div>
            {/* Top metadata line: type + elemental .z-tag + owner/DM badge */}
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b-[2px] border-z-rule text-[13px]">
              <span className="inline-flex items-center gap-2 min-w-0">
                <span className="font-anton text-[13px] text-z-ink3 truncate">
                  {CARD_TYPE_LABELS[card.tipo]}
                </span>
                {card.elemento !== 'mundano' ? (
                  <span
                    className="z-tag px-1.5 py-0 text-[13px]"
                    style={{
                      backgroundColor: palette.uiAccent,
                      borderColor: palette.uiAccent,
                      color: '#0b0b0b',
                    }}
                  >
                    {palette.label}
                  </span>
                ) : null}
              </span>

              <span className="inline-flex items-center gap-1.5 shrink-0 truncate max-w-[140px]">
                {isHidden && isDmView ? (
                  <span className="font-anton text-[13px] text-z-app2">Só DM</span>
                ) : null}
                {isHidden && isDmView && ownerLabel !== 'Catálogo Geral' ? (
                  <span className="text-z-ink3" aria-hidden="true">
                    ·
                  </span>
                ) : null}
                {!(isHidden && isDmView && ownerLabel === 'Catálogo Geral') ? (
                  <span
                    className={`truncate text-[13px] ${
                      isGroup
                        ? 'text-z-app'
                        : ownerLabel === 'Catálogo Geral'
                          ? 'text-z-ink3'
                          : 'text-z-ink2'
                    }`}
                  >
                    {ownerLabel === 'Catálogo Geral' ? 'Catálogo' : ownerLabel}
                  </span>
                ) : null}
              </span>
            </div>

            {/* Title + icon */}
            <div className="mt-3 flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <CardIcon
                  name={card.icone}
                  size={18}
                  strokeWidth={1.8}
                  className="shrink-0 mt-[3px] text-z-app"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-anton text-[22px] leading-[1.1] text-z-paper line-clamp-2">
                    {card.titulo}
                  </h3>
                  {card.subtitulo ? (
                    <p className="text-[13px] text-z-ink3 truncate mt-0.5">
                      {card.subtitulo}
                    </p>
                  ) : null}
                </div>
              </div>

              {card.tipo === 'ritual' && card.circulo ? (
                <span className="shrink-0 font-anton text-[13px] text-z-app">
                  {card.circulo}
                </span>
              ) : null}
              {card.tipo === 'ala' ? (
                <span
                  className={`shrink-0 font-anton text-[13px] ${
                    card.ativa ? 'text-z-app' : 'text-z-ink3'
                  }`}
                >
                  {card.ativa ? 'Ativa' : 'Ruínas'}
                </span>
              ) : null}
              {card.tipo === 'condicao' && card.codigo ? (
                <span className="shrink-0 font-anton text-[13px] text-z-ink3 tabular-nums">
                  {card.codigo}
                </span>
              ) : null}
            </div>

            {/* Ritual or Cost strip */}
            {card.tipo === 'ritual' ? (
              <div className="mt-3 grid grid-cols-3 divide-x-[2px] divide-z-rule border-y-[2px] border-z-rule py-2 text-center text-[13px]">
                <div className="px-1">
                  <div className="text-z-ink3">Custo · DT</div>
                  <div className="font-anton text-z-app tabular-nums">
                    {card.custo ?? '3 PD'} · {card.dt ?? 'DT 7'}
                  </div>
                </div>
                <div className="px-1 min-w-0">
                  <div className="text-z-ink3">Alcance</div>
                  <div className="text-z-paper truncate">
                    {card.alcance ?? 'Curto'}
                  </div>
                </div>
                <div className="px-1 min-w-0">
                  <div className="text-z-ink3">Duração</div>
                  <div className="text-z-paper truncate">
                    {card.duracao ?? 'Cena'}
                  </div>
                </div>
              </div>
            ) : card.custo ? (
              <div className="mt-3 border-y-[2px] border-z-rule py-2 text-[13px] text-z-ink2 leading-[1.4]">
                <RichText
                  text={card.custo}
                  codeBg="rgba(255, 230, 0, 0.14)"
                  codeColor="#ffe600"
                  codeScale="1em"
                />
              </div>
            ) : null}
          </div>

          {/* Rule Body */}
          <div className="my-3.5 flex-1 text-[14px] leading-[1.55] text-z-ink2">
            {card.tipo === 'ala' ? (
              <div className="space-y-2.5">
                <div>
                  <div className="font-anton text-[14px] text-z-paper mb-0.5">
                    Benefício permanente
                  </div>
                  <p className="line-clamp-3">
                    <RichText
                      text={card.beneficio || card.efeito}
                      codeBg="rgba(255, 230, 0, 0.14)"
                      codeColor="#ffe600"
                      codeScale="1em"
                    />
                  </p>
                </div>
                {card.preparo ? (
                  <div className="pl-3 border-l-[3px] border-z-app2">
                    <div className="font-anton text-[13px] text-z-app2 mb-0.5">
                      Preparo (1×/jornada)
                    </div>
                    <p className="line-clamp-2 text-[14px] text-z-ink2">
                      <RichText
                        text={card.preparo}
                        codeBg="rgba(255, 230, 0, 0.14)"
                        codeColor="#ffe600"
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
                  codeBg="rgba(255, 230, 0, 0.14)"
                  codeColor="#ffe600"
                  codeScale="1em"
                />
              </p>
            )}
          </div>

          {/* Flavor Quote (EB Garamond nas cartas) */}
          {card.flavor ? (
            <p className="font-serif italic text-[15px] leading-[1.35] text-z-ink3 border-t-[2px] border-z-rule pt-2.5 line-clamp-2">
              “{card.flavor}”
            </p>
          ) : null}
        </button>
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
