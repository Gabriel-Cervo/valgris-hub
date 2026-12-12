import React from 'react';
import type { CharacterSheet } from '../../../types';

interface FooterStripProps {
  sheet: CharacterSheet;
  accent: string;
}

/** Rodapé: condições, lesões e traumas (em fluxo, nunca sobrepõe as colunas). */
export const FooterStrip: React.FC<FooterStripProps> = ({ sheet, accent }) => (
    <div
      style={{
        flexShrink: 0,
        marginTop: '8px',
        display: 'flex',
        gap: '18px',
        paddingTop: '8px',
        borderTop: '3px solid #342d26',
        backgroundColor: '#14110f',
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <span
          style={{
            display: 'inline-block',
            padding: '2px 9px',
            backgroundColor: accent,
            color: '#14110f',
            fontFamily: 'var(--font-anton)',
            fontSize: '15px',
            textTransform: 'uppercase',
            transform: 'rotate(-1.5deg)',
            lineHeight: 1.2,
          }}
        >
          condições
        </span>
        <div
          style={{
            minHeight: '19px',
            borderBottom: '2px solid #9b8f7b',
            marginTop: '2px',
            fontSize: '11px',
            color: '#eee4d2',
          }}
        >
          {sheet.conditions[0]?.name ?? ''}
        </div>
        <div
          style={{
            minHeight: '19px',
            borderBottom: '2px solid #9b8f7b',
            marginTop: '2px',
            fontSize: '11px',
            color: '#eee4d2',
          }}
        >
          {sheet.conditions[1]?.name ?? ''}
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <span
          style={{
            display: 'inline-block',
            padding: '2px 9px',
            backgroundColor: '#eee4d2',
            color: '#14110f',
            fontFamily: 'var(--font-anton)',
            fontSize: '15px',
            textTransform: 'uppercase',
            transform: 'rotate(1deg)',
            lineHeight: 1.2,
          }}
        >
          lesões
        </span>
        <div
          style={{
            minHeight: '19px',
            borderBottom: '2px solid #9b8f7b',
            marginTop: '2px',
            fontSize: '11px',
            color: '#eee4d2',
          }}
        >
          {sheet.lesions[0]?.name ?? ''}
        </div>
        <div
          style={{
            minHeight: '19px',
            borderBottom: '2px solid #9b8f7b',
            marginTop: '2px',
            fontSize: '11px',
            color: '#eee4d2',
          }}
        >
          {sheet.lesions[1]?.name ?? ''}
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <span
          style={{
            display: 'inline-block',
            padding: '1px 9px',
            border: '2px solid #eee4d2',
            color: '#eee4d2',
            fontFamily: 'var(--font-anton)',
            fontSize: '15px',
            textTransform: 'uppercase',
            lineHeight: 1.2,
          }}
        >
          traumas
        </span>
        <div
          style={{
            minHeight: '19px',
            borderBottom: '2px solid #9b8f7b',
            marginTop: '2px',
            fontSize: '11px',
            color: '#eee4d2',
          }}
        >
          {sheet.traumas[0]?.name ?? ''}
        </div>
        <div
          style={{
            minHeight: '19px',
            borderBottom: '2px solid #9b8f7b',
            marginTop: '2px',
            fontSize: '11px',
            color: '#eee4d2',
          }}
        >
          {sheet.traumas[1]?.name ?? ''}
        </div>
      </div>
    </div>
);
