import React, { useState } from 'react';
import { Save, Wand2 } from 'lucide-react';
import { pickRecap } from '../../../lib/recap';
import { logOfKind } from '../../../lib/session-log';
import { playerHypotheses } from '../../../lib/session-summary';
import type { CampaignState } from '../../../types';

interface RecapPanelProps {
  state: CampaignState;
  onUpdateState: (updater: (prev: CampaignState) => CampaignState) => void;
}

/** "Na última sessão…": texto público que aparece no verso das fichas dos jogadores. */
export const RecapPanel: React.FC<RecapPanelProps> = ({ state, onUpdateState }) => {
  const saved = state.meta.recap?.text ?? '';
  const [draft, setDraft] = useState(saved);
  const hypotheses = playerHypotheses(state.sheets);
  const dirty = draft.trim() !== saved.trim();

  const save = () =>
    onUpdateState((prev) => ({
      ...prev,
      meta: {
        ...prev.meta,
        recap: draft.trim() ? { text: draft.trim(), updatedAt: new Date().toISOString() } : undefined,
      },
    }));

  // Só pistas já reveladas aos jogadores entram na sugestão (nunca o que o Mestre guarda).
  const fillFromLog = () => {
    const lines = logOfKind(state.dm, 'caso')
      .map((e) => e.text.replace(/^Pista revelada a [^:]+:\s*/i, '').trim())
      .filter(Boolean)
      .map((t) => `- ${t}`);
    if (lines.length > 0) setDraft((d) => [d.trim(), ...lines].filter(Boolean).join('\n'));
  };

  return (
    <section aria-label="Recap público" className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="space-y-3">
        <label htmlFor="recap-text" className="z-tag text-[14px]">
          Na última sessão… (público)
        </label>
        <textarea
          id="recap-text"
          rows={9}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="O que os jogadores devem lembrar. Aparece no verso das fichas deles."
          className="z-input w-full p-3 text-[16px] leading-[1.6] sm:text-[15px]"
        />
        <p className="font-typewriter text-[13px] text-z-ink3">Todos os jogadores leem este texto. Não escreva segredos do Mestre.</p>
        {state.meta.vaultRecap && (
          <div className="border-l-[6px] border-l-z-app pl-3 font-typewriter text-[14px] text-z-ink2">
            <p className="text-z-ink3">
              {pickRecap(state.meta) === state.meta.vaultRecap.text
                ? 'Os jogadores estão lendo o trecho do vault (mais novo):'
                : 'Trecho do vault, substituído pelo texto acima:'}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{state.meta.vaultRecap.text}</p>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={save} disabled={!dirty} className="z-btn-primary ctl-md gap-2">
            <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
            {dirty ? 'Publicar recap' : 'Recap publicado'}
          </button>
          <button type="button" onClick={fillFromLog} className="z-btn ctl-md gap-2">
            <Wand2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Juntar pistas reveladas
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="z-tag--pink text-[14px]">Hipóteses dos jogadores</h2>
        {hypotheses.length === 0 ? (
          <p className="font-typewriter text-[14px] text-z-ink3">
            Nenhuma ainda. Os jogadores escrevem «Hipótese: …» nas notas da ficha e elas aparecem aqui e no Resumo da sessão.
          </p>
        ) : (
          <ul className="space-y-1.5 font-typewriter text-[14px] text-z-ink2">
            {hypotheses.map((h, i) => (
              <li key={`${h.who}-${i}`}>
                <span className="text-z-paper">{h.who}:</span> {h.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
