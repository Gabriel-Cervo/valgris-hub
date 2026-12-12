import React, { useMemo } from 'react';
import { pcActivity } from '../../../lib/pc-activity';
import type { CampaignState } from '../../../types';

/** Linha do tempo e estatísticas por PJ: só leitura, tiradas das rolagens da mesa e das fichas. */
export const ActivityPanel: React.FC<{ state: CampaignState }> = ({ state }) => {
  const list = useMemo(() => pcActivity(state, state.rollHistory ?? []), [state]);
  return (
    <section aria-label="Atividade dos personagens" className="space-y-6">
      <p className="font-typewriter text-[13px] text-z-ink3">
        Conta as rolagens e os descansos registrados na mesa; o estado atual (marcas, itens, prata) vem da ficha.
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        {list.map((pc) => (
          <article key={pc.sheetId} className="z-panel space-y-3 p-4">
            <h2 className="font-anton text-[22px] uppercase leading-none tracking-[0.04em] text-z-paper">{pc.name}</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 font-typewriter text-[14px] text-z-ink2 sm:grid-cols-3">
              <div><dt className="text-z-ink3">Rolagens</dt><dd className="tabular-nums text-z-paper">{pc.rolls}</dd></div>
              <div>
                <dt className="text-z-ink3">Acertos</dt>
                <dd className="tabular-nums text-z-paper">{pc.successRate === null ? '—' : `${pc.successRate}% (${pc.successes}/${pc.tested})`}</dd>
              </div>
              <div><dt className="text-z-ink3">Média / maior</dt><dd className="tabular-nums text-z-paper">{pc.averageTotal ?? '—'} / {pc.highestTotal || '—'}</dd></div>
              <div><dt className="text-z-ink3">Críticos</dt><dd className="tabular-nums text-z-paper">{pc.critSuccess} bons · {pc.critFailure} ruins</dd></div>
              <div><dt className="text-z-ink3">Marcas</dt><dd className="tabular-nums text-z-paper">{pc.marks.lesions} lesões · {pc.marks.traumas} traumas</dd></div>
              <div><dt className="text-z-ink3">Descansos</dt><dd className="tabular-nums text-z-paper">{pc.rests}</dd></div>
              <div><dt className="text-z-ink3">Itens / prata</dt><dd className="tabular-nums text-z-paper">{pc.items} / {pc.silver}</dd></div>
            </dl>
            {pc.timeline.length > 0 ? (
              <ol className="space-y-1 border-t-2 border-z-rule pt-2 font-typewriter text-[13px] text-z-ink2">
                {pc.timeline.map((r) => (
                  <li key={r.id}>
                    <span className="tabular-nums text-z-ink3">{new Date(r.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>{' '}
                    {r.kind === 'rest' ? (
                      <span className="text-z-paper">{r.label}</span>
                    ) : (
                      <>
                        {r.label} → <span className="tabular-nums text-z-paper">{r.total}</span>
                        {typeof r.success === 'boolean' ? (r.success ? ' ✓' : ' ✗') : ''}
                      </>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="font-typewriter text-[13px] text-z-ink3">Nenhuma rolagem ou descanso registrado.</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};
