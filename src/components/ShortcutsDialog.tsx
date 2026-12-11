import React, { useEffect, useRef } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsDialogProps {
  isDm: boolean;
  onClose: () => void;
}

interface Shortcut {
  keys: string[];
  label: string;
  dmOnly?: boolean;
}

const GROUPS: { title: string; items: Shortcut[] }[] = [
  {
    title: 'Em qualquer aba',
    items: [
      { keys: ['⌘/Ctrl', 'K'], label: 'Paleta de comandos e busca global', dmOnly: true },
      { keys: ['Alt', '1…4'], label: 'Fichas, Cartas, Castelo, Mapa 3D' },
      { keys: ['Alt', '5'], label: 'Escudo do mestre', dmOnly: true },
      { keys: ['?'], label: 'Esta lista' },
    ],
  },
  {
    title: 'Cartas',
    items: [
      { keys: ['/'], label: 'Buscar carta' },
      { keys: ['N'], label: 'Nova carta', dmOnly: true },
      { keys: ['+', '−', '0'], label: 'Zoom da prévia no Ateliê (aumentar, diminuir, ajustar)', dmOnly: true },
    ],
  },
  {
    title: 'Escudo do mestre',
    items: [{ keys: ['1', '2', '3'], label: 'Ameaças, Desafios, Encontro', dmOnly: true }],
  },
];

export const ShortcutsDialog: React.FC<ShortcutsDialogProps> = ({ isDm, onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="dossier-frame dossier-modal-surface animate-dossier-in w-full max-w-md overflow-hidden text-ink"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Keyboard size={18} aria-hidden="true" className="shrink-0 text-ink-muted" />
            <h2 id="shortcuts-title" className="font-display text-[22px] font-semibold leading-[1.15]">
              Atalhos de teclado
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar (Esc)"
            className="btn-ghost p-2 text-ink-muted"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-5 px-6 py-5">
          {GROUPS.map((group) => {
            const items = group.items.filter((item) => isDm || !item.dmOnly);
            if (items.length === 0) return null;
            return (
              <section key={group.title}>
                <h3 className="mb-2 text-[13px] font-medium text-ink-muted">{group.title}</h3>
                <dl className="divide-y divide-line">
                  {items.map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-4 py-2">
                      <dt className="text-[14px] text-ink-secondary">{item.label}</dt>
                      <dd className="flex shrink-0 gap-1">
                        {item.keys.map((key) => (
                          <kbd
                            key={key}
                            className="min-w-[1.75rem] rounded-[2px] border border-line px-1.5 py-0.5 text-center font-sans text-[13px] tabular-nums text-ink"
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
