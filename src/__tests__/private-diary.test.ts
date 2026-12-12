import { beforeEach, describe, expect, it, vi } from 'vitest';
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
} from '../lib/private-diary';

const SLUG = 'franca-medieval';
const EMPTY = { entries: [], goals: [] };

describe('lib/private-diary', () => {
  let data: Map<string, string>;

  beforeEach(() => {
    data = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    });
  });

  it('cria, edita e apaga anotações', () => {
    let diary = saveEntry(EMPTY, { date: '2026-12-01', title: ' Torre ', text: 'vi algo ' });
    const [created] = diary.entries;
    expect(created).toMatchObject({ date: '2026-12-01', title: 'Torre', text: 'vi algo' });

    diary = saveEntry(diary, { date: '2026-12-02', title: 'Cripta', text: '' }, created!.id);
    expect(diary.entries).toEqual([{ id: created!.id, date: '2026-12-02', title: 'Cripta', text: '' }]);

    expect(removeEntry(diary, created!.id).entries).toEqual([]);
  });

  it('cria, edita, conclui e apaga objetivos, mantendo o estado na edição', () => {
    let diary = saveGoal(EMPTY, { title: 'Achar Odile', description: '' });
    const id = diary.goals[0]!.id;
    expect(diary.goals[0]!.done).toBe(false);

    diary = toggleGoal(diary, id);
    diary = saveGoal(diary, { title: 'Salvar Odile', description: 'na torre' }, id);
    expect(diary.goals).toEqual([{ id, title: 'Salvar Odile', description: 'na torre', done: true }]);

    expect(removeGoal(diary, id).goals).toEqual([]);
  });

  it('guarda separado por campanha e ficha', () => {
    updateDiary(SLUG, 'pj-louis', (d) => saveGoal(d, { title: 'Meu', description: '' }));
    expect(loadDiary(SLUG, 'pj-louis')?.goals).toHaveLength(1);
    expect(loadDiary(SLUG, 'pj-outro')).toEqual(EMPTY);
    expect(loadDiary('outra-mesa', 'pj-louis')).toEqual(EMPTY);
    expect([...data.keys()]).toEqual([diaryKey(SLUG, 'pj-louis')]);
  });

  it('não sobrescreve dado que não consegue ler', () => {
    data.set(diaryKey(SLUG, 'pj-louis'), '{quebrado');
    expect(loadDiary(SLUG, 'pj-louis')).toBeNull();
    expect(updateDiary(SLUG, 'pj-louis', (d) => saveGoal(d, { title: 'x', description: '' }))).toBeNull();
    expect(data.get(diaryKey(SLUG, 'pj-louis'))).toBe('{quebrado');
  });

  it('avisa quando a gravação falha', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    });
    expect(updateDiary(SLUG, 'pj-louis', (d) => d)).toBeNull();
  });

  it('ordena anotações por data e objetivos pendentes primeiro', () => {
    const entries = sortEntries([
      { id: 'a', date: '2026-11-30', title: '', text: '' },
      { id: 'b', date: '2026-12-05', title: '', text: '' },
    ]);
    expect(entries.map((e) => e.id)).toEqual(['b', 'a']);

    const goals = sortGoals([
      { id: 'feito', title: '', description: '', done: true },
      { id: 'pendente', title: '', description: '', done: false },
    ]);
    expect(goals.map((g) => g.id)).toEqual(['pendente', 'feito']);
  });

  it('usa a data local e formata em pt-BR', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(formatDate('2026-12-05')).toBe('05/12/2026');
  });
});
