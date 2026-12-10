import React from 'react';
import type { SyncIndicator } from '../lib/store';

interface SyncStatusBadgeProps {
  sync: SyncIndicator;
  saving: boolean;
}

interface BadgeView {
  label: string;
  dot: string;
  title: string;
  urgent: boolean;
}

/** Decide rótulo e cor. Erro e desconexão vencem tudo: são o que impede o jogo de ser gravado. */
export function describeSync(sync: SyncIndicator, saving: boolean): BadgeView | null {
  if (sync.kind === 'local') {
    return saving
      ? { label: 'Salvando…', dot: 'bg-brass', title: 'Gravando neste navegador', urgent: false }
      : null;
  }
  if (sync.offline) {
    return {
      label: 'Sem internet',
      dot: 'bg-crimson',
      title: 'As mudanças ficam na tela e são enviadas quando a conexão voltar',
      urgent: true,
    };
  }
  if (sync.save === 'error') {
    return { label: 'Erro ao salvar', dot: 'bg-crimson', title: 'Tentando de novo a cada 3 segundos', urgent: true };
  }
  if (sync.connection === 'disconnected') {
    return {
      label: 'Desconectado',
      dot: 'bg-crimson',
      title: 'O tempo real caiu: mudanças dos outros podem não aparecer. Recarregue a página.',
      urgent: true,
    };
  }
  if (sync.save === 'saving' || sync.save === 'pending') {
    return { label: 'Salvando…', dot: 'bg-brass', title: 'Gravando no Supabase', urgent: false };
  }
  if (sync.connection === 'connecting') {
    return { label: 'Conectando…', dot: 'bg-ink-muted', title: 'Abrindo o canal em tempo real', urgent: false };
  }
  return { label: 'Salvo', dot: 'bg-[#4E9F6E]', title: 'Tudo gravado e em tempo real', urgent: false };
}

export const SyncStatusBadge: React.FC<SyncStatusBadgeProps> = ({ sync, saving }) => {
  const view = describeSync(sync, saving);
  return (
    <span
      role="status"
      aria-live="polite"
      title={view?.title}
      className={`${view?.urgent ? 'inline-flex' : 'hidden sm:inline-flex'} min-w-[7.5rem] items-center justify-end gap-1.5 text-[13px] tabular-nums ${
        view?.urgent ? 'text-crimson-text' : 'text-ink-muted'
      }`}
    >
      {view ? (
        <>
          <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${view.dot}`} />
          {view.label}
        </>
      ) : null}
    </span>
  );
};
