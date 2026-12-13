import React from 'react';
import { DIE_SIDES, ELEMENTS } from '../../../lib/op2-rules';
import type { CardData, CharacterSheet } from '../../../types';
import { abilityDisplayName } from '../../../lib/ability-track';
import { InlineMarkdown } from '../InlineMarkdown';
import type { PrintableSkillRow } from './types';

interface SkillsColumnProps {
  sheet: CharacterSheet;
  accent: string;
  sortedSkills: PrintableSkillRow[];
  ritualCards: CardData[];
}

/** Coluna 3: perícias em fluxo vertical e dons & rituais abertos. */
export const SkillsColumn: React.FC<SkillsColumnProps> = ({ sheet, accent, sortedSkills, ritualCards }) => (
    <div style={{ minWidth: 0 }}>
      <h2
        style={{
          margin: 0,
          fontFamily: 'var(--font-gothic)',
          fontSize: '38px',
          fontWeight: 700,
          color: accent,
          lineHeight: 1,
        }}
      >
        perícias
      </h2>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          columnGap: '14px',
          marginTop: '4px',
        }}
      >
        {sortedSkills.map((row) => {
          const isD4 = row.die === 'd4';
          const isHigh = DIE_SIDES[row.die] >= 8;
          const fontSize = isHigh ? '16px' : '13.5px';
          return (
            <div
              key={row.key}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1px 3px',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-anton)',
                  fontSize,
                  textTransform: 'uppercase',
                  color: isD4 ? '#8a7f6c' : '#eee4d2',
                  lineHeight: 1.2,
                }}
              >
                {row.label}
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-anton)',
                  fontSize,
                  textTransform: 'uppercase',
                  color: isD4 ? '#8a7f6c' : accent,
                  lineHeight: 1.2,
                }}
              >
                <span style={{ fontSize: '0.78em' }}>{row.attrDie} +</span> {row.die}
              </span>
            </div>
          );
        })}
      </div>

      <h2
        style={{
          margin: '8px 0 0',
          fontFamily: 'var(--font-gothic)',
          fontSize: '32px',
          fontWeight: 700,
          color: accent,
          lineHeight: 1,
        }}
      >
        dons
      </h2>

      {sheet.abilities.map((ab) => (
        <div
          key={ab.id}
          style={{
            borderLeft: `5px solid ${accent}`,
            padding: '2px 0 2px 9px',
            marginTop: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span
              style={{
                fontFamily: 'var(--font-anton)',
                fontSize: '15px',
                textTransform: 'uppercase',
                color: '#eee4d2',
              }}
            >
              {ab.trackMax ? abilityDisplayName(ab.name) : ab.name}
            </span>
            {ab.costPd ? (
              <span style={{ fontSize: '11.5px', color: accent }}>−{ab.costPd} PD</span>
            ) : null}
          </div>
          {ab.trackMax ? (
            // Barra de espaços vazada, em linha própria, para marcar a lápis na mesa
            <div
              role="img"
              aria-label={`${ab.trackMax} espaços`}
              style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', margin: '3px 0 4px' }}
            >
              {Array.from({ length: ab.trackMax }, (_, i) => (
                <span
                  key={i}
                  style={{ width: '14px', height: '14px', border: `2px solid ${accent}` }}
                />
              ))}
            </div>
          ) : null}
          <div style={{ fontSize: '10.5px', lineHeight: 1.32, color: '#bfb3a0' }}>
            <InlineMarkdown text={ab.desc} variant="screen" />
          </div>
        </div>
      ))}

      {ritualCards.map((rit) => (
        <div
          key={rit.id}
          style={{
            borderLeft: `5px solid ${accent}`,
            padding: '2px 0 2px 9px',
            marginTop: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span
              style={{
                fontFamily: 'var(--font-anton)',
                fontSize: '15px',
                textTransform: 'uppercase',
                color: '#eee4d2',
              }}
            >
              {rit.titulo} ({ELEMENTS[rit.elemento].label})
            </span>
            {rit.custo ? (
              <span style={{ fontSize: '11.5px', color: accent }}>{rit.custo}</span>
            ) : null}
          </div>
          <div style={{ fontSize: '10.5px', lineHeight: 1.32, color: '#bfb3a0' }}>
            <InlineMarkdown text={rit.efeito} variant="screen" />
          </div>
        </div>
      ))}
    </div>
);
