import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, EyeOff, History, Trash2, X } from 'lucide-react';
import type { RollResult } from '../../types';
import { formatRollForClipboard } from './sheet-utils';

interface RollHistoryDrawerProps {
  open: boolean;
  rolls: RollResult[];
  activeSheetId: string | null;
  isDm: boolean;
  onClose: () => void;
  onClearHistory?: () => void;
}

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
});

function formatTime(iso: string): string {
  try {
    return timeFormatter.format(new Date(iso));
  } catch {
    return '';
  }
}

export const RollHistoryDrawer: React.FC<RollHistoryDrawerProps> = ({
  open,
  rolls,
  activeSheetId,
  isDm,
  onClose,
  onClearHistory,
}) => {
  const [onlyActiveSheet, setOnlyActiveSheet] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmClear(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    if (!onlyActiveSheet || !activeSheetId) return rolls;
    return rolls.filter((r) => r.sheetId === activeSheetId);
  }, [rolls, onlyActiveSheet, activeSheetId]);

  if (!open) return null;

  const copyEntry = async (roll: RollResult) => {
    try {
      await navigator.clipboard.writeText(formatRollForClipboard(roll));
      setCopiedId(roll.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === roll.id ? null : prev)), 1600);
    } catch {
      // Sem permissão de clipboard
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-void/80 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="roll-history-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="dossier-drawer-surface flex h-[100dvh] w-full max-w-md flex-col border-l border-line-strong bg-surface">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            <h2
              id="roll-history-title"
              className="font-display text-[22px] font-semibold leading-none text-ink"
            >
              Histórico de rolagens
            </h2>
            <span className="tabular-nums text-[13px] text-ink-muted">({filtered.length})</span>
          </div>
          <div className="flex items-center gap-1.5">
            {isDm && onClearHistory && rolls.length > 0 ? (
              confirmClear ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory();
                      setConfirmClear(false);
                    }}
                    className="btn-secondary rounded-[2px] border-crimson-line bg-crimson-wash px-2.5 py-1 text-[13px] font-medium text-crimson-text"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="btn-ghost rounded-[2px] px-2 py-1 text-[13px]"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  title="Limpar histórico da campanha"
                  aria-label="Limpar histórico da campanha"
                  className="btn-ghost flex h-9 w-9 items-center justify-center rounded-[2px] text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar histórico"
              className="btn-ghost flex h-9 w-9 items-center justify-center rounded-[2px] text-ink-muted"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Filtro de escopo (0ms) */}
        {activeSheetId ? (
          <div className="flex items-center gap-4 border-b border-line px-5 text-[13px]">
            <button
              type="button"
              onClick={() => setOnlyActiveSheet(false)}
              className={`relative py-2.5 font-medium ${
                !onlyActiveSheet ? 'text-ink' : 'text-ink-muted [@media(hover:hover)]:hover:text-ink'
              }`}
            >
              Mesa inteira
              {!onlyActiveSheet ? (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-crimson" aria-hidden="true" />
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setOnlyActiveSheet(true)}
              className={`relative py-2.5 font-medium ${
                onlyActiveSheet ? 'text-ink' : 'text-ink-muted [@media(hover:hover)]:hover:text-ink'
              }`}
            >
              Esta ficha
              {onlyActiveSheet ? (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-crimson" aria-hidden="true" />
              ) : null}
            </button>
          </div>
        ) : null}

        {/* Lista editorial separada por fios 1px (sem subcards) */}
        <div className="flex-1 divide-y divide-line-subtle overflow-y-auto px-5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[14px] text-ink-muted">
              Nenhuma rolagem registrada ainda. Clique em um atributo, perícia ou ataque para rolar.
            </div>
          ) : (
            filtered.map((roll) => {
              const isCopied = copiedId === roll.id;
              return (
                <article
                  key={roll.id}
                  className={`py-4 ${
                    roll.isCritSuccess
                      ? 'border-l-2 border-l-crimson pl-3'
                      : roll.isCritFailure
                        ? 'border-l-2 border-l-crimson-line pl-3'
                        : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[14px] font-medium text-ink">
                          {roll.actorName}
                        </span>
                        {roll.secret ? (
                          <span
                            title="Rolagem secreta do Mestre"
                            className="inline-flex items-center text-brass"
                          >
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        ) : null}
                        <span className="tabular-nums text-[13px] text-ink-muted">
                          {formatTime(roll.timestamp)}
                        </span>
                      </div>
                      <p className="truncate text-[13px] text-ink-secondary">{roll.label}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyEntry(roll)}
                      className="btn-ghost shrink-0 rounded-[2px] px-2 py-1 text-[13px] text-ink-secondary"
                      title="Copiar resultado formatado"
                    >
                      <span className="btn-swap-label">
                        <span className={`inline-flex items-center gap-1 ${isCopied ? 'invisible' : ''}`}>
                          <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                          Copiar
                        </span>
                        <span className={`inline-flex items-center gap-1 ${isCopied ? '' : 'invisible'}`}>
                          <Check className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
                          Copiado
                        </span>
                      </span>
                    </button>
                  </div>

                  {/* Dados */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {roll.dice.map((d, idx) => (
                      <span
                        key={`${roll.id}-${idx}`}
                        className={`tabular-nums rounded-[2px] border px-1.5 py-0.5 text-[13px] ${
                          d.kind === 'dread'
                            ? 'border-brass-line bg-brass-wash text-brass'
                            : d.cancelled || d.dropped
                              ? 'border-line-subtle bg-canvas text-ink-faint line-through'
                              : d.value === 1
                                ? 'border-crimson-line bg-crimson-wash text-crimson-text'
                                : d.value === d.sides
                                  ? 'border-line-strong bg-canvas text-ink'
                                  : 'border-line bg-canvas text-ink-secondary'
                        }`}
                      >
                        {d.kind === 'dread' ? `Pavor d${d.sides}` : `d${d.sides}`}:{' '}
                        <span className="font-medium text-ink">{d.value}</span>
                      </span>
                    ))}
                  </div>

                  {/* Totais */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <div className="tabular-nums flex items-baseline gap-4">
                      <span className="text-ink-muted">
                        Total{' '}
                        <span className="font-display text-[20px] font-semibold text-ink">
                          {roll.total}
                        </span>
                      </span>
                      <span className="text-ink-muted">
                        RA <span className="font-medium text-crimson-text">{roll.ra}</span>
                      </span>
                      <span className="text-ink-muted">
                        RB <span className="font-medium text-ink-secondary">{roll.rb}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {roll.dt !== undefined ? (
                        <span
                          className={`tabular-nums font-medium ${
                            roll.success ? 'text-ink' : 'text-crimson-text'
                          }`}
                        >
                          DT {roll.dt} {roll.success ? '✓' : '✗'}
                        </span>
                      ) : null}
                      {roll.isCritSuccess ? (
                        <span className="font-medium text-crimson-text">Crítico</span>
                      ) : null}
                      {roll.isCritFailure ? (
                        <span className="font-medium text-crimson-text">Falha crítica</span>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
};
