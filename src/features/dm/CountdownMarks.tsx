import React from 'react';

interface CountdownMarksProps {
  current: number;
  max: number;
  /** Recebe o novo valor; tocar na marca atual recua uma casa */
  onSet: (next: number) => void;
  /** Texto de acessibilidade: "Marco 3 de 6" ou "Marca 3 de 6" */
  label?: string;
}

/** Fileira de quadrados da contagem (encontro e relógios do Mestre). */
export const CountdownMarks: React.FC<CountdownMarksProps> = ({ current, max, onSet, label = 'Marco' }) => (
  <div className="flex items-center gap-2">
    {Array.from({ length: max }).map((_, i) => {
      const filled = i < current;
      return (
        <button
          key={i}
          type="button"
          onClick={() => onSet(i + 1 === current ? i : i + 1)}
          className={`h-9 flex-1 border-[3px] ${
            filled ? 'border-z-app2 bg-z-app2' : 'border-z-rule bg-z-black hover:border-z-paper'
          }`}
          aria-label={`${label} ${i + 1} de ${max}`}
          aria-pressed={filled}
        />
      );
    })}
  </div>
);
