export type CardType = 'item' | 'condicao' | 'ritual' | 'ala' | 'boato';

export type ElementType =
  | 'mundano'
  | 'sangue'
  | 'morte'
  | 'conhecimento'
  | 'energia'
  | 'medo';

export type IllustratedElement = 'sangue' | 'morte' | 'conhecimento' | 'energia';

export type CardBackVariant = 1 | 2;

export type ElementBackVariants = Partial<Record<ElementType, CardBackVariant>>;

export type CardSize = 'poker' | 'tarot' | 'mini';

export type PrintMode = 'sleeve' | 'gutter' | 'duplex';

export type ConditionCategory = 'essencial' | 'lesao' | 'trauma';

export type CardVisibility = 'public' | 'dm_only';

export type ArcanaGroup = 'luz' | 'ambigua' | 'perda';

export interface CardData {
  id: string;
  tipo: CardType;
  titulo: string;
  subtitulo?: string;
  elemento: ElementType;
  icone: string;
  custo?: string;
  /** Quantidade de cargas (pips ○ ○ ○), 'unico' para uso único, ou undefined */
  cargas?: number | 'unico';
  /** Quantas cargas já foram gastas (quando usado no baralho digital) */
  cargasUsadas?: number;
  efeito: string;
  flavor?: string;
  tamanho: CardSize;
  /** Campos de Ritual */
  circulo?: string;
  execucao?: string;
  alcance?: string;
  duracao?: string;
  dt?: string;
  /** Campos de Ala do Castelo */
  ativa?: boolean;
  beneficio?: string;
  preparo?: string;
  relogio?: number;
  /** Campos de Condição / Lesão / Trauma */
  codigo?: string;
  categoriaCondicao?: ConditionCategory;
  /** Visibilidade anti-spoiler e posse */
  visibility?: CardVisibility;
  hidden?: boolean;
  /** ID da ficha do PJ dono desta carta (null/undefined = baralho geral) */
  ownerSheetId?: string | null;
  /** Metadados */
  exemplo?: boolean;
  origem?: string;
  sourceFile?: string;
  custom?: boolean;
}

export interface ArcanaEntry {
  id?: string;
  numero?: number;
  nome: string;
  grupo: ArcanaGroup;
  foco: string;
}

export interface PrintSettings {
  mode: PrintMode;
  cropMarks: boolean;
  bleed: boolean;
  /** Calibração fina do verso no modo Duplex (em mm, -3..+3) para compensar desvio de impressora doméstica */
  duplexOffsetX?: number;
  duplexOffsetY?: number;
  /** Modo econômico opcional (menos tinta em impressora caseira; padrão é A3 completo) */
  inkSaver?: boolean;
}
