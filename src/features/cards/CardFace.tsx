import React from 'react';
import type { CardData, CardSize, ElementType } from '../../types/cards';
import { CARD_TYPE_LABELS, ELEMENT_PALETTES } from './palettes';
import { CardIcon } from './CardIcon';
import { RichText } from './RichText';

interface CardFaceProps {
  card: CardData;
  displaySize?: CardSize;
  /** Optional used charges count (rendered filled only in digital screen previews, never on blank print pips) */
  chargesUsed?: number;
}

/** Cor única de destaque por elemento no sistema Zine do Fim (v5). Texto sobre ela é sempre #14110f. */
const ZINE_ELEMENT_ACCENT: Record<ElementType, string> = {
  mundano: '#e8b83c',
  sangue: '#d65a6e',
  morte: '#bfb3a0',
  conhecimento: '#e8b83c',
  energia: '#5a9ec4',
  medo: '#eee4d2',
};

export const CardFace: React.FC<CardFaceProps> = ({
  card,
  displaySize,
  chargesUsed = 0,
}) => {
  const palette = ELEMENT_PALETTES[card.elemento];
  const accent = ZINE_ELEMENT_ACCENT[card.elemento] ?? '#e8b83c';
  const size = displaySize ?? card.tamanho;
  const isMini = size === 'mini';
  const isTarot = size === 'tarot';

  const pad = isMini ? '2.6mm' : isTarot ? '4.0mm' : '3.2mm';
  const frameInset = isMini ? '1.3mm' : isTarot ? '2.0mm' : '1.6mm';

  const isLongTitle = card.titulo.length > 16;
  const titleClass = isMini
    ? isLongTitle
      ? 'text-[10px] leading-[1.08]'
      : 'text-[11px] leading-[1.08]'
    : isTarot
      ? isLongTitle
        ? 'text-[13.5px] leading-[1.08]'
        : 'text-[15.5px] leading-[1.08]'
      : isLongTitle
        ? 'text-[11.2px] leading-[1.08]'
        : 'text-[12.8px] leading-[1.08]';

  const effectLen = (card.efeito ?? '').length + (card.flavor ? 40 : 0);
  // Texto do corpo o maior possível: textos curtos ganham corpo grande (legível no celular),
  // textos longos descem de degrau para caber na carta.
  const bodyClass = isMini
    ? effectLen > 220
      ? 'text-[8px] leading-[1.28]'
      : effectLen > 120
        ? 'text-[9.4px] leading-[1.3]'
        : 'text-[10.6px] leading-[1.32]'
    : isTarot
      ? effectLen > 380
        ? 'text-[10px] leading-[1.32]'
        : effectLen > 260
          ? 'text-[11.4px] leading-[1.34]'
          : effectLen > 150
            ? 'text-[13px] leading-[1.36]'
            : 'text-[14.5px] leading-[1.38]'
      : effectLen > 300
        ? 'text-[9px] leading-[1.28]'
        : effectLen > 230
          ? 'text-[10px] leading-[1.3]'
          : effectLen > 150
            ? 'text-[11.4px] leading-[1.32]'
            : effectLen > 90
              ? 'text-[12.6px] leading-[1.34]'
              : 'text-[13.6px] leading-[1.36]';

  return (
    <div
      className="texto-fixo relative flex h-full w-full select-none flex-col justify-between overflow-hidden"
      style={{
        backgroundColor: '#14110f',
        color: '#eee4d2',
        padding: pad,
        fontFamily: 'var(--font-typewriter)',
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
      }}
    >
      {/* Moldura reta dura de recorte (raio 0) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          inset: frameInset,
          border: '1.5px solid #342d26',
        }}
      />

      {/* CABEÇALHO BLOCO COLADO ZINE */}
      <div className="relative z-10">
        <div
          className="flex items-center justify-between gap-1.5"
          style={{
            backgroundColor: accent,
            color: '#14110f',
            border: '1.5px solid #14110f',
            boxShadow: '2px 2px 0 #000000',
            padding: isMini ? '1.2mm 1.6mm' : isTarot ? '1.9mm 2.3mm' : '1.6mm 2.0mm',
          }}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <div
              className="flex shrink-0 items-center justify-center"
              style={{
                width: isMini ? '4.4mm' : isTarot ? '6.2mm' : '5.2mm',
                height: isMini ? '4.4mm' : isTarot ? '6.2mm' : '5.2mm',
                backgroundColor: '#14110f',
                border: '1px solid #14110f',
              }}
            >
              <CardIcon
                name={card.icone}
                size={isMini ? 9 : isTarot ? 13 : 10.5}
                color={accent}
                strokeWidth={2}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div
                className={`font-anton line-clamp-2 uppercase tracking-[0.02em] ${titleClass}`}
                style={{ color: '#14110f' }}
              >
                {card.titulo}
              </div>
              {card.subtitulo && (
                <div
                  className="mt-0.5 truncate font-typewriter"
                  style={{
                    fontSize: isMini ? '7px' : isTarot ? '8.6px' : '8px',
                    color: '#14110f',
                    opacity: 0.85,
                  }}
                >
                  {card.subtitulo}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end">
            {card.tipo === 'ritual' && card.circulo && (
              <span
                className="font-anton uppercase tracking-[0.04em]"
                style={{
                  fontSize: '8px',
                  padding: '2px 6px',
                  backgroundColor: '#14110f',
                  color: accent,
                }}
              >
                {card.circulo}
              </span>
            )}
            {card.tipo === 'ala' && (
              <span
                className="font-anton uppercase tracking-[0.04em]"
                style={{
                  fontSize: '8px',
                  padding: '2px 6px',
                  backgroundColor: '#14110f',
                  color: card.ativa ? '#e8b83c' : '#bfb3a0',
                }}
              >
                {card.ativa ? 'Ativa' : 'Ruínas'}
              </span>
            )}
            {card.tipo === 'condicao' && card.codigo && (
              <span
                className="font-anton tabular-nums"
                style={{
                  fontSize: '8px',
                  padding: '2px 6px',
                  backgroundColor: '#14110f',
                  color: accent,
                }}
              >
                {card.codigo}
              </span>
            )}
            {card.tipo === 'item' && (
              <span
                className="font-anton uppercase tracking-[0.04em]"
                style={{
                  fontSize: isMini ? '7.2px' : '8.6px',
                  padding: '2px 6px',
                  backgroundColor: '#14110f',
                  color: '#eee4d2',
                }}
              >
                {palette.label}
              </span>
            )}
          </div>
        </div>

        {/* RITUAL META STRIP */}
        {card.tipo === 'ritual' && (
          <div className="mt-1.5">
            <div
              className="grid grid-cols-3 divide-x text-center"
              style={{
                backgroundColor: '#1d1915',
                borderTop: '1.5px solid #342d26',
                borderBottom: '1.5px solid #342d26',
                borderColor: '#342d26',
                fontSize: isTarot ? '7.4px' : '6.8px',
              }}
            >
              <div className="px-1 py-1" style={{ borderColor: '#342d26' }}>
                <div
                  className="font-typewriter text-[7.2px] uppercase leading-tight"
                  style={{ color: '#9b8f7b' }}
                >
                  Elemento
                </div>
                <div
                  className="font-anton mt-0.5 uppercase leading-tight"
                  style={{ color: accent }}
                >
                  {palette.label}
                </div>
              </div>
              <div className="px-1 py-1" style={{ borderColor: '#342d26' }}>
                <div
                  className="font-typewriter text-[7.2px] uppercase leading-tight"
                  style={{ color: '#9b8f7b' }}
                >
                  Custo · DT
                </div>
                <div
                  className="font-anton mt-0.5 leading-tight tabular-nums"
                  style={{ color: '#eee4d2' }}
                >
                  {card.custo ?? '3 PD'} · {card.dt ?? 'DT 7'}
                </div>
              </div>
              <div className="px-1 py-1" style={{ borderColor: '#342d26' }}>
                <div
                  className="font-typewriter text-[7.2px] uppercase leading-tight"
                  style={{ color: '#9b8f7b' }}
                >
                  Alcance
                </div>
                <div
                  className="font-anton mt-0.5 truncate uppercase leading-tight"
                  style={{ color: '#eee4d2' }}
                >
                  {card.alcance ?? 'Curto'}
                </div>
              </div>
            </div>
            <div
              className="flex items-center justify-between gap-1.5 px-1 py-1 font-typewriter"
              style={{
                borderBottom: '1.5px solid #342d26',
                fontSize: isTarot ? '8.2px' : '7.8px',
                color: '#bfb3a0',
              }}
            >
              <span className="truncate">
                <span className="font-anton uppercase" style={{ color: '#eee4d2' }}>
                  Execução:
                </span>{' '}
                {card.execucao ?? '2 ações (1 c/ símbolo)'}
              </span>
              <span className="shrink-0">
                <span className="font-anton uppercase" style={{ color: '#eee4d2' }}>
                  Duração:
                </span>{' '}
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
              backgroundColor: '#1d1915',
              borderTop: '1.5px solid #342d26',
              borderBottom: '1.5px solid #342d26',
              fontSize: isMini ? '7.6px' : '8.8px',
            }}
          >
            <span className="min-w-0 font-typewriter leading-tight text-[#bfb3a0]">
              <RichText
                text={card.custo ?? 'Equipamento'}
                codeBg="#1f1f1f"
                codeColor={accent}
              />
            </span>
            {card.cargas === 'unico' && (
              <span
                className="font-anton shrink-0 uppercase tracking-[0.04em]"
                style={{
                  fontSize: '8px',
                  padding: '2px 6px',
                  backgroundColor: chargesUsed > 0 ? '#342d26' : accent,
                  color: chargesUsed > 0 ? '#9b8f7b' : '#14110f',
                  textDecoration: chargesUsed > 0 ? 'line-through' : undefined,
                }}
              >
                {chargesUsed > 0 ? 'USADO' : 'USO ÚNICO'}
              </span>
            )}
            {typeof card.cargas === 'number' && card.cargas > 0 && (
              <span
                className="flex shrink-0 items-center gap-1"
                title={`${card.cargas} cargas`}
              >
                {Array.from({ length: card.cargas }).map((_, idx) => {
                  const spent = idx < chargesUsed;
                  return (
                    <span
                      key={idx}
                      className="inline-block"
                      style={{
                        width: '2.4mm',
                        height: '2.4mm',
                        border: `1.5px solid ${accent}`,
                        backgroundColor: spent ? accent : '#14110f',
                      }}
                    />
                  );
                })}
              </span>
            )}
          </div>
        )}

        {/* ALA COST STRIP */}
        {card.tipo === 'ala' && card.custo && (
          <div
            className="mt-1.5 px-2 py-1 font-typewriter"
            style={{
              backgroundColor: '#1d1915',
              borderTop: '1.5px solid #342d26',
              borderBottom: '1.5px solid #342d26',
              fontSize: '7.4px',
              color: '#eee4d2',
            }}
          >
            <span
              className="font-anton mr-1.5 text-[6.8px] uppercase tracking-[0.05em]"
              style={{ color: accent }}
            >
              Obra / Estado
            </span>
            <RichText text={card.custo} codeBg="#1f1f1f" codeColor={accent} />
          </div>
        )}
      </div>

      {/* CORPO PRINCIPAL */}
      <div
        data-card-body="true"
        className="relative z-10 my-1.5 flex min-h-0 flex-1 flex-col justify-start overflow-hidden"
      >
        {card.tipo === 'ala' ? (
          <div className="flex h-full flex-col justify-between gap-2">
            <div className="px-1 pt-0.5">
              <div
                className="font-anton mb-0.5 uppercase tracking-[0.06em]"
                style={{ fontSize: '7px', color: accent }}
              >
                Benefício Permanente
              </div>
              <div className="font-typewriter text-[8.6px] leading-[1.36] text-[#eee4d2]">
                <RichText
                  text={card.beneficio || card.efeito}
                  codeBg="#1c1c1c"
                  codeColor={accent}
                />
              </div>
            </div>

            {card.preparo && (
              <div
                className="px-2 py-1.5"
                style={{
                  backgroundColor: '#1d1915',
                  borderLeft: `3px solid ${accent}`,
                }}
              >
                <div
                  className="font-anton mb-0.5 uppercase tracking-[0.06em]"
                  style={{ fontSize: '7px', color: accent }}
                >
                  Vantagem de Preparação (1×/jornada)
                </div>
                <div className="font-typewriter text-[8.3px] leading-[1.32] text-[#eee4d2]">
                  <RichText text={card.preparo} codeBg="#14110f" codeColor={accent} />
                </div>
              </div>
            )}

            <div
              className="flex items-center justify-between gap-3 px-1 pt-2"
              style={{
                borderTop: '1.5px solid #342d26',
              }}
            >
              <div className="min-w-0 flex-1">
                <div
                  className="font-anton text-[6.8px] uppercase tracking-[0.06em]"
                  style={{ color: '#9b8f7b' }}
                >
                  Morador Residente
                </div>
                <div className="mt-3 border-b-2" style={{ borderColor: '#9b8f7b' }} />
              </div>
              <div className="shrink-0 text-right">
                <div
                  className="font-anton mb-1.5 text-[6.8px] uppercase tracking-[0.06em]"
                  style={{ color: '#9b8f7b' }}
                >
                  Relógio de Treino
                </div>
                <div className="flex items-center justify-end gap-1">
                  {Array.from({ length: card.relogio ?? 4 }).map((_, i) => (
                    <span
                      key={i}
                      className="inline-block"
                      style={{
                        width: '3mm',
                        height: '3mm',
                        border: `1.5px solid ${accent}`,
                        backgroundColor: '#14110f',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col justify-between gap-1.5">
            {card.exemplo && (
              <div
                className="py-0.5 text-center font-typewriter italic"
                style={{
                  fontSize: '7px',
                  color: accent,
                  borderBottom: '1px solid #342d26',
                }}
              >
                Molde editável — substitua pelo ritual da mesa
              </div>
            )}

            <div
              className={`font-typewriter flex-1 ${bodyClass}`}
              style={{
                padding: isMini ? '0.4mm 0.4mm' : '0.8mm 0.8mm',
                color: '#eee4d2',
              }}
            >
              <RichText text={card.efeito} codeBg="#1c1c1c" codeColor={accent} />
            </div>

            {card.flavor && (
              <div className="px-0.5">
                <div className="mb-1 flex items-center justify-center gap-1.5">
                  <span className="h-[1.5px] w-8" style={{ backgroundColor: '#342d26' }} />
                  <span className="text-[7px] leading-none" style={{ color: accent }}>
                    ◆
                  </span>
                  <span className="h-[1.5px] w-8" style={{ backgroundColor: '#342d26' }} />
                </div>
                <div
                  className="text-center font-typewriter italic"
                  style={{
                    color: '#bfb3a0',
                    fontSize: isMini ? '7.6px' : isTarot ? '9.6px' : '8.8px',
                    lineHeight: 1.28,
                  }}
                >
                  {card.flavor}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* RODAPÉ ZINE */}
      <div className="relative z-10">
        {card.tipo === 'ritual' ? (
          <div
            className="px-2 py-1 font-typewriter leading-tight"
            style={{
              backgroundColor: '#1d1915',
              borderLeft: `3px solid ${accent}`,
              color: '#bfb3a0',
              fontSize: isTarot ? '8px' : '7.6px',
            }}
          >
            <span
              className="font-anton uppercase tracking-[0.04em]"
              style={{ color: accent }}
            >
              Pagar com a Vida:
            </span>{' '}
            sem PD suficiente, zere PD e pague o resto em{' '}
            <span style={{ color: '#eee4d2' }}>PV</span> + role{' '}
            <span style={{ color: '#eee4d2' }}>1d10</span> (–1 cumulativo) na Tabela do Preço.
          </div>
        ) : (
          <div
            className="flex items-center justify-between pt-1"
            style={{
              borderTop: '1.5px solid #342d26',
              fontSize: isMini ? '7.4px' : '8.2px',
            }}
          >
            <span
              className="font-anton uppercase tracking-[0.06em]"
              style={{ color: '#9b8f7b' }}
            >
              {CARD_TYPE_LABELS[card.tipo]}
            </span>
            <span style={{ color: accent }}>◆</span>
            <span
              className="font-gothic"
              style={{ color: '#eee4d2', fontSize: isMini ? '8.5px' : '9.5px', lineHeight: 1 }}
            >
              Valgris · Séc. XIII
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
