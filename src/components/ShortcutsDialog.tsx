import React, { useEffect, useRef } from 'react';
import { useEscapeKey } from '../lib/useEscapeKey';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsDialogProps {
  isDm: boolean;
  onClose: () => void;
}

interface Shortcut {
  keys: string[];
  label: string;
  dmOnly?: boolean;
  /** Só aparece para jogadores (o Mestre vê a versão completa). */
  playerOnly?: boolean;
}

const GROUPS: { title: string; items: Shortcut[] }[] = [
  {
    title: 'Em qualquer aba',
    items: [
      { keys: ['⌘/Ctrl', 'K'], label: 'Buscar (ameaças, cartas, regras, hexes…)', dmOnly: true },
      { keys: ['Alt', '1…4'], label: 'Fichas, Cartas, Castelo, Mapa', dmOnly: true },
      { keys: ['Alt', '1', '3', '4'], label: 'Fichas, Castelo, Mapa', playerOnly: true },
      { keys: ['Alt', '5'], label: 'Ferramentas do mestre', dmOnly: true },
      { keys: ['?'], label: 'Esta lista' },
    ],
  },
  {
    title: 'Cartas',
    items: [
      { keys: ['/'], label: 'Buscar carta', dmOnly: true },
      { keys: ['N'], label: 'Nova carta', dmOnly: true },
      { keys: ['+', '−', '0'], label: 'Zoom da prévia no Ateliê (aumentar, diminuir, ajustar)', dmOnly: true },
    ],
  },
  {
    title: 'Ferramentas do mestre',
    items: [
      { keys: ['1', '2', '3'], label: 'Encontro, Ameaças, Desafios', dmOnly: true },
      { keys: ['4'], label: 'Improviso', dmOnly: true },
      { keys: ['5', '6'], label: 'NPCs, Linha do Tempo', dmOnly: true },
    ],
  },
];

export const ShortcutsDialog: React.FC<ShortcutsDialogProps> = ({ isDm, onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEscapeKey(onClose, true, { preventDefault: true });

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="z-panel z-panel--shadow w-full max-w-md overflow-hidden text-z-paper"
      >
        <div className="flex items-center justify-between border-b-[3px] border-z-rule px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Keyboard size={20} aria-hidden="true" className="shrink-0 text-z-app" />
            <h2 id="shortcuts-title" className="z-title text-[28px] leading-none">
              atalhos de teclado
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar (Esc)"
            className="z-btn-ghost flex h-9 w-9 items-center justify-center p-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-5 px-6 py-5">
          {GROUPS.map((group) => {
            const items = group.items.filter((item) => (isDm ? !item.playerOnly : !item.dmOnly));
            if (items.length === 0) return null;
            return (
              <section key={group.title}>
                <h3 className="mb-2 font-anton text-[15px] text-z-app">{group.title}</h3>
                <dl className="divide-y-[2px] divide-z-rule">
                  {items.map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-4 py-2">
                      <dt className="text-[14px] text-z-ink2">{item.label}</dt>
                      <dd className="flex shrink-0 gap-1">
                        {item.keys.map((key) => (
                          <kbd
                            key={key}
                            className="min-w-[1.75rem] border-[2px] border-z-rule bg-z-black px-1.5 py-0.5 text-center font-anton text-[13px] tabular-nums text-z-paper"
                          >
                            {key}
                          </kbd>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
