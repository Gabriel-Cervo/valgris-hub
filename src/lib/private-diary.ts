/**
 * Diário privado e objetivos pessoais do jogador.
 *
 * Privacidade: fica SÓ no localStorage do aparelho, por campanha e ficha. Não entra no
 * `CampaignState`, não sincroniza, não vai para o Supabase, o BroadcastChannel nem o Resumo
 * da sessão. Assim nem o Mestre (dono do banco) consegue ler.
 */
import { newId } from './id';
import { readString, writeJson } from './storage';

export const DIARY_PREFIX = 'valgris-hub:diario:v1:';

export interface DiaryEntry {
  id: string;
  /** Dia da anotação, `AAAA-MM-DD`. */
  date: string;
  title: string;
  text: string;
}

export interface PersonalGoal {
  id: string;
  title: string;
  description: string;
  done: boolean;
}

export interface PrivateDiary {
  entries: DiaryEntry[];
  goals: PersonalGoal[];
}

export type DiaryEntryInput = Omit<DiaryEntry, 'id'>;
export type GoalInput = Pick<PersonalGoal, 'title' | 'description'>;

export function diaryKey(slug: string, sheetId: string): string {
  return `${DIARY_PREFIX}${slug}:${sheetId}`;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** `null` quando há algo gravado que não dá para ler: quem chama não deve sobrescrever. */
export function loadDiary(slug: string, sheetId: string): PrivateDiary | null {
  const raw = readString(diaryKey(slug, sheetId));
  if (raw === null) return { entries: [], goals: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.entries) || !Array.isArray(parsed.goals)) return null;
  return {
    entries: parsed.entries.filter(isRecord).map((e) => ({
      id: str(e.id),
      date: str(e.date),
      title: str(e.title),
      text: str(e.text),
    })),
    goals: parsed.goals.filter(isRecord).map((g) => ({
      id: str(g.id),
      title: str(g.title),
      description: str(g.description),
      done: g.done === true,
    })),
  };
}

/**
 * Aplica `change` sobre o que está gravado agora (outra aba pode ter escrito).
 * Devolve o novo diário, ou `null` se não deu para ler ou gravar.
 */
export function updateDiary(
  slug: string,
  sheetId: string,
  change: (current: PrivateDiary) => PrivateDiary
): PrivateDiary | null {
  const current = loadDiary(slug, sheetId);
  if (!current) return null;
  const next = change(current);
  return writeJson(diaryKey(slug, sheetId), next) ? next : null;
}

/** Cria (sem `id`) ou substitui (com `id`) uma anotação. */
export function saveEntry(diary: PrivateDiary, input: DiaryEntryInput, id?: string): PrivateDiary {
  const clean = { date: input.date, title: input.title.trim(), text: input.text.trim() };
  if (id && diary.entries.some((e) => e.id === id)) {
    return { ...diary, entries: diary.entries.map((e) => (e.id === id ? { id, ...clean } : e)) };
  }
  return { ...diary, entries: [{ id: newId('dia'), ...clean }, ...diary.entries] };
}

export function removeEntry(diary: PrivateDiary, id: string): PrivateDiary {
  return { ...diary, entries: diary.entries.filter((e) => e.id !== id) };
}

/** Cria (sem `id`) ou edita (com `id`, mantendo o estado) um objetivo. */
export function saveGoal(diary: PrivateDiary, input: GoalInput, id?: string): PrivateDiary {
  const clean = { title: input.title.trim(), description: input.description.trim() };
  if (id && diary.goals.some((g) => g.id === id)) {
    return { ...diary, goals: diary.goals.map((g) => (g.id === id ? { ...g, ...clean } : g)) };
  }
  return { ...diary, goals: [...diary.goals, { id: newId('obj'), done: false, ...clean }] };
}

export function toggleGoal(diary: PrivateDiary, id: string): PrivateDiary {
  return { ...diary, goals: diary.goals.map((g) => (g.id === id ? { ...g, done: !g.done } : g)) };
}

export function removeGoal(diary: PrivateDiary, id: string): PrivateDiary {
  return { ...diary, goals: diary.goals.filter((g) => g.id !== id) };
}

/** Mais recentes primeiro; no mesmo dia, mantém a ordem de criação (a última criada em cima). */
export function sortEntries(entries: DiaryEntry[]): DiaryEntry[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date));
}

/** Pendentes primeiro, na ordem em que foram criados. */
export function sortGoals(goals: PersonalGoal[]): PersonalGoal[] {
  return [...goals].sort((a, b) => Number(a.done) - Number(b.done));
}

/** Data local de hoje em `AAAA-MM-DD` (o ISO em UTC viraria o dia à noite no Brasil). */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** `AAAA-MM-DD` → `DD/MM/AAAA`, sem passar por `Date` (evita erro de fuso). */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}
