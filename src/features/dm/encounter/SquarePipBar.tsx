import { clamp } from '../../../lib/math';
import React from 'react';

export function SquarePipBar({
  current,
  max,
  fillColor,
}: {
  current: number;
  max: number;
  fillColor: string;
}) {
  const safeMax = Math.max(0, max);
  // Se máximo for muito grande (> 24), renderiza barra proporcional chapada Zine para manter a linha limpa
  if (safeMax > 24) {
    const pct = safeMax > 0 ? clamp(Math.round((current / safeMax) * 100), 0, 100) : 0;
    return (
      <div className="h-3 w-full border-2 border-[#444444] bg-z-black" aria-hidden="true">
        <div className="h-full" style={{ width: `${pct}%`, backgroundColor: fillColor }} />
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-1" aria-hidden="true">
      {Array.from({ length: safeMax }).map((_, i) => {
        const filled = i < current;
        return (
          <span
            key={i}
            className="h-3 w-3 border-2"
            style={{
              backgroundColor: filled ? fillColor : '#14110f',
              borderColor: filled ? fillColor : '#444444',
            }}
          />
        );
      })}
    </div>
  );
}
