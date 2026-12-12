import type { CardSize, CardType, ElementType } from '../../types/cards';

export interface ElementPalette {
  id: ElementType;
  label: string;
  motto: string;
  /** Luminous cotton-paper card face background (for physical A4 printing) */
  paperBg: string;
  /** Subtle secondary wash for hairline metadata bands */
  tintBg: string;
  /** Architectural header band fill */
  headerBg: string;
  /** Text on header band */
  headerText: string;
  /** Precision hairline & ornamental stroke */
  border: string;
  /** Jewel accent highlight (header rule, pips, badges, wax seal) */
  accent: string;
  /** Soft accent background for inline code pills */
  pillBg: string;
  /** Pill text */
  pillText: string;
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
    paperBg: '#FAF8F4',
    tintBg: '#F2EFE9',
    headerBg: '#1E2024',
    headerText: '#F7F5F0',
    border: '#8C8478',
    accent: '#9A6728',
    pillBg: '#ECE8DF',
    pillText: '#262421',
    backBg: '#141518',
    backGlow: '#25272E',
    backLine: '#C9A263',
    backHighlight: '#EFE0C0',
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
    paperBg: '#FCF9F8',
    tintBg: '#F6ECEA',
    headerBg: '#6B151B',
    headerText: '#FDF7F6',
    border: '#9E2A31',
    accent: '#A8242C',
    pillBg: '#F4E4E2',
    pillText: '#6B151B',
    backBg: '#160608',
    backGlow: '#470C12',
    backLine: '#D94A4E',
    backHighlight: '#F6B8B4',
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
    paperBg: '#F7F7F5',
    tintBg: '#ECECE8',
    headerBg: '#161617',
    headerText: '#F0EFEA',
    border: '#54534E',
    accent: '#3A3935',
    pillBg: '#E6E5E0',
    pillText: '#1A1A19',
    backBg: '#0A0A0B',
    backGlow: '#222220',
    backLine: '#A6A298',
    backHighlight: '#E5E2D8',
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
    paperBg: '#FCFBF6',
    tintBg: '#F5EFE0',
    headerBg: '#231C10',
    headerText: '#F9E6B3',
    border: '#B0842D',
    accent: '#A67518',
    pillBg: '#F4EBD3',
    pillText: '#3B2B0C',
    backBg: '#110D06',
    backGlow: '#33250B',
    backLine: '#DEB048',
    backHighlight: '#FBE5A4',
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
    paperBg: '#FAF9FC',
    tintBg: '#F0ECF7',
    headerBg: '#26164A',
    headerText: '#F4F0FF',
    border: '#6D46B8',
    accent: '#6D3EC4',
    pillBg: '#EBE3F8',
    pillText: '#2E1B59',
    backBg: '#0E081C',
    backGlow: '#2A1554',
    backLine: '#B380F7',
    backHighlight: '#6CE2F5',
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
    paperBg: '#F6F9FB',
    tintBg: '#E9F0F4',
    headerBg: '#14232E',
    headerText: '#EDF5F9',
    border: '#4D6C80',
    accent: '#2C4E63',
    pillBg: '#E2ECF2',
    pillText: '#162936',
    backBg: '#080E14',
    backGlow: '#182B3A',
    backLine: '#93B5C9',
    backHighlight: '#E6F3FA',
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
  swords: 'Espadas / Combate',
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
