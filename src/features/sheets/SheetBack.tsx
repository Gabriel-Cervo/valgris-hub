import { clamp } from '../../lib/math';
import React, { useEffect, useState } from 'react';
import { newId } from '../../lib/id';
import {
  ChevronDown,
  ChevronRight,
  Dices,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type {
  CharacterSheet,
  ClockEntry,
  PlayerSheetPatch,
  RelationEntry,
} from '../../types';
import { InlineMarkdown } from './InlineMarkdown';
import { PrivateDiarySection } from './PrivateDiarySection';
import {
  MAX_BOND_POINTS,
  getRelationPointsRemaining,
  getVisiblePersonalClocks,
  isRelationNegative,
  removeRelationClocks,
  resetAllRelationPoints,
  setRelationNegative,
  setRelationPointsRemaining,
  type DiceRollDraft,
} from './sheet-utils';

interface SheetBackProps {
  sheet: CharacterSheet;
  isDm: boolean;
  canEditOperational: boolean;
  canEditStructural: boolean;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onOpenRoller: (draft: DiceRollDraft) => void;
  /** "Na última sessão…" escrito pelo Mestre */
  recap?: string;
  /** Campanha do diário privado; só vem quando quem olha é o jogador dono da ficha. */
  privateDiarySlug?: string;
}

export const SheetBack: React.FC<SheetBackProps> = ({
  sheet,
  isDm,
  canEditOperational,
  onUpdateOperational,
  onUpdateFullSheet,
  onOpenRoller,
  recap,
  privateDiarySlug,
}) => {
  const [notesDraft, setNotesDraft] = useState(sheet.publicNotes);
  const [notesDirty, setNotesDirty] = useState(false);

  const [dmNotesOpen, setDmNotesOpen] = useState(false);
  const [dmNotesDraft, setDmNotesDraft] = useState(sheet.dmNotes ?? '');
  const [secretNotesDraft, setSecretNotesDraft] = useState(sheet.secretNotes ?? '');
  const [dmNotesDirty, setDmNotesDirty] = useState(false);

  // Adicionar relação (dono da ficha + DM)
  const [addingRelation, setAddingRelation] = useState(false);
  const [relTarget, setRelTarget] = useState('');
  const [relBond, setRelBond] = useState('');
  const [relNegative, setRelNegative] = useState(false);
  const [relBonus, setRelBonus] = useState('');

  // Adicionar relógio pessoal (Owner + DM)
  const [addingClock, setAddingClock] = useState(false);
  const [clockTitle, setClockTitle] = useState('');
  const [clockTotal, setClockTotal] = useState(6);
  const [clockKind, setClockKind] = useState<ClockEntry['kind']>('projeto');

  useEffect(() => {
    setNotesDraft(sheet.publicNotes);
    setNotesDirty(false);
    setDmNotesDraft(sheet.dmNotes ?? '');
    setSecretNotesDraft(sheet.secretNotes ?? '');
    setDmNotesDirty(false);
  }, [sheet.id, sheet.publicNotes, sheet.dmNotes, sheet.secretNotes]);

  const personalClocks = getVisiblePersonalClocks(sheet.clocks);

  const handleSavePublicNotes = () => {
    if (!canEditOperational) return;
    onUpdateOperational({ publicNotes: notesDraft });
    setNotesDirty(false);
  };

  const handleSaveDmNotes = () => {
    if (!isDm) return;
    onUpdateFullSheet((prev) => ({
      ...prev,
      dmNotes: dmNotesDraft,
      secretNotes: secretNotesDraft,
    }));
    setDmNotesDirty(false);
  };

  const handleToggleBondPoint = (rel: RelationEntry, pointIndex: number) => {
    if (!canEditOperational) return;
    const remaining = getRelationPointsRemaining(sheet, rel.id);
    const clickedCount = pointIndex + 1;
    const nextRemaining = remaining === clickedCount ? clickedCount - 1 : clickedCount;
    const nextClocks = setRelationPointsRemaining(sheet.clocks, rel, nextRemaining);
    onUpdateOperational({ clocks: nextClocks });
  };

  const handleInvokeRelation = (rel: RelationEntry, bonusDie: 'd6' | 'd8') => {
    const remaining = getRelationPointsRemaining(sheet, rel.id);
    if (canEditOperational && remaining > 0) {
      const nextClocks = setRelationPointsRemaining(sheet.clocks, rel, remaining - 1);
      onUpdateOperational({ clocks: nextClocks });
    }
    onOpenRoller({
      label: isRelationNegative(sheet, rel.id)
        ? `Invocar vínculo negativo contra ${rel.target} (+${bonusDie})`
        : `Invocar vínculo: ${rel.target} (+${bonusDie})`,
      dice: [sheet.attributes.emocao, 'd6', bonusDie],
      useDreadDie: Boolean(sheet.dreadDie),
      sourceNote: rel.bond,
    });
  };

  const handleResetMissionBonds = () => {
    if (!canEditOperational) return;
    onUpdateOperational({ clocks: resetAllRelationPoints(sheet.clocks) });
  };

  const handleAddRelation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditOperational || !relTarget.trim()) return;
    const entry: RelationEntry = {
      id: newId('rel'),
      target: relTarget.trim(),
      bond: relBond.trim() || 'Vínculo da campanha.',
      bonus: relBonus.trim() || undefined,
    };
    onUpdateOperational({
      relations: [...sheet.relations, entry],
      ...(relNegative ? { clocks: setRelationNegative(sheet.clocks, entry, true) } : {}),
    });
    setRelNegative(false);
    setRelTarget('');
    setRelBond('');
    setRelBonus('');
    setAddingRelation(false);
  };

  const handleToggleClockSegment = (clock: ClockEntry, segIdx: number) => {
    if (!canEditOperational) return;
    const target = segIdx + 1;
    const nextFilled = clock.filled === target ? segIdx : target;
    onUpdateOperational({
      clocks: sheet.clocks.map((c) => (c.id === clock.id ? { ...c, filled: nextFilled } : c)),
    });
  };

  const handleAddClock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditOperational || !clockTitle.trim()) return;
    const entry: ClockEntry = {
      id: newId('clk'),
      title: clockTitle.trim(),
      kind: clockKind,
      filled: 0,
      total: clamp(clockTotal, 2, 12),
    };
    onUpdateOperational({ clocks: [...sheet.clocks, entry] });
    setClockTitle('');
    setAddingClock(false);
  };

  const handleRemoveClock = (clockId: string) => {
    if (!canEditOperational) return;
    onUpdateOperational({ clocks: sheet.clocks.filter((c) => c.id !== clockId) });
  };

  return (
    <div className="grid gap-8 bg-z-black px-4 py-6 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-9">
      {/* Esquerda (7 col): História, Resumo & Notas Pessoais + Notas do Mestre */}
      <div className="min-w-0 space-y-8 lg:col-span-7">
        {recap?.trim() ? (
          <section aria-labelledby="section-recap" className="z-panel border-l-[6px] border-l-z-app p-4">
            <h2 id="section-recap" className="z-title text-[28px]">
              na última sessão…
            </h2>
            <div className="mt-2 max-w-[64ch] whitespace-pre-wrap text-[15px] leading-[1.65] text-z-ink2">
              <InlineMarkdown text={recap} />
            </div>
          </section>
        ) : null}

        <section aria-labelledby="section-lore">
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
            <h2 id="section-lore" className="z-title text-[36px] lg:text-[42px]">
              história e notas
            </h2>
            {canEditOperational && notesDirty ? (
              <button
                type="button"
                onClick={handleSavePublicNotes}
                className="z-btn-primary ctl-sm"
              >
                Salvar notas
              </button>
            ) : null}
          </div>

          <div className="mt-3">
            {canEditOperational ? (
              <textarea
                rows={12}
                value={notesDraft}
                onChange={(e) => {
                  setNotesDraft(e.target.value);
                  setNotesDirty(true);
                }}
                onBlur={() => {
                  if (notesDirty) handleSavePublicNotes();
                }}
                aria-label="História, resumo e notas pessoais"
                placeholder="Passado, motivações, pistas e anotações de mesa. Escreva «Hipótese: …» numa linha para o Mestre ver no resumo."
                className="z-input w-full p-3.5 text-[15px] leading-[1.6]"
              />
            ) : (
              <div className="min-h-[180px] max-w-[64ch] whitespace-pre-wrap py-1 text-[15px] leading-[1.65] text-z-ink2">
                {sheet.publicNotes ? (
                  <InlineMarkdown text={sheet.publicNotes} />
                ) : (
                  <span className="italic text-z-ink3">Nenhuma história registrada ainda.</span>
                )}
              </div>
            )}
          </div>
        </section>

        {privateDiarySlug ? (
          <PrivateDiarySection
            key={`${privateDiarySlug}:${sheet.id}`}
            slug={privateDiarySlug}
            sheetId={sheet.id}
          />
        ) : null}

        {/* Bloco colapsável exclusivo do Mestre (NUNCA renderizado para Jogador) */}
        {isDm ? (
          <section
            aria-labelledby="section-dm-notes"
            className="border-[3px] border-dashed border-z-app2 bg-[#1d1915]"
          >
            <button
              type="button"
              onClick={() => setDmNotesOpen((v) => !v)}
              aria-expanded={dmNotesOpen}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left [@media(hover:hover)]:hover:bg-[#26211b]"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0 text-z-app2" aria-hidden="true" />
                <span
                  id="section-dm-notes"
                  className="font-anton text-[20px] leading-none text-z-app2"
                >
                  NOTAS DO MESTRE E SEGREDOS
                </span>
                <span className="inline-flex items-center gap-1 text-[13px] text-z-ink3">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Oculto dos jogadores
                </span>
              </div>
              {dmNotesOpen ? (
                <ChevronDown className="h-4 w-4 shrink-0 text-z-ink3" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0 text-z-ink3" aria-hidden="true" />
              )}
            </button>

            {dmNotesOpen ? (
              <div className="space-y-4 border-t-[3px] border-z-rule bg-[#1d1915] p-4">
                <div>
                  <label
                    htmlFor="sheet-secret-notes"
                    className="mb-1.5 block text-[13px] text-z-app2"
                  >
                    Segredo do personagem (sincronizado com Obsidian)
                  </label>
                  <textarea
                    id="sheet-secret-notes"
                    rows={4}
                    value={secretNotesDraft}
                    onChange={(e) => {
                      setSecretNotesDraft(e.target.value);
                      setDmNotesDirty(true);
                    }}
                    placeholder="Segredos de lore exclusivos do Mestre…"
                    className="z-input w-full p-3 text-[14px] leading-[1.55]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sheet-dm-notes"
                    className="mb-1.5 block text-[13px] text-z-ink2"
                  >
                    Notas operacionais do mestre
                  </label>
                  <textarea
                    id="sheet-dm-notes"
                    rows={4}
                    value={dmNotesDraft}
                    onChange={(e) => {
                      setDmNotesDraft(e.target.value);
                      setDmNotesDirty(true);
                    }}
                    placeholder="Ganchos de sessão, consequências pendentes, lembretes de mesa…"
                    className="z-input w-full p-3 text-[14px] leading-[1.55]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!dmNotesDirty}
                    onClick={handleSaveDmNotes}
                    className="z-btn ctl-md"
                  >
                    Salvar notas do mestre
                  </button>
                </div>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      {/* Direita (5 col): Relações (3 pontos + Invocar + Reset) & Relógios Pessoais */}
      <div className="min-w-0 space-y-8 lg:col-span-5 lg:border-l-[3px] lg:border-z-rule lg:pl-6">
        <section aria-labelledby="section-relations">
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
            <h2 id="section-relations" className="z-title text-[36px] lg:text-[42px]">
              relações e vínculos
            </h2>

            <div className="flex items-center gap-1.5">
              {canEditOperational && sheet.relations.length > 0 ? (
                <button
                  type="button"
                  onClick={handleResetMissionBonds}
                  title="Restaurar 3/3 pontos em todas as relações para nova missão"
                  className="z-btn ctl-sm"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Resetar missão</span>
                </button>
              ) : null}
              {canEditOperational ? (
                <button
                  type="button"
                  onClick={() => setAddingRelation((v) => !v)}
                  className="z-btn ctl-sm"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Novo
                </button>
              ) : null}
            </div>
          </div>

          <p className="mt-1 text-[13px] text-z-ink3">
            3 pontos por missão. Invoque para somar +d6 ou +d8: na positiva, para ajudar a pessoa;
            na <span className="text-z-app2">negativa</span>, para agir contra ela.
          </p>

          <div className="mt-3 divide-y-[2px] divide-z-rule">
            {sheet.relations.length === 0 ? (
              <p className="py-4 text-[14px] text-z-ink3">
                Nenhum vínculo cadastrado ainda.
                {canEditOperational ? ' Use “Novo” para registrar vínculos do grupo ou NPCs.' : ''}
              </p>
            ) : (
              sheet.relations.map((rel) => {
                const remaining = getRelationPointsRemaining(sheet, rel.id);
                const negative = isRelationNegative(sheet, rel.id);
                const pipColor = negative ? 'var(--z-app-2)' : 'var(--main)';
                return (
                  <article key={rel.id} className="py-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-anton text-[18px] text-z-paper">{rel.target}</h3>
                        {negative ? (
                          <p className="mt-0.5 text-[13px] uppercase text-z-app2">
                            Negativa: bônus contra esta pessoa
                          </p>
                        ) : null}
                        <p className="mt-0.5 text-[14px] text-z-ink2">{rel.bond}</p>
                        {rel.bonus ? (
                          <p className="mt-0.5 text-[13px] text-z-main">{rel.bonus}</p>
                        ) : null}
                      </div>

                      {canEditOperational ? (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateOperational({
                              relations: sheet.relations.filter((r) => r.id !== rel.id),
                              clocks: removeRelationClocks(sheet.clocks, rel.id),
                            })
                          }
                          aria-label={`Remover vínculo com ${rel.target}`}
                          className="z-btn-ghost flex h-8 w-8 shrink-0 items-center justify-center p-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      {/* 3 quadrados clicáveis (0ms) */}
                      <div
                        className="flex items-center"
                        role="group"
                        aria-label={`Pontos do vínculo com ${rel.target}`}
                      >
                        {Array.from({ length: MAX_BOND_POINTS }, (_, idx) => {
                          const available = idx < remaining;
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={!canEditOperational}
                              onClick={() => handleToggleBondPoint(rel, idx)}
                              aria-label={`Ponto ${idx + 1} de ${MAX_BOND_POINTS} (${available ? 'disponível' : 'gasto'})`}
                              aria-pressed={available}
                              className="no-hit group/pip flex h-6 w-6 items-center justify-center"
                            >
                              <span
                                aria-hidden="true"
                                className="h-4 w-4 border-[2px]"
                                style={
                                  available
                                    ? { borderColor: pipColor, backgroundColor: pipColor }
                                    : { borderColor: 'var(--z-empty)', backgroundColor: 'transparent' }
                                }
                              />
                            </button>
                          );
                        })}
                        <span className="tabular-nums ml-1 text-[13px] text-z-ink3">
                          {remaining}/{MAX_BOND_POINTS}
                        </span>
                        {canEditOperational ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateOperational({
                                clocks: setRelationNegative(sheet.clocks, rel, !negative),
                              })
                            }
                            aria-pressed={negative}
                            aria-label={`Relação negativa com ${rel.target}`}
                            className={`ctl-sm ml-2 ${negative ? 'z-btn zine-zone-life' : 'z-btn-ghost'}`}
                          >
                            Negativa
                          </button>
                        ) : null}
                      </div>

                      {/* Invocar (+d6 / +d8) */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={remaining <= 0}
                          onClick={() => handleInvokeRelation(rel, 'd6')}
                          className="z-btn ctl-sm gap-1"
                        >
                          <Dices className="h-3.5 w-3.5 text-z-main" aria-hidden="true" />
                          <span>Invocar +d6</span>
                        </button>
                        <button
                          type="button"
                          disabled={remaining <= 0}
                          onClick={() => handleInvokeRelation(rel, 'd8')}
                          className="z-btn ctl-sm gap-1"
                        >
                          <span>+d8</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {canEditOperational && addingRelation ? (
            <form
              onSubmit={handleAddRelation}
              className="z-panel mt-3 space-y-2.5 p-3.5"
            >
              <input
                type="text"
                value={relTarget}
                onChange={(e) => setRelTarget(e.target.value)}
                placeholder="Ex.: Louis, Gautier, Odile…"
                aria-label="Pessoa vinculada"
                className="z-input w-full px-2.5 py-1.5 text-[14px]"
                autoFocus
                required
              />
              <input
                type="text"
                value={relBond}
                onChange={(e) => setRelBond(e.target.value)}
                placeholder="O que une vocês…"
                aria-label="Descrição do vínculo"
                className="z-input w-full px-2.5 py-1.5 text-[14px]"
              />
              <input
                type="text"
                value={relBonus}
                onChange={(e) => setRelBonus(e.target.value)}
                placeholder="Nota ou gatilho opcional…"
                aria-label="Nota opcional do vínculo"
                className="z-input w-full px-2.5 py-1.5 text-[14px]"
              />
              <label className="flex items-center gap-2 text-[14px] text-z-ink2">
                <input
                  type="checkbox"
                  checked={relNegative}
                  onChange={(e) => setRelNegative(e.target.checked)}
                  className="h-4 w-4 accent-z-app2"
                />
                Relação negativa (bônus para agir contra a pessoa)
              </label>
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setAddingRelation(false)}
                  className="z-btn-ghost ctl-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="z-btn ctl-sm"
                >
                  Adicionar vínculo
                </button>
              </div>
            </form>
          ) : null}
        </section>

        {/* Relógios pessoais */}
        <section aria-labelledby="section-clocks" className="border-t-[3px] border-z-rule pt-6">
          <div className="flex min-h-9 items-center justify-between gap-2">
            <h2 id="section-clocks" className="z-title text-[36px] lg:text-[42px]">
              relógios pessoais
            </h2>
            {canEditOperational ? (
              <button
                type="button"
                onClick={() => setAddingClock((v) => !v)}
                className="z-btn ctl-sm"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Novo relógio
              </button>
            ) : null}
          </div>

          <div className="mt-2 divide-y-[2px] divide-z-rule">
            {personalClocks.length === 0 ? (
              <p className="py-3 text-[14px] text-z-ink3">
                Nenhum relógio ativo (recuperação de lesão, treino ou projeto no Castelo).
              </p>
            ) : (
              personalClocks.map((clock) => (
                <div key={clock.id} className="py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-anton text-[16px] text-z-paper">{clock.title}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tabular-nums text-[13px] text-z-ink3">
                        {clock.filled}/{clock.total}
                      </span>
                      {canEditOperational ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveClock(clock.id)}
                          aria-label={`Remover relógio ${clock.title}`}
                          className="z-btn-ghost flex h-7 w-7 items-center justify-center p-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    {Array.from({ length: clock.total }, (_, idx) => {
                      const filled = idx < clock.filled;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={!canEditOperational}
                          onClick={() => handleToggleClockSegment(clock, idx)}
                          aria-label={`Segmento ${idx + 1} de ${clock.total} de ${clock.title}`}
                          aria-pressed={filled}
                          className="h-6 flex-1 border-[2px]"
                          style={
                            filled
                              ? { borderColor: 'var(--main)', backgroundColor: 'var(--main)' }
                              : { borderColor: 'var(--z-empty)', backgroundColor: 'transparent' }
                          }
                        />
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {canEditOperational && addingClock ? (
            <form onSubmit={handleAddClock} className="z-panel mt-3 space-y-2.5 p-3.5">
              <input
                type="text"
                value={clockTitle}
                onChange={(e) => setClockTitle(e.target.value)}
                placeholder="Ex.: Decifrar grimório da Torre…"
                aria-label="Título do relógio"
                className="z-input w-full px-2.5 py-1.5 text-[14px]"
                autoFocus
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={clockKind}
                  onChange={(e) => setClockKind(e.target.value as ClockEntry['kind'])}
                  aria-label="Tipo de relógio"
                  className="z-input px-2 py-1.5 text-[13px]"
                >
                  <option value="projeto">Projeto</option>
                  <option value="treino">Treino</option>
                  <option value="lesao">Recuperação</option>
                  <option value="outro">Outro</option>
                </select>
                <select
                  value={clockTotal}
                  onChange={(e) => setClockTotal(Number(e.target.value))}
                  aria-label="Número de segmentos"
                  className="z-input tabular-nums px-2 py-1.5 text-[13px]"
                >
                  {[4, 6, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} segmentos
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setAddingClock(false)}
                  className="z-btn-ghost ctl-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="z-btn ctl-sm"
                >
                  Criar relógio
                </button>
              </div>
            </form>
          ) : null}
        </section>
      </div>
    </div>
  );
};
