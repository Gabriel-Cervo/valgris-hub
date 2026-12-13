import { useDesktopSheet } from './useDesktopSheet';
import React, { useEffect, useState } from 'react';
import { newId } from '../../lib/id';
import { Plus, Trash2 } from 'lucide-react';
import { ATTRIBUTES, SKILLS } from '../../lib/op2-rules';
import type { AttackEntry, AttributeKey, CharacterSheet, SkillId } from '../../types';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import { InlineMarkdown } from './InlineMarkdown';
import { buildAttackRollDraft, type DiceRollDraft } from './sheet-utils';

interface SheetAttacksSectionProps {
  sheet: CharacterSheet;
  canEditOperational?: boolean;
  canEditStructural: boolean;
  /** Lista de ataques aberta (Pavor e DT ficam sempre à vista). */
  open?: boolean;
  onToggleOpen?: () => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  onCycleDread?: () => void;
}

/**
 * Ataques + Pavor/DT no estilo Zine do Fim: etiqueta "ataques" recolhível, nome em Anton,
 * fórmula em Special Elite, fio 3px no topo. A zona é papel (`.zine-zone-paper`), para não
 * repetir a cor da atribuição dos dons e perícias.
 */
export const SheetAttacksSection: React.FC<SheetAttacksSectionProps> = ({
  sheet,
  canEditOperational = false,
  canEditStructural,
  open = true,
  onToggleOpen,
  onUpdateFullSheet,
  onOpenRoller,
  onCycleDread,
}) => {
  const desktop = useDesktopSheet();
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
      id: newId('atk'),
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
    <section
      aria-labelledby="section-attacks"
      className="zine-zone-paper flex min-w-0 flex-col gap-2.5 border-t-[3px] border-z-rule pt-3"
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          className="zine-th"
        >
          <h2 id="section-attacks" className="z-tag m-0">
            ataques
          </h2>
          <span
            aria-hidden="true"
            className="zine-th-arrow"
            style={{ transform: open ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          >
            ▾
          </span>
          {!open && sheet.attacks.length > 0 ? (
            <span className="font-typewriter tabular-nums text-[14px] text-z-ink3">
              {sheet.attacks.length}
            </span>
          ) : null}
        </button>

        {canEditStructural && open ? (
          <button
            type="button"
            onClick={() => setAddingAttack((v) => !v)}
            className="z-btn ctl-sm"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Ataque
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5 font-typewriter text-[15px] leading-[1.5] text-z-ink2 lg:text-[16px]">
        {open && sheet.attacks.length === 0 ? (
          <p className="m-0 text-[14px] text-z-ink3">nenhum ataque registrado.</p>
        ) : null}
        {(open ? sheet.attacks : []).map((atk) => {
          const draft = buildAttackRollDraft(sheet, atk);
          const attrLabel = ATTRIBUTES[atk.attribute]?.label.toLowerCase() ?? atk.attribute;
          const skillDef = SKILLS.find((s) => s.id === atk.skill);
          const skillLabel = skillDef ? skillDef.label.toLowerCase() : atk.skill;
          // Só retira a fórmula do texto se ela repetir exatamente os dados da ficha.
          const formula = `Teste ${draft.dice.join(' + ')} (${attrLabel} + ${skillLabel}) · Dano ${atk.damageFormula}`;
          const repeats = atk.desc.toLowerCase().startsWith(formula.toLowerCase()) &&
            /^[. (·]|^$/.test(atk.desc.slice(formula.length));
          const note = repeats ? atk.desc.slice(formula.length).replace(/^[. ·]+/, '') : atk.desc;

          return (
            <div key={atk.id} className="group flex items-start justify-between gap-2 md:mb-3">
              <button
                type="button"
                onClick={() => onOpenRoller(draft)}
                title={`Rolar ataque ${atk.name} (${draft.dice.join(' + ')})`}
                className="min-w-0 flex-1 bg-transparent p-0 text-left transition-colors duration-150 hover:bg-[var(--main-wash)]"
              >
                {desktop ? (
                  <>
                    <span className="block break-words border-b border-z-rule pb-1 font-anton text-[22px] leading-tight text-z-paper">
                      {atk.name}
                    </span>
                    <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2">
                      <span>{attrLabel} + {skillLabel}</span>
                      <span className="font-anton uppercase text-z-paper">{draft.dice.join(' + ')}</span>
                    </span>
                    <span className="my-1 flex items-baseline justify-between gap-2 font-anton uppercase text-z-paper">
                      Dano <span className="text-[20px]">{atk.damageFormula || '—'}</span>
                    </span>
                    {note && (
                      <span className="block text-[14px] text-z-ink2">
                        <InlineMarkdown text={note} />
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span
                      className="font-anton mr-2 text-[20px] leading-tight lg:text-[22px]"
                      style={{ color: 'var(--main)' }}
                    >
                      {atk.name}
                    </span>
                    <span className="text-z-ink2">
                      {attrLabel} + {skillLabel} · {atk.damageFormula}
                    </span>
                    {atk.desc ? (
                      <span className="block text-[14px] text-z-ink3">
                        <InlineMarkdown text={atk.desc} />
                      </span>
                    ) : null}
                  </>
                )}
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
                        Ataque <strong>{atk.name}</strong> removido.
                      </>,
                      () =>
                        onUpdateFullSheet((prev) => ({
                          ...prev,
                          attacks: restoreAt(prev.attacks, index, atk),
                        }))
                    );
                  }}
                  aria-label={`Remover ataque ${atk.name}`}
                  className="z-btn-ghost flex h-7 w-7 shrink-0 items-center justify-center p-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          );
        })}

        {/* Linha de Pavor e DT */}
        <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {onCycleDread && canEditOperational ? (
              <button
                type="button"
                onClick={onCycleDread}
                title="Alternar Dado de Pavor (desligado → d6 → d8 → d10 → d12)"
                className="inline-flex items-baseline gap-1.5 bg-transparent p-0 text-left hover:underline"
              >
                <span className="font-anton text-[17px] text-z-paper lg:text-[18px]">pavor</span>
                <span className="font-typewriter text-[15px] text-z-ink2 lg:text-[16px]">
                  {sheet.dreadDie ?? '—'}
                </span>
              </button>
            ) : (
              <span className="inline-flex items-baseline gap-1.5">
                <span className="font-anton text-[17px] text-z-paper lg:text-[18px]">pavor</span>
                <span className="font-typewriter text-[15px] text-z-ink2 lg:text-[16px]">
                  {sheet.dreadDie ?? '—'}
                </span>
              </span>
            )}
            <span aria-hidden="true" className="text-z-ink3">
              ·
            </span>
            <span className="inline-flex items-baseline gap-1.5">
              <span className="font-anton text-[17px] text-z-paper lg:text-[18px]">dt</span>
              <span className="font-typewriter tabular-nums text-[15px] text-z-ink2 lg:text-[16px]">
                7
              </span>
            </span>
          </div>
        </div>
      </div>

      {canEditStructural && open && addingAttack ? (
        <form onSubmit={handleAddAttack} className="z-panel space-y-2.5 p-3">
          <input
            type="text"
            value={newAttackName}
            onChange={(e) => setNewAttackName(e.target.value)}
            placeholder="Nome do ataque…"
            aria-label="Nome do ataque"
            className="z-input w-full px-2.5 py-1.5 text-[16px]"
            required
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={newAttackAttr}
              onChange={(e) => setNewAttackAttr(e.target.value as AttributeKey)}
              aria-label="Atributo do ataque"
              className="z-input px-2 py-1.5 text-[16px]"
            >
              <option value="fisico">Físico</option>
              <option value="mente">Mente</option>
              <option value="emocao">Emoção</option>
            </select>
            <select
              value={newAttackSkill}
              onChange={(e) => setNewAttackSkill(e.target.value as SkillId)}
              aria-label="Perícia do ataque"
              className="z-input px-2 py-1.5 text-[16px]"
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
              className="z-input px-2 py-1.5 text-[16px]"
            />
          </div>
          <input
            type="text"
            value={newAttackDesc}
            onChange={(e) => setNewAttackDesc(e.target.value)}
            placeholder="Descrição e efeitos especiais…"
            aria-label="Descrição do ataque"
            className="z-input w-full px-2.5 py-1.5 text-[16px]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingAttack(false)}
              className="z-btn-ghost ctl-sm"
            >
              Cancelar
            </button>
            <button type="submit" className="z-btn ctl-sm">
              Adicionar ataque
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
};
