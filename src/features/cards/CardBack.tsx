import React from 'react';
import type { CardData, ElementType } from '../../types/cards';
import { ELEMENT_PALETTES } from './palettes';
import {
  RitualCardBack,
  isIllustratedElement,
  type ElementBackStyles,
} from './RitualCardBack';

interface CardBackProps {
  card: CardData;
  customRitualBacks?: Partial<Record<ElementType, string>>;
  ritualBackVariants?: ElementBackStyles;
}

/**
 * Returns true when this card's back renders a light tinted-parchment plate
 * (used by PrintDeckSheets to match bleed edge color seamlessly).
 */
export function usesParchmentPlateBack(
  card: CardData,
  ritualBackVariants?: ElementBackStyles
): boolean {
  if (card.tipo === 'boato') return false;
  if (ritualBackVariants?.[card.elemento] === 'heraldic') return false;
  if (card.tipo === 'ritual' || card.tipo === 'ala') return true;
  return isIllustratedElement(card.elemento);
}

export const CardBack: React.FC<CardBackProps> = ({
  card,
  customRitualBacks,
  ritualBackVariants,
}) => {
  // Ritual cards always use the elemental artwork (Arte 1/2, Heraldic SVG, or custom uploaded back)
  if (card.tipo === 'ritual') {
    return (
      <RitualCardBack
        elemento={card.elemento}
        variant={ritualBackVariants?.[card.elemento] ?? 1}
        customImageUrl={customRitualBacks?.[card.elemento]}
      />
    );
  }

  const palette = ELEMENT_PALETTES[card.elemento];

  if (card.tipo === 'boato') {
    return (
      <div
        className="w-full h-full relative flex flex-col items-center justify-center overflow-hidden select-none"
        style={{ backgroundColor: '#141518', color: '#EFE0C0' }}
      >
        <div
          className="absolute inset-[2.2mm] rounded-[0.8mm] pointer-events-none"
          style={{ border: '0.6px solid rgba(201, 162, 99, 0.55)' }}
        />
        <div
          className="absolute inset-[3.4mm] rounded-[0.5mm] pointer-events-none"
          style={{ border: '0.5px solid rgba(201, 162, 99, 0.28)' }}
        />
        <div
          className="w-[13.5mm] h-[13.5mm] rounded-full flex items-center justify-center mb-2"
          style={{
            backgroundColor: '#7A1C21',
            border: '1.2px solid #C9A263',
            boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.45)',
          }}
        >
          <span className="font-display font-bold text-[15px] text-[#FDF7F6]">V</span>
        </div>
        <div className="font-display font-bold text-[9px] tracking-[0.18em] uppercase text-[#EFE0C0]">
          Boato Secreto
        </div>
        <div className="font-serif italic text-[7.5px] text-[#C9A263] opacity-85 mt-0.5 text-center px-2">
          Vosges · Século XIII
        </div>
      </div>
    );
  }

  if (card.tipo === 'ala') {
    const alaElement = card.elemento === 'conhecimento' ? 'conhecimento' : 'mundano';
    return (
      <RitualCardBack
        elemento={alaElement}
        variant={ritualBackVariants?.[alaElement] ?? 1}
        label="Castelo de Valgris"
      />
    );
  }

  // Paranormal elemental Items & Conditions inherit the real illustrated elemental plate back
  if (card.elemento !== 'mundano' && card.elemento !== 'medo') {
    return (
      <RitualCardBack
        elemento={card.elemento}
        variant={ritualBackVariants?.[card.elemento] ?? 1}
        customImageUrl={customRitualBacks?.[card.elemento]}
      />
    );
  }

  // Mundano & Medo Items/Conditions: classic medieval Valgris heraldic back
  return (
    <div
      className="w-full h-full relative flex flex-col items-center justify-center overflow-hidden select-none"
      style={{ backgroundColor: palette.backBg, color: palette.backHighlight }}
    >
      <div
        className="absolute inset-[3mm] rounded-[0.8mm] pointer-events-none"
        style={{ border: `0.6px solid ${palette.backLine}73` }}
      />
      <div
        className="absolute inset-[4.4mm] rounded-[0.5mm] pointer-events-none"
        style={{ border: `0.5px solid ${palette.backLine}45` }}
      />
      <svg
        width="44"
        height="44"
        viewBox="0 0 64 64"
        fill="none"
        className="mb-2 opacity-90"
      >
        <circle
          cx="32"
          cy="32"
          r="24"
          stroke={palette.backLine}
          strokeWidth="0.8"
          strokeOpacity="0.45"
        />
        <polygon
          points="32,6 38,26 58,32 38,38 32,58 26,38 6,32 26,26"
          stroke={palette.backLine}
          strokeWidth="1.2"
          fill={`${palette.backLine}1C`}
        />
        <circle cx="32" cy="32" r="7.5" stroke={palette.backHighlight} strokeWidth="1.1" />
        <circle cx="32" cy="32" r="2.2" fill={palette.backHighlight} />
      </svg>
      <div
        className="font-display font-bold uppercase tracking-[0.18em] text-[9px]"
        style={{ color: palette.backHighlight }}
      >
        {card.tipo === 'condicao' ? 'Estado de Mesa' : 'França Medieval'}
      </div>
      <div
        className="font-serif italic text-[8px] mt-0.5 opacity-80"
        style={{ color: palette.backLine }}
      >
        {palette.label} · OP2
      </div>
    </div>
  );
};
