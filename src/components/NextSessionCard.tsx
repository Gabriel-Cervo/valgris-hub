import React, { useId, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import {
  MAX_SESSION_NOTE,
  formatSessionDate,
  isSessionPast,
  rsvpFor,
  withNextSession,
} from '../lib/next-session';
import { useCampaignActions, useCampaignState } from '../lib/store';

const RSVP_LABEL = { sim: 'Confirmou', nao: 'Não vai', nada: 'Sem resposta' } as const;

/** Só a data marcada, para a tela de boas-vindas (antes de saber quem é). */
export const NextSessionNotice: React.FC = () => {
  const { state } = useCampaignState();
  const next = state.meta.nextSession;
  if (!next || isSessionPast(next.at)) return null;
  return (
    <div className="border-2 border-z-app px-3 py-2 text-center" data-testid="next-session-notice">
      <p className="font-anton m-0 text-[15px] text-z-app">Próxima sessão</p>
      <p className="m-0 text-[15px] text-z-paper">{formatSessionDate(next.at)}</p>
      {next.note ? <p className="m-0 text-[13px] text-z-ink2">{next.note}</p> : null}
    </div>
  );
};

/** Cartão da próxima sessão: o Mestre marca e vê quem vem; o jogador responde pela própria ficha. */
export const NextSessionCard: React.FC = () => {
  const { state, session, effectiveRole } = useCampaignState();
  const { updateCampaign, updatePlayerSheet } = useCampaignActions();
  const titleId = useId();
  const [editing, setEditing] = useState(false);
  const [at, setAt] = useState('');
  const [note, setNote] = useState('');

  const isDm = effectiveRole === 'dm';
  const next = state.meta.nextSession;
  const past = next ? isSessionPast(next.at) : false;
  // Jogador não vê sessão vencida nem cartão vazio
  if (!isDm && (!next || past)) return null;

  const ownSheet = isDm ? undefined : state.sheets.find((s) => s.id === session.playerSheetId);
  const ownAnswer = ownSheet && next ? rsvpFor(ownSheet, next) : null;

  const startEditing = () => {
    setAt(next?.at ?? '');
    setNote(next?.note ?? '');
    setEditing(true);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!at) return;
    void updateCampaign((prev) => withNextSession(prev, { at, note }));
    setEditing(false);
  };

  return (
    <section aria-labelledby={titleId} className="z-panel mb-3 flex flex-col gap-2 px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <CalendarDays className="h-5 w-5 shrink-0 text-[var(--main)]" aria-hidden="true" />
          <div className="min-w-0">
            <h2 id={titleId} className="font-anton m-0 text-[15px] leading-tight text-[var(--main)]">
              Próxima sessão
            </h2>
            <p className="m-0 text-[15px] text-z-paper">
              {next ? formatSessionDate(next.at) : 'Sem data marcada'}
              {past ? <span className="text-z-ink2"> (já passou)</span> : null}
              {next?.note ? <span className="text-z-ink2"> · {next.note}</span> : null}
            </p>
          </div>
        </div>

        {isDm && !editing ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="z-btn ctl-md" onClick={startEditing}>
              {next ? 'Remarcar' : 'Marcar data'}
            </button>
            {next ? (
              <button
                type="button"
                className="z-btn-ghost ctl-md"
                onClick={() => void updateCampaign((prev) => withNextSession(prev, null))}
              >
                Desmarcar
              </button>
            ) : null}
          </div>
        ) : null}

        {ownSheet && next ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label={`Presença de ${ownSheet.name}`}>
            {[
              { going: true, label: 'Confirmo' },
              { going: false, label: 'Não vou' },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                className="z-btn ctl-md"
                aria-pressed={ownAnswer === option.going}
                onClick={() =>
                  void updatePlayerSheet(ownSheet.id, {
                    nextSessionRsvp: { at: next.at, going: option.going },
                  })
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {isDm && editing ? (
        <form className="flex flex-wrap items-end gap-2" onSubmit={save}>
          <label className="flex flex-col gap-1 text-[13px] text-z-ink2">
            Data e hora
            <input
              type="datetime-local"
              required
              autoFocus
              value={at}
              onChange={(e) => setAt(e.target.value)}
              className="z-input h-9 px-2 text-[15px] [color-scheme:dark]"
            />
          </label>
          <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-[13px] text-z-ink2">
            Recado (opcional)
            <input
              type="text"
              maxLength={MAX_SESSION_NOTE}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Onde, o que levar…"
              className="z-input h-9 px-2 text-[15px]"
            />
          </label>
          <button type="submit" className="z-btn ctl-md">
            Salvar data
          </button>
          <button type="button" className="z-btn-ghost ctl-md" onClick={() => setEditing(false)}>
            Cancelar
          </button>
        </form>
      ) : null}

      {isDm && next ? (
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[14px]" aria-label="Presenças">
          {state.sheets.map((sheet) => {
            const answer = rsvpFor(sheet, next);
            const key = answer === null ? 'nada' : answer ? 'sim' : 'nao';
            return (
              <li key={sheet.id} className={answer === null ? 'text-z-ink3' : 'text-z-paper'}>
                {sheet.name}: {RSVP_LABEL[key]}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
};
