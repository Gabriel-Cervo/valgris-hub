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
  notes?: string;
}

export interface EncounterState {
  active: boolean;
  name: string;
  round: number;
  currentPhase: CombatPhase;
  membraneState: MembraneState;
  countdownName?: string;
  countdownCurrent?: number;
  countdownMax?: number;
  combatants: EncounterCombatant[];
  dmNotes: string;
}

export interface DmState {
  threats: ThreatEntry[];
  challenges: PointOfInterestEntry[];
  encounter: EncounterState;
  /** Mapa sheetId -> PIN configurado pelo DM (nunca exposto no público) */
  playerPins: Record<string, string>;
  sessionNotes: string;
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
