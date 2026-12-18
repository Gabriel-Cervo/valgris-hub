import type { CardData } from './cards';
import type { CastleState } from './castle';
import type {
  BlindRollDie,
  BlindRollResult,
  SessionFeedback,
  WhisperReply,
  DmState,
  PlayerWhisper,
  PlayerWhisperKind,
  CaseSecret, NpcEntry, TimelineEntry,
  PointOfInterestEntry,
  RollTable,
  ThreatEntry,
} from './dm';
import type { HexMapData, SyncMode } from './hexcrawl';
import type { CharacterSheet } from './sheet';

export type { BlindRollDie, BlindRollResult, SessionFeedback, WhisperReply, PlayerWhisper, PlayerWhisperKind };

export type UserRole = 'dm' | 'player';

export type AppTab = 'sheets' | 'cards' | 'castle' | 'hexcrawl' | 'dm';

export interface RolledDie {
  sides: number;
  value: number;
  kind: 'normal' | 'bonus' | 'dread';
  cancelled?: boolean;
  dropped?: boolean;
}

export interface RollResult {
  id: string;
  /** `rest`: registro de descanso no histórico; não conta como rolagem nas estatísticas */
  kind?: 'rest';
  timestamp: string;
  actorName: string;
  sheetId?: string;
  label: string;
  dice: RolledDie[];
  dreadDieValue?: number | null;
  /** True quando o Dado de Pavor rolou 1 (encerra o efeito) */
  dreadCleared?: boolean;
  total: number;
  /** Rolagem Alta (maior valor individual, inclusive se anulado pelo Pavor) */
  ra: number;
  /** Rolagem Baixa (menor valor individual) */
  rb: number;
  dt?: number;
  success?: boolean;
  isCritSuccess: boolean;
  isCritFailure: boolean;
  /** Rolagens secretas do DM são removidas da visão pública */
  secret?: boolean;
}

export interface PartyResources {
  silver: number;
  balms: number;
  medals: string;
  notes: string;
}

export interface TableCombat {
  round: number;
  phase: string;
  foes: number;
}

export type TableDisplayScene = 'map' | 'castle' | 'card';

/** Estado remoto da TV da mesa (?view=display): sempre público, sem dados do Mestre. */
export interface TableDisplayState {
  curtain: boolean;
  scene: TableDisplayScene;
  cardTitle?: string;
  cardSubtitle?: string;
  showCurtainQr?: boolean;
  overscan?: boolean;
}

export interface NextSession {
  at: string;
  note?: string;
}

export interface CampaignMeta {
  slug: string;
  title: string;
  subtitle: string;
  system: string;
  sessionCount: number;
  updatedAt: string;
  /** Contador de versão gravado pelo Supabase a cada escrita (checagem de conflito do mestre) */
  revision?: number;
  vaultSyncedAt?: string;
  /** "Na última sessão…": recap público escrito pelo Mestre, mostrado no verso das fichas */
  recap?: { text: string; updatedAt: string };
  /** Faixa de combate da TV da mesa: só rodada, fase e nº de oponentes, derivados do encontro ativo */
  tableCombat?: TableCombat;
  /** Controle remoto da TV da mesa (cortina, cena, cartão de local e margem segura). Público. */
  tableDisplay?: TableDisplayState;
  /** Recap público derivado das notas do vault marcadas (`[!quote] Na última sessão`) */
  vaultRecap?: { text: string; date: string };
  /** Próxima sessão marcada pelo Mestre (hora local da mesa, `AAAA-MM-DDTHH:mm`). Pública. */
  nextSession?: NextSession;
}

export interface CampaignState {
  version: 1;
  meta: CampaignMeta;
  resources: PartyResources;
  sheets: CharacterSheet[];
  cards: CardData[];
  castle: CastleState;
  hexcrawl: HexMapData;
  /** Sempre `null` na visão sanitizada dos jogadores */
  dm: DmState | null;
  rollHistory: RollResult[];
}

export interface VaultSnapshot {
  generatedAt: string;
  vaultPath: string;
  sheets: CharacterSheet[];
  cards: CardData[];
  castle: CastleState;
  threats: ThreatEntry[];
  challenges: PointOfInterestEntry[];
  /** Tabelas ```tabela``` do vault (opcional em snapshots antigos) */
  tables?: RollTable[];
  /** Segredos e pistas soltos dos casos (opcional em snapshots antigos) */
  secrets?: CaseSecret[];
  npcs?: NpcEntry[];
  timeline?: TimelineEntry[];
  resources: PartyResources;
  counts: {
    sheets: number;
    cards: number;
    castleNodes: number;
    threats: number;
    challenges: number;
    tables?: number;
    secrets?: number;
  };
}

export interface AuthSession {
  role: UserRole;
  slug: string;
  gmSecret: string | null;
  playerSheetId: string | null;
  playerPin: string | null;
  /** Permite ao DM pré-visualizar exatamente o que um jogador vê */
  previewAsPlayer: boolean;
  mode: SyncMode;
}
