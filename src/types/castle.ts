import type { ArcanaEntry, ArcanaGroup, ElementType } from './cards';
import type { MembraneState } from './dm';
import type { ClockEntry, DieStep } from './sheet';

export type CastleNodeStatus = 'locked' | 'available' | 'active';

export type CastleNodeBranch = 'nucleo' | 'sustento' | 'guerra' | 'arcano' | 'abrigo';

export interface CastleNode {
  id: string;
  /** Quando status === 'locked', sanitizado para "Necessário desbloquear" na visão de jogadores */
  title: string;
  subtitle?: string;
  branch: CastleNodeBranch;
  icon: string;
  status: CastleNodeStatus;
  level?: number;
  /** IDs dos nós pais para desenhar as filigranas da árvore radial */
  parentIds: string[];
  /** Coordenadas no canvas SVG da árvore (centro em 0, 0; faixa típica -480..480 x -260..260) */
  position: {
    x: number;
    y: number;
  };
  /** Custo numérico de referência em moedas de prata */
  costSilver?: number;
  /** Descrição completa do custo em prata ou via RP/favores */
  costText: string;
  /** Descrição curta do local/ala */
  description: string;
  /** Benefício permanente no Castelo */
  benefit: string;
  /** Vantagem de Preparação (1x por jornada) */
  prepAdvantage: string;
  /** Morador residente associado a esta instalação */
  resident?: string;
  element?: ElementType;
  /** Notas secretas do mestre (SEMPRE removidas na visão pública) */
  secretNotes?: string;
}

export interface CastleResident {
  id: string;
  name: string;
  role: string;
  skillMastery?: string;
  wingId?: string;
  status: 'residente' | 'contato';
  notes: string;
}

export interface TarotDrawEntry {
  id: string;
  timestamp: string;
  sheetId?: string;
  characterName: string;
  question: string;
  arcanaName: string;
  group: ArcanaGroup;
  focus: string;
  lossCount: number;
}

export interface CastleState {
  name: string;
  silver: number;
  attention: number;
  supplyDie: DieStep;
  membraneState: MembraneState;
  nodes: CastleNode[];
  residents: CastleResident[];
  tarotArcana: ArcanaEntry[];
  tarotLog: TarotDrawEntry[];
  clocks: ClockEntry[];
}
