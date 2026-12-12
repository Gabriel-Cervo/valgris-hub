import type { ElementType, ThreatRole } from '../../../types';

export const ELEMENT_FILTERS: Array<{ id: ElementType | 'all'; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'mundano', label: 'Mundano' },
  { id: 'sangue', label: 'Sangue' },
  { id: 'morte', label: 'Morte' },
  { id: 'conhecimento', label: 'Conhecimento' },
  { id: 'energia', label: 'Energia' },
  { id: 'medo', label: 'Medo' },
];

export const ROLE_FILTERS: Array<{ id: ThreatRole | 'all'; label: string }> = [
  { id: 'all', label: 'Todos papéis' },
  { id: 'lacaio', label: 'Lacaio' },
  { id: 'chefe', label: 'Chefe' },
  { id: 'forca-invencivel', label: 'Força Invencível' },
  { id: 'npc', label: 'NPC' },
];
