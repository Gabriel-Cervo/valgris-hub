import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface StatStepperProps {
  label: string;
  /** Classe de cor do rótulo (ex.: `text-z-app2` para PV). */
  labelClass: string;
  sheetName: string;
  current: number;
  max: number;
  onAdjust: (delta: number) => void;
}

/** Contador compacto do encontro: `PV 12/20` e `− [valor] +`, aplicando o valor digitado. */
export const StatStepper: React.FC<StatStepperProps> = ({
  label,
  labelClass,
  sheetName,
  current,
  max,
  onAdjust,
}) => {
  const [amount, setAmount] = useState(1);
  const step = Math.max(1, Math.floor(amount) || 1);

  return (
    <div className="flex items-center justify-between gap-3 border-2 border-z-rule bg-z-black px-3 py-1.5">
      <div className="flex items-baseline gap-2">
        <span className={`font-anton text-[13px] uppercase tracking-[0.06em] ${labelClass}`}>
          {label}
        </span>
        <span className="font-mono text-[18px] tabular-nums text-z-paper">
          {current}
          <span className="text-[13px] text-z-ink3">/{max}</span>
        </span>
      </div>
      <div className="inline-flex items-stretch">
        <button
          type="button"
          onClick={() => onAdjust(-step)}
          className="z-btn flex h-8 w-8 items-center justify-center p-0"
          aria-label={`Diminuir ${step} de ${label} de ${sheetName}`}
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          onFocus={(e) => e.currentTarget.select()}
          className="z-input h-8 w-12 border-x-0 px-1 text-center font-mono text-[14px] tabular-nums"
          aria-label={`Valor do ajuste de ${label} de ${sheetName}`}
        />
        <button
          type="button"
          onClick={() => onAdjust(step)}
          className="z-btn flex h-8 w-8 items-center justify-center p-0"
          aria-label={`Aumentar ${step} de ${label} de ${sheetName}`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
