import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Undo2, X } from 'lucide-react';

/**
 * "Desfazer" depois de apagar: em vez de pedir confirmação (que trava a mesa), apaga na hora
 * e oferece 6 s para voltar atrás. Um aviso por vez; um novo substitui o anterior.
 */
interface UndoOffer {
  id: number;
  message: React.ReactNode;
  restore: () => void;
}

type OfferUndo = (message: React.ReactNode, restore: () => void) => void;

const UndoContext = createContext<OfferUndo>(() => {});

export const UNDO_WINDOW_MS = 6000;

export function useUndoToast(): OfferUndo {
  return useContext(UndoContext);
}

/** Devolve `item` à lista na posição antiga, se ele ainda não tiver voltado. */
export function restoreAt<T extends { id: string }>(list: T[], index: number, item: T): T[] {
  if (list.some((entry) => entry.id === item.id)) return list;
  const next = [...list];
  next.splice(Math.min(Math.max(index, 0), next.length), 0, item);
  return next;
}

export const UndoToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [offer, setOffer] = useState<UndoOffer | null>(null);
  const timer = useRef<number | null>(null);
  const seq = useRef(0);

  const clear = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setOffer(null);
  }, []);

  const offerUndo = useCallback<OfferUndo>((message, restore) => {
    if (timer.current) window.clearTimeout(timer.current);
    seq.current += 1;
    setOffer({ id: seq.current, message, restore });
    timer.current = window.setTimeout(() => {
      setOffer(null);
      timer.current = null;
    }, UNDO_WINDOW_MS);
  }, []);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  return (
    <UndoContext.Provider value={offerUndo}>
      {children}
      <div aria-live="polite" role="status" className="no-print">
        {offer ? (
          /* Caixa externa fixa; o `.dossier-frame` (position: relative) fica por dentro, senão anularia o `fixed` */
          <div
            key={offer.id}
            className="fixed inset-x-4 bottom-[calc(1.25rem+var(--mobile-nav-h))] z-50 mx-auto max-w-md sm:left-auto sm:right-5 sm:mx-0"
          >
            <div className="dossier-frame dossier-modal-surface animate-dossier-in flex items-center gap-3 px-4 py-2.5 text-[13px] text-ink">
            <span className="min-w-0 flex-1">{offer.message}</span>
            <button
              type="button"
              onClick={() => {
                offer.restore();
                clear();
              }}
              className="btn-primary inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium"
            >
              <Undo2 size={13} aria-hidden="true" />
              <span>Desfazer</span>
            </button>
            <button
              type="button"
              onClick={clear}
              aria-label="Fechar aviso"
              className="btn-ghost flex h-7 w-7 shrink-0 items-center justify-center text-ink-muted"
            >
              <X size={14} aria-hidden="true" />
            </button>
            </div>
          </div>
        ) : null}
      </div>
    </UndoContext.Provider>
  );
};
