import React from 'react';
import type { DieStep } from '../../types';

interface DieSealProps {
  step: DieStep;
  size?: number;
  className?: string;
}

/** Contorno geométrico R3 de cada dado (viewBox 40×40). */
const SHAPES: Record<DieStep, string> = {
  d4: 'M20 2 L38 38 H2 Z',
  d6: 'M2 2 H38 V38 H2 Z',
  d8: 'M20 1 L39 20 L20 39 L1 20 Z',
  d10: 'M20 1 L39 15.2 L32.8 39 H7.2 L1 15.2 Z',
  d12: 'M20 1 L36.5 10.5 V29.5 L20 39 L3.5 29.5 V10.5 Z',
  d20: 'M12 2 H28 L38 12 V28 L28 38 H12 L2 28 V12 Z',
};

/** Posição vertical óptica do algarismo em cada forma. */
const TEXT_Y: Record<DieStep, number> = {
  d4: 28,
  d6: 21,
  d8: 21,
  d10: 23,
  d12: 21,
  d20: 21,
};

/**
 * Selo de dado R3: forma geométrica cheia em tinta osso (#E9E4DA) com número escuro (#121314)
 * em Barlow 700 (d4 triângulo, d6 quadrado, d8 losango, d10 pentágono, d12 hexágono, d20 octógono).
 */
export const DieSeal: React.FC<DieSealProps> = ({ step, size = 22, className = '' }) => {
  const faces = step.slice(1);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={`die-seal shrink-0 ${className}`}
    >
      <path d={SHAPES[step]} fill="var(--ink)" strokeLinejoin="miter" />
      <text
        x="20"
        y={TEXT_Y[step]}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--bg-canvas)"
        fontFamily="var(--font-ui)"
        fontWeight="700"
        fontSize={faces.length > 1 ? 18 : step === 'd4' ? 18 : 22}
      >
        {faces}
      </text>
    </svg>
  );
};
