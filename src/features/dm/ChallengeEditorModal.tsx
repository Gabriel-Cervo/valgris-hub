import React, { useState } from 'react';
import { EditorDialogFrame } from './EditorDialogFrame';
import { useEscapeKey } from '../../lib/useEscapeKey';
import { Plus, Trash2 } from 'lucide-react';
import { slugify } from '../../lib/obsidian-parser';
import type { ChallengeType, PointOfInterestEntry } from '../../types';
import { POI_STATES } from './dm-utils';

interface ChallengeEditorModalProps {
  initialChallenge: PointOfInterestEntry;
  isNew: boolean;
  onSave: (poi: PointOfInterestEntry) => void;
  onClose: () => void;
}

const CHALLENGE_TYPES: Array<{ id: ChallengeType; label: string }> = [
  { id: 'ponto-de-interesse', label: 'Ponto de Interesse' },
  { id: 'acesso', label: 'Desafio de Acesso' },
  { id: 'furtividade', label: 'Cena de Furtividade' },
  { id: 'perseguicao', label: 'Perseguição' },
  { id: 'ritual-complexo', label: 'Ritual Complexo' },
];

export const ChallengeEditorModal: React.FC<ChallengeEditorModalProps> = ({
  initialChallenge,
  isNew,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<PointOfInterestEntry>(() => structuredClone(initialChallenge));

  useEscapeKey(onClose);

  const updateField = <K extends keyof PointOfInterestEntry>(
    key: K,
    value: PointOfInterestEntry[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const lockOptions = Array.from(
    new Set(draft.challenges.map((c) => c.name.trim()).filter(Boolean))
  );

  // A pista guarda o nome do desafio que a tranca: renomear ou apagar o desafio leva as pistas junto
  const renameChallenge = (idx: number, name: string) => {
    setDraft((prev) => {
      const oldName = prev.challenges[idx]?.name.trim() ?? '';
      const newName = name.trim();
      return {
        ...prev,
        challenges: prev.challenges.map((entry, i) => (i === idx ? { ...entry, name } : entry)),
        information:
          oldName && newName && oldName !== newName
            ? prev.information.map((info) =>
                info.lockedBy?.trim() === oldName ? { ...info, lockedBy: newName } : info
              )
            : prev.information,
      };
    });
  };

  const removeChallenge = (idx: number) => {
    setDraft((prev) => {
      const name = prev.challenges[idx]?.name.trim() ?? '';
      const stillUsed = prev.challenges.some((c, i) => i !== idx && c.name.trim() === name);
      return {
        ...prev,
        challenges: prev.challenges.filter((_, i) => i !== idx),
        information:
          name && !stillUsed
            ? prev.information.map((info) =>
                info.lockedBy?.trim() === name ? { ...info, lockedBy: undefined } : info
              )
            : prev.information,
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draft.name.trim();
    if (!cleanName) return;

    const challengeNames = new Set(
      draft.challenges.map((c) => c.name.trim()).filter(Boolean)
    );
    const finalPoi: PointOfInterestEntry = {
      ...draft,
      id: isNew
        ? `poi-${slugify(draft.caseName ? `${draft.caseName}-${cleanName}` : cleanName) || Date.now().toString(36)}`
        : draft.id,
      name: cleanName,
      challenges: draft.challenges.filter((c) => c.name.trim() || c.desc.trim()),
      information: draft.information
        .filter((i) => i.name.trim() || i.desc.trim())
        .map(({ lockedBy, ...info }) => {
          const lock = lockedBy?.trim();
          return lock && challengeNames.has(lock) ? { ...info, lockedBy: lock } : info;
        }),
      interactions: draft.interactions.filter((i) => i.name.trim() || i.desc.trim()),
      resources: draft.resources.filter((r) => r.name.trim() || r.desc.trim()),
    };

    onSave(finalPoi);
  };

  return (
    <EditorDialogFrame
      titleId="challenge-editor-title"
      title={isNew ? 'Novo desafio / ponto de interesse' : `Editar ${initialChallenge.name}`}
      subtitle="Compatível com Template - Ponto de Interesse.md (OP2 - Ponto de Interesse)."
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        {/* Metadados */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-[13px] text-z-ink2 sm:col-span-2">
            Nome do ponto / desafio *
            <input
              type="text"
              required
              value={draft.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Ex.: Altar da Capela…"
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>
          <label className="block text-[13px] text-z-ink2">
            Tipo
            <select
              value={draft.type}
              onChange={(e) => updateField('type', e.target.value as ChallengeType)}
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            >
              {CHALLENGE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[13px] text-z-ink2">
            Estado
            <select
              value={draft.state}
              onChange={(e) => updateField('state', e.target.value)}
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            >
              {POI_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-[13px] text-z-ink2">
            Caso / Sessão
            <input
              type="text"
              value={draft.caseName ?? ''}
              onChange={(e) => updateField('caseName', e.target.value)}
              placeholder="Ex.: A Noite de Yule…"
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>
          <label className="block text-[13px] text-z-ink2">
            Cena
            <input
              type="text"
              value={draft.scene ?? ''}
              onChange={(e) => updateField('scene', e.target.value)}
              placeholder="Ex.: Cena 2 - O Salão…"
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>
          <label className="block text-[13px] text-z-ink2">
            Ordem
            <input
              type="text"
              value={draft.order ?? ''}
              onChange={(e) => updateField('order', e.target.value)}
              placeholder="Ex.: Ponto 1…"
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>
        </div>

        <label className="block text-[13px] text-z-ink2">
          Descrição narrável (primeira visita ao investigar)
          <textarea
            rows={3}
            value={draft.description}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Primeiro o normal, depois o estranho…"
            className="z-input mt-1 w-full px-3 py-2 text-[14px]"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-[13px] text-z-ink2">
            Perícias disponíveis
            <input
              type="text"
              value={draft.skills}
              onChange={(e) => updateField('skills', e.target.value)}
              placeholder="Percepção · Inspecionar · Bruxaria…"
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>
          <label className="block text-[13px] text-z-ink2">
            Peça da solução
            <input
              type="text"
              value={draft.solutionPiece ?? ''}
              onChange={(e) => updateField('solutionPiece', e.target.value)}
              placeholder="O que este ponto guarda do mistério…"
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>
          <label className="block text-[13px] text-z-ink2">
            Pontos relacionados
            <input
              type="text"
              value={draft.related ?? ''}
              onChange={(e) => updateField('related', e.target.value)}
              placeholder="Outros pontos ligados (ou —)…"
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>
        </div>

        {/* Desafios de Acesso (antes das pistas, que podem ficar atrás deles) */}
        <div className="border-t border-z-rule pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-[14px] font-medium text-ink">Desafios de Acesso</span>
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  challenges: [...prev.challenges, { name: '', desc: '' }],
                }))
              }
              className="z-btn ctl-sm gap-1"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Adicionar
            </button>
          </div>
          {draft.challenges.length === 0 ? (
            <p className="text-[13px] text-z-ink3">Nenhum item configurado.</p>
          ) : (
            <div className="space-y-2">
              {draft.challenges.map((item, idx) => (
                <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => renameChallenge(idx, e.target.value)}
                    placeholder="Bloqueio — Método (DT / PA / senha)…"
                    aria-label="Nome do desafio de acesso"
                    className="z-input px-2.5 py-1.5 text-[13px] sm:w-2/5"
                  />
                  <input
                    type="text"
                    value={item.desc}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        challenges: prev.challenges.map((entry, i) =>
                          i === idx ? { ...entry, desc: e.target.value } : entry
                        ),
                      }))
                    }
                    placeholder="Limite · Falha/risco · Resultado…"
                    aria-label="Descrição do desafio de acesso"
                    className="z-input flex-1 px-2.5 py-1.5 text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={() => removeChallenge(idx)}
                    className="z-btn-ghost self-end p-1.5 text-z-ink3 hover:text-z-app2 sm:self-center"
                    aria-label="Remover desafio de acesso"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quadro de Informações */}
        <div className="border-t border-z-rule pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-[14px] font-medium text-ink">
              Quadro de Informações (Perícia + DT)
            </span>
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  information: [
                    ...prev.information,
                    { name: 'Percepção 6', desc: '', revealed: false },
                  ],
                }))
              }
              className="z-btn ctl-sm gap-1"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Adicionar pista
            </button>
          </div>
          <div className="space-y-2">
            {draft.information.map((info, idx) => (
              <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={info.name}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      information: prev.information.map((item, i) =>
                        i === idx ? { ...item, name: e.target.value } : item
                      ),
                    }))
                  }
                  placeholder="Percepção 6…"
                  className="z-input px-2.5 py-1.5 text-[13px] sm:w-40"
                />
                <input
                  type="text"
                  value={info.desc}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      information: prev.information.map((item, i) =>
                        i === idx ? { ...item, desc: e.target.value } : item
                      ),
                    }))
                  }
                  placeholder="Informação objetiva entregue aos jogadores…"
                  className="z-input flex-1 px-2.5 py-1.5 text-[13px]"
                />
                {lockOptions.length > 0 ? (
                  <select
                    value={
                      info.lockedBy && lockOptions.includes(info.lockedBy.trim())
                        ? info.lockedBy.trim()
                        : ''
                    }
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        information: prev.information.map((item, i) =>
                          i === idx ? { ...item, lockedBy: e.target.value || undefined } : item
                        ),
                      }))
                    }
                    aria-label="Desafio de acesso que tranca esta pista"
                    className="z-input px-2 py-1.5 text-[13px] sm:w-44"
                  >
                    <option value="">Livre</option>
                    {lockOptions.map((name) => (
                      <option key={name} value={name}>
                        Atrás de: {name}
                      </option>
                    ))}
                  </select>
                ) : null}
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      information: prev.information.filter((_, i) => i !== idx),
                    }))
                  }
                  className="z-btn-ghost self-end p-1.5 text-z-ink3 hover:text-z-app2 sm:self-center"
                  aria-label="Remover informação"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Interações */}
        {(
          [
            {
              key: 'interactions',
              title: 'Interações e ferramentas',
              namePlaceholder: 'Interagir — Ação (ou Ferramenta — Item)…',
              descPlaceholder: 'Resultado concreto da ação…',
            },
          ] as const
        ).map((sec) => (
          <div key={sec.key} className="border-t border-z-rule pt-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-[14px] font-medium text-ink">{sec.title}</span>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    [sec.key]: [...prev[sec.key], { name: '', desc: '' }],
                  }))
                }
                className="z-btn ctl-sm gap-1"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Adicionar
              </button>
            </div>
            {draft[sec.key].length === 0 ? (
              <p className="text-[13px] text-z-ink3">Nenhum item configurado.</p>
            ) : (
              <div className="space-y-2">
                {draft[sec.key].map((item, idx) => (
                  <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [sec.key]: prev[sec.key].map((entry, i) =>
                            i === idx ? { ...entry, name: e.target.value } : entry
                          ),
                        }))
                      }
                      placeholder={sec.namePlaceholder}
                      className="z-input px-2.5 py-1.5 text-[13px] sm:w-2/5"
                    />
                    <input
                      type="text"
                      value={item.desc}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [sec.key]: prev[sec.key].map((entry, i) =>
                            i === idx ? { ...entry, desc: e.target.value } : entry
                          ),
                        }))
                      }
                      placeholder={sec.descPlaceholder}
                      className="z-input flex-1 px-2.5 py-1.5 text-[13px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          [sec.key]: prev[sec.key].filter((_, i) => i !== idx),
                        }))
                      }
                      className="z-btn-ghost self-end p-1.5 text-z-ink3 hover:text-z-app2 sm:self-center"
                      aria-label="Remover item"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Recursos Coletáveis */}
        <div className="border-t border-z-rule pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-[14px] font-medium text-ink">Recursos coletáveis</span>
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  resources: [...prev.resources, { name: '', desc: '', taken: false }],
                }))
              }
              className="z-btn ctl-sm gap-1"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Adicionar recurso
            </button>
          </div>
          {draft.resources.length === 0 ? (
            <p className="text-[13px] text-z-ink3">Nenhum recurso neste ponto.</p>
          ) : (
            <div className="space-y-2">
              {draft.resources.map((res, idx) => (
                <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={res.name}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        resources: prev.resources.map((entry, i) =>
                          i === idx ? { ...entry, name: e.target.value } : entry
                        ),
                      }))
                    }
                    placeholder="Nome do item ou recurso…"
                    className="z-input px-2.5 py-1.5 text-[13px] sm:w-2/5"
                  />
                  <input
                    type="text"
                    value={res.desc}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        resources: prev.resources.map((entry, i) =>
                          i === idx ? { ...entry, desc: e.target.value } : entry
                        ),
                      }))
                    }
                    placeholder="Como obter · Efeito mecânico…"
                    className="z-input flex-1 px-2.5 py-1.5 text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        resources: prev.resources.filter((_, i) => i !== idx),
                      }))
                    }
                    className="z-btn-ghost self-end p-1.5 text-z-ink3 hover:text-z-app2 sm:self-center"
                    aria-label="Remover recurso"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Contexto Secreto + Estado Persistente */}
        <div className="grid gap-3 border-t border-z-rule pt-4 sm:grid-cols-2">
          <label className="block text-[13px] text-z-ink2">
            Contexto secreto do Mestre
            <textarea
              rows={3}
              value={draft.context}
              onChange={(e) => updateField('context', e.target.value)}
              placeholder="Verdade escondida, dependências, informações falsas…"
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>
          <label className="block text-[13px] text-z-ink2">
            Estado persistente
            <textarea
              rows={3}
              value={draft.persistentState ?? ''}
              onChange={(e) => updateField('persistentState', e.target.value)}
              placeholder="O que muda permanentemente após a investigação…"
              className="z-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t-2 border-z-paper px-6 py-3.5">
        <button
          type="button"
          onClick={onClose}
          className="z-btn ctl-lg"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={!draft.name.trim()}
          className="z-btn-primary ctl-lg"
        >
          {isNew ? 'Criar desafio' : 'Salvar alterações'}
        </button>
      </div>
    </EditorDialogFrame>
  );
};
