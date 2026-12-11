import React, { useEffect, useState } from 'react';
import { Dices, Plus, Trash2 } from 'lucide-react';
import { ATTRIBUTES, SKILLS } from '../../lib/op2-rules';
import type { AttackEntry, AttributeKey, CharacterSheet, SkillId } from '../../types';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import { InlineMarkdown } from './InlineMarkdown';
import { buildAttackRollDraft, type DiceRollDraft } from './sheet-utils';
import { PHASE_LABELS } from './sheet-front-shared';

/** Ataques R3 do PJ: fita "Ataques", linhas limpas sem cartões e rolagem direta. */
interface SheetAttacksSectionProps {
  sheet: CharacterSheet;
  canEditStructural: boolean;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
}

export const SheetAttacksSection: React.FC<SheetAttacksSectionProps> = ({
  sheet,
  canEditStructural,
  onUpdateFullSheet,
  onOpenRoller,
}) => {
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

  useEffect(() => {
    setAddingAttack(false);
  }, [sheet.id]);

  return (
    <section aria-labelledby="section-attacks" className="min-w-0 flex flex-col gap-2">
      <div className="mb-2 flex min-h-9 items-center justify-between gap-2">
        <h2 id="section-attacks" className="r3-ribbon">
          Ataques
        </h2>
        {canEditStructural ? (
          <button
            type="button"
            onClick={() => setAddingAttack((v) => !v)}
            className="r3-tg"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Novo ataque
          </button>
        ) : null}
      </div>

      <div>
        {sheet.attacks.length === 0 ? (
          <p className="py-2 text-[14px] text-ink-muted">Nenhum ataque registrado.</p>
        ) : (
          sheet.attacks.map((atk) => {
            const draft = buildAttackRollDraft(sheet, atk);
            return (
              <article key={atk.id} className="border-b border-line-subtle py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="r3-bn r3-bn--plain">{atk.name}</h3>
                    <div className="font-ui tabular-nums mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] font-semibold text-ink-muted">
                      <span className="text-ink">{draft.dice.join(' + ')}</span>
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

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenRoller(draft)}
                      className="r3-tg"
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
                        className="btn-ghost flex h-7 w-7 items-center justify-center text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>
                {atk.desc ? (
                  <p className="mt-1.5 max-w-[64ch] text-[15px] leading-[1.55] text-ink-secondary">
                    <InlineMarkdown text={atk.desc} />
                  </p>
                ) : null}
              </article>
            );
          })
        )}
      </div>

      {canEditStructural && addingAttack ? (
        <form onSubmit={handleAddAttack} className="dossier-surface mt-2 space-y-2.5 p-3.5">
          <input
            type="text"
            value={newAttackName}
            onChange={(e) => setNewAttackName(e.target.value)}
            placeholder="Nome do ataque…"
            aria-label="Nome do ataque"
            className="dossier-input w-full px-2.5 py-1.5 text-[14px]"
            required
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={newAttackAttr}
              onChange={(e) => setNewAttackAttr(e.target.value as AttributeKey)}
              aria-label="Atributo do ataque"
              className="dossier-input px-2 py-1.5 text-[13px]"
            >
              <option value="fisico">Físico</option>
              <option value="mente">Mente</option>
              <option value="emocao">Emoção</option>
            </select>
            <select
              value={newAttackSkill}
              onChange={(e) => setNewAttackSkill(e.target.value as SkillId)}
              aria-label="Perícia do ataque"
              className="dossier-input px-2 py-1.5 text-[13px]"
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
              className="dossier-input px-2 py-1.5 text-[13px]"
            />
          </div>
          <input
            type="text"
            value={newAttackDesc}
            onChange={(e) => setNewAttackDesc(e.target.value)}
            placeholder="Descrição e efeitos especiais…"
            aria-label="Descrição do ataque"
            className="dossier-input w-full px-2.5 py-1.5 text-[14px]"
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setAddingAttack(false)}
              className="btn-ghost ctl-sm"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-secondary ctl-sm">
              Adicionar ataque
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
};
