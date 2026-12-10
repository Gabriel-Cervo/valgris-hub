import React from 'react';
import type { CardData, CardSize } from '../../types/cards';
import { CARD_TYPE_LABELS, ELEMENT_PALETTES } from './palettes';
import { CardIcon } from './CardIcon';
import { RichText } from './RichText';

interface CardFaceProps {
  card: CardData;
  displaySize?: CardSize;
  /** Optional used charges count (rendered filled only in digital screen previews, never on blank print pips) */
  chargesUsed?: number;
}

const CornerTick: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 7,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 10 10"
    fill="none"
    className="pointer-events-none block"
  >
    <path
      d="M1 8.5V1H8.5"
      stroke={color}
      strokeWidth="1.25"
      strokeOpacity="0.75"
    />
    <polygon
      points="3.5,2.2 4.8,3.5 3.5,4.8 2.2,3.5"
      fill={color}
      fillOpacity="0.65"
    />
  </svg>
);

export const CardFace: React.FC<CardFaceProps> = ({
  card,
  displaySize,
  chargesUsed = 0,
}) => {
  const palette = ELEMENT_PALETTES[card.elemento];
  const size = displaySize ?? card.tamanho;
  const isMini = size === 'mini';
  const isTarot = size === 'tarot';

  const pad = isMini ? '2.9mm' : isTarot ? '4.4mm' : '3.6mm';
  const frameInset = isMini ? '1.7mm' : isTarot ? '2.4mm' : '2.0mm';
  const tickInset = isMini ? '1.2mm' : isTarot ? '1.8mm' : '1.45mm';

  const isLongTitle = card.titulo.length > 16;
  const titleClass = isMini
    ? isLongTitle
      ? 'text-[9.5px] leading-[1.1]'
      : 'text-[10.5px] leading-[1.1]'
    : isTarot
      ? isLongTitle
        ? 'text-[13px] leading-[1.1]'
        : 'text-[14.5px] leading-[1.1]'
      : isLongTitle
        ? 'text-[10.8px] leading-[1.1]'
        : 'text-[12px] leading-[1.1]';

  const effectLen = (card.efeito ?? '').length + (card.flavor ? 40 : 0);
  const bodyClass = isMini
    ? effectLen > 180
      ? 'text-[7.5px] leading-[1.26]'
      : 'text-[8.1px] leading-[1.28]'
    : isTarot
      ? effectLen > 290
        ? 'text-[9.4px] leading-[1.33]'
        : 'text-[10.2px] leading-[1.36]'
      : effectLen > 245
        ? 'text-[8.5px] leading-[1.28]'
        : 'text-[9.2px] leading-[1.32]';

  return (
    <div
      className="w-full h-full relative flex flex-col justify-between overflow-hidden select-none"
      style={{
        backgroundColor: palette.paperBg,
        color: '#1A1B1E',
        padding: pad,
      }}
    >
      {/* Precision outer hairline frame safely inset from trim */}
      <div
        className="absolute pointer-events-none"
        style={{
          inset: frameInset,
          border: `0.75px solid ${palette.border}80`,
          borderRadius: '0.8mm',
        }}
      />

      {/* Corner ticks */}
      <div className="absolute" style={{ top: tickInset, left: tickInset }}>
        <CornerTick color={palette.border} size={isMini ? 6 : 7.5} />
      </div>
      <div
        className="absolute scale-x-[-1]"
        style={{ top: tickInset, right: tickInset }}
      >
        <CornerTick color={palette.border} size={isMini ? 6 : 7.5} />
      </div>
      <div
        className="absolute scale-y-[-1]"
        style={{ bottom: tickInset, left: tickInset }}
      >
        <CornerTick color={palette.border} size={isMini ? 6 : 7.5} />
      </div>
      <div
        className="absolute scale-[-1]"
        style={{ bottom: tickInset, right: tickInset }}
      >
        <CornerTick color={palette.border} size={isMini ? 6 : 7.5} />
      </div>

      {/* ARCHITECTURAL HEADER BAND */}
      <div className="relative z-10">
        <div
          className="rounded-[0.6mm] flex items-center justify-between gap-1.5"
          style={{
            backgroundColor: palette.headerBg,
            color: palette.headerText,
            borderBottom: `1.5px solid ${palette.accent}`,
            padding: isMini ? '1.3mm 1.8mm' : isTarot ? '2mm 2.5mm' : '1.7mm 2.2mm',
          }}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <div
              className="shrink-0 rounded-full flex items-center justify-center"
              style={{
                width: isMini ? '4.2mm' : isTarot ? '6.2mm' : '5mm',
                height: isMini ? '4.2mm' : isTarot ? '6.2mm' : '5mm',
                backgroundColor: 'rgba(255,255,255,0.08)',
                border: '0.6px solid rgba(255,255,255,0.24)',
              }}
            >
              <CardIcon
                name={card.icone}
                size={isMini ? 9 : isTarot ? 13 : 10.5}
                color={palette.headerText}
                strokeWidth={1.9}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div
                className={`font-display font-bold tracking-[0.01em] line-clamp-2 ${titleClass}`}
              >
                {card.titulo}
              </div>
              {card.subtitulo && (
                <div
                  className="truncate opacity-80 font-sans font-medium mt-0.5"
                  style={{ fontSize: isMini ? '6.5px' : isTarot ? '7.6px' : '7px' }}
                >
                  {card.subtitulo}
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0 flex flex-col items-end">
            {card.tipo === 'ritual' && card.circulo && (
              <span
                className="font-sans font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-[2px]"
                style={{
                  fontSize: '6.6px',
                  backgroundColor: 'rgba(255,255,255,0.10)',
                  border: '0.5px solid rgba(255,255,255,0.25)',
                }}
              >
                {card.circulo}
              </span>
            )}
            {card.tipo === 'ala' && (
              <span
                className="font-sans font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[2px]"
                style={{
                  fontSize: '6.6px',
                  backgroundColor: card.ativa ? '#D4A559' : 'rgba(255,255,255,0.10)',
                  color: card.ativa ? '#111215' : palette.headerText,
                  border: card.ativa
                    ? '0.5px solid #E0B56E'
                    : '0.5px solid rgba(255,255,255,0.25)',
                }}
              >
                {card.ativa ? 'Ativa' : 'Ruínas'}
              </span>
            )}
            {card.tipo === 'condicao' && card.codigo && (
              <span
                className="font-sans font-semibold px-1.5 py-0.5 rounded-[2px] tabular-nums"
                style={{
                  fontSize: '6.6px',
                  backgroundColor: 'rgba(255,255,255,0.10)',
                  border: '0.5px solid rgba(255,255,255,0.25)',
                }}
              >
                {card.codigo}
              </span>
            )}
            {card.tipo === 'item' && (
              <span
                className="font-sans font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-[2px]"
                style={{
                  fontSize: '6.6px',
                  backgroundColor: 'rgba(255,255,255,0.10)',
                  border: '0.5px solid rgba(255,255,255,0.25)',
                }}
              >
                {palette.label}
              </span>
            )}
          </div>
        </div>

        {/* RITUAL META STRIP */}
        {card.tipo === 'ritual' && (
          <div className="mt-1.5 font-sans">
            <div
              className="grid grid-cols-3 text-center divide-x"
              style={{
                backgroundColor: palette.tintBg,
                borderTop: `0.6px solid ${palette.border}55`,
                borderBottom: `0.6px solid ${palette.border}55`,
                borderColor: `${palette.border}55`,
                fontSize: isTarot ? '7.6px' : '7px',
              }}
            >
              <div className="py-1 px-1" style={{ borderColor: `${palette.border}45` }}>
                <div
                  className="uppercase tracking-wider text-[6.2px] font-semibold leading-tight"
                  style={{ color: '#64615A' }}
                >
                  Elemento
                </div>
                <div
                  className="font-bold leading-tight mt-0.5"
                  style={{ color: palette.pillText }}
                >
                  {palette.label}
                </div>
              </div>
              <div className="py-1 px-1" style={{ borderColor: `${palette.border}45` }}>
                <div
                  className="uppercase tracking-wider text-[6.2px] font-semibold leading-tight"
                  style={{ color: '#64615A' }}
                >
                  Custo · DT
                </div>
                <div
                  className="font-bold leading-tight mt-0.5 tabular-nums"
                  style={{ color: palette.pillText }}
                >
                  {card.custo ?? '3 PD'} · {card.dt ?? 'DT 7'}
                </div>
              </div>
              <div className="py-1 px-1" style={{ borderColor: `${palette.border}45` }}>
                <div
                  className="uppercase tracking-wider text-[6.2px] font-semibold leading-tight"
                  style={{ color: '#64615A' }}
                >
                  Alcance
                </div>
                <div
                  className="font-bold truncate leading-tight mt-0.5"
                  style={{ color: palette.pillText }}
                >
                  {card.alcance ?? 'Curto'}
                </div>
              </div>
            </div>
            <div
              className="flex items-center justify-between gap-1.5 px-1 py-1"
              style={{
                borderBottom: `0.6px solid ${palette.border}40`,
                fontSize: isTarot ? '7.4px' : '6.9px',
                color: '#3A3B3F',
              }}
            >
              <span className="truncate">
                <strong style={{ color: '#1A1B1E' }}>Execução:</strong>{' '}
                {card.execucao ?? '2 ações (1 c/ símbolo)'}
              </span>
              <span className="shrink-0">
                <strong style={{ color: '#1A1B1E' }}>Duração:</strong>{' '}
                {card.duracao ?? 'Cena'}
              </span>
            </div>
          </div>
        )}

        {/* ITEM COST & CHARGES BAR */}
        {card.tipo === 'item' && (card.custo || card.cargas !== undefined) && (
          <div
            className="mt-1.5 flex items-center justify-between gap-1.5 px-1.5 py-1"
            style={{
              backgroundColor: palette.tintBg,
              borderTop: `0.6px solid ${palette.border}45`,
              borderBottom: `0.6px solid ${palette.border}45`,
              fontSize: isMini ? '6.9px' : '7.4px',
            }}
          >
            <span className="font-sans font-medium leading-tight text-[#2A2B2E] min-w-0">
              <RichText
                text={card.custo ?? 'Equipamento'}
                codeBg={palette.pillBg}
              />
            </span>
            {card.cargas === 'unico' && (
              <span
                className="shrink-0 font-sans font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[2px]"
                style={{
                  fontSize: '6.4px',
                  backgroundColor: chargesUsed > 0 ? '#64615A' : palette.accent,
                  color: '#FFFFFF',
                  textDecoration: chargesUsed > 0 ? 'line-through' : undefined,
                }}
              >
                {chargesUsed > 0 ? 'USADO' : 'USO ÚNICO'}
              </span>
            )}
            {typeof card.cargas === 'number' && card.cargas > 0 && (
              <span
                className="shrink-0 flex items-center gap-0.5"
                title={`${card.cargas} cargas`}
              >
                {Array.from({ length: card.cargas }).map((_, idx) => {
                  const spent = idx < chargesUsed;
                  return (
                    <span
                      key={idx}
                      className="inline-block rounded-full border-[1.1px]"
                      style={{
                        width: '2.4mm',
                        height: '2.4mm',
                        borderColor: palette.headerBg,
                        backgroundColor: spent ? palette.headerBg : '#FFFFFF',
                      }}
                    />
                  );
                })}
              </span>
            )}
          </div>
        )}

        {/* ALA COST HAIRLINE STRIP */}
        {card.tipo === 'ala' && card.custo && (
          <div
            className="mt-1.5 px-2 py-1 font-sans"
            style={{
              backgroundColor: palette.tintBg,
              borderTop: `0.6px solid ${palette.border}45`,
              borderBottom: `0.6px solid ${palette.border}45`,
              fontSize: '7.8px',
            }}
          >
            <strong
              className="uppercase text-[6.6px] tracking-wider mr-1.5"
              style={{ color: '#5E5B54' }}
            >
              Obra / Estado
            </strong>
            <RichText text={card.custo} codeBg={palette.pillBg} />
          </div>
        )}
      </div>

      {/* MAIN BODY CONTENT */}
      <div
        data-card-body="true"
        className="relative z-10 flex-1 flex flex-col justify-start my-1.5 min-h-0 overflow-hidden"
      >
        {card.tipo === 'ala' ? (
          <div className="flex flex-col h-full justify-between gap-2">
            <div className="px-1 pt-0.5">
              <div
                className="font-sans font-bold uppercase tracking-[0.12em] mb-0.5"
                style={{ fontSize: '6.6px', color: palette.headerBg }}
              >
                Benefício Permanente
              </div>
              <div className="font-serif text-[9.4px] leading-[1.34] text-[#1A1B1E]">
                <RichText text={card.beneficio || card.efeito} codeBg={palette.pillBg} />
              </div>
            </div>

            {card.preparo && (
              <div
                className="px-2 py-1.5"
                style={{
                  backgroundColor: palette.tintBg,
                  borderLeft: `2px solid ${palette.accent}`,
                }}
              >
                <div
                  className="font-sans font-bold uppercase tracking-[0.12em] mb-0.5"
                  style={{ fontSize: '6.6px', color: palette.accent }}
                >
                  Vantagem de Preparação (1×/jornada)
                </div>
                <div className="font-serif text-[9px] leading-[1.3] text-[#1A1B1E]">
                  <RichText text={card.preparo} codeBg="rgba(255,255,255,0.8)" />
                </div>
              </div>
            )}

            <div
              className="pt-2 px-1 flex items-center justify-between gap-3"
              style={{
                borderTop: `0.6px solid ${palette.border}50`,
              }}
            >
              <div className="flex-1 min-w-0">
                <div
                  className="font-sans uppercase font-semibold text-[6.5px] tracking-[0.12em]"
                  style={{ color: '#64615A' }}
                >
                  Morador Residente
                </div>
                <div
                  className="border-b mt-3"
                  style={{ borderColor: `${palette.border}80` }}
                />
              </div>
              <div className="shrink-0 text-right">
                <div
                  className="font-sans uppercase font-semibold text-[6.5px] tracking-[0.12em] mb-1.5"
                  style={{ color: '#64615A' }}
                >
                  Relógio de Treino
                </div>
                <div className="flex items-center gap-1 justify-end">
                  {Array.from({ length: card.relogio ?? 4 }).map((_, i) => (
                    <span
                      key={i}
                      className="inline-block rounded-full border-[1.2px]"
                      style={{
                        width: '3.1mm',
                        height: '3.1mm',
                        borderColor: palette.headerBg,
                        backgroundColor: '#FFFFFF',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-between h-full gap-1.5">
            {card.exemplo && (
              <div
                className="font-serif italic text-center py-0.5"
                style={{
                  fontSize: '7.2px',
                  color: palette.accent,
                  borderBottom: `0.5px solid ${palette.border}45`,
                }}
              >
                Molde editável — substitua pelo ritual da mesa
              </div>
            )}

            <div
              className={`font-serif flex-1 ${bodyClass}`}
              style={{
                padding: isMini ? '0.4mm 0.4mm' : '0.8mm 0.8mm',
                color: '#1A1B1E',
              }}
            >
              <RichText text={card.efeito} codeBg={palette.pillBg} />
            </div>

            {card.flavor && (
              <div className="px-0.5">
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  <span
                    className="w-8 h-px"
                    style={{ backgroundColor: `${palette.border}55` }}
                  />
                  <span
                    className="text-[7px] leading-none"
                    style={{ color: palette.accent }}
                  >
                    ✦
                  </span>
                  <span
                    className="w-8 h-px"
                    style={{ backgroundColor: `${palette.border}55` }}
                  />
                </div>
                <div
                  className="font-serif italic text-center"
                  style={{
                    color: '#52504A',
                    fontSize: isMini ? '7px' : isTarot ? '8.5px' : '7.8px',
                    lineHeight: 1.25,
                  }}
                >
                  {card.flavor}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* FOOTER */}
      <div className="relative z-10">
        {card.tipo === 'ritual' ? (
          <div
            className="px-2 py-1 font-sans leading-tight"
            style={{
              backgroundColor: palette.tintBg,
              borderLeft: `2px solid ${palette.accent}`,
              color: '#1E1F23',
              fontSize: isTarot ? '7.1px' : '6.7px',
            }}
          >
            <strong
              className="uppercase tracking-wider font-bold"
              style={{ color: palette.pillText }}
            >
              Pagar com a Vida:
            </strong>{' '}
            sem PD suficiente, zere PD e pague o resto em <strong>PV</strong> + role{' '}
            <strong>1d10</strong> (–1 cumulativo) na Tabela do Preço.
          </div>
        ) : (
          <div
            className="flex items-center justify-between pt-1 font-sans font-semibold uppercase tracking-[0.12em]"
            style={{
              borderTop: `0.5px solid ${palette.border}45`,
              fontSize: isMini ? '6.4px' : '6.6px',
              color: '#64615A',
            }}
          >
            <span>{CARD_TYPE_LABELS[card.tipo]}</span>
            <span style={{ color: palette.accent }}>✦</span>
            <span className="font-display font-semibold tracking-[0.06em]">
              Valgris · Séc. XIII
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
