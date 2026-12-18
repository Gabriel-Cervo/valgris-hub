import type { ElementType } from './cards';
import type { AttributeKey, DieStep } from './sheet';

export type MembraneState = 'intacta' | 'estavel' | 'danificada' | 'arruinada' | 'rompida';

export type CombatPhase = 'geral' | 'distancia' | 'corpo-a-corpo';

export type ThreatRole = 'lacaio' | 'chefe' | 'forca-invencivel' | 'npc';

export interface NamedDescription {
  name: string;
  desc: string;
}

export interface ThreatEntry {
  id: string;
  name: string;
  element: ElementType;
  role: ThreatRole;
  level: number;
  pv: number;
  rd: string;
  presence: string;
  attributes: Record<AttributeKey, DieStep>;
  skillsText: string;
  immunities?: string;
  oppression?: string;
  /** Imagem da ameaça (data URL reduzida ou link https). Só o Mestre envia. */
  imageUrl?: string;
  /** Aparência em MAIÚSCULAS (texto narrável) */
  description?: string;
  attacks: NamedDescription[];
  abilities: NamedDescription[];
  strategy: NamedDescription[];
  legend?: string;
  anchors: NamedDescription[];
  caseName?: string;
  status?: string;
  sourceFile?: string;
  dmNotes?: string;
}

export type ChallengeType =
  | 'ponto-de-interesse'
  | 'acesso'
  | 'furtividade'
  | 'perseguicao'
  | 'ritual-complexo';

export interface PoiInfoEntry {
  name: string;
  desc: string;
  revealed?: boolean;
  /** Nome do desafio de acesso que tranca esta pista (vazio: pista livre) */
  lockedBy?: string;
}

export interface PoiResourceEntry {
  name: string;
  desc: string;
  taken?: boolean;
}

export interface PointOfInterestEntry {
  id: string;
  name: string;
  type: ChallengeType;
  caseName?: string;
  scene?: string;
  order?: string;
  state: string;
  description: string;
  related?: string;
  skills: string;
  solutionPiece?: string;
  challenges: NamedDescription[];
  information: PoiInfoEntry[];
  interactions: NamedDescription[];
  resources: PoiResourceEntry[];
  /** Contexto secreto do mestre */
  context: string;
  persistentState?: string;
  sourceFile?: string;
}

export type NarrativeRangeBand = 'corpo-a-corpo' | 'curto' | 'medio' | 'longo';

export interface EncounterCombatant {
  id: string;
  kind: 'pc' | 'threat';
  refId: string;
  name: string;
  pvCurrent: number;
  pvMax: number;
  pdCurrent?: number;
  pdMax?: number;
  rd?: string;
  element?: ElementType;
  declaredPhase: CombatPhase | null;
  actedThisRound: boolean;
  conditions: string[];
  /** Rodadas restantes por condição (0 = expira/pede teste nesta rodada). */
  conditionDurations?: Record<string, number>;
  /** Faixa narrativa no Teatro da Mente (sem grid). */
  rangeBand?: NarrativeRangeBand;
  notes?: string;
}

/** Modo da cena no rastreador: combate (3 fases), perseguição ou furtividade. */
export type SceneMode = 'combate' | 'perseguicao' | 'furtividade';

export interface ChaseRunner {
  sheetId: string;
  /** Pontos de avanço acumulados */
  pa: number;
  /** Dados de fôlego (d6) restantes */
  breath: number;
  /** Alcançado (consequência já aplicada) */
  caught?: boolean;
}

export interface ChaseScene {
  name: string;
  rounds: number;
  round: number;
  /** Limites de PA por rodada: quem estiver abaixo no fim da rodada sofre a consequência */
  limits: Array<{ round: number; pa: number }>;
  consequence: string;
  runners: ChaseRunner[];
}

export interface StealthScene {
  areaName: string;
  /** Avanços exigidos pela área e acumulados */
  areaNeed: number;
  areaProgress: number;
  round: number;
  phase: 'personagens' | 'criaturas';
  /** Dados de esconderijo por ficha (valores rolados) */
  hiding: Record<string, number[]>;
  /** Último resultado da fase das criaturas */
  lastCreatureAction?: string;
}

export interface EncounterScene {
  mode: SceneMode;
  chase?: ChaseScene;
  stealth?: StealthScene;
}

export interface EncounterState {
  active: boolean;
  scene?: EncounterScene;
  name: string;
  round: number;
  currentPhase: CombatPhase;
  membraneState: MembraneState;
  countdownName?: string;
  countdownCurrent?: number;
  countdownMax?: number;
  combatants: EncounterCombatant[];
  dmNotes: string;
  /** Desafios e pontos de interesse postos na cena (ids de `dm.challenges`) */
  poiIds?: string[];
  /** Cena preparada de onde esta veio (para "Atualizar" em vez de duplicar) */
  savedSceneId?: string;
}

/** Cena preparada antes da sessão: retrato do encontro (oponentes, desafios, notas, contagem). */
export interface SavedScene {
  id: string;
  name: string;
  savedAt: string;
  encounter: EncounterState;
}

/** Dados aceitos pelas tabelas roláveis; `lista` sorteia uma linha qualquer. */
export type RollTableDice = '1d4' | '1d6' | '1d8' | '1d10' | '1d12' | '1d20' | '2d6' | 'd66' | 'lista';

export const ROLL_TABLE_DICE: readonly RollTableDice[] = [
  '1d4',
  '1d6',
  '1d8',
  '1d10',
  '1d12',
  '1d20',
  '2d6',
  'd66',
  'lista',
];

export interface RollTableEntry {
  /** Faixa do dado (inclusive). Em `lista`, `min === max === posição`. */
  min: number;
  max: number;
  text: string;
}

export interface RollTable {
  id: string;
  name: string;
  dice: RollTableDice;
  /** Agrupa na tela (nomes, rumores, clima, oráculo, achados…) */
  category?: string;
  element?: ElementType;
  /** Região ou terreno a que a tabela se aplica (viagem no hexcrawl) */
  region?: string;
  entries: RollTableEntry[];
  /** `fabrica` vem do app, `vault` do bloco ```tabela```, `custom` foi criada na tela */
  origin: 'fabrica' | 'vault' | 'custom';
  sourceFile?: string;
}

export type SessionLogKind = 'tabela' | 'caso' | 'relogio' | 'viagem' | 'espolio' | 'calendario';

/** Linha do diário da sessão atual (vira seção do Resumo da sessão). */
export interface SessionLogEntry {
  id: string;
  kind: SessionLogKind;
  text: string;
  at: string;
}

/** NPC improvisado na mesa e guardado para virar nota em `NPC/` do Obsidian. */
export interface SessionNpc {
  id: string;
  name: string;
  trade: string;
  trait: string;
  wants: string;
  knows: string;
  hides: string;
  underPressure: string;
  savedAt: string;
  /** Mudança de relação/estado combinada na sessão (opcional) */
  relationNote?: string;
}

/** Segredo ou pista solta de um caso, não preso a uma cena. Só o Mestre vê. */
export interface CaseSecret {
  id: string;
  /** Rótulo opcional do vault (`- [ ] **Título:** texto`); não entra no id */
  title?: string;
  text: string;
  caseName?: string;
  revealed: boolean;
  /** Nomes (ou ids) dos PJs que já sabem */
  revealedTo: string[];
  revealedAt?: string;
  sourceFile?: string;
}

/** Relógio privado do Mestre (fora do combate). Nunca público. */
export interface DmClock {
  id: string;
  name: string;
  current: number;
  max: number;
  /** Presságio sugerido ao chegar em cada marca (índice 0 = marca 1) */
  omens: string[];
  /** Presságio gerado automaticamente a cada marca? */
  omensOn?: boolean;
}

export interface TravelState {
  /** Dias de viagem desde o início da jornada */
  days: number;
  /** Vigílias de 6h dentro do dia (0..3) */
  watch: number;
  weather?: string;
  /** Ausente usa o dado do castelo na partida. Nulo indica provisões esgotadas. */
  journeySupply?: DieStep | null;
  /** Sugestões privadas ainda fora do diário. */
  pendingOptions?: Array<{ id: string; tableName: string; text: string }>;
  pendingHex?: { q: number; r: number };
}

export interface CampaignCalendar {
  /** Ano do mundo (séc. XIII) */
  year: number;
  /** Dia do ano, de 0 (1º de janeiro) a 364 */
  dayOfYear: number;
  /** Ao mudar de estação, ajusta a atmosfera do mapa (sol, Yule, crepúsculo) */
  syncAtmosphere?: boolean;
}

/** Vínculo de um NPC (campo `relações` do frontmatter). */
export interface NpcRelation {
  target: string;
  note: string;
}

/** Linha de "O que sabe e o que esconde". */
export interface NpcKnowledge {
  subject: string;
  says: string;
  hides?: string;
}

/** NPC recorrente, lido das notas `tipo: npc` do vault. Somente leitura no app. */
export interface NpcEntry {
  id: string;
  name: string;
  role?: string;
  location?: string;
  status?: string;
  caseName?: string;
  attitude?: string;
  attitudeNote?: string;
  relations: NpcRelation[];
  description?: string;
  voice?: string;
  wants?: string;
  underPressure?: string;
  notes: string[];
  knows: NpcKnowledge[];
  quotes: string[];
  secret?: string;
  history: string[];
  sourceFile?: string;
}

/** Entrada da linha do tempo: nota `tipo: sessão` ou `tipo: evento`. Somente leitura no app. */
export interface TimelineEntry {
  id: string;
  kind: 'sessao' | 'evento';
  title: string;
  /** AAAA-MM-DD (ordena a linha do tempo) */
  date?: string;
  session?: number;
  /** Data no mundo do jogo, em texto livre (`quando`) */
  when?: string;
  caseName?: string;
  status?: string;
  summary?: string;
  changes: string[];
  /** Só o callout `[!quote] Na última sessão`: o único trecho que pode chegar aos jogadores */
  publicText?: string;
  sourceFile?: string;
}

export interface SavedWish {
  id: string;
  who: string;
  text: string;
  savedAt: string;
  done?: boolean;
}

export interface DmState {
  threats: ThreatEntry[];
  challenges: PointOfInterestEntry[];
  encounter: EncounterState;
  /** Cenas preparadas para carregar no encontro durante a sessão */
  savedScenes?: SavedScene[];
  /** Desejos salvos do fim de sessão para guiar o preparo da próxima (só Mestre) */
  savedWishes?: SavedWish[];
  /** Contagem leve de holofote por PJ (`sheetId -> contagem`), só Mestre */
  spotlight?: Record<string, number>;
  /** Mapa sheetId -> PIN configurado pelo DM (nunca exposto no público) */
  playerPins: Record<string, string>;
  sessionNotes: string;
  /** Tabelas roláveis criadas na tela ou importadas do vault */
  tables?: RollTable[];
  /** Segredos e pistas soltos dos casos */
  secrets?: CaseSecret[];
  /** NPCs recorrentes do vault (somente leitura) */
  npcs?: NpcEntry[];
  /** Linha do tempo da campanha, do vault (somente leitura) */
  timeline?: TimelineEntry[];
  /** NPCs guardados nesta sessão */
  sessionNpcs?: SessionNpc[];
  /** Diário da sessão (resultados fixados, relógios, viagem, espólio…) */
  sessionLog?: SessionLogEntry[];
  /** Relógios privados do Mestre */
  clocks?: DmClock[];
  /** Viagem pelo mapa (dias, vigílias, clima) */
  travel?: TravelState;
  /** Terreno de viagem por hex ("q,r" -> região). Sem entrada, deriva do terreno do hex. */
  hexRegions?: Record<string, string>;
  /** Calendário do mundo */
  calendar?: CampaignCalendar;
}

export type PlayerWhisperKind = 'note' | 'blind_roll';

export interface BlindRollDie {
  sides: number;
  value: number;
  kind?: 'normal' | 'bonus' | 'dread';
  cancelled?: boolean;
  dropped?: boolean;
}

export interface BlindRollResult {
  dice: Array<BlindRollDie>;
  total: number;
  label: string;
  rolledAt: string;
  dreadDieValue?: number | null;
  dreadCleared?: boolean;
  ra?: number;
  rb?: number;
  isCritSuccess?: boolean;
  isCritFailure?: boolean;
}

/** Resposta de fim de sessão (Estrelas e Desejos); só o Mestre lê. */
export interface SessionFeedback {
  star: string;
  wish: string;
  answeredAt: string;
}

/** O que o jogador pode devolver num sussurro. */
export type WhisperReply = BlindRollResult | SessionFeedback;

/**
 * Sussurro privado ou pedido de rolagem cega (Mestre <-> 1 Jogador).
 * Nunca entra em `campaigns_public`; `blindRollResult` é exclusivo do Mestre.
 */
export interface PlayerWhisper {
  id: string;
  targetSheetId: string;
  kind: PlayerWhisperKind;
  text: string;
  skillHint?: string;
  attrHint?: string;
  createdAt: string;
  dismissed?: boolean;
  blindRollResult?: BlindRollResult;
}
