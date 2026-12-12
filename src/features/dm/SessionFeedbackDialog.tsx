import React, { useState } from 'react';
import { Star } from 'lucide-react';
import type { FeedbackRow, FeedbackStatus } from '../../lib/session-feedback';
import { useEscapeKey } from '../../lib/useEscapeKey';
import { EditorDialogFrame } from './EditorDialogFrame';

interface SessionFeedbackDialogProps {
  rows: FeedbackRow[];
  /** Pede estrela e desejo a estes PJs; `false` se algum envio falhou. */
  onRequest: (sheetIds: string[]) => Promise<boolean>;
  onClose: () => void;
}

const STATUS_LABEL: Record<FeedbackStatus, string> = {
  none: 'Não pedido',
  pending: 'Aguardando',
  answered: 'Respondeu',
  skipped: 'Pulou',
};

/** Fim de sessão: pede Estrelas e Desejos ao grupo e mostra tudo junto. */
export const SessionFeedbackDialog: React.FC<SessionFeedbackDialogProps> = ({ rows, onRequest, onClose }) => {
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
                    .map((r) => (
                      <li key={r.sheetId} className={`border-l-[4px] ${border} pl-3 text-[14px]`}>
                        <p className="break-words text-z-paper">{r[key]}</p>
                        <p className="text-[12px] text-z-ink3">{r.who}</p>
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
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
