import React from 'react';
import type { DieStep } from '../../types';

interface DieSealProps {
  step: DieStep;
  size?: number;
  fillColor?: string;
  className?: string;
}

interface DiePolygonSpec {
  points: string;
  facet: string;
  textY: number;
}

/** Formas poligonais Zine do Fim (viewBox 100×100, contorno preto 3px, faceta interna). */
const ZINE_SHAPES: Record<DieStep, DiePolygonSpec> = {
  d4: { points: '50,8 94,88 6,88', facet: '50,8 50,88', textY: 69 },
  d6: { points: '14,14 86,14 86,86 14,86', facet: '', textY: 60 },
  d8: { points: '50,4 94,50 50,96 6,50', facet: '6,50 94,50', textY: 60 },
  d10: { points: '50,4 94,42 50,96 6,42', facet: '6,42 50,58 94,42', textY: 64 },
  d12: { points: '50,4 95,36 78,92 22,92 5,36', facet: '', textY: 62 },
  d20: { points: '50,4 92,28 92,72 50,96 8,72 8,28', facet: '8,28 50,50 92,28', textY: 62 },
};

/**
 * Dado poligonal Zine: preenchido com `fillColor` (`var(--main)` ou `#eee4d2`),
 * contorno `var(--z-black)` de 3px, faceta interna sutil e texto `dN` em Anton na cor de fundo.
 */
export const DieSeal: React.FC<DieSealProps> = ({
  step,
  size = 24,
  fillColor = 'var(--z-paper)',
  className = '',
}) => {
  const spec = ZINE_SHAPES[step] ?? ZINE_SHAPES.d6;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={`die-seal shrink-0 ${className}`}
    >
      <polygon
        points={spec.points}
        fill={fillColor}
        stroke="var(--z-black)"
        strokeWidth="3"
        strokeLinejoin="miter"
      />
      {spec.facet ? (
        <polyline
          points={spec.facet}
          fill="none"
          stroke="var(--z-black)"
          strokeWidth="2.5"
          opacity="0.35"
        />
      ) : null}
      <text
        x="50"
        y={spec.textY}
        textAnchor="middle"
        fill="var(--z-black)"
        fontFamily="var(--font-anton)"
        fontSize={step === 'd10' || step === 'd12' || step === 'd20' ? 26 : 28}
      >
        {step}
      </text>
    </svg>
  );
};
