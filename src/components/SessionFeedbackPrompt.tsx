import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Star, X } from 'lucide-react';
import { FEEDBACK_MAX_LENGTH, isCurrentSession } from '../lib/session-feedback';
import { useCampaignState, useCampaignActions } from '../lib/store';
import { useEscapeKey } from '../lib/useEscapeKey';

/** Pedido de fim de sessão no aparelho do jogador: uma estrela e um desejo, em uns 10 segundos. */
export const SessionFeedbackPrompt: React.FC = () => {
  const { session, effectiveRole, isDm, sessionFeedback } = useCampaignState();
  const { submitSessionFeedback, dismissWhisper } = useCampaignActions();
  const [star, setStar] = useState('');
  const [wish, setWish] = useState('');
  const [busy, setBusy] = useState(false);
  const [hiddenId, setHiddenId] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  // O pedido mais novo vale; só o próprio jogador vê (nunca o Mestre, nem na prévia)
  const current =
    !isDm && effectiveRole !== 'dm' && session.playerSheetId
      ? [...sessionFeedback].reverse().find(
          (w) => w.targetSheetId === session.playerSheetId && !w.dismissed && isCurrentSession(w)
        ) ?? null
      : null;
  const open = Boolean(current) && current?.id !== hiddenId;

  useEscapeKey(() => setHiddenId(current?.id ?? null), open);

  if (typeof document === 'undefined') return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || busy || (!star.trim() && !wish.trim())) return;
    setBusy(true);
    const ok = await submitSessionFeedback(current.id, {
      star: star.trim(),
      wish: wish.trim(),
      answeredAt: new Date().toISOString(),
    });
    setBusy(false);
    if (ok) {
      setStar('');
      setWish('');
      setSent(true);
      window.setTimeout(() => setSent(false), 4500);
    }
  };

  const handleSkip = async () => {
    // Fecha todos os pedidos abertos deste jogador, inclusive repetidos
    for (const w of sessionFeedback) if (!w.dismissed) await dismissWhisper(w.id);
  };

  if (!current) {
    return sent
      ? createPortal(
          <div
            role="status"
            className="no-print z-panel z-panel--shadow fixed bottom-[calc(1.25rem+var(--mobile-nav-h))] left-4 right-4 z-50 border-l-[4px] border-l-z-app px-4 py-3 text-[13px] text-z-paper sm:right-auto sm:w-[360px]"
          >
            Estrela e desejo enviados ao Mestre.
          </div>,
          document.body
        )
      : null;
  }

  if (!open) {
    return createPortal(
      <button
        type="button"
        onClick={() => setHiddenId(null)}
        className="no-print z-btn z-panel--shadow ctl-lg fixed bottom-[calc(1.25rem+var(--mobile-nav-h))] left-4 z-50 gap-2 bg-z-black"
      >
        <Star className="h-4 w-4 shrink-0" aria-hidden="true" />
        Estrela e desejo
      </button>,
      document.body
    );
  }

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-black/85 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-prompt-title"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="z-panel z-panel--shadow max-h-[90dvh] w-full max-w-md overflow-y-auto p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="feedback-prompt-title" className="z-title text-[28px] leading-none text-z-app">
              Fim de sessão
            </h2>
            <p className="mt-1 text-[13px] text-z-ink3">Só o Mestre lê.</p>
          </div>
          <button
            type="button"
            onClick={() => setHiddenId(current.id)}
            className="z-btn-ghost flex h-8 w-8 shrink-0 items-center justify-center p-0"
            aria-label="Responder depois"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <label htmlFor="feedback-star" className="mt-4 block text-[14px] text-z-paper">
          Estrela: o que você curtiu?
        </label>
        <input
          id="feedback-star"
          type="text"
          autoFocus
          enterKeyHint="next"
          maxLength={FEEDBACK_MAX_LENGTH}
          value={star}
          onChange={(e) => setStar(e.target.value)}
          className="z-input mt-1.5 w-full px-3 py-2 text-[16px]"
        />

        <label htmlFor="feedback-wish" className="mt-3 block text-[14px] text-z-paper">
          Desejo: o que quer ver mais?
        </label>
        <input
          id="feedback-wish"
          type="text"
          enterKeyHint="send"
          maxLength={FEEDBACK_MAX_LENGTH}
          value={wish}
          onChange={(e) => setWish(e.target.value)}
          className="z-input mt-1.5 w-full px-3 py-2 text-[16px]"
        />

        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" disabled={busy} onClick={() => void handleSkip()} className="z-btn-ghost ctl-md">
            Pular
          </button>
          <button type="submit" disabled={busy || (!star.trim() && !wish.trim())} className="z-btn-primary ctl-lg gap-2">
            <Star className="h-4 w-4 shrink-0" aria-hidden="true" />
            {busy ? 'Enviando…' : 'Enviar'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};
