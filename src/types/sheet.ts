import type { ElementType } from './cards';

export type DieStep = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20';

export type AttributeKey = 'fisico' | 'mente' | 'emocao';

export type ProfileType = 'Executor' | 'Analista' | 'Vigilante';

export type TierType = 'iniciante' | 'veterano' | 'elite' | 'lenda';

export type SkillId =
  | 'acrobacia'
  | 'animais'
  | 'aptidao'
  | 'atletismo'
  | 'bruxaria'
  | 'crime'
  | 'disciplina'
  | 'enganacao'
  | 'furtividade'
  | 'inspecionar'
  | 'intimidar'
  | 'intuicao'
  | 'luta'
  | 'medicina'
  | 'oficio'
  | 'percepcao'
  | 'persuasao'
  | 'pontaria'
  | 'sobrevivencia'
  | 'vigor';

export interface SkillSpecialization {
  name: string;
  die: DieStep;
}

export interface AttackEntry {
  id: string;
  name: string;
  attribute: AttributeKey;
  skill: SkillId | string;
  extraDice?: DieStep[];
  damageFormula: string;
  range?: 'corpo-a-corpo' | 'curto' | 'longo';
  phase?: 'geral' | 'distancia' | 'corpo-a-corpo';
  element?: ElementType;
  desc: string;
}

export interface AbilityEntry {
  id: string;
  name: string;
  source?: 'perfil' | 'vocacao' | 'nivel' | 'ritual' | 'parceiro' | 'outro';
  costPd?: number;
  /** Dom com barra de espaços (ex.: Ímpeto, 5). O preenchimento fica em `cardChargesUsed['dom:<id>']`. */
  trackMax?: number;
  desc: string;
}

export interface ConditionEntry {
  id: string;
  name: string;
  category: 'combate' | 'essencial' | 'lesao' | 'trauma' | 'outro';
  permanent?: boolean;
  effect: string;
  stacks?: number;
  clockTotal?: number;
  clockFilled?: number;
}

export interface RelationEntry {
  id: string;
  target: string;
  bond: string;
  bonus?: string;
}

export interface ClockEntry {
  id: string;
  title: string;
  kind: 'lesao' | 'treino' | 'projeto' | 'frente' | 'outro';
  filled: number;
  total: number;
  notes?: string;
}

export interface CharacterSheet {
  /** Presença confirmada (ou recusada) para a data em `meta.nextSession`. */
  nextSessionRsvp?: SessionRsvp;
  id: string;
  name: string;
  alias?: string;
  playerName?: string;
  profile: ProfileType;
  vocation: string;
  level: number;
  tier: TierType;
  status: 'ativo' | 'ferido' | 'moribundo' | 'inativo';
  rpgpediaUrl?: string;
  avatarUrl?: string;
  pv: {
    current: number;
    max: number;
    nonLethal?: number;
  };
  pd: {
    current: number;
    max: number;
  };
  pa: {
    current: number;
    max: number;
  };
  /** Dado de Pavor ativo (d6..d12) ou null quando ausente */
  dreadDie: DieStep | null;
  /** Contadores de DT crescente (+3 por teste na mesma cena) */
  lesionTestsInScene: number;
  traumaTestsInScene: number;
  attributes: Record<AttributeKey, DieStep>;
  skills: Record<SkillId, DieStep>;
  aptitudes: SkillSpecialization[];
  crafts: SkillSpecialization[];
  attacks: AttackEntry[];
  abilities: AbilityEntry[];
  conditions: ConditionEntry[];
  lesions: ConditionEntry[];
  traumas: ConditionEntry[];
  relations: RelationEntry[];
  clocks: ClockEntry[];
  /** IDs de cartas atribuídas ao PJ */
  assignedCardIds: string[];
  /** Cargas gastas por carta (cardId -> quantidade gasta) */
  cardChargesUsed: Record<string, number>;
  /** Vantagem de Preparação ativa da jornada atual */
  prepAdvantage?: string;
  /** Moedas de prata pessoais do PJ (a prata do grupo fica só no Castelo). Ausente = 0. */
  silver?: number;
  equipmentNotes: string;
  /** Anotações pessoais públicas do jogador */
  publicNotes: string;
  /** Segredos / notas exclusivas do DM (SEMPRE removidas na sanitização pública) */
  dmNotes?: string;
  /** Segredo opcional do personagem marcado só-DM (SEMPRE removido na sanitização pública) */
  secretNotes?: string;
  sourceFile?: string;
}

/**
 * Campos permitidos para atualização direta por um jogador autenticado (via Link/PIN)
 * através da RPC `update_player_sheet_state`.
 */
/** Resposta do jogador sobre uma data: se o Mestre remarcar, `at` deixa de bater e ela caduca. */
export interface SessionRsvp {
  at: string;
  going: boolean;
}

export interface PlayerSheetPatch {
  /** Presença na próxima sessão. */
  nextSessionRsvp?: SessionRsvp;
  pv?: {
    current: number;
    max?: number;
    nonLethal?: number;
  };
  pd?: {
    current: number;
    max?: number;
  };
  pa?: {
    current: number;
    max?: number;
  };
  dreadDie?: DieStep | null;
  lesionTestsInScene?: number;
  traumaTestsInScene?: number;
  conditions?: ConditionEntry[];
  lesions?: ConditionEntry[];
  traumas?: ConditionEntry[];
  clocks?: ClockEntry[];
  /** Relações e vínculos do PJ (o jogador cria, edita e remove os próprios). */
  relations?: RelationEntry[];
  cardChargesUsed?: Record<string, number>;
  prepAdvantage?: string;
  /** Retrato do PJ: data URL de imagem ou link https; `null` remove. */
  avatarUrl?: string | null;
  equipmentNotes?: string;
  /** Moedas de prata pessoais da ficha (0 a 99999). */
  silver?: number;
  publicNotes?: string;
  status?: CharacterSheet['status'];
  /** Prata guardada no castelo (cofre do grupo). Não vai para a ficha: muda `castle.silver` e `resources.silver`. */
  partySilver?: number;
  /** Restaura (ativa) um nó disponível do Castelo, gastando o custo em prata do cofre. */
  restoreNodeId?: string;
  /** Vincula à ficha cartas de item já existentes e liberadas aos jogadores. */
  addCardIds?: string[];
  /** Cartas rápidas de item criadas pelo jogador (mínimo de campos). */
  newCards?: QuickCardInput[];
}

/** Carta de item criada rapidamente pelo jogador: só o essencial. */
export interface QuickCardInput {
  /** Gerado no cliente: minúsculas, números e hífens (6 a 60 caracteres). */
  id: string;
  titulo: string;
  efeito: string;
  cargas?: number | 'unico';
}
