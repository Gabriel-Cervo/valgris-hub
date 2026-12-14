import React from 'react';
import type { CastleNodeStatus } from '../../types';

export interface CastleIconOption {
  id: string;
  label: string;
}

export const CASTLE_ICON_OPTIONS: readonly CastleIconOption[] = [
  { id: 'castle', label: 'Castelo / Núcleo' },
  { id: 'utensils', label: 'Cozinha / Lareira' },
  { id: 'book-open', label: 'Biblioteca Infinita' },
  { id: 'sprout', label: 'Horta e Colheita' },
  { id: 'hen', label: 'Galinheiro' },
  { id: 'well', label: 'Poço' },
  { id: 'compass', label: 'Estábulo / Montarias' },
  { id: 'hammer', label: 'Forja e Bigorna' },
  { id: 'heart-pulse', label: 'Cuidados' },
  { id: 'flame', label: 'Capela / Altar' },
  { id: 'users', label: 'Salão Comunal' },
  { id: 'feather', label: 'Pena' },
  { id: 'shield', label: 'Muralha e Portão' },
  { id: 'mask', label: 'Morador / Contato' },
] as const;

interface EngravedIconProps {
  icon: string;
  status: CastleNodeStatus;
  isHiddenLocked?: boolean;
  /** Tamanho em unidades do SVG (renderizado centralizado em 0,0) */
  size?: number;
  zine?: boolean;
}

interface WoodcutPalette {
  /** Massa chapada em marfim-branco (ou ferro escurecido quando bloqueado) */
  ivory: string;
  /** Plano secundário em azul-real gravura */
  royal: string;
  /** Realce fino azul luminoso */
  bright: string;
  /** Entalhe / corte preto-tinta profundo (#0d0b09) */
  ink: string;
}

/**
 * Emblemas autorais em estilo gravura / xilogravura de alto contraste:
 * formas silhuetadas em marfim-branco chapado (#F2ECE1) com cortes internos
 * em preto-obsidiana (#0d0b09) e planos secundários em azul-real (#2864E6),
 * fiéis à estética artesanal da árvore de referência.
 */
export const CastleEngravedIcon: React.FC<EngravedIconProps> = ({
  icon,
  status,
  isHiddenLocked = false,
  size = 46,
  zine = false,
}) => {
  const scale = size / 48;

  const palette: WoodcutPalette = zine ? {
    ivory: 'var(--z-paper)',
    royal: 'var(--z-rule)',
    bright: 'var(--z-app)',
    ink: 'var(--z-black)',
  } : isHiddenLocked
    ? {
        ivory: '#3D3B44',
        royal: '#1E2028',
        bright: '#4E4C56',
        ink: '#0d0b09',
      }
    : status === 'active'
      ? {
          ivory: '#F2ECE1',
          royal: '#2864E6',
          bright: '#5a9ec4',
          ink: '#0d0b09',
        }
      : status === 'available'
        ? {
            ivory: '#D2CCC0',
            royal: '#2E4F8E',
            bright: '#7BA6F0',
            ink: '#0d0b09',
          }
        : {
            ivory: '#6E685F',
            royal: '#1F2F54',
            bright: '#4E638C',
            ink: '#0d0b09',
          };

  const normalized = isHiddenLocked ? 'lock' : icon.toLowerCase();

  return (
    <g transform={`scale(${scale.toFixed(3)})`} aria-hidden="true">
      {renderWoodcutGlyph(normalized, palette)}
    </g>
  );
};

function renderWoodcutGlyph(key: string, p: WoodcutPalette): React.ReactNode {
  switch (key) {
    case 'lock':
      return (
        <g>
          {/* Cadeado medieval talhado em ferro escuro */}
          <path
            d="M -9 -3 V -11 A 9 9 0 0 1 9 -11 V -3"
            fill="none"
            stroke={p.ivory}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M -13 -4 H 13 L 11.5 16 H -11.5 Z"
            fill={p.ink}
            stroke={p.ivory}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M -9 11 H 9" stroke={p.royal} strokeWidth="2" />
          <circle cx="0" cy="3.5" r="3" fill={p.ivory} />
          <path d="M -1.4 5.5 L -2.2 11.5 H 2.2 L 1.4 5.5 Z" fill={p.ivory} />
        </g>
      );

    case 'castle':
      return (
        <g>
          {/* Sombra heráldica azul-real deslocada atrás da silhueta (efeito gravura) */}
          <path
            d="M -21 17 V -4 H -13 V -15 L 0 -24 L 13 -15 V -4 H 21 V 17 Z"
            fill={p.royal}
            transform="translate(2.2, 1.5)"
            opacity="0.88"
          />
          {/* Massa branca chapada do Castelo de Valgris */}
          <path
            d="M -20 17 V -5 H -16 V -10 H -12 V -5 H -9 V -14 L 0 -23 L 9 -14 V -5 H 12 V -10 H 16 V -5 H 20 V 17 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Cortes em preto-tinta: telhado ogival, janelas e portão */}
          <path d="M -9 -11 H 9" stroke={p.ink} strokeWidth="2.2" />
          <path d="M -16 -1 V 5 M 16 -1 V 5" stroke={p.ink} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M -4 -8 V -2 M 4 -8 V -2" stroke={p.royal} strokeWidth="2.6" strokeLinecap="round" />
          {/* Arco do portão talhado em preto com grade azul-real */}
          <path
            d="M -6.5 17 V 6 A 6.5 6.5 0 0 1 6.5 6 V 17 Z"
            fill={p.ink}
          />
          <path
            d="M 0 1 V 17 M -6 9 H 6 M -6 13 H 6"
            stroke={p.bright}
            strokeWidth="1.4"
          />
          {/* Espira superior */}
          <path d="M 0 -23 V -27 M -3.5 -25 H 3.5" stroke={p.bright} strokeWidth="2" strokeLinecap="round" />
          {/* Base de pedra firme */}
          <path d="M -24 18 H 24" stroke={p.ivory} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case 'book':
    case 'book-open':
      return (
        <g>
          {/* Capa azul-real por baixo do códice aberto */}
          <path
            d="M -22 -4 C -14 -9 -6 -9 0 -4 C 6 -9 14 -9 22 -4 V 15 C 14 11 6 11 0 16 C -6 11 -14 11 -22 15 Z"
            fill={p.royal}
            transform="translate(0, 2.5)"
          />
          {/* Páginas abertas em marfim chapado */}
          <path
            d="M 0 -6 C -6 -11 -14 -11 -20 -6 V 13 C -14 9 -6 9 0 14 C 6 9 14 9 20 13 V -6 C 14 -11 6 -11 0 -6 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Vinco central e linhas entalhadas */}
          <path d="M 0 -6 V 14" stroke={p.ink} strokeWidth="2.4" />
          <path
            d="M -15 -1 H -5 M -15 3.5 H -5 M -14 8 H -6 M 5 -1 H 15 M 5 3.5 H 15 M 6 8 H 14"
            stroke={p.ink}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          {/* Sigilo do Olho de Conhecimento flutuando sobre o atril */}
          <path
            d="M -11 -16 Q 0 -24 11 -16 Q 0 -9 -11 -16 Z"
            fill={p.royal}
            stroke={p.ivory}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="-16" r="2.8" fill={p.ivory} />
          <circle cx="0" cy="-16" r="1.2" fill={p.ink} />
        </g>
      );

    case 'utensils':
    case 'hearth':
      return (
        <g>
          {/* Chamas em azul-real sob o caldeirão */}
          <path
            d="M -12 18 Q -8 9 -2 15 Q 2 7 7 15 Q 11 10 13 18 Z"
            fill={p.royal}
            stroke={p.bright}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Corpo chapado do caldeirão de ferro-marfim */}
          <path
            d="M -16 -5 H 16 C 17 8 11 15 0 15 C -11 15 -17 8 -16 -5 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Sombra interna gravada em azul-real */}
          <path
            d="M -12 -1 C -11 7 -6 11 0 11 C 4 11 8 9 10 5 C 6 8 1 9 -4 7 C -8 6 -10 3 -12 -1 Z"
            fill={p.royal}
          />
          {/* Borda e alça arqueada */}
          <path d="M -19 -5 H 19" stroke={p.ivory} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M -19 -5 H 19" stroke={p.ink} strokeWidth="1.2" strokeLinecap="round" />
          <path
            d="M -11 -6 C -11 -17 11 -17 11 -6"
            fill="none"
            stroke={p.bright}
            strokeWidth="2"
          />
          {/* Volutas de vapor */}
          <path
            d="M -5 -12 Q -8 -18 -4 -22 M 1 -13 Q -2 -19 2 -24 M 7 -12 Q 4 -17 7 -21"
            fill="none"
            stroke={p.ivory}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      );

    case 'sprout':
    case 'wheat':
      return (
        <g>
          {/* Folhas de fundo em azul-real */}
          <path
            d="M 0 10 C -13 8 -19 -1 -17 -12 C -7 -11 -1 -4 0 5 Z"
            fill={p.royal}
            stroke={p.ink}
            strokeWidth="1.8"
          />
          {/* Folhas principais em marfim chapado */}
          <path
            d="M 0 6 C 13 4 19 -5 17 -16 C 7 -15 1 -8 0 1 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M 0 -5 C -10 -8 -13 -16 -7 -23 C -1 -20 1 -13 0 -5 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2"
          />
          <path
            d="M 0 -7 C 9 -10 12 -17 7 -24 C 1 -21 -1 -14 0 -7 Z"
            fill={p.royal}
            stroke={p.ivory}
            strokeWidth="1.6"
          />
          <path d="M 0 19 V -18" stroke={p.ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M -14 18 Q 0 13 14 18" fill="none" stroke={p.ivory} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case 'well':
      return (
        <g>
          {/* Poço de pedra com trave e balde */}
          <path d="M -14 18 V -14 M 14 18 V -14" stroke={p.ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M -14 18 V -14 M 14 18 V -14" stroke={p.ivory} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M -18 -15 H 18" stroke={p.ivory} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 0 -15 V -2" stroke={p.ivory} strokeWidth="1.6" />
          <path d="M -4 -3 H 4 L 3 4 H -3 Z" fill={p.royal} stroke={p.ivory} strokeWidth="1.4" strokeLinejoin="round" />
          <path
            d="M -19 6 H 19 V 20 H -19 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M -19 13 H 19 M -9 6 V 13 M 6 6 V 13 M -2 13 V 20 M 12 13 V 20" stroke={p.ink} strokeWidth="1.8" />
        </g>
      );

    case 'hen':
    case 'egg':
      return (
        <g>
          {/* Galinha talhada: corpo marfim, asa azul-real, crista */}
          <path
            d="M -16 2 C -16 -6 -10 -10 -4 -9 L 2 -15 C 6 -19 13 -17 13 -11 L 18 -8 L 13 -6 C 14 6 6 16 -4 16 C -12 16 -17 10 -16 2 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M 4 -17 L 6 -22 L 9 -18 L 12 -21 L 12 -15" fill={p.royal} stroke={p.ink} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="8.5" cy="-11" r="1.6" fill={p.ink} />
          <path
            d="M -12 2 C -6 -3 3 -2 6 4 C 2 10 -6 11 -12 2 Z"
            fill={p.royal}
            stroke={p.ink}
            strokeWidth="1.6"
          />
          <path d="M -3 16 V 21 M 3 15 V 21 M -6 21 H 6" stroke={p.ivory} strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'paw':
    case 'compass':
    case 'horse':
      return (
        <g>
          {/* Ferradura em azul-real atrás do corcel */}
          <path
            d="M -14 16 C -20 5 -18 -11 -8 -18 C -2 -22 7 -21 13 -14 C 19 -7 19 5 14 16"
            fill="none"
            stroke={p.royal}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Perfil de corcel heráldico em marfim chapado */}
          <path
            d="M -11 17 L -10 1 C -10 -6 -6 -13 1 -16 L 5 -21 L 7 -14 L 15 -7 L 11 0 L 4 -2 C 3 4 7 9 9 17 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Crina entalhada e olho */}
          <path
            d="M -6 -8 C -9 -3 -9 3 -6 10 M -2 -11 C -5 -6 -5 0 -3 6"
            fill="none"
            stroke={p.ink}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle cx="5.5" cy="-9.5" r="1.8" fill={p.ink} />
        </g>
      );

    case 'hammer':
    case 'anvil':
      return (
        <g>
          {/* Base da bigorna em azul-real */}
          <path
            d="M -7 8 L -12 18 H 13 L 9 8 Z"
            fill={p.royal}
            stroke={p.ink}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Corpo da bigorna em marfim chapado (como na referência) */}
          <path
            d="M -21 1 L -11 1 L -8 -3 H 16 C 19 -3 21 0 19 4 L 11 9 H -9 L -13 5 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Martelo cruzado acima */}
          <path d="M -10 -19 L 5 -6" stroke={p.ivory} strokeWidth="3" strokeLinecap="round" />
          <path
            d="M -16 -14 L -6 -23 L 1 -16 L -9 -7 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Fagulhas azul-reais afiadas */}
          <path
            d="M 8 -14 L 14 -20 M 14 -8 L 20 -11 M 5 -18 L 7 -24"
            stroke={p.bright}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      );

    case 'bandage':
    case 'heart-pulse':
    case 'mortar':
      return (
        <g>
          {/* Escudo de coração com contorno azul-real (inspirado na Enfermaria da referência) */}
          <path
            d="M 0 19 C -13 11 -20 3 -20 -6 C -20 -15 -13 -19 -6 -17 C -2.5 -16 0 -11.5 0 -11.5 C 0 -11.5 2.5 -16 6 -17 C 13 -19 20 -15 20 -6 C 20 3 13 11 0 19 Z"
            fill={p.royal}
            stroke={p.ivory}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Cruz apotecária branca chapada com corte preto */}
          <path
            d="M -3.4 -8.5 H 3.4 V -2.4 H 9.5 V 4.4 H 3.4 V 10.5 H -3.4 V 4.4 H -9.5 V -2.4 H -3.4 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'flame':
    case 'sun':
    case 'chapel':
      return (
        <g>
          {/* Arco ogival azul-real */}
          <path
            d="M -16 17 V -4 C -16 -14 0 -23 0 -23 C 0 -23 16 -14 16 -4 V 17 Z"
            fill={p.royal}
            stroke={p.ivory}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Rosácea interna e cruz branca chapada */}
          <circle cx="0" cy="-6" r="7.5" fill={p.ink} stroke={p.bright} strokeWidth="1.4" />
          <path
            d="M -2.2 -16 H 2.2 V -8.2 H 9 V -3.8 H 2.2 V 12 H -2.2 V -3.8 H -9 V -8.2 H -2.2 Z"
            fill={p.ivory}
          />
          <path d="M -20 17 H 20" stroke={p.ivory} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case 'crown':
    case 'users':
    case 'hall':
      return (
        <g>
          {/* Tampo da mesa / estandarte em azul-real e marfim */}
          <path
            d="M -20 -1 H 20 L 15 7 H -15 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M -14 7 V 18 M 14 7 V 18 M -19 18 H -8 M 8 18 H 19"
            stroke={p.ivory}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path d="M -10 7 H 10 V 14 H -10 Z" fill={p.royal} stroke={p.ink} strokeWidth="1.6" />
          {/* Candelabros sobre a mesa */}
          <path d="M -9 -1 V -10 M 0 -1 V -14 M 9 -1 V -10" stroke={p.ivory} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="-9" cy="-14" r="2.5" fill={p.bright} />
          <circle cx="0" cy="-19" r="3.2" fill={p.ivory} />
          <circle cx="9" cy="-14" r="2.5" fill={p.bright} />
        </g>
      );

    case 'feather':
    case 'quill':
      return (
        <g>
          {/* Pena de escriba em marfim chapado */}
          <path
            d="M 16 -21 C 3 -20 -9 -10 -13 4 L -17 19 L -3 13 C 11 8 18 -4 16 -21 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M 13 -17 C 3 -8 -5 2 -14 16" stroke={p.ink} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 3 -9 L 11 -11 M -2 -2 L 8 -4 M -6 4 L 4 4" stroke={p.royal} strokeWidth="2" strokeLinecap="round" />
          {/* Tinteiro azul-real */}
          <path
            d="M 4 10 H 16 L 18 19 H 2 Z"
            fill={p.royal}
            stroke={p.ivory}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'shield':
    case 'brick-wall':
      return (
        <g>
          {/* Escudo com ameias: metade marfim, metade azul-real (gravura heráldica) */}
          <path
            d="M -17 -16 H -10 V -11 H -4 V -16 H 4 V -11 H 10 V -16 H 17 V 0 C 17 11 7 18 0 21 C -7 18 -17 11 -17 0 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M 0 -16 H 4 V -11 H 10 V -16 H 17 V 0 C 17 11 7 18 0 21 Z"
            fill={p.royal}
            stroke={p.ink}
            strokeWidth="1.6"
          />
          {/* Grade levadiça entalhada */}
          <path d="M -9 -3 H 9 M -9 4 H 9 M -4 -7 V 11 M 4 -7 V 11" stroke={p.ink} strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'mask':
    case 'resident':
    case 'user':
    default:
      return (
        <g>
          {/* Máscara/retrato esculpido exatamente como nas extremidades da imagem de referência */}
          <path
            d="M 0 -21 C 11 -21 15 -11 14 0 C 13 11 7 19 0 21 C -7 19 -13 11 -14 0 C -15 -11 -11 -21 0 -21 Z"
            fill={p.ivory}
            stroke={p.ink}
            strokeWidth="2.4"
          />
          {/* Meia-sombra dramática em azul-real */}
          <path
            d="M 0 -20 C -10 -20 -13.5 -10.5 -12.5 0 C -11.5 10 -6.5 17.5 0 19.5 Z"
            fill={p.royal}
          />
          {/* Olhos e traço expressivo gravados em preto */}
          <ellipse cx="-4.8" cy="-3" rx="2.5" ry="3.4" fill={p.ink} />
          <ellipse cx="4.8" cy="-3" rx="2.5" ry="3.4" fill={p.ink} />
          <circle cx="-4.8" cy="-3.8" r="1" fill={p.bright} />
          <circle cx="4.8" cy="-3.8" r="1" fill={p.ivory} />
          <path
            d="M -3.5 8 Q 0 11 3.5 8"
            fill="none"
            stroke={p.ink}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
      );
  }
}
