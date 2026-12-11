/**
 * Calendário do mundo (séc. XIII): ano de 365 dias, estações, festas e a noite de Yule.
 * O Mestre avança a data com descanso e viagem; a estação liga com o clima e a atmosfera do mapa.
 */
import type { AtmospherePreset } from '../types/hexcrawl';
import type { CampaignCalendar } from '../types/dm';

export type Season = 'primavera' | 'verão' | 'outono' | 'inverno';

const MONTHS: ReadonlyArray<{ name: string; days: number }> = [
  { name: 'janeiro', days: 31 },
  { name: 'fevereiro', days: 28 },
  { name: 'março', days: 31 },
  { name: 'abril', days: 30 },
  { name: 'maio', days: 31 },
  { name: 'junho', days: 30 },
  { name: 'julho', days: 31 },
  { name: 'agosto', days: 31 },
  { name: 'setembro', days: 30 },
  { name: 'outubro', days: 31 },
  { name: 'novembro', days: 30 },
  { name: 'dezembro', days: 31 },
];

export const DAYS_IN_YEAR = 365;

/** Festas do ano (mês 1-12, dia). Yule é o solstício de inverno. */
export const FESTIVALS: ReadonlyArray<{ month: number; day: number; name: string }> = [
  { month: 1, day: 6, name: 'Epifania' },
  { month: 2, day: 2, name: 'Candelária' },
  { month: 3, day: 20, name: 'Equinócio da primavera' },
  { month: 5, day: 1, name: 'Beltane (maio)' },
  { month: 6, day: 24, name: 'Noite de São João' },
  { month: 8, day: 1, name: 'Lammas (colheita)' },
  { month: 9, day: 22, name: 'Equinócio do outono' },
  { month: 9, day: 29, name: 'São Miguel' },
  { month: 11, day: 1, name: 'Todos os Santos' },
  { month: 11, day: 2, name: 'Dia dos Mortos' },
  { month: 12, day: 21, name: 'Yule (solstício de inverno)' },
  { month: 12, day: 25, name: 'Natal' },
];

export const DEFAULT_CALENDAR: CampaignCalendar = {
  year: 1243,
  // 20 de dezembro: véspera de Yule
  dayOfYear: dayOfYearOf(12, 20),
  syncAtmosphere: false,
};

export function dayOfYearOf(month: number, day: number): number {
  let total = 0;
  for (let i = 0; i < month - 1; i++) total += MONTHS[i].days;
  return total + day - 1;
}

export function normalizeCalendar(c: CampaignCalendar | undefined | null): CampaignCalendar {
  if (!c) return { ...DEFAULT_CALENDAR };
  const day = ((Math.trunc(c.dayOfYear) % DAYS_IN_YEAR) + DAYS_IN_YEAR) % DAYS_IN_YEAR;
  return { year: Math.trunc(c.year) || DEFAULT_CALENDAR.year, dayOfYear: day, syncAtmosphere: c.syncAtmosphere };
}

export function seasonOf(dayOfYear: number): Season {
  if (dayOfYear >= dayOfYearOf(3, 20) && dayOfYear < dayOfYearOf(6, 21)) return 'primavera';
  if (dayOfYear >= dayOfYearOf(6, 21) && dayOfYear < dayOfYearOf(9, 22)) return 'verão';
  if (dayOfYear >= dayOfYearOf(9, 22) && dayOfYear < dayOfYearOf(12, 21)) return 'outono';
  return 'inverno';
}

export interface CalendarDate {
  day: number;
  month: number;
  monthName: string;
  year: number;
  season: Season;
  festival?: string;
}

export function calendarDate(raw: CampaignCalendar): CalendarDate {
  const c = normalizeCalendar(raw);
  let remaining = c.dayOfYear;
  let month = 0;
  while (remaining >= MONTHS[month].days) {
    remaining -= MONTHS[month].days;
    month++;
  }
  const day = remaining + 1;
  const festival = FESTIVALS.find((f) => f.month === month + 1 && f.day === day)?.name;
  return {
    day,
    month: month + 1,
    monthName: MONTHS[month].name,
    year: c.year,
    season: seasonOf(c.dayOfYear),
    ...(festival ? { festival } : {}),
  };
}

export function formatCalendarDate(c: CampaignCalendar): string {
  const d = calendarDate(c);
  return `${d.day} de ${d.monthName} de ${d.year}`;
}

export function advanceCalendar(c: CampaignCalendar | undefined, days: number): CampaignCalendar {
  const base = normalizeCalendar(c);
  const total = base.dayOfYear + Math.trunc(days);
  const year = base.year + Math.floor(total / DAYS_IN_YEAR);
  const dayOfYear = ((total % DAYS_IN_YEAR) + DAYS_IN_YEAR) % DAYS_IN_YEAR;
  return { ...base, year, dayOfYear };
}

/** Próxima festa a partir da data (inclusive), com quantos dias faltam. */
export function nextFestival(c: CampaignCalendar): { name: string; inDays: number } {
  const base = normalizeCalendar(c);
  let best: { name: string; inDays: number } | null = null;
  for (const f of FESTIVALS) {
    const target = dayOfYearOf(f.month, f.day);
    const inDays = (target - base.dayOfYear + DAYS_IN_YEAR) % DAYS_IN_YEAR;
    if (!best || inDays < best.inDays) best = { name: f.name, inDays };
  }
  return best as { name: string; inDays: number };
}

export function atmosphereForSeason(season: Season): AtmospherePreset {
  if (season === 'inverno') return 'yule';
  if (season === 'outono') return 'twilight';
  return 'sunny';
}

/** Estação a usar no clima quando ainda não há calendário: vem da atmosfera do mapa. */
export function seasonFromAtmosphere(atmosphere: AtmospherePreset): Season {
  if (atmosphere === 'yule') return 'inverno';
  if (atmosphere === 'twilight') return 'outono';
  return 'verão';
}
