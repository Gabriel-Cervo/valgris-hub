import type { ArcanaEntry, ArcanaGroup, ElementType } from './cards';
import type { MembraneState } from './dm';
import type { ClockEntry, DieStep } from './sheet';

/**
 * - `unknown`: o grupo ainda não sabe que a melhoria existe; é revelada ao conversar com NPCs.
 * - `locked`: o grupo sabe que há algo ali, mas ainda não pode restaurar.
 * - `available`: pode ser restaurada (pagando o custo).
 * - `building`: em obra; paga ou começada, ainda sem o benefício.
 * - `active`: construída, benefício em vigor.
 */
export type CastleNodeStatus = 'unknown' | 'locked' | 'available' | 'building' | 'active';

export type CastleNodeBranch = 'nucleo' | 'sustento' | 'guerra' | 'arcano' | 'abrigo' | 'contatos';

/** Tipo de requisito de obra (veja "Requisitos e reposição" no homebrew de Base). */
export type CastleRequirementKind = 'ferramenta' | 'material' | 'mao-de-obra' | 'ala';

/**
 * Um requisito de obra. O texto vem do vault; `done` é marcado pelo Mestre na mesa.
 * Em `ala`, o requisito se cumpre sozinho quando a ala `nodeId` está ativa.
 */
export interface CastleRequirement {
  id: string;
  kind: CastleRequirementKind;
  label: string;
  /** Formas de conseguir ("2 pratas · escambo com o Gautier · achado") */
  ways?: string;
  /** Preço em prata; ausente quando não se compra */
  silver?: number;
  /** Só em `ala`: id do nó que precisa estar ativo */
  nodeId?: string;
  done?: boolean;
}

export interface CastleNode {
  id: string;
  /** Quando status é 'locked' ou 'unknown', sanitizado na visão de jogadores (ver `sanitize.ts`) */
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
  /** Requisitos da obra (checklist). Somem junto com o resto quando o nó está oculto. */
  requirements?: CastleRequirement[];
  /** O que a ala gasta ao ser usada e precisa ser reposto */
  upkeep?: string;
  /** Ala ativa, mas parada por falta de reposição: sem benefício nem Preparo */
  stalled?: boolean;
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
  /** Fora da tela do Castelo: a Atenção fica no planejamento de sessão do Mestre. Mantido por compatibilidade com o vault. */
  attention: number;
  supplyDie: DieStep;
  membraneState: MembraneState;
  nodes: CastleNode[];
  residents: CastleResident[];
  tarotArcana: ArcanaEntry[];
  tarotLog: TarotDrawEntry[];
  clocks: ClockEntry[];
  /** Ala marcada como "Meta da Base" para o grupo acompanhar o que falta */
  goalNodeId?: string | null;
}
