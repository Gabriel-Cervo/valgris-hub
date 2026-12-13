import React from 'react';
import type { CharacterSheet } from '../../../types';
import { toRoman } from '../sheet-utils';

interface IdentityColumnProps {
  sheet: CharacterSheet;
  accent: string;
  nameFontSize: string;
}

/**
 * Coluna 1: bloco inclinado na cor da atribuição (acompanha a altura do conteúdo), retrato e
 * identidade; o que sobra da coluna vira linhas de anotações para escrever à mão.
 */
export const IdentityColumn: React.FC<IdentityColumnProps> = ({ sheet, accent, nameFontSize }) => (
  <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0 }}>
    <div style={{ position: 'relative', paddingBottom: '18px' }}>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-48px',
          top: '-48px',
          right: '4px',
          bottom: '0',
          backgroundColor: accent,
          transform: 'rotate(-3deg)',
        }}
      />

      {/* Retrato inclinado (cores originais) + fita adesiva */}
      <div
        style={{
          position: 'relative',
          margin: '12px 0 0 12px',
          width: '222px',
          height: '260px',
          border: '5px solid #14110f',
          backgroundColor: '#1d1915',
          overflow: 'hidden',
          transform: 'rotate(-4deg)',
          boxShadow: '6px 6px 0 #14110f',
        }}
      >
        {sheet.avatarUrl ? (
          <img
            src={sheet.avatarUrl}
            alt={`Retrato de ${sheet.name}`}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'top',
            }}
          />
        ) : (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(ellipse 45% 38% at 50% 38%, #cfcfcf 0%, #8a7f6c 45%, transparent 70%), radial-gradient(ellipse 70% 40% at 50% 100%, #9b8f7b 0%, #3f372e 60%, transparent 75%), #1d1915',
            }}
          />
        )}
      </div>

      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '146px',
          top: '2px',
          width: '74px',
          height: '20px',
          backgroundColor: 'rgba(238, 228, 210, 0.78)',
          transform: 'rotate(14deg)',
        }}
      />

      {/* Nome, atribuição, vocação, nível e linha de jogador */}
      <div style={{ position: 'relative', marginTop: '16px', paddingRight: '10px' }}>
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-gothic)',
            fontSize: nameFontSize,
            fontWeight: 700,
            lineHeight: 0.88,
            color: '#14110f',
            wordBreak: 'break-word',
          }}
        >
          {sheet.name}
        </h1>
        {sheet.alias ? (
          <div
            style={{
              fontFamily: 'var(--font-anton)',
              fontSize: '15px',
              textTransform: 'uppercase',
              color: '#14110f',
              marginTop: '4px',
              opacity: 0.85,
            }}
          >
            “{sheet.alias}”
          </div>
        ) : null}
        <div
          style={{
            fontFamily: 'var(--font-anton)',
            fontSize: '17px',
            textTransform: 'uppercase',
            color: '#14110f',
            marginTop: '6px',
            lineHeight: 1.2,
          }}
        >
          {sheet.profile} · {sheet.vocation} · nível {toRoman(sheet.level)}
        </div>
        <div
          style={{
            fontFamily: 'var(--font-typewriter)',
            fontSize: '12px',
            color: '#14110f',
            marginTop: '10px',
          }}
        >
          jogador
        </div>
        <div
          style={{
            minHeight: '22px',
            width: '246px',
            borderBottom: '2px solid #14110f',
            fontFamily: 'var(--font-typewriter)',
            fontSize: '14px',
            color: '#14110f',
            paddingTop: '2px',
          }}
        >
          {sheet.playerName ?? ''}
        </div>
      </div>
    </div>

    {/* Anotações à mão: ocupa o resto da coluna com pautas */}
    <div style={{ flex: 1, minHeight: 0, marginTop: '26px', display: 'flex', flexDirection: 'column' }}>
      <span
        style={{
          alignSelf: 'flex-start',
          padding: '1px 9px',
          border: '2px solid #eee4d2',
          color: '#eee4d2',
          fontFamily: 'var(--font-anton)',
          fontSize: '15px',
          textTransform: 'uppercase',
          transform: 'rotate(-1.5deg)',
          lineHeight: 1.2,
        }}
      >
        anotações
      </span>
      <div
        aria-hidden="true"
        style={{
          flex: 1,
          minHeight: 0,
          marginTop: '4px',
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent 0, transparent 22px, #9b8f7b 22px, #9b8f7b 24px)',
        }}
      />
    </div>
  </div>
);
