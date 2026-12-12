import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ALargeSmall, X } from 'lucide-react';
import { useEscapeKey } from '../lib/useEscapeKey';
import { CONTRASTS, TEXT_SIZES, loadLegibility, saveLegibility, type Legibility } from '../lib/legibility';

interface LegibilityDialogProps {
  onClose: () => void;
}

/** Tamanho do texto e contraste deste aparelho. A mudança vale na hora, sem botão de salvar. */
export const LegibilityDialog: React.FC<LegibilityDialogProps> = ({ onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState<Legibility>(loadLegibility);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => opener?.focus();
  }, []);

  useEscapeKey(onClose, true, { preventDefault: true });

  const change = (patch: Partial<Legibility>) => {
    const next = { ...value, ...patch };
    setValue(next);
    saveLegibility(next);
  };

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="legibility-title"
        className="z-panel z-panel--shadow max-h-[calc(100dvh-32px)] w-full max-w-md overflow-y-auto text-z-paper"
      >
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-z-rule px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ALargeSmall size={20} aria-hidden="true" className="shrink-0 text-z-app" />
            <h2 id="legibility-title" className="z-title text-[28px] leading-none">
              legibilidade
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar (Esc)"
            className="z-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center p-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-5 px-6 py-5">
          <OptionGroup
            title="Tamanho do texto"
            options={TEXT_SIZES}
            selected={value.texto}
            onSelect={(texto) => change({ texto })}
          />
          <OptionGroup
            title="Contraste"
            options={CONTRASTS}
            selected={value.contraste}
            onSelect={(contraste) => change({ contraste })}
          />
          <p className="m-0 font-typewriter text-[15px] leading-[1.5] text-z-ink2">
            A névoa desce sobre os Vosges e a sineta da capela toca sozinha.
          </p>
          <p className="m-0 font-typewriter text-[13px] text-z-ink3">Vale só neste aparelho.</p>
        </div>
      </div>
    </div>,
    document.body
  );
};

function OptionGroup<T extends string>({
  title,
  options,
  selected,
  onSelect,
}: {
  title: string;
  options: readonly { id: T; label: string }[];
  selected: T;
  onSelect: (id: T) => void;
}) {
  return (
    <div role="group" aria-label={title}>
      <p aria-hidden="true" className="mb-2 mt-0 font-anton text-[15px] uppercase text-z-app">
        {title}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected === option.id}
            onClick={() => onSelect(option.id)}
            className="z-btn ctl-lg min-w-[88px] flex-1"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
