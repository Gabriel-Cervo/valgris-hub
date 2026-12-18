import React, { useMemo, useState } from 'react';
import { Check, MessageSquare, Plus, Trash2, Undo2 } from 'lucide-react';
import { restoreAt, useUndoToast } from '../../../components/UndoToast';
import { appendLog, newId } from '../../../lib/session-log';
import type { SendWhisperInput } from '../../../lib/campaign-repository';
import type { CaseSecret, CharacterSheet, DmState, PlayerWhisper } from '../../../types';
import { InlineMarkdown } from '../../sheets/InlineMarkdown';
import type { UpdateDm } from './improv-types';

interface SecretsPanelProps {
  dm: DmState;
  sheets: CharacterSheet[];
  onUpdateDm: UpdateDm;
  onSendWhisper?: (input: SendWhisperInput) => Promise<PlayerWhisper | null>;
}

const ALL_PCS = 'Todos';

export const SecretsPanel: React.FC<SecretsPanelProps> = ({ dm, sheets, onUpdateDm, onSendWhisper }) => {
  const offerUndo = useUndoToast();
  const [whisperedNotice, setWhisperedNotice] = useState<string | null>(null);
  const secrets = useMemo(() => dm.secrets ?? [], [dm.secrets]);
  const cases = useMemo(
    () => Array.from(new Set(secrets.map((s) => s.caseName ?? 'Sem caso'))),
    [secrets]
  );
  const [caseFilter, setCaseFilter] = useState<string>('todos');
  const [draftText, setDraftText] = useState('');
  const [draftCase, setDraftCase] = useState('');
  const [showRevealed, setShowRevealed] = useState(false);

  const inCase = (s: CaseSecret) => caseFilter === 'todos' || (s.caseName ?? 'Sem caso') === caseFilter;
  const open = secrets.filter((s) => !s.revealed && inCase(s));
  const done = secrets.filter((s) => s.revealed && inCase(s));

  const reveal = (secret: CaseSecret, who: string) => {
    onUpdateDm((prev) => {
      const list = (prev.secrets ?? []).map((s) =>
        s.id === secret.id
          ? {
              ...s,
              revealed: true,
              revealedTo: s.revealedTo.includes(who) ? s.revealedTo : [...s.revealedTo, who],
              revealedAt: s.revealedAt ?? new Date().toISOString(),
            }
          : s
      );
      const base = { ...prev, secrets: list };
      return secret.revealed ? base : appendLog(base, 'caso', `Pista revelada a ${who}: ${secret.text}`);
    });
  };

  const revealAndWhisper = async (secret: CaseSecret, sheet: CharacterSheet) => {
    if (!onSendWhisper) return;
    const body = secret.title ? `${secret.title}: ${secret.text}` : secret.text;
    reveal(secret, sheet.name);
    const created = await onSendWhisper({
      targetSheetId: sheet.id,
      kind: 'note',
      text: body,
    });
    if (created) {
      setWhisperedNotice(`Sussurrado para ${sheet.name}.`);
      window.setTimeout(() => setWhisperedNotice(null), 2600);
    }
  };

  const unreveal = (secret: CaseSecret) => {
    onUpdateDm((prev) => ({
      ...prev,
      secrets: (prev.secrets ?? []).map((s) =>
        s.id === secret.id ? { ...s, revealed: false, revealedTo: [], revealedAt: undefined } : s
      ),
    }));
  };

  const remove = (secret: CaseSecret) => {
    const index = secrets.findIndex((s) => s.id === secret.id);
    onUpdateDm((prev) => ({ ...prev, secrets: (prev.secrets ?? []).filter((s) => s.id !== secret.id) }));
    offerUndo('Segredo apagado.', () =>
      onUpdateDm((prev) => ({ ...prev, secrets: restoreAt(prev.secrets ?? [], index, secret) }))
    );
  };

  const edit = (secret: CaseSecret, text: string) =>
    onUpdateDm((prev) => ({
      ...prev,
      secrets: (prev.secrets ?? []).map((s) => (s.id === secret.id ? { ...s, text } : s)),
    }));

  const add = () => {
    const text = draftText.trim();
    if (!text) return;
    const caseName = draftCase.trim() || (caseFilter !== 'todos' && caseFilter !== 'Sem caso' ? caseFilter : undefined);
    onUpdateDm((prev) => ({
      ...prev,
      secrets: [...(prev.secrets ?? []), { id: newId('segredo'), text, caseName, revealed: false, revealedTo: [] }],
    }));
    setDraftText('');
  };

  const pcNames = sheets.map((s) => s.name);

  return (
    <section aria-label="Segredos e pistas soltos" className="space-y-5">
      <p className="max-w-3xl font-typewriter text-[13px] text-z-ink3">
        Pistas sem lugar fixo, lidas da seção “Segredos e Pistas” da nota do caso. Só o Mestre vê. Toque no PJ para marcar como revelado.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Caso" className="flex flex-wrap gap-1.5">
          {['todos', ...cases].map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={caseFilter === c}
              onClick={() => setCaseFilter(c)}
              className={`z-btn ctl-sm ${caseFilter === c ? 'is-active' : ''}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="z-tag text-[14px]">Para entregar ({open.length})</h2>
          {whisperedNotice ? (
            <span role="status" className="font-typewriter text-[13px] text-z-ok">
              {whisperedNotice}
            </span>
          ) : null}
        </div>
        {open.length === 0 ? (
          <p className="font-typewriter text-[13px] text-z-ink3">
            Nenhum segredo solto. Rode <code>npm run sync:vault</code>, importe a nota do caso no botão Obsidian ou adicione um abaixo.
          </p>
        ) : (
          <ul className="divide-y-2 divide-z-rule border-y-2 border-z-rule">
            {open.map((s) => (
              <li key={s.id} className="space-y-2 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 font-typewriter text-[15px] leading-snug text-z-paper">
                    {s.title ? (
                      <span className="mb-0.5 block font-anton text-[13px] uppercase tracking-[0.06em] text-z-app">
                        {s.title}
                      </span>
                    ) : null}
                    <InlineMarkdown text={s.text} />
                    {s.caseName ? <span className="ml-2 text-[13px] text-z-ink3">· {s.caseName}</span> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(s)}
                    className="z-btn-ghost flex h-8 w-8 shrink-0 items-center justify-center p-0 hover:text-z-app2"
                    aria-label="Apagar segredo"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-typewriter text-[13px] text-z-ink3">Revelar a:</span>
                  {[ALL_PCS, ...pcNames].map((who) => (
                    <button key={who} type="button" onClick={() => reveal(s, who)} className="z-btn ctl-sm gap-1">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {who}
                    </button>
                  ))}
                </div>
                {onSendWhisper && sheets.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-typewriter text-[13px] text-z-ink3">Sussurrar a:</span>
                    {sheets.map((sheet) => (
                      <button
                        key={sheet.id}
                        type="button"
                        onClick={() => void revealAndWhisper(s, sheet)}
                        className="z-btn ctl-sm gap-1 border-z-app2 text-z-app2"
                        title={`Marcar como revelado e enviar no celular de ${sheet.name}`}
                      >
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        {sheet.name}
                      </button>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowRevealed((v) => !v)}
          aria-expanded={showRevealed}
          className="z-btn-ghost flex items-center gap-2 px-1 py-2 font-anton text-[14px] uppercase tracking-[0.06em] text-z-ink2"
        >
          Já revelados ({done.length}) <span aria-hidden="true">{showRevealed ? '▾' : '▸'}</span>
        </button>
        {showRevealed ? (
          <ul className="divide-y-2 divide-z-rule border-y-2 border-z-rule">
            {done.map((s) => (
              <li key={s.id} className="flex flex-wrap items-start justify-between gap-3 py-2.5">
                <div className="min-w-0 font-typewriter text-[14px] leading-snug text-z-ink2">
                  {s.title ? <span className="text-z-paper">{s.title}: </span> : null}
                  <InlineMarkdown text={s.text} />
                  <span className="ml-2 text-[13px] text-z-ink3">
                    · revelado a {s.revealedTo.length > 0 ? s.revealedTo.join(', ') : 'o grupo'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[ALL_PCS, ...pcNames]
                    .filter((who) => !s.revealedTo.includes(who))
                    .map((who) => (
                      <button key={who} type="button" onClick={() => reveal(s, who)} className="z-btn ctl-sm" aria-label={`Também revelar a ${who}`}>
                        + {who}
                      </button>
                    ))}
                  <button type="button" onClick={() => unreveal(s)} className="z-btn ctl-sm gap-1.5">
                    <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Voltar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <form
        className="space-y-2 border-t-[3px] border-z-rule pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label className="block font-typewriter text-[13px] text-z-ink2" htmlFor="new-secret">
          Novo segredo ou pista solta
        </label>
        <textarea
          id="new-secret"
          rows={2}
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          className="z-input w-full px-3 py-2 font-typewriter text-[15px]"
          placeholder="Fato de uma linha, sem lugar fixo."
        />
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            aria-label="Caso do segredo"
            value={draftCase}
            onChange={(e) => setDraftCase(e.target.value)}
            placeholder="Caso (opcional)"
            className="z-input min-w-[160px] flex-1 px-2.5 py-1.5 text-[14px]"
          />
          <button type="submit" disabled={!draftText.trim()} className="z-btn ctl-md gap-1.5">
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            Adicionar
          </button>
        </div>
      </form>

      {/* Edição rápida do texto fica na própria linha para segredos abertos */}
      {open.length > 0 ? (
        <details className="border-t-2 border-z-rule pt-3">
          <summary className="cursor-pointer font-anton text-[14px] uppercase tracking-[0.06em] text-z-ink2">
            Editar textos
          </summary>
          <ul className="mt-2 space-y-2">
            {open.map((s) => (
              <li key={s.id}>
                <textarea
                  rows={2}
                  aria-label="Texto do segredo"
                  value={s.text}
                  onChange={(e) => edit(s, e.target.value)}
                  className="z-input w-full px-3 py-2 font-typewriter text-[14px]"
                />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
};
