import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';

/** Cabeçalho das abas que só leem o vault. `onRefresh` existe apenas no build local. */
export const ChronicleHeader: React.FC<{
  title: string;
  onRefresh?: () => void;
  children?: React.ReactNode;
}> = ({ title, onRefresh, children }) => {
  const [done, setDone] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="z-tag text-[14px]">{title}</h2>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {onRefresh && (
          <button
            type="button"
            className="z-btn ctl-md gap-1.5"
            title="Substitui NPCs e linha do tempo pelo último npm run sync:vault"
            onClick={() => {
              onRefresh();
              setDone(true);
              window.setTimeout(() => setDone(false), 1800);
            }}
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span role="status">{done ? 'Atualizado' : 'Atualizar do vault'}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const ChronicleEmpty: React.FC<{ hint: string }> = ({ hint }) => (
  <div className="z-panel p-6 text-[14px] leading-relaxed text-z-ink2">
    <p>{hint}</p>
    <p className="mt-2 text-z-ink3">
      Rode <code className="font-mono text-z-app">npm run sync:vault</code> e use “Atualizar do
      vault” na versão local, ou arraste as notas no botão Obsidian.
    </p>
  </div>
);
