import React from 'react';
import type { SyncIndicator } from '../lib/store';

interface SyncStatusBadgeProps {
  sync: SyncIndicator;
  saving: boolean;
  /** Só o quadrado (menu lateral recolhido); o texto fica no title e no leitor de tela. */
  compact?: boolean;
  /** Só aparece quando há problema (sem internet, erro, desconectado); "Salvo"/"Salvando" somem. */
  problemsOnly?: boolean;
}

interface BadgeView {
  label: string;
  squareClass: string;
  title: string;
  urgent: boolean;
}

/**
 * Indicador de sync Zine (§4.1):
 * - salvo: quadrado chapado na cor de destaque (--main)
 * - salvando/conectando: quadrado branco piscando
 * - erro/offline: só borda tracejada branca
 */
export function describeSync(sync: SyncIndicator, saving: boolean): BadgeView | null {
  if (sync.kind === 'local') {
    return saving
      ? {
          label: 'Salvando…',
          squareClass: 'bg-z-paper animate-pulse',
          title: 'Gravando neste navegador',
          urgent: false,
        }
      : null;
  }
  if (sync.offline) {
    const suffix = sync.pendingCount ? ` (${sync.pendingCount})` : '';
    return {
      label: `Sem internet${suffix}`,
      squareClass: 'border-2 border-dashed border-z-paper bg-transparent',
      title: sync.pendingCount
        ? `As ${sync.pendingCount} alterações pendentes ficam salvas no aparelho e sincronizam quando a conexão voltar`
        : 'As mudanças ficam na tela e são enviadas quando a conexão voltar',
      urgent: true,
    };
  }
  if (sync.save === 'error') {
    return {
      label: 'Erro ao salvar',
      squareClass: 'border-2 border-dashed border-z-paper bg-transparent',
      title: 'Tentando de novo a cada 3 segundos',
      urgent: true,
    };
  }
  if (sync.connection === 'disconnected') {
    return {
      label: 'Desconectado',
      squareClass: 'border-2 border-dashed border-z-paper bg-transparent',
      title: 'O tempo real caiu: mudanças dos outros podem não aparecer. Recarregue a página.',
      urgent: true,
    };
  }
  if (sync.save === 'saving' || sync.save === 'pending') {
    return {
      label: 'Salvando…',
      squareClass: 'bg-z-paper animate-pulse',
      title: 'Gravando no Supabase',
      urgent: false,
    };
  }
  if (sync.connection === 'connecting') {
    return {
      label: 'Conectando…',
      squareClass: 'bg-z-paper animate-pulse',
      title: 'Abrindo o canal em tempo real',
      urgent: false,
    };
  }
  return {
    label: 'Salvo',
    squareClass: 'bg-[var(--main)]',
    title: 'Tudo gravado e em tempo real',
    urgent: false,
  };
}

export const SyncStatusBadge: React.FC<SyncStatusBadgeProps> = ({
  sync,
  saving,
  compact = false,
  problemsOnly = false,
}) => {
  const described = describeSync(sync, saving);
  const view = problemsOnly && !described?.urgent ? null : described;
  // A região ao vivo continua montada (vazia) para o leitor de tela anunciar quando um erro aparece
  if (problemsOnly && !view) return <span role="status" aria-live="polite" className="sr-only" />;
  return (
    <span
      role="status"
      aria-live="polite"
      title={view ? (compact ? `${view.label} · ${view.title}` : view.title) : undefined}
      className={`${view?.urgent ? 'inline-flex' : 'hidden sm:inline-flex'} ${
        compact ? 'h-6 w-6 justify-center' : 'min-w-[7.5rem] justify-end'
      } font-typewriter items-center gap-2 text-[13px] tabular-nums ${
        view?.urgent ? 'text-z-paper' : 'text-z-ink3'
      }`}
    >
      {view ? (
        <>
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 shrink-0 ${view.squareClass}`}
          />
          {compact ? <span className="sr-only">{view.label}</span> : view.label}
        </>
      ) : null}
    </span>
  );
};
