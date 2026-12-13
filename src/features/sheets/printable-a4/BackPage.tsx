import React from 'react';
import type { CardData, CharacterSheet } from '../../../types';
import { InlineMarkdown } from '../InlineMarkdown';
import {
  MAX_BOND_POINTS,
  getCardMaxCharges,
  getVisiblePersonalClocks,
  isRelationNegative,
} from '../sheet-utils';

interface BackPageProps {
  sheet: CharacterSheet;
  accent: string;
  /** Itens do alforge que não couberam na frente. */
  alforgeSpill?: CardData[];
}

const PAPER = '#eee4d2';
const INK2 = '#bfb3a0';
const LINE = '#9b8f7b';
const RULE = '#342d26';
const ROSE = '#d65a6e';
const GEAR = '#e8b83c';

/** Vínculos e relógios em branco para anotar à mão: completa até um mínimo, sempre deixando 1. */
const MIN_BOND_ROWS = 5;
const MIN_CLOCK_ROWS = 4;
const BLANK_CLOCK_SEGMENTS = 6;

const ruledLines = `repeating-linear-gradient(to bottom, transparent 0, transparent 22px, ${LINE} 22px, ${LINE} 24px)`;

const sectionTitle = (accent: string): React.CSSProperties => ({
  margin: 0,
  fontFamily: 'var(--font-gothic)',
  fontSize: '34px',
  fontWeight: 700,
  color: accent,
  lineHeight: 1,
});

const Box: React.FC<{ color: string; size?: number }> = ({ color, size = 14 }) => (
  <span
    style={{
      display: 'inline-block',
      width: `${size}px`,
      height: `${size}px`,
      border: `2px solid ${color}`,
      flexShrink: 0,
    }}
  />
);

/**
 * Verso da folha A4 (segunda página, paisagem): história e notas públicas com pautas,
 * vínculos com os 3 pontos vazados e relógios pessoais vazados, mais linhas em branco.
 * NUNCA inclui `dmNotes`, `secretNotes` nem o diário privado.
 */
export const BackPage: React.FC<BackPageProps> = ({ sheet, accent, alforgeSpill = [] }) => {
  const clocks = getVisiblePersonalClocks(sheet.clocks);
  const notes = sheet.publicNotes?.trim() ?? '';
  const blankBonds = Math.max(1, MIN_BOND_ROWS - sheet.relations.length);
  const blankClocks = Math.max(1, MIN_CLOCK_ROWS - clocks.length);

  return (
    <article
      className="a4-sheet-zine"
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: '22px 24px 20px',
        fontFamily: 'var(--font-typewriter)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          borderBottom: `3px solid ${RULE}`,
          paddingBottom: '6px',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-gothic)',
            fontSize: '40px',
            fontWeight: 700,
            color: PAPER,
            lineHeight: 1,
          }}
        >
          {sheet.name}
        </span>
        <span
          style={{
            fontFamily: 'var(--font-anton)',
            fontSize: '15px',
            textTransform: 'uppercase',
            color: accent,
          }}
        >
          verso · {sheet.profile} · {sheet.vocation}
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 400px',
          gap: '28px',
          flex: 1,
          minHeight: 0,
          marginTop: '12px',
        }}
      >
        {/* Esquerda: história e notas (texto público) + pautas no que sobra */}
        <section style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <h2 style={sectionTitle(accent)}>história e notas</h2>
          {notes ? (
            <div
              style={{
                marginTop: '6px',
                fontSize: '11.5px',
                lineHeight: 1.45,
                color: INK2,
                whiteSpace: 'pre-wrap',
                maxHeight: '330px',
                overflow: 'hidden',
              }}
            >
              <InlineMarkdown text={notes} variant="screen" />
            </div>
          ) : null}
          {alforgeSpill.length > 0 ? (
            <div style={{ marginTop: '10px', borderTop: `3px solid ${RULE}`, paddingTop: '7px' }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '2px 9px',
                  backgroundColor: GEAR,
                  color: '#14110f',
                  fontFamily: 'var(--font-anton)',
                  fontSize: '15px',
                  textTransform: 'uppercase',
                  transform: 'rotate(-1.5deg)',
                  lineHeight: 1.2,
                }}
              >
                alforge · continuação
              </span>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  columnGap: '24px',
                  rowGap: '3px',
                  marginTop: '6px',
                }}
              >
                {alforgeSpill.map((card) => (
                  <div
                    key={card.id}
                    style={{
                      fontSize: '12px',
                      color: INK2,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      minWidth: 0,
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {card.titulo}
                    </span>
                    <span style={{ display: 'inline-flex', gap: '3px' }}>
                      {Array.from({ length: Math.min(4, Math.max(1, getCardMaxCharges(card))) }, (_, i) => (
                        <Box key={i} color={GEAR} size={13} />
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          <div
            aria-hidden="true"
            style={{
              flex: 1,
              minHeight: '48px',
              marginTop: '6px',
              backgroundImage: ruledLines,
            }}
          />
        </section>

        {/* Direita: vínculos e relógios */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            minHeight: 0,
            borderLeft: `3px solid ${RULE}`,
            paddingLeft: '22px',
          }}
        >
          <section>
            <h2 style={sectionTitle(accent)}>vínculos</h2>
            <div style={{ fontSize: '11px', color: INK2, marginTop: '2px' }}>
              {MAX_BOND_POINTS} pontos por missão; invoque para somar +d6 ou +d8. Em rosa (negativa), o
              bônus vale contra a pessoa.
            </div>
            {sheet.relations.map((rel) => {
              const negative = isRelationNegative(sheet, rel.id);
              const color = negative ? ROSE : accent;
              return (
              <div
                key={rel.id}
                style={{ marginTop: '8px', borderLeft: `5px solid ${color}`, paddingLeft: '9px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-anton)',
                      fontSize: '15px',
                      textTransform: 'uppercase',
                      color: PAPER,
                    }}
                  >
                    {rel.target}
                    {negative ? <span style={{ color: ROSE }}> · negativa</span> : null}
                  </span>
                  <span style={{ display: 'inline-flex', gap: '4px' }}>
                    {Array.from({ length: MAX_BOND_POINTS }, (_, i) => (
                      <Box key={i} color={color} />
                    ))}
                  </span>
                </div>
                <div style={{ fontSize: '10.5px', lineHeight: 1.35, color: INK2 }}>
                  <InlineMarkdown text={rel.bond} variant="screen" />
                  {rel.bonus ? <span style={{ color: accent }}> · {rel.bonus}</span> : null}
                </div>
              </div>
              );
            })}
            {Array.from({ length: blankBonds }, (_, i) => (
              <div
                key={`blank-bond-${i}`}
                style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', marginTop: '10px' }}
              >
                <span style={{ flex: 1, height: '18px', borderBottom: `2px solid ${LINE}` }} />
                <span style={{ display: 'inline-flex', gap: '4px' }}>
                  {Array.from({ length: MAX_BOND_POINTS }, (_, j) => (
                    <Box key={j} color={accent} />
                  ))}
                </span>
              </div>
            ))}
          </section>

          <section style={{ borderTop: `3px solid ${RULE}`, paddingTop: '10px' }}>
            <h2 style={sectionTitle(accent)}>relógios</h2>
            {clocks.map((clock) => (
              <div key={clock.id} style={{ marginTop: '8px' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-anton)',
                    fontSize: '15px',
                    textTransform: 'uppercase',
                    color: PAPER,
                  }}
                >
                  {clock.title}
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '3px' }}>
                  {Array.from({ length: clock.total }, (_, i) => (
                    <Box key={i} color={accent} size={16} />
                  ))}
                </div>
              </div>
            ))}
            {Array.from({ length: blankClocks }, (_, i) => (
              <div key={`blank-clock-${i}`} style={{ marginTop: '10px' }}>
                <div style={{ height: '18px', borderBottom: `2px solid ${LINE}` }} />
                <div style={{ display: 'flex', gap: '4px', marginTop: '5px' }}>
                  {Array.from({ length: BLANK_CLOCK_SEGMENTS }, (_, j) => (
                    <Box key={j} color={accent} size={16} />
                  ))}
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </article>
  );
};
