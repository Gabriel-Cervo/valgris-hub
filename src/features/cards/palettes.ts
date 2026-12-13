import type { CardSize, CardType, ElementType } from '../../types/cards';

export interface ElementPalette {
  id: ElementType;
  label: string;
  motto: string;
  /** Deep card back ground color (bleed-safe) */
  backBg: string;
  /** Secondary depth color for card back radial glow */
  backGlow: string;
  /** Metallic / ink stroke on card back */
  backLine: string;
  /** Secondary highlight on card back */
  backHighlight: string;
  /** Tinted parchment center ground for illustrated grimoire card backs */
  backPlateBg: string;
  /** Soft aged tinted edge for illustrated card backs (bleed-safe) */
  backPlateEdge: string;
  /** Editorial frame hairline color on illustrated card backs */
  backPlateFrame: string;
  /** Deep caption & ornament ink color on illustrated card backs */
  backPlateInk: string;
  /** Grimório de Obsidiana screen accent (for badges/rings in dark UI) */
  uiAccent: string;
  uiBadgeBg: string;
  uiBadgeBorder: string;
  uiBadgeText: string;
}

export const ELEMENT_PALETTES: Record<ElementType, ElementPalette> = {
  mundano: {
    id: 'mundano',
    label: 'Mundano',
    motto: 'Ferro, Pedra & Pergaminho',
    backBg: '#14110f',
    backGlow: '#1d1915',
    backLine: '#e8b83c',
    backHighlight: '#eee4d2',
    backPlateBg: '#F6F1E6',
    backPlateEdge: '#E4D8C1',
    backPlateFrame: '#8A6329',
    backPlateInk: '#2B2116',
    uiAccent: '#968F84',
    uiBadgeBg: 'rgba(150, 143, 132, 0.14)',
    uiBadgeBorder: 'rgba(150, 143, 132, 0.34)',
    uiBadgeText: '#C5BEB2',
  },
  sangue: {
    id: 'sangue',
    label: 'Sangue',
    motto: 'Tudo começa pelo Sangue.',
    backBg: '#14110f',
    backGlow: '#1d1915',
    backLine: '#d65a6e',
    backHighlight: '#eee4d2',
    backPlateBg: '#F9ECEB',
    backPlateEdge: '#EBD1CF',
    backPlateFrame: '#8E1A22',
    backPlateInk: '#580C13',
    uiAccent: '#d65a6e',
    uiBadgeBg: 'rgba(181, 38, 46, 0.14)',
    uiBadgeBorder: 'rgba(214, 68, 76, 0.44)',
    uiBadgeText: '#E87479',
  },
  morte: {
    id: 'morte',
    label: 'Morte',
    motto: 'Tudo tem um começo e um fim.',
    backBg: '#14110f',
    backGlow: '#1d1915',
    backLine: '#bfb3a0',
    backHighlight: '#eee4d2',
    backPlateBg: '#F1EFE9',
    backPlateEdge: '#DCD8CD',
    backPlateFrame: '#36342F',
    backPlateInk: '#171614',
    uiAccent: '#bfb3a0',
    uiBadgeBg: 'rgba(166, 160, 153, 0.14)',
    uiBadgeBorder: 'rgba(166, 160, 153, 0.36)',
    uiBadgeText: '#eee4d2',
  },
  conhecimento: {
    id: 'conhecimento',
    label: 'Conhecimento',
    motto: 'Saber tudo é perder tudo.',
    backBg: '#14110f',
    backGlow: '#1d1915',
    backLine: '#e8b83c',
    backHighlight: '#eee4d2',
    backPlateBg: '#FAF3E1',
    backPlateEdge: '#EAD9B3',
    backPlateFrame: '#9A6914',
    backPlateInk: '#472E06',
    uiAccent: '#e8b83c',
    uiBadgeBg: 'rgba(196, 155, 72, 0.13)',
    uiBadgeBorder: 'rgba(196, 155, 72, 0.38)',
    uiBadgeText: '#e8b83c',
  },
  energia: {
    id: 'energia',
    label: 'Energia',
    motto: 'O caos é inevitável.',
    backBg: '#14110f',
    backGlow: '#1d1915',
    backLine: '#5a9ec4',
    backHighlight: '#eee4d2',
    backPlateBg: '#F3EEFA',
    backPlateEdge: '#DDD4F0',
    backPlateFrame: '#5A31A6',
    backPlateInk: '#261154',
    uiAccent: '#5a9ec4',
    uiBadgeBg: 'rgba(40, 100, 230, 0.13)',
    uiBadgeBorder: 'rgba(96, 150, 255, 0.45)',
    uiBadgeText: '#5a9ec4',
  },
  medo: {
    id: 'medo',
    label: 'Medo',
    motto: 'O Medo é infinito.',
    backBg: '#14110f',
    backGlow: '#1d1915',
    backLine: '#eee4d2',
    backHighlight: '#eee4d2',
    backPlateBg: '#EDF4F8',
    backPlateEdge: '#D2E0EA',
    backPlateFrame: '#2A495E',
    backPlateInk: '#11222E',
    uiAccent: '#eee4d2',
    uiBadgeBg: 'rgba(236, 230, 218, 0.12)',
    uiBadgeBorder: 'rgba(236, 230, 218, 0.32)',
    uiBadgeText: '#eee4d2',
  },
};

export const CARD_TYPE_LABELS: Record<CardType, string> = {
  item: 'Item',
  condicao: 'Condição',
  ritual: 'Ritual',
  ala: 'Ala do Castelo',
  boato: 'Boato',
};

export const DEFAULT_SIZE_BY_TYPE: Record<CardType, CardSize> = {
  item: 'poker',
  condicao: 'poker',
  ritual: 'tarot',
  ala: 'tarot',
  boato: 'mini',
};

export const AVAILABLE_ICONS = [
  'flask',
  'shield',
  'flame',
  'book',
  'skull',
  'eye',
  'compass',
  'scroll',
  'sparkles',
  'heart',
  'swords',
  'bow',
  'castle',
  'feather',
  'coins',
  'alert',
  'bell',
  'key',
  'moon',
  'sun',
  'paw',
  'leaf',
  'bandage',
  'brain',
  'droplet',
  'hourglass',
  'zap',
  'ghost',
  'hammer',
  'wheat',
  'crown',
] as const;

export const ICON_LABELS_PT: Record<string, string> = {
  flask: 'Frasco / Poção',
  shield: 'Escudo / Proteção',
  flame: 'Chama / Fogo',
  book: 'Grimório / Livro',
  skull: 'Crânio / Morte',
  eye: 'Olho / Visão',
  compass: 'Bússola / Guia',
  scroll: 'Pergaminho',
  sparkles: 'Arcano / Brilho',
  heart: 'Coração / Sangue',
  swords: 'Espadas / Corpo a corpo',
  bow: 'Arco / À distância',
  castle: 'Castelo / Ala',
  feather: 'Pena / Escrita',
  coins: 'Moedas / Prata',
  alert: 'Alerta / Perigo',
  bell: 'Sino / Pulso',
  key: 'Chave / Acesso',
  moon: 'Lua / Noite',
  sun: 'Sol / Luz',
  paw: 'Fera / Rastro',
  leaf: 'Erva / Cura',
  bandage: 'Curativo / Lesão',
  brain: 'Mente / Trauma',
  droplet: 'Gota / Elixir',
  hourglass: 'Ampulheta / Tempo',
  zap: 'Raio / Energia',
  ghost: 'Espectro / Medo',
  hammer: 'Martelo / Forja',
  wheat: 'Colheita / Suprimento',
  crown: 'Coroa / Nobreza',
};
