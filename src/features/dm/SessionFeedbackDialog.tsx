import React, { useState } from 'react';
import { BookmarkPlus, Check, Star, Trash2 } from 'lucide-react';
import type { FeedbackRow, FeedbackStatus } from '../../lib/session-feedback';
import { useEscapeKey } from '../../lib/useEscapeKey';
import type { SavedWish } from '../../types';
import { EditorDialogFrame } from './EditorDialogFrame';

interface SessionFeedbackDialogProps {
  rows: FeedbackRow[];
  savedWishes?: SavedWish[];
  /** Pede estrela e desejo a estes PJs; `false` se algum envio falhou. */
  onRequest: (sheetIds: string[]) => Promise<boolean>;
  onSaveWish?: (who: string, text: string) => void;
  onToggleWishDone?: (wishId: string) => void;
  onDeleteWish?: (wishId: string) => void;
  onClose: () => void;
}

const STATUS_LABEL: Record<FeedbackStatus, string> = {
  none: 'Não pedido',
  pending: 'Aguardando',
  answered: 'Respondeu',
  skipped: 'Pulou',
};

/** Fim de sessão: pede Estrelas e Desejos ao grupo e mostra tudo junto. */
export const SessionFeedbackDialog: React.FC<SessionFeedbackDialogProps> = ({
  rows,
  savedWishes = [],
  onRequest,
  onSaveWish,
  onToggleWishDone,
  onDeleteWish,
  onClose,
}) => {
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  useEscapeKey(onClose);

  const missing = rows.filter((r) => r.status === 'none' || r.status === 'skipped');
  const answered = rows.filter((r) => r.status === 'answered');
  const asked = rows.some((r) => r.status !== 'none');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || missing.length === 0) return;
    setSending(true);
    setFailed(false);
    const ok = await onRequest(missing.map((r) => r.sheetId));
    setFailed(!ok);
    setSending(false);
  };

  return (
    <EditorDialogFrame
      titleId="feedback-dialog-title"
      title="Estrelas e Desejos"
      subtitle="Cada jogador manda o que curtiu e o que quer ver mais. Entra no Resumo da sessão."
      onClose={onClose}
      onSubmit={(e) => void handleSubmit(e)}
      variant="compact"
    >
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4" tabIndex={0}>
        <ul aria-label="Situação dos jogadores" className="space-y-1.5">
          {rows.map((r) => (
            <li key={r.sheetId} className="flex items-center justify-between gap-3 text-[14px]">
              <span className="truncate text-z-paper">{r.who}</span>
              <span className={r.status === 'answered' ? 'z-tag' : 'text-z-ink3'}>{STATUS_LABEL[r.status]}</span>
            </li>
          ))}
        </ul>

        {answered.length > 0 ? (
          <div aria-live="polite" className="space-y-4">
            {(
              [
                ['star', 'Estrelas', 'border-l-z-app'],
                ['wish', 'Desejos', 'border-l-z-app2'],
              ] as const
            ).map(([key, title, border]) => (
              <section key={key} aria-label={title}>
                <h3 className="z-title text-[22px] leading-none text-z-paper">{title}</h3>
                <ul className="mt-2 space-y-2">
                  {answered
                    .filter((r) => r[key])
                    .map((r) => {
                      const text = r[key]!;
                      const alreadySaved =
                        key === 'wish' &&
                        savedWishes.some((w) => w.who === r.who && w.text === text);
                      return (
                        <li
                          key={r.sheetId}
                          className={`flex items-start justify-between gap-2 border-l-[4px] ${border} pl-3 text-[14px]`}
                        >
                          <div className="min-w-0">
                            <p className="break-words text-z-paper">{text}</p>
                            <p className="text-[12px] text-z-ink3">{r.who}</p>
                          </div>
                          {key === 'wish' && onSaveWish ? (
                            <button
                              type="button"
                              disabled={alreadySaved}
                              onClick={() => onSaveWish(r.who, text)}
                              className="z-btn ctl-sm shrink-0 gap-1"
                              title="Guardar este desejo para a preparação da próxima sessão"
                            >
                              {alreadySaved ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-z-ok" aria-hidden="true" />
                                  <span>Salvo</span>
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Salvar no preparo</span>
                                </>
                              )}
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                </ul>
              </section>
            ))}
          </div>
        ) : null}

        {savedWishes.length > 0 ? (
          <section aria-label="Desejos guardados para a próxima sessão" className="border-t-2 border-z-rule pt-3">
            <h3 className="z-title text-[20px] leading-none text-z-app">
              desejos no preparo ({savedWishes.filter((w) => !w.done).length})
            </h3>
            <ul className="mt-2 space-y-2">
              {savedWishes.map((w) => (
                <li key={w.id} className="flex items-start justify-between gap-2 text-[13px]">
                  <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(w.done)}
                      onChange={() => onToggleWishDone?.(w.id)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-z-app"
                    />
                    <span className={w.done ? 'text-z-ink3 line-through' : 'text-z-paper'}>
                      {w.text}{' '}
                      <span className="text-z-ink3">({w.who})</span>
                    </span>
                  </label>
                  {onDeleteWish ? (
                    <button
                      type="button"
                      onClick={() => onDeleteWish(w.id)}
                      aria-label={`Apagar desejo de ${w.who}`}
                      className="z-btn-ghost flex h-7 w-7 shrink-0 items-center justify-center p-0 hover:text-z-app2"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {failed ? (
          <p role="alert" className="text-[13px] text-z-app2">
            Algum pedido não foi enviado. Tente de novo.
          </p>
        ) : null}
      </div>
      <div className="flex justify-end border-t-[3px] border-z-rule px-4 py-3">
        <button type="submit" disabled={sending || missing.length === 0} className="z-btn-primary ctl-md gap-1.5">
          <Star className="h-4 w-4 shrink-0" aria-hidden="true" />
          {sending ? 'Enviando…' : missing.length === 0 ? 'Pedido enviado' : asked ? 'Pedir a quem falta' : 'Pedir ao grupo'}
        </button>
      </div>
    </EditorDialogFrame>
  );
};
