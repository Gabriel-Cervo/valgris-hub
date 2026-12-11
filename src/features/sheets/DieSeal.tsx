import React from 'react';
import type { DieStep } from '../../types';

interface DieSealProps {
  step: DieStep;
  size?: number;
  className?: string;
}

/** Contorno de cada dado (viewBox 40×40). */
const SHAPES: Record<DieStep, string> = {
  d4: 'M20 3 L37.5 36 H2.5 Z',
  d6: 'M4 4 H36 V36 H4 Z',
  d8: 'M20 1.5 L38.5 20 L20 38.5 L1.5 20 Z',
  d10: 'M20 1.5 L37 15 L33 33 L20 38.5 L7 33 L3 15 Z',
  d12: 'M20 1.5 L38 14.5 L31 37 H9 L2 14.5 Z',
  d20: 'M20 1.5 L36 10.75 V29.25 L20 38.5 L4 29.25 V10.75 Z',
};

/** Onde o número fica mais centrado dentro de cada forma. */
const TEXT_Y: Record<DieStep, number> = { d4: 26.5, d6: 21, d8: 21, d10: 21, d12: 23, d20: 21 };

/**
 * Selo de dado da ficha em layout de dossiê: forma cheia na cor da tinta, com o número do dado
 * vazado na cor do fundo (d4 → triângulo "4", d6 → quadrado "6"…).
 */
export const DieSeal: React.FC<DieSealProps> = ({ step, size = 28, className = '' }) => {
  const faces = step.slice(1);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={`die-seal shrink-0 ${className}`}
    >
      <path d={SHAPES[step]} fill="var(--ink)" strokeLinejoin="round" />
      <text
        x="20"
        y={TEXT_Y[step]}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--bg-canvas)"
        fontFamily="var(--font-sans)"
        fontWeight="600"
        fontSize={faces.length > 1 ? 15 : step === 'd4' ? 16 : 19}
      >
        {faces}
      </text>
    </svg>
  );
};
