import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  diaryKey,
  formatDate,
  loadDiary,
  removeEntry,
  removeGoal,
  saveEntry,
  saveGoal,
  sortEntries,
  sortGoals,
  todayIso,
  toggleGoal,
  updateDiary,
  type DiaryEntry,
  type PersonalGoal,
  type PrivateDiary,
} from '../../lib/private-diary';

interface PrivateDiarySectionProps {
  slug: string;
  sheetId: string;
}

const EMPTY: PrivateDiary = { entries: [], goals: [] };

/** `id` ausente = criando. */
type EntryDraft = { id?: string; date: string; title: string; text: string };
type GoalDraft = { id?: string; title: string; description: string };

const RowActions: React.FC<{ name: string; onEdit: () => void; onDelete: () => void }> = ({
  name,
  onEdit,
  onDelete,
}) => {
  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return (
      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" onClick={onDelete} className="z-btn ctl-sm">
          Apagar de vez
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="z-btn-ghost ctl-sm">
          Cancelar
        </button>
      </div>
    );
  }
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Editar ${name}`}
        className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0"
      >
        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={`Apagar ${name}`}
        className="z-btn-ghost flex h-8 w-8 items-center justify-center p-0"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};

const FormButtons: React.FC<{ submitLabel: string; onCancel: () => void }> = ({
  submitLabel,
  onCancel,
}) => (
  <div className="flex justify-end gap-1.5">
    <button type="button" onClick={onCancel} className="z-btn-ghost ctl-sm">
      Cancelar
    </button>
    <button type="submit" className="z-btn ctl-sm">
      {submitLabel}
    </button>
  </div>
);

/**
 * Diário e objetivos que só o dono da ficha vê. Nada aqui passa pelo store da campanha:
 * a leitura e a gravação vão direto ao aparelho (`lib/private-diary`).
 */
export const PrivateDiarySection: React.FC<PrivateDiarySectionProps> = ({ slug, sheetId }) => {
  const [diary, setDiary] = useState<PrivateDiary | null>(() => loadDiary(slug, sheetId));
  const [error, setError] = useState<string | null>(null);
  const [entryDraft, setEntryDraft] = useState<EntryDraft | null>(null);
  const [goalDraft, setGoalDraft] = useState<GoalDraft | null>(null);

  // Outra aba do mesmo aparelho escreveu
  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === diaryKey(slug, sheetId)) setDiary(loadDiary(slug, sheetId));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [slug, sheetId]);

  const commit = (change: (current: PrivateDiary) => PrivateDiary): boolean => {
    const next = updateDiary(slug, sheetId, change);
    if (!next) {
      setError('Não foi possível salvar neste aparelho (armazenamento cheio, bloqueado ou corrompido).');
      return false;
    }
    setError(null);
    setDiary(next);
    return true;
  };

  const submitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryDraft?.title.trim() || !entryDraft.date) return;
    const { id, ...input } = entryDraft;
    if (commit((d) => saveEntry(d, input, id))) setEntryDraft(null);
  };

  const submitGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalDraft?.title.trim()) return;
    const { id, ...input } = goalDraft;
    if (commit((d) => saveGoal(d, input, id))) setGoalDraft(null);
  };

  const { entries, goals } = diary ?? EMPTY;

  const entryForm = entryDraft ? (
    <form onSubmit={submitEntry} className="z-panel mt-3 space-y-2.5 p-3.5">
      <input
        type="date"
        value={entryDraft.date}
        onChange={(e) => setEntryDraft({ ...entryDraft, date: e.target.value })}
        aria-label="Data da anotação"
        className="z-input tabular-nums px-2.5 py-1.5 text-[14px]"
        required
      />
      <input
        type="text"
        value={entryDraft.title}
        onChange={(e) => setEntryDraft({ ...entryDraft, title: e.target.value })}
        placeholder="Título da anotação…"
        aria-label="Título da anotação"
        className="z-input w-full px-2.5 py-1.5 text-[14px]"
        autoFocus
        required
      />
      <textarea
        rows={6}
        value={entryDraft.text}
        onChange={(e) => setEntryDraft({ ...entryDraft, text: e.target.value })}
        placeholder="O que o seu personagem não diz em voz alta…"
        aria-label="Texto da anotação"
        className="z-input w-full p-3 text-[15px] leading-[1.6]"
      />
      <FormButtons submitLabel="Salvar anotação" onCancel={() => setEntryDraft(null)} />
    </form>
  ) : null;

  const goalForm = goalDraft ? (
    <form onSubmit={submitGoal} className="z-panel mt-3 space-y-2.5 p-3.5">
      <input
        type="text"
        value={goalDraft.title}
        onChange={(e) => setGoalDraft({ ...goalDraft, title: e.target.value })}
        placeholder="O que você quer alcançar…"
        aria-label="Título do objetivo"
        className="z-input w-full px-2.5 py-1.5 text-[14px]"
        autoFocus
        required
      />
      <textarea
        rows={3}
        value={goalDraft.description}
        onChange={(e) => setGoalDraft({ ...goalDraft, description: e.target.value })}
        placeholder="Detalhes (opcional)…"
        aria-label="Descrição do objetivo"
        className="z-input w-full p-3 text-[14px] leading-[1.55]"
      />
      <FormButtons submitLabel="Salvar objetivo" onCancel={() => setGoalDraft(null)} />
    </form>
  ) : null;

  const renderEntry = (entry: DiaryEntry) =>
    entryDraft?.id === entry.id ? (
      <div key={entry.id}>{entryForm}</div>
    ) : (
      <article key={entry.id} className="py-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="tabular-nums text-[13px] text-z-ink3">{formatDate(entry.date)}</p>
            <h3 className="break-words font-anton text-[18px] text-z-paper">{entry.title}</h3>
          </div>
          <RowActions
            name={`anotação ${entry.title}`}
            onEdit={() => setEntryDraft({ ...entry })}
            onDelete={() => commit((d) => removeEntry(d, entry.id))}
          />
        </div>
        {entry.text ? (
          <p className="mt-1 max-w-[64ch] whitespace-pre-wrap break-words text-[15px] leading-[1.65] text-z-ink2">
            {entry.text}
          </p>
        ) : null}
      </article>
    );

  const renderGoal = (goal: PersonalGoal) =>
    goalDraft?.id === goal.id ? (
      <div key={goal.id}>{goalForm}</div>
    ) : (
      <article key={goal.id} className="flex flex-wrap items-start gap-3 py-3.5">
        <button
          type="button"
          role="checkbox"
          aria-checked={goal.done}
          aria-label={`Concluído: ${goal.title}`}
          onClick={() => commit((d) => toggleGoal(d, goal.id))}
          className="flex h-6 w-6 shrink-0 items-center justify-center"
        >
          <span
            aria-hidden="true"
            className={`h-4 w-4 border-[2px] ${
              goal.done ? 'border-[var(--main)] bg-[var(--main)]' : 'border-z-empty'
            }`}
          />
        </button>
        <div className="min-w-0 flex-1">
          <h3
            className={`break-words font-anton text-[16px] ${
              goal.done ? 'text-z-ink3 line-through' : 'text-z-paper'
            }`}
          >
            {goal.title}
          </h3>
          {goal.description ? (
            <p className="mt-0.5 whitespace-pre-wrap break-words text-[14px] text-z-ink2">
              {goal.description}
            </p>
          ) : null}
          <p className="mt-0.5 text-[13px] text-z-ink3">{goal.done ? 'Concluído' : 'Pendente'}</p>
        </div>
        <RowActions
          name={`objetivo ${goal.title}`}
          onEdit={() =>
            setGoalDraft({ id: goal.id, title: goal.title, description: goal.description })
          }
          onDelete={() => commit((d) => removeGoal(d, goal.id))}
        />
      </article>
    );

  return (
    <div className="space-y-8 border-t-[3px] border-z-rule pt-6">
      <div>
        <span className="z-tag z-tag--outline">Só você vê</span>
        <p className="mt-2 text-[13px] text-z-ink3">
          Diário e objetivos ficam só neste aparelho: não sincronizam e nem o Mestre vê. Limpar os
          dados do navegador apaga tudo.
        </p>
        {!diary || error ? (
          <p role="alert" className="mt-2 text-[14px] text-z-paper">
            {error ??
              'O diário gravado neste aparelho não pôde ser lido. Ele foi mantido como está.'}
          </p>
        ) : null}
      </div>

      <section aria-labelledby="section-diary">
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
          <h2 id="section-diary" className="z-title text-[36px] lg:text-[42px]">
            diário secreto
          </h2>
          <button
            type="button"
            disabled={!diary}
            onClick={() => setEntryDraft({ date: todayIso(), title: '', text: '' })}
            className="z-btn ctl-sm"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Nova anotação
          </button>
        </div>
        {entryDraft && !entryDraft.id ? entryForm : null}
        <div className="mt-2 divide-y-[2px] divide-z-rule">
          {entries.length === 0 ? (
            <p className="py-3 text-[14px] text-z-ink3">Nenhuma anotação ainda.</p>
          ) : (
            sortEntries(entries).map(renderEntry)
          )}
        </div>
      </section>

      <section aria-labelledby="section-goals">
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
          <h2 id="section-goals" className="z-title text-[36px] lg:text-[42px]">
            objetivos pessoais
          </h2>
          <button
            type="button"
            disabled={!diary}
            onClick={() => setGoalDraft({ title: '', description: '' })}
            className="z-btn ctl-sm"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Novo objetivo
          </button>
        </div>
        {goalDraft && !goalDraft.id ? goalForm : null}
        <div className="mt-2 divide-y-[2px] divide-z-rule">
          {goals.length === 0 ? (
            <p className="py-3 text-[14px] text-z-ink3">Nenhum objetivo ainda.</p>
          ) : (
            sortGoals(goals).map(renderGoal)
          )}
        </div>
      </section>
    </div>
  );
};
