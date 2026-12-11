import React, { useEffect, useState } from 'react';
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
import {
  MAX_BOND_POINTS,
  getRelationPointsRemaining,
  getVisiblePersonalClocks,
  resetAllRelationPoints,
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
}

export const SheetBack: React.FC<SheetBackProps> = ({
  sheet,
  isDm,
  canEditOperational,
  canEditStructural,
  onUpdateOperational,
  onUpdateFullSheet,
  onOpenRoller,
}) => {
  const [notesDraft, setNotesDraft] = useState(sheet.publicNotes);
  const [notesDirty, setNotesDirty] = useState(false);

  const [dmNotesOpen, setDmNotesOpen] = useState(false);
  const [dmNotesDraft, setDmNotesDraft] = useState(sheet.dmNotes ?? '');
  const [secretNotesDraft, setSecretNotesDraft] = useState(sheet.secretNotes ?? '');
  const [dmNotesDirty, setDmNotesDirty] = useState(false);

  // Adicionar relação (DM)
  const [addingRelation, setAddingRelation] = useState(false);
  const [relTarget, setRelTarget] = useState('');
  const [relBond, setRelBond] = useState('');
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
      label: `Invocar vínculo: ${rel.target} (+${bonusDie})`,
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
    if (!canEditStructural || !relTarget.trim()) return;
    const entry: RelationEntry = {
      id: `rel-${Date.now().toString(36)}`,
      target: relTarget.trim(),
      bond: relBond.trim() || 'Vínculo da campanha.',
      bonus: relBonus.trim() || undefined,
    };
    onUpdateFullSheet((prev) => ({ ...prev, relations: [...prev.relations, entry] }));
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
      id: `clk-${Date.now().toString(36)}`,
      title: clockTitle.trim(),
      kind: clockKind,
      filled: 0,
      total: Math.max(2, Math.min(12, clockTotal)),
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
    <div className="sheet-dossier grid gap-8 lg:grid-cols-12">
      {/* Esquerda (7 col): História, Resumo & Notas Pessoais + Notas do Mestre */}
      <div className="min-w-0 space-y-8 lg:col-span-7">
        <section aria-labelledby="section-lore" className="border-t border-line-strong pt-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="section-lore"
              className="font-display text-[24px] font-semibold leading-tight text-ink"
            >
              História, resumo e notas pessoais
            </h2>
            {canEditOperational && notesDirty ? (
              <button
                type="button"
                onClick={handleSavePublicNotes}
                className="btn-secondary rounded-[2px] px-3 py-1 text-[13px] font-medium"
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
                placeholder="Passado do personagem, motivações, pistas e anotações de mesa…"
                className="dossier-input w-full rounded-[2px] p-3.5 text-[15px] leading-[1.6]"
              />
            ) : (
              <div className="min-h-[180px] max-w-[64ch] whitespace-pre-wrap py-1 text-[15px] leading-[1.65] text-ink-secondary">
                {sheet.publicNotes ? (
                  <InlineMarkdown text={sheet.publicNotes} />
                ) : (
                  <span className="italic text-ink-muted">Nenhuma história registrada ainda.</span>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Bloco colapsável exclusivo do Mestre (NUNCA renderizado para Jogador) */}
        {isDm ? (
          <section
            aria-labelledby="section-dm-notes"
            className="border-y border-brass-line bg-brass-wash/40"
          >
            <button
              type="button"
              onClick={() => setDmNotesOpen((v) => !v)}
              aria-expanded={dmNotesOpen}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left [@media(hover:hover)]:hover:bg-brass-wash"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                <span
                  id="section-dm-notes"
                  className="font-display text-[20px] font-semibold leading-none text-brass"
                >
                  Notas do mestre e segredos
                </span>
                <span className="inline-flex items-center gap-1 text-[13px] text-ink-muted">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Oculto dos jogadores
                </span>
              </div>
              {dmNotesOpen ? (
                <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
              )}
            </button>

            {dmNotesOpen ? (
              <div className="space-y-4 border-t border-brass-line bg-surface p-4">
                <div>
                  <label
                    htmlFor="sheet-secret-notes"
                    className="mb-1.5 block text-[13px] font-medium text-brass"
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
                    className="dossier-input w-full rounded-[2px] p-3 text-[14px] leading-[1.55]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sheet-dm-notes"
                    className="mb-1.5 block text-[13px] font-medium text-ink-secondary"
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
                    className="dossier-input w-full rounded-[2px] p-3 text-[14px] leading-[1.55]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!dmNotesDirty}
                    onClick={handleSaveDmNotes}
                    className="btn-secondary rounded-[2px] px-3.5 py-1.5 text-[13px] font-medium"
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
      <div className="min-w-0 space-y-8 lg:col-span-5 lg:border-l lg:border-line-subtle lg:pl-6">
        <section aria-labelledby="section-relations" className="border-t border-line-strong pt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="section-relations"
              className="font-display text-[24px] font-semibold leading-tight text-ink"
            >
              Relações e vínculos
            </h2>

            <div className="flex items-center gap-1.5">
              {canEditOperational && sheet.relations.length > 0 ? (
                <button
                  type="button"
                  onClick={handleResetMissionBonds}
                  title="Restaurar 3/3 pontos em todas as relações para nova missão"
                  className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[13px]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Resetar missão</span>
                </button>
              ) : null}
              {canEditStructural ? (
                <button
                  type="button"
                  onClick={() => setAddingRelation((v) => !v)}
                  className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[13px] text-ink-secondary"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Novo
                </button>
              ) : null}
            </div>
          </div>

          <p className="mt-1 text-[13px] text-ink-muted">
            3 pontos por missão. Invoque para somar +d6 ou +d8 em momentos decisivos.
          </p>

          <div className="mt-3 divide-y divide-line-subtle">
            {sheet.relations.length === 0 ? (
              <p className="py-4 text-[14px] text-ink-muted">
                Nenhum vínculo cadastrado ainda.
                {canEditStructural ? ' Use “Novo” para registrar vínculos do grupo ou NPCs.' : ''}
              </p>
            ) : (
              sheet.relations.map((rel) => {
                const remaining = getRelationPointsRemaining(sheet, rel.id);
                return (
                  <article key={rel.id} className="py-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-medium text-ink">{rel.target}</h3>
                        <p className="mt-0.5 text-[14px] text-ink-secondary">{rel.bond}</p>
                        {rel.bonus ? (
                          <p className="mt-0.5 text-[13px] text-brass">{rel.bonus}</p>
                        ) : null}
                      </div>

                      {canEditStructural ? (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateFullSheet((prev) => ({
                              ...prev,
                              relations: prev.relations.filter((r) => r.id !== rel.id),
                            }))
                          }
                          aria-label={`Remover vínculo com ${rel.target}`}
                          className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      {/* 3 pontos clicáveis (0ms) */}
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
                                className={`h-4 w-4 rounded-full border ${
                                  available
                                    ? 'border-crimson-line bg-crimson'
                                    : 'border-line-strong bg-transparent [@media(hover:hover)]:group-hover/pip:border-crimson-line'
                                }`}
                              />
                            </button>
                          );
                        })}
                        <span className="tabular-nums ml-1 text-[13px] text-ink-muted">
                          {remaining}/{MAX_BOND_POINTS}
                        </span>
                      </div>

                      {/* Invocar (+d6 / +d8) */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={remaining <= 0}
                          onClick={() => handleInvokeRelation(rel, 'd6')}
                          className="btn-secondary inline-flex items-center gap-1 rounded-[2px] px-2.5 py-1 text-[13px] font-medium"
                        >
                          <Dices className="h-3.5 w-3.5 text-crimson-text" aria-hidden="true" />
                          <span>Invocar +d6</span>
                        </button>
                        <button
                          type="button"
                          disabled={remaining <= 0}
                          onClick={() => handleInvokeRelation(rel, 'd8')}
                          className="btn-secondary inline-flex items-center gap-1 rounded-[2px] px-2.5 py-1 text-[13px] font-medium"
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

          {canEditStructural && addingRelation ? (
            <form
              onSubmit={handleAddRelation}
              className="dossier-surface mt-3 space-y-2.5 p-3.5"
            >
              <input
                type="text"
                value={relTarget}
                onChange={(e) => setRelTarget(e.target.value)}
                placeholder="Ex.: Louis, Gautier, Odile…"
                aria-label="Pessoa vinculada"
                className="dossier-input w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
                autoFocus
                required
              />
              <input
                type="text"
                value={relBond}
                onChange={(e) => setRelBond(e.target.value)}
                placeholder="O que une vocês…"
                aria-label="Descrição do vínculo"
                className="dossier-input w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
              />
              <input
                type="text"
                value={relBonus}
                onChange={(e) => setRelBonus(e.target.value)}
                placeholder="Nota ou gatilho opcional…"
                aria-label="Nota opcional do vínculo"
                className="dossier-input w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setAddingRelation(false)}
                  className="btn-ghost rounded-[2px] px-2.5 py-1 text-[13px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-secondary rounded-[2px] px-3 py-1 text-[13px] font-medium"
                >
                  Adicionar vínculo
                </button>
              </div>
            </form>
          ) : null}
        </section>

        {/* Relógios pessoais */}
        <section aria-labelledby="section-clocks" className="border-t border-line-strong pt-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="section-clocks"
              className="font-display text-[22px] font-semibold leading-tight text-ink"
            >
              Relógios pessoais
            </h2>
            {canEditOperational ? (
              <button
                type="button"
                onClick={() => setAddingClock((v) => !v)}
                className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[13px] text-ink-secondary"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Novo relógio
              </button>
            ) : null}
          </div>

          <div className="mt-2 divide-y divide-line-subtle">
            {personalClocks.length === 0 ? (
              <p className="py-3 text-[14px] text-ink-muted">
                Nenhum relógio ativo (recuperação de lesão, treino ou projeto no Castelo).
              </p>
            ) : (
              personalClocks.map((clock) => (
                <div key={clock.id} className="py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-medium text-ink">{clock.title}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tabular-nums text-[13px] text-ink-muted">
                        {clock.filled}/{clock.total}
                      </span>
                      {canEditOperational ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveClock(clock.id)}
                          aria-label={`Remover relógio ${clock.title}`}
                          className="btn-ghost flex h-7 w-7 items-center justify-center rounded-[2px] text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-2 flex gap-1">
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
                          className={`h-3 flex-1 rounded-[1px] border ${
                            filled
                              ? 'border-crimson-line bg-crimson'
                              : 'border-line bg-transparent [@media(hover:hover)]:hover:border-line-strong'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {canEditOperational && addingClock ? (
            <form onSubmit={handleAddClock} className="dossier-surface mt-3 space-y-2.5 p-3.5">
              <input
                type="text"
                value={clockTitle}
                onChange={(e) => setClockTitle(e.target.value)}
                placeholder="Ex.: Decifrar grimório da Torre…"
                aria-label="Título do relógio"
                className="dossier-input w-full rounded-[2px] px-2.5 py-1.5 text-[14px]"
                autoFocus
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={clockKind}
                  onChange={(e) => setClockKind(e.target.value as ClockEntry['kind'])}
                  aria-label="Tipo de relógio"
                  className="dossier-input rounded-[2px] px-2 py-1.5 text-[13px]"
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
                  className="dossier-input tabular-nums rounded-[2px] px-2 py-1.5 text-[13px]"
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
                  className="btn-ghost rounded-[2px] px-2.5 py-1 text-[13px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-secondary rounded-[2px] px-3 py-1 text-[13px] font-medium"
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
