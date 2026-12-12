import React, { useMemo, useState } from 'react';
import { Copy, Dices, RefreshCw, Save, Trash2 } from 'lucide-react';
import { restoreAt, useUndoToast } from '../../../components/UndoToast';
import { allTables } from '../../../lib/factory-tables';
import {
  generateNpc,
  NPC_FIELD_LABELS,
  rerollNpcField,
  type NameGender,
  type NpcDraft,
  type NpcField,
} from '../../../lib/improv-generators';
import { exportNpcToMarkdown } from '../../../lib/obsidian-exporter';
import { newId } from '../../../lib/session-log';
import type { DmState } from '../../../types';
import type { UpdateDm } from './improv-types';

const FIELD_ORDER: NpcField[] = ['name', 'trade', 'trait', 'wants', 'knows', 'hides', 'underPressure'];

interface NpcPanelProps {
  dm: DmState;
  onUpdateDm: UpdateDm;
}

export const NpcPanel: React.FC<NpcPanelProps> = ({ dm, onUpdateDm }) => {
  const offerUndo = useUndoToast();
  const tables = useMemo(() => allTables(dm.tables), [dm.tables]);
  const [gender, setGender] = useState<NameGender>('qualquer');
  const [draft, setDraft] = useState<NpcDraft | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const saved = dm.sessionNpcs ?? [];

  const save = () => {
    if (!draft) return;
    onUpdateDm((prev) => ({
      ...prev,
      sessionNpcs: [...(prev.sessionNpcs ?? []), { ...draft, id: newId('npc'), savedAt: new Date().toISOString() }],
    }));
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1800);
    setDraft(null);
  };

  const remove = (id: string) => {
    const index = saved.findIndex((n) => n.id === id);
    const removed = saved[index];
    if (!removed) return;
    onUpdateDm((prev) => ({ ...prev, sessionNpcs: (prev.sessionNpcs ?? []).filter((n) => n.id !== id) }));
    offerUndo(
      <>
        <strong className="font-medium">{removed.name}</strong> saiu da lista da sessão.
      </>,
      () => onUpdateDm((prev) => ({ ...prev, sessionNpcs: restoreAt(prev.sessionNpcs ?? [], index, removed) }))
    );
  };

  const copy = async (id: string) => {
    const npc = saved.find((n) => n.id === id);
    if (!npc) return;
    try {
      await navigator.clipboard.writeText(exportNpcToMarkdown(npc));
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Sem permissão de área de transferência
    }
  };

  return (
    <section aria-label="NPC na hora" className="grid items-start gap-8 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <button type="button" onClick={() => setDraft(generateNpc(tables, gender))} className="z-btn-primary ctl-lg gap-2">
            <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />
            {draft ? 'Gerar outro' : 'Gerar NPC'}
          </button>
          <label className="flex items-center gap-2 font-typewriter text-[13px] text-z-ink2">
            Nome
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as NameGender)}
              className="z-input px-2 py-1.5 text-[14px]"
              aria-label="Gênero do nome"
            >
              <option value="qualquer">qualquer</option>
              <option value="masculino">masculino</option>
              <option value="feminino">feminino</option>
            </select>
          </label>
        </div>

        {draft ? (
          <div className="z-panel border-l-[6px] border-l-z-app">
            <ul className="divide-y-2 divide-z-rule">
              {FIELD_ORDER.map((field) => (
                <li key={field} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <span className="font-anton text-[13px] uppercase tracking-[0.06em] text-z-app">
                      {NPC_FIELD_LABELS[field]}
                    </span>
                    <p
                      className={`mt-0.5 font-typewriter leading-snug text-z-paper ${
                        field === 'name' ? 'text-[22px]' : 'text-[15px]'
                      }`}
                    >
                      {draft[field]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraft((d) => (d ? rerollNpcField(tables, d, field) : d))}
                    className="z-btn flex h-8 w-8 shrink-0 items-center justify-center p-0"
                    aria-label={`Rerrolar ${NPC_FIELD_LABELS[field].toLowerCase()}`}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="border-t-[3px] border-z-rule px-4 py-3">
              <button type="button" onClick={save} className="z-btn ctl-md gap-2">
                <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
                Guardar na sessão
              </button>
            </div>
          </div>
        ) : (
          <div className="border-[3px] border-dashed border-z-rule px-6 py-10 text-center">
            <p className="font-gothic text-[26px] leading-tight text-z-ink2">ninguém ainda.</p>
            <p className="mt-2 font-typewriter text-[13px] text-z-ink3">
              Nome, ofício, voz e as 4 linhas do Guia de Escrita. Cada linha rerrola sozinha.
            </p>
          </div>
        )}
        {savedFlash ? (
          <p role="status" className="font-typewriter text-[13px] text-z-app">
            NPC guardado. Ele sai no Resumo da sessão.
          </p>
        ) : null}
      </div>

      <div className="space-y-3">
        <h2 className="z-tag text-[14px]">Guardados nesta sessão ({saved.length})</h2>
        {saved.length === 0 ? (
          <p className="font-typewriter text-[13px] text-z-ink3">
            Os NPCs guardados entram no Resumo da sessão, prontos para virar nota em Pessoas/ no Obsidian.
          </p>
        ) : (
          <ul className="divide-y-2 divide-z-rule border-y-2 border-z-rule">
            {saved.map((npc) => (
              <li key={npc.id} className="space-y-2 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-anton text-[18px] uppercase tracking-[0.03em] text-z-paper">{npc.name}</span>
                    <span className="ml-2 font-typewriter text-[13px] text-z-ink3">{npc.trade}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => void copy(npc.id)} className="z-btn ctl-sm gap-1.5" title="Copia a nota do NPC no formato do Template - NPC">
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      {copiedId === npc.id ? 'Copiado' : 'Copiar nota'}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(npc.id)}
                      className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0 hover:text-z-app2"
                      aria-label={`Apagar ${npc.name}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="font-typewriter text-[13px] leading-snug text-z-ink2">
                  {npc.trait} · quer: {npc.wants.toLowerCase()} · esconde: {npc.hides.toLowerCase()}
                </p>
                <input
                  type="text"
                  value={npc.relationNote ?? ''}
                  onChange={(e) =>
                    onUpdateDm((prev) => ({
                      ...prev,
                      sessionNpcs: (prev.sessionNpcs ?? []).map((n) =>
                        n.id === npc.id ? { ...n, relationNote: e.target.value } : n
                      ),
                    }))
                  }
                  aria-label={`Relação ou estado de ${npc.name}`}
                  placeholder="Relação ou estado alterado (ex.: deve um favor ao grupo)"
                  className="z-input w-full px-2.5 py-1.5 text-[13px]"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
