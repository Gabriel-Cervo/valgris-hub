import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const updateField = <K extends keyof PointOfInterestEntry>(
    key: K,
    value: PointOfInterestEntry[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draft.name.trim();
    if (!cleanName) return;

    const finalPoi: PointOfInterestEntry = {
      ...draft,
      id: isNew
        ? `poi-${slugify(draft.caseName ? `${draft.caseName}-${cleanName}` : cleanName) || Date.now().toString(36)}`
        : draft.id,
      name: cleanName,
      challenges: draft.challenges.filter((c) => c.name.trim() || c.desc.trim()),
      information: draft.information.filter((i) => i.name.trim() || i.desc.trim()),
      interactions: draft.interactions.filter((i) => i.name.trim() || i.desc.trim()),
      resources: draft.resources.filter((r) => r.name.trim() || r.desc.trim()),
    };

    onSave(finalPoi);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="challenge-editor-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="dossier-frame dossier-modal-surface animate-dossier-in flex max-h-[90dvh] w-full max-w-3xl flex-col"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-4">
          <div className="min-w-0">
            <h2
              id="challenge-editor-title"
              className="font-display text-[22px] font-semibold leading-tight text-ink"
            >
              {isNew ? 'Novo desafio / ponto de interesse' : `Editar ${initialChallenge.name}`}
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              Compatível com Template - Ponto de Interesse.md (OP2 - Ponto de Interesse).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost p-1.5 text-ink-muted"
            aria-label="Fechar editor"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Metadados */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-[13px] text-ink-secondary sm:col-span-2">
              Nome do ponto / desafio *
              <input
                type="text"
                required
                value={draft.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Ex.: Altar da Capela…"
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-ink-secondary">
              Tipo
              <select
                value={draft.type}
                onChange={(e) => updateField('type', e.target.value as ChallengeType)}
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
              >
                {CHALLENGE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[13px] text-ink-secondary">
              Estado
              <select
                value={draft.state}
                onChange={(e) => updateField('state', e.target.value)}
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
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
            <label className="block text-[13px] text-ink-secondary">
              Caso / Sessão
              <input
                type="text"
                value={draft.caseName ?? ''}
                onChange={(e) => updateField('caseName', e.target.value)}
                placeholder="Ex.: A Noite de Yule…"
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-ink-secondary">
              Cena
              <input
                type="text"
                value={draft.scene ?? ''}
                onChange={(e) => updateField('scene', e.target.value)}
                placeholder="Ex.: Cena 2 - O Salão…"
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-ink-secondary">
              Ordem
              <input
                type="text"
                value={draft.order ?? ''}
                onChange={(e) => updateField('order', e.target.value)}
                placeholder="Ex.: Ponto 1…"
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
          </div>

          <label className="block text-[13px] text-ink-secondary">
            Descrição narrável (primeira visita ao investigar)
            <textarea
              rows={3}
              value={draft.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Primeiro o normal, depois o estranho…"
              className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-[13px] text-ink-secondary">
              Perícias disponíveis
              <input
                type="text"
                value={draft.skills}
                onChange={(e) => updateField('skills', e.target.value)}
                placeholder="Percepção · Inspecionar · Bruxaria…"
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-ink-secondary">
              Peça da solução
              <input
                type="text"
                value={draft.solutionPiece ?? ''}
                onChange={(e) => updateField('solutionPiece', e.target.value)}
                placeholder="O que este ponto guarda do mistério…"
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-ink-secondary">
              Pontos relacionados
              <input
                type="text"
                value={draft.related ?? ''}
                onChange={(e) => updateField('related', e.target.value)}
                placeholder="Outros pontos ligados (ou —)…"
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
          </div>

          {/* Quadro de Informações */}
          <div className="border-t border-line pt-4">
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
                className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[13px] font-medium"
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
                    className="dossier-input px-2.5 py-1.5 text-[13px] sm:w-40"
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
                    className="dossier-input flex-1 px-2.5 py-1.5 text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        information: prev.information.filter((_, i) => i !== idx),
                      }))
                    }
                    className="btn-ghost self-end p-1.5 text-ink-muted hover:text-crimson-text sm:self-center"
                    aria-label="Remover informação"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Desafios de Acesso & Interações */}
          {(
            [
              {
                key: 'challenges',
                title: 'Desafios de Acesso',
                namePlaceholder: 'Bloqueio — Método (DT / PA / senha)…',
                descPlaceholder: 'Limite · Falha/risco · Resultado…',
              },
              {
                key: 'interactions',
                title: 'Interações e ferramentas',
                namePlaceholder: 'Interagir — Ação (ou Ferramenta — Item)…',
                descPlaceholder: 'Resultado concreto da ação…',
              },
            ] as const
          ).map((sec) => (
            <div key={sec.key} className="border-t border-line pt-4">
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
                  className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[13px] font-medium"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Adicionar
                </button>
              </div>
              {draft[sec.key].length === 0 ? (
                <p className="text-[13px] text-ink-muted">Nenhum item configurado.</p>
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
                        className="dossier-input px-2.5 py-1.5 text-[13px] sm:w-2/5"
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
                        className="dossier-input flex-1 px-2.5 py-1.5 text-[13px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            [sec.key]: prev[sec.key].filter((_, i) => i !== idx),
                          }))
                        }
                        className="btn-ghost self-end p-1.5 text-ink-muted hover:text-crimson-text sm:self-center"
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
          <div className="border-t border-line pt-4">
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
                className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[13px] font-medium"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Adicionar recurso
              </button>
            </div>
            {draft.resources.length === 0 ? (
              <p className="text-[13px] text-ink-muted">Nenhum recurso neste ponto.</p>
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
                      className="dossier-input px-2.5 py-1.5 text-[13px] sm:w-2/5"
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
                      className="dossier-input flex-1 px-2.5 py-1.5 text-[13px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          resources: prev.resources.filter((_, i) => i !== idx),
                        }))
                      }
                      className="btn-ghost self-end p-1.5 text-ink-muted hover:text-crimson-text sm:self-center"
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
          <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
            <label className="block text-[13px] text-ink-secondary">
              Contexto secreto do Mestre
              <textarea
                rows={3}
                value={draft.context}
                onChange={(e) => updateField('context', e.target.value)}
                placeholder="Verdade escondida, dependências, informações falsas…"
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
            <label className="block text-[13px] text-ink-secondary">
              Estado persistente
              <textarea
                rows={3}
                value={draft.persistentState ?? ''}
                onChange={(e) => updateField('persistentState', e.target.value)}
                placeholder="O que muda permanentemente após a investigação…"
                className="dossier-input mt-1 w-full px-3 py-2 text-[14px]"
              />
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary px-4 py-2 text-[13px] font-medium"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!draft.name.trim()}
            className="btn-primary px-4 py-2 text-[13px] font-medium"
          >
            {isNew ? 'Criar desafio' : 'Salvar alterações'}
          </button>
        </div>
      </form>
    </div>
  );
};
