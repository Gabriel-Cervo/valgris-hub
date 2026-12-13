import { newId } from '../../../lib/id';
import { normalizeText } from '../../../lib/text';
import type { PoiInfoEntry, PointOfInterestEntry } from '../../../types';
import { normalizePoiState } from './common';

export interface ChallengeFilters {
  query: string;
  caseName: string;
  scene: string;
  state: string;
}

export interface GroupedPoiSkill {
  skill: string;
  entries: Array<{
    entry: PoiInfoEntry;
    index: number;
    dt: number | null;
  }>;
}

export function filterChallenges(
  challenges: PointOfInterestEntry[],
  filters: ChallengeFilters
): PointOfInterestEntry[] {
  const q = normalizeText(filters.query);
  return challenges.filter((c) => {
    if (filters.caseName !== 'all' && (c.caseName || '') !== filters.caseName) return false;
    if (filters.scene !== 'all' && (c.scene || '') !== filters.scene) return false;
    if (filters.state !== 'all' && normalizePoiState(c.state) !== filters.state) return false;
    if (q) {
      const hay = normalizeText(
        `${c.name} ${c.caseName ?? ''} ${c.scene ?? ''} ${c.skills} ${c.description} ${c.solutionPiece ?? ''}`
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Groups POI information rows by skill name and sorts entries inside each skill by DT ascending.
 * Examples: "Percepção 6", "Bruxaria 10", "Inspecionar (DT 8)".
 */
export function groupPoiInformationBySkill(
  information: PoiInfoEntry[],
  include: (entry: PoiInfoEntry, index: number) => boolean = () => true
): GroupedPoiSkill[] {
  const map = new Map<string, GroupedPoiSkill>();

  information.forEach((entry, index) => {
    if (!include(entry, index)) return;
    const cleaned = entry.name.trim();
    const match = cleaned.match(/^(.+?)\s+(?:DT\s*)?(\d+)\s*$/i);
    const skill = match ? match[1].trim() : cleaned || 'Geral';
    const dt = match ? Number.parseInt(match[2], 10) : null;

    const existing = map.get(skill);
    if (existing) {
      existing.entries.push({ entry, index, dt });
    } else {
      map.set(skill, {
        skill,
        entries: [{ entry, index, dt }],
      });
    }
  });

  const groups = Array.from(map.values());
  for (const g of groups) {
    g.entries.sort((a, b) => {
      if (a.dt === null && b.dt === null) return a.index - b.index;
      if (a.dt === null) return 1;
      if (b.dt === null) return -1;
      return a.dt - b.dt;
    });
  }

  return groups;
}

/**
 * Desafio de acesso que tranca a pista, se ele ainda existir no ponto.
 * Pista apontando para desafio apagado ou renomeado volta a ser livre.
 */
export function poiInfoLock(poi: PointOfInterestEntry, entry: PoiInfoEntry): string | null {
  const name = entry.lockedBy?.trim();
  if (!name) return null;
  return poi.challenges.some((c) => c.name.trim() === name) ? name : null;
}

/** Pistas trancadas por um desafio de acesso, agrupadas por perícia e DT como no quadro. */
export function poiInfoLockedBy(poi: PointOfInterestEntry, challengeName: string): GroupedPoiSkill[] {
  const name = challengeName.trim();
  return groupPoiInformationBySkill(
    poi.information,
    (entry) => Boolean(name) && poiInfoLock(poi, entry) === name
  );
}

/** Pistas livres (sem desafio de acesso na frente), agrupadas por perícia e DT. */
export function poiFreeInformation(poi: PointOfInterestEntry): GroupedPoiSkill[] {
  return groupPoiInformationBySkill(poi.information, (entry) => !poiInfoLock(poi, entry));
}

export function createEmptyChallenge(): PointOfInterestEntry {
  return {
    id: newId('poi-novo'),
    name: '',
    type: 'ponto-de-interesse',
    caseName: '',
    scene: '',
    order: '',
    state: 'Intacto',
    description: '',
    related: '—',
    skills: 'Percepção · Inspecionar · Bruxaria',
    solutionPiece: '',
    challenges: [],
    information: [
      {
        name: 'Percepção 6',
        desc: '',
        revealed: false,
      },
    ],
    interactions: [],
    resources: [],
    context: '',
    persistentState: '',
  };
}

export interface ChallengeGroup {
  /** Caso · cena, ou "Avulsos" para quem não tem nenhum dos dois */
  label: string;
  items: PointOfInterestEntry[];
}

/** Agrupa a lista por caso e cena, na ordem em que aparecem (o nome do grupo sai das linhas). */
export function groupChallengesByScene(challenges: PointOfInterestEntry[]): ChallengeGroup[] {
  const groups = new Map<string, ChallengeGroup>();
  for (const c of challenges) {
    const label = [c.caseName, c.scene].filter(Boolean).join(' · ') || 'Avulsos';
    const group = groups.get(label);
    if (group) group.items.push(c);
    else groups.set(label, { label, items: [c] });
  }
  return Array.from(groups.values());
}
