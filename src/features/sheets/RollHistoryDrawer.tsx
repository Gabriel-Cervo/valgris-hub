import React, { useEffect, useMemo, useState } from 'react';
import { useEscapeKey } from '../../lib/useEscapeKey';
import { Check, Copy, EyeOff, History, Trash2, X } from 'lucide-react';
import {
  VITAL_LOG_EVENT,
  clearVitalLog,
  readVitalLog,
  type VitalLogEntry,
} from '../../lib/vital-log';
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
  const [drawerTab, setDrawerTab] = useState<'rolls' | 'vitals'>('rolls');
  const [onlyActiveSheet, setOnlyActiveSheet] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [vitalLog, setVitalLog] = useState<VitalLogEntry[]>(() => readVitalLog());

  useEffect(() => {
    if (!open) {
      setConfirmClear(false);
      return;
    }
    const refresh = () => setVitalLog(readVitalLog());
    refresh();
    window.addEventListener(VITAL_LOG_EVENT, refresh);
    return () => window.removeEventListener(VITAL_LOG_EVENT, refresh);
  }, [open]);

  useEscapeKey(onClose, open);

  const filtered = useMemo(() => {
    if (!onlyActiveSheet || !activeSheetId) return rolls;
    return rolls.filter((r) => r.sheetId === activeSheetId);
  }, [rolls, onlyActiveSheet, activeSheetId]);

  const filteredVitals = useMemo(() => {
    if (!onlyActiveSheet || !activeSheetId) return vitalLog;
    return vitalLog.filter((v) => v.sheetId === activeSheetId);
  }, [vitalLog, onlyActiveSheet, activeSheetId]);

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
      className="no-print fixed inset-0 z-50 flex justify-end bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="roll-history-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="z-panel flex h-[100dvh] w-full max-w-md flex-col border-y-0 border-r-0">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b-[3px] border-z-rule px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-z-main" aria-hidden="true" />
            <h2
              id="roll-history-title"
              className="z-title text-[28px] leading-none"
            >
              histórico de rolagens
            </h2>
            <span className="tabular-nums text-[13px] text-z-ink3">({filtered.length})</span>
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
                    className="z-btn ctl-sm border-z-app2 text-z-app2"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="z-btn-ghost ctl-sm"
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
                  className="z-btn-ghost flex h-9 w-9 items-center justify-center p-0"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar histórico"
              className="z-btn-ghost flex h-9 w-9 items-center justify-center p-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Abas Rolagens / Vitais + Filtro de escopo (0ms) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-[2px] border-z-rule px-5 py-2.5">
          <div role="tablist" aria-label="Tipo de histórico" className="inline-flex gap-1.5">
            <button
              type="button"
              role="tab"
              aria-selected={drawerTab === 'rolls'}
              onClick={() => setDrawerTab('rolls')}
              className={`z-btn ctl-sm tabular-nums ${drawerTab === 'rolls' ? 'is-active' : ''}`}
            >
              Rolagens ({filtered.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={drawerTab === 'vitals'}
              onClick={() => setDrawerTab('vitals')}
              className={`z-btn ctl-sm tabular-nums ${drawerTab === 'vitals' ? 'is-active' : ''}`}
            >
              Vitais ({filteredVitals.length})
            </button>
          </div>
          {activeSheetId ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={!onlyActiveSheet}
                onClick={() => setOnlyActiveSheet(false)}
                className="z-btn ctl-sm"
              >
                Mesa inteira
              </button>
              <button
                type="button"
                aria-pressed={onlyActiveSheet}
                onClick={() => setOnlyActiveSheet(true)}
                className="z-btn ctl-sm"
              >
                Esta ficha
              </button>
            </div>
          ) : null}
        </div>

        {/* Lista */}
        {drawerTab === 'vitals' ? (
          <div className="flex-1 overflow-y-auto px-5 py-3">
            {filteredVitals.length === 0 ? (
              <div className="py-10 text-center text-[14px] text-z-ink3">
                Nenhuma mudança de PV, PD, PA ou descanso registrada neste aparelho ainda.
              </div>
            ) : (
              <>
                <div className="mb-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => clearVitalLog(onlyActiveSheet ? activeSheetId : null)}
                    className="z-btn-ghost ctl-sm"
                  >
                    Limpar log local
                  </button>
                </div>
                <ul className="divide-y-[2px] divide-z-rule border-y-[2px] border-z-rule">
                  {filteredVitals.map((entry) => {
                    const delta = entry.to - entry.from;
                    return (
                      <li key={entry.id} className="flex items-baseline justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <span className="font-anton text-[15px] uppercase text-z-paper">
                            {entry.stat}
                          </span>
                          <span className="ml-2 font-typewriter text-[14px] text-z-ink2 tabular-nums">
                            {entry.from} → {entry.to}
                            {delta !== 0 ? (
                              <span className={delta < 0 ? ' text-z-app2' : ' text-z-ok'}>
                                {' '}
                                ({delta > 0 ? `+${delta}` : delta})
                              </span>
                            ) : null}
                          </span>
                          <p className="font-typewriter text-[13px] text-z-ink3">
                            {entry.sheetName}
                            {entry.detail ? ` · ${entry.detail}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 font-typewriter text-[13px] text-z-ink3 tabular-nums">
                          {formatTime(entry.at)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        ) : (
        <div className="flex-1 divide-y-[2px] divide-z-rule overflow-y-auto px-5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[14px] text-z-ink3">
              Nenhuma rolagem registrada ainda. Clique em um atributo, perícia ou ataque para rolar.
            </div>
          ) : (
            filtered.map((roll) => {
              const isCopied = copiedId === roll.id;
              if (roll.kind === 'rest') {
                return (
                  <article key={roll.id} className="py-4">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-anton text-[16px] text-z-paper">{roll.actorName}</span>
                      <span className="tabular-nums text-[13px] text-z-ink3">{formatTime(roll.timestamp)}</span>
                    </div>
                    <p className="text-[13px] text-z-ink2">{roll.label}</p>
                  </article>
                );
              }
              return (
                <article
                  key={roll.id}
                  className={`py-4 ${
                    roll.isCritSuccess
                      ? 'border-l-[4px] border-l-z-main pl-3'
                      : roll.isCritFailure
                        ? 'border-l-[4px] border-l-z-app2 pl-3'
                        : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-anton text-[16px] text-z-paper">
                          {roll.actorName}
                        </span>
                        {roll.secret ? (
                          <span
                            title="Rolagem secreta do Mestre"
                            className="inline-flex items-center text-z-app2"
                          >
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        ) : null}
                        <span className="tabular-nums text-[13px] text-z-ink3">
                          {formatTime(roll.timestamp)}
                        </span>
                      </div>
                      <p className="truncate text-[13px] text-z-ink2">{roll.label}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyEntry(roll)}
                      className="z-btn-ghost ctl-sm shrink-0"
                      title="Copiar resultado formatado"
                    >
                      <span className="btn-swap-label">
                        <span className={`inline-flex items-center gap-1 ${isCopied ? 'invisible' : ''}`}>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copiar
                        </span>
                        <span className={`inline-flex items-center gap-1 ${isCopied ? '' : 'invisible'}`}>
                          <Check className="h-3.5 w-3.5 text-z-main" aria-hidden="true" />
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
                        className={`tabular-nums border-[2px] px-1.5 py-0.5 text-[13px] ${
                          d.kind === 'dread'
                            ? 'border-z-app2 bg-z-black text-z-app2'
                            : d.cancelled || d.dropped
                              ? 'border-z-rule bg-z-black text-z-ink3 line-through'
                              : d.value === 1
                                ? 'border-z-app2 bg-z-black text-z-app2'
                                : d.value === d.sides
                                  ? 'border-z-main bg-z-black text-z-main'
                                  : 'border-z-rule bg-z-black text-z-ink2'
                        }`}
                      >
                        {d.kind === 'dread' ? `Pavor d${d.sides}` : `d${d.sides}`}:{' '}
                        <span className="font-anton text-z-paper">{d.value}</span>
                      </span>
                    ))}
                  </div>

                  {/* Totais */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <div className="tabular-nums flex items-baseline gap-4">
                      <span className="text-z-ink3">
                        Total{' '}
                        <span className="font-anton text-[22px] text-z-main">
                          {roll.total}
                        </span>
                      </span>
                      <span className="text-z-ink3">
                        RA <span className="font-anton text-[15px] text-z-paper">{roll.ra}</span>
                      </span>
                      <span className="text-z-ink3">
                        RB <span className="font-anton text-[15px] text-z-ink2">{roll.rb}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {roll.dt !== undefined ? (
                        <span
                          className={`tabular-nums font-anton text-[14px] ${
                            roll.success ? 'text-z-main' : 'text-z-app2'
                          }`}
                        >
                          DT {roll.dt} {roll.success ? '✓' : '✗'}
                        </span>
                      ) : null}
                      {roll.isCritSuccess ? (
                        <span className="font-anton text-[14px] text-z-main">Crítico</span>
                      ) : null}
                      {roll.isCritFailure ? (
                        <span className="font-anton text-[14px] text-z-app2">Falha crítica</span>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
        )}
      </aside>
    </div>
  );
};
