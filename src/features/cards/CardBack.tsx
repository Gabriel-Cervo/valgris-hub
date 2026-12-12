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
        className="texto-fixo w-full h-full relative flex flex-col items-center justify-center overflow-hidden select-none"
        style={{
          backgroundColor: '#14110f',
          color: '#eee4d2',
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
      >
        <div
          className="absolute inset-[2.2mm] pointer-events-none"
          style={{ border: '1.5px solid #342d26' }}
        />
        <div
          className="absolute inset-[3.6mm] pointer-events-none"
          style={{ border: '1px solid #e8b83c' }}
        />
        <div
          className="w-[13.5mm] h-[13.5mm] flex items-center justify-center mb-2"
          style={{
            backgroundColor: '#e8b83c',
            border: '2px solid #14110f',
            boxShadow: '3px 3px 0 #d65a6e',
          }}
        >
          <span className="font-gothic text-[20px] text-[#14110f] leading-none">V</span>
        </div>
        <div className="font-anton text-[10px] tracking-[0.14em] uppercase text-[#eee4d2]">
          Boato Secreto
        </div>
        <div className="font-typewriter text-[7.5px] text-[#e8b83c] mt-0.5 text-center px-2">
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

  // Mundano & Medo Items/Conditions: verso Zine v5 chapado
  const zineLine = card.elemento === 'medo' ? '#eee4d2' : '#e8b83c';
  return (
    <div
      className="texto-fixo w-full h-full relative flex flex-col items-center justify-center overflow-hidden select-none"
      style={{
        backgroundColor: '#14110f',
        color: '#eee4d2',
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
      }}
    >
      <div
        className="absolute inset-[2.6mm] pointer-events-none"
        style={{ border: '1.5px solid #342d26' }}
      />
      <div
        className="absolute inset-[4mm] pointer-events-none"
        style={{ border: `1px solid ${zineLine}` }}
      />
      <svg
        width="44"
        height="44"
        viewBox="0 0 64 64"
        fill="none"
        className="mb-2"
      >
        <rect
          x="10"
          y="10"
          width="44"
          height="44"
          stroke={zineLine}
          strokeWidth="1.2"
          strokeOpacity="0.45"
        />
        <polygon
          points="32,6 38,26 58,32 38,38 32,58 26,38 6,32 26,26"
          stroke={zineLine}
          strokeWidth="1.5"
          fill={`${zineLine}20`}
        />
        <rect x="27" y="27" width="10" height="10" fill={zineLine} transform="rotate(45 32 32)" />
      </svg>
      <div
        className="font-anton uppercase tracking-[0.14em] text-[10px]"
        style={{ color: '#eee4d2' }}
      >
        {card.tipo === 'condicao' ? 'Estado de Mesa' : 'França Medieval'}
      </div>
      <div
        className="font-typewriter text-[7.5px] mt-0.5"
        style={{ color: zineLine }}
      >
        {palette.label} · OP2
      </div>
    </div>
  );
};
