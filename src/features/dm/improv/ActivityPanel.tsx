import React, { useMemo } from 'react';
import { Minus, Plus, Sparkles } from 'lucide-react';
import { pcActivity } from '../../../lib/pc-activity';
import type { CampaignState, DmState } from '../../../types';
import type { UpdateDm } from './improv-types';

interface ActivityPanelProps {
  state: CampaignState;
  dm?: DmState;
  onUpdateDm?: UpdateDm;
}

/** Linha do tempo, holofote por PJ e desejos guardados para a próxima sessão. */
export const ActivityPanel: React.FC<ActivityPanelProps> = ({ state, dm, onUpdateDm }) => {
  const list = useMemo(() => pcActivity(state, state.rollHistory ?? []), [state]);
  const openWishes = (dm?.savedWishes ?? []).filter((w) => !w.done);
  const spotlight = dm?.spotlight ?? {};

  const adjustSpotlight = (sheetId: string, delta: number) => {
    if (!onUpdateDm) return;
    onUpdateDm((prev) => {
      const cur = prev.spotlight?.[sheetId] ?? 0;
      const next = Math.max(0, cur + delta);
      return {
        ...prev,
        spotlight: { ...(prev.spotlight ?? {}), [sheetId]: next },
      };
    });
  };

  return (
    <section aria-label="Atividade dos personagens" className="space-y-6">
      <p className="font-typewriter text-[13px] text-z-ink3">
        Conta as rolagens, descansos e o holofote de cada personagem; o estado atual (marcas, itens, prata) vem da ficha.
      </p>

      {openWishes.length > 0 ? (
        <div className="border-[2px] border-dashed border-z-app2 bg-surface p-4">
          <h2 className="font-anton text-[16px] uppercase text-z-app2">
            Desejos em aberto para a próxima sessão ({openWishes.length})
          </h2>
          <ul className="mt-2 space-y-1.5 font-typewriter text-[14px] text-z-paper">
            {openWishes.map((w) => (
              <li key={w.id} className="flex items-start justify-between gap-2">
                <span>
                  {w.text} <span className="text-z-ink3">({w.who})</span>
                </span>
                {onUpdateDm ? (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDm((prev) => ({
                        ...prev,
                        savedWishes: (prev.savedWishes ?? []).map((item) =>
                          item.id === w.id ? { ...item, done: true } : item
                        ),
                      }))
                    }
                    className="z-btn ctl-sm shrink-0"
                  >
                    Atendido
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {list.map((pc) => {
          const count = spotlight[pc.sheetId] ?? 0;
          return (
            <article key={pc.sheetId} className="z-panel space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-anton text-[22px] uppercase leading-none tracking-[0.04em] text-z-paper">{pc.name}</h2>
                {onUpdateDm ? (
                  <div className="inline-flex items-center gap-1.5 font-typewriter text-[13px] text-z-ink3">
                    <Sparkles className="h-3.5 w-3.5 text-z-app" aria-hidden="true" />
                    <span>Holofote</span>
                    <button
                      type="button"
                      onClick={() => adjustSpotlight(pc.sheetId, -1)}
                      disabled={count <= 0}
                      aria-label={`Diminuir holofote de ${pc.name}`}
                      className="z-btn h-7 w-7 p-0"
                    >
                      <Minus className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <span className="min-w-[1.5rem] text-center font-anton text-[16px] text-z-app tabular-nums">
                      {count}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustSpotlight(pc.sheetId, 1)}
                      aria-label={`Aumentar holofote de ${pc.name}`}
                      className="z-btn h-7 w-7 p-0"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}
              </div>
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
          );
        })}
      </div>
    </section>
  );
};
