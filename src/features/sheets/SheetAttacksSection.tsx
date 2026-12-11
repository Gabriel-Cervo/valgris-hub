import React, { useEffect, useState } from 'react';
import { Dices, Plus, Trash2 } from 'lucide-react';
import { ATTRIBUTES, SKILLS } from '../../lib/op2-rules';
import type { AttackEntry, AttributeKey, CharacterSheet, SkillId } from '../../types';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import { InlineMarkdown } from './InlineMarkdown';
import { buildAttackRollDraft, type DiceRollDraft } from './sheet-utils';
import { PHASE_LABELS } from './sheet-front-shared';

/** Ataques do PJ com rolagem direta e o mini-formulário de novo ataque do mestre. */
interface SheetAttacksSectionProps {
  sheet: CharacterSheet;
  canEditStructural: boolean;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
}

export const SheetAttacksSection: React.FC<SheetAttacksSectionProps> = ({ sheet, canEditStructural, onUpdateFullSheet, onOpenRoller }) => {
  const offerUndo = useUndoToast();
  const [addingAttack, setAddingAttack] = useState(false);
  const [newAttackName, setNewAttackName] = useState('');
  const [newAttackAttr, setNewAttackAttr] = useState<AttributeKey>('fisico');
  const [newAttackSkill, setNewAttackSkill] = useState<SkillId>('luta');
  const [newAttackDamage, setNewAttackDamage] = useState('RA + 1');
  const [newAttackDesc, setNewAttackDesc] = useState('');
  const handleAddAttack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditStructural || !newAttackName.trim()) return;
    const entry: AttackEntry = {
      id: `atk-${Date.now().toString(36)}`,
      name: newAttackName.trim(),
      attribute: newAttackAttr,
      skill: newAttackSkill,
      damageFormula: newAttackDamage.trim() || 'RA',
      phase: newAttackSkill === 'pontaria' ? 'distancia' : 'corpo-a-corpo',
      range: newAttackSkill === 'pontaria' ? 'curto' : 'corpo-a-corpo',
      element: 'mundano',
      desc: newAttackDesc.trim() || `${ATTRIBUTES[newAttackAttr].label} + ${newAttackSkill}`,
    };
    onUpdateFullSheet((prev) => ({ ...prev, attacks: [...prev.attacks, entry] }));
    setNewAttackName('');
    setNewAttackDesc('');
    setAddingAttack(false);
  };

  // Trocar de ficha fecha formulários e descarta rascunhos
  useEffect(() => {
    setAddingAttack(false);
     
  }, [sheet.id]);

  return (
    <section aria-labelledby="section-attacks" className="border-t border-line-strong pt-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="section-attacks"
          className="font-display text-[22px] font-semibold leading-tight text-ink"
        >
          Ataques
        </h2>
        {canEditStructural ? (
          <button
            type="button"
            onClick={() => setAddingAttack((v) => !v)}
            className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[13px] text-ink-secondary"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Novo ataque
          </button>
        ) : null}
      </div>

      <div className="mt-2 divide-y divide-line-subtle">
        {sheet.attacks.length === 0 ? (
          <p className="py-3 text-[14px] text-ink-muted">Nenhum ataque registrado.</p>
        ) : (
          sheet.attacks.map((atk) => {
            const draft = buildAttackRollDraft(sheet, atk);
            return (
              <article key={atk.id} className="py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-medium text-ink">{atk.name}</h3>
                    <div className="tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-ink-muted">
                      <span className="font-medium text-ink">{draft.dice.join(' + ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>Dano {atk.damageFormula}</span>
                      {atk.phase ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{PHASE_LABELS[atk.phase] ?? atk.phase}</span>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenRoller(draft)}
                      className="btn-secondary inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[13px] font-medium"
                    >
                      <Dices className="h-3.5 w-3.5 text-crimson-text" aria-hidden="true" />
                      <span>Rolar</span>
                    </button>
                    {canEditStructural ? (
                      <button
                        type="button"
                        onClick={() => {
                          const index = sheet.attacks.findIndex((a) => a.id === atk.id);
                          onUpdateFullSheet((prev) => ({
                            ...prev,
                            attacks: prev.attacks.filter((a) => a.id !== atk.id),
                          }));
                          offerUndo(
                            <>
                              Ataque <strong className="font-medium">{atk.name}</strong> removido.
                            </>,
                            () =>
                              onUpdateFullSheet((prev) => ({
                                ...prev,
                                attacks: restoreAt(prev.attacks, index, atk),
                              }))
                          );
                        }}
                        aria-label={`Remover ataque ${atk.name}`}
                        className="btn-ghost flex h-8 w-8 items-center justify-center rounded-[2px] text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>
                <p className="mt-1.5 max-w-[64ch] text-[14px] leading-[1.55] text-ink-secondary">
                  <InlineMarkdown text={atk.desc} />
                </p>
              </article>
            );
          })
        )}
      </div>

      {canEditStructural && addingAttack ? (
        <form
          onSubmit={handleAddAttack}
          className="dossier-surface mt-3 space-y-2.5 p-3.5"
        >
          <input
            type="text"
            value={newAttackName}
            onChange={(e) => setNewAttackName(e.target.value)}
            placeholder="Nome do ataque…"
            aria-label="Nome do ataque"
            className="dossier-input w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
            required
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={newAttackAttr}
              onChange={(e) => setNewAttackAttr(e.target.value as AttributeKey)}
              aria-label="Atributo do ataque"
              className="dossier-input rounded-[2px] px-2 py-1.5 text-[13px]"
            >
              <option value="fisico">Físico</option>
              <option value="mente">Mente</option>
              <option value="emocao">Emoção</option>
            </select>
            <select
              value={newAttackSkill}
              onChange={(e) => setNewAttackSkill(e.target.value as SkillId)}
              aria-label="Perícia do ataque"
              className="dossier-input rounded-[2px] px-2 py-1.5 text-[13px]"
            >
              {SKILLS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newAttackDamage}
              onChange={(e) => setNewAttackDamage(e.target.value)}
              placeholder="RA + 1"
              aria-label="Fórmula de dano"
              className="dossier-input rounded-[2px] px-2 py-1.5 text-[13px]"
            />
          </div>
          <input
            type="text"
            value={newAttackDesc}
            onChange={(e) => setNewAttackDesc(e.target.value)}
            placeholder="Descrição e efeitos especiais…"
            aria-label="Descrição do ataque"
            className="dossier-input w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setAddingAttack(false)}
              className="btn-ghost rounded-[2px] px-2.5 py-1 text-[13px]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-secondary rounded-[2px] px-3 py-1 text-[13px] font-medium"
            >
              Adicionar ataque
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
};
