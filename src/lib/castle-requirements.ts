import type {
  CampaignState,
  CastleNode,
  CastleNodeStatus,
  CastleRequirement,
  CastleRequirementKind,
} from '../types';

/**
 * Requisitos de obra do Castelo ("Requisitos e reposição" no homebrew de Base).
 *
 * - O texto vem do vault (`Requisito (tipo): nome — formas`); `done` é marcado pelo Mestre.
 * - Requisito `ala` se cumpre sozinho quando a ala ligada está ativa.
 * - `costSilver` do nó passa a ser o que falta comprar: a soma dos requisitos pendentes que têm
 *   preço. Se algum pendente (fora `ala`) não se compra, a ala não tem preço e não se restaura
 *   pela prata. É esse número que a RPC do jogador usa, por isso ele fica gravado no nó.
 */

export const REQUIREMENT_KIND_LABELS: Record<CastleRequirementKind, string> = {
  ferramenta: 'Ferramenta',
  material: 'Material',
  'mao-de-obra': 'Mão de obra',
  ala: 'Ala',
};

const KIND_BY_TEXT: Record<string, CastleRequirementKind> = {
  ferramenta: 'ferramenta',
  ferramentas: 'ferramenta',
  material: 'material',
  materiais: 'material',
  'mao de obra': 'mao-de-obra',
  bencao: 'mao-de-obra',
  ala: 'ala',
};

function plain(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Lê o tipo escrito no vault ("mão de obra", "Ferramenta"…); desconhecido vira material. */
export function parseRequirementKind(raw: string): CastleRequirementKind {
  return KIND_BY_TEXT[plain(raw)] ?? 'material';
}

/** Primeiro número antes de "prata(s)"; "de graça" é 0; sem nenhum dos dois, não se compra. */
export function parseRequirementSilver(ways: string): number | undefined {
  const m = ways.match(/(\d+)\s*pratas?\b/i);
  if (m) return Number.parseInt(m[1], 10);
  if (/de gra[cç]a/i.test(ways)) return 0;
  return undefined;
}

/**
 * Uma linha de requisito do vault. `rest` é o que vem depois de `Requisito (tipo):`.
 * `resolveNodeId` traduz o nome de uma ala no id do nó (só para o tipo `ala`).
 */
export function parseRequirementLine(
  kindRaw: string,
  rest: string,
  index: number,
  resolveNodeId: (title: string) => string
): CastleRequirement {
  const kind = parseRequirementKind(kindRaw);
  const [labelRaw, ...waysParts] = rest.split(/\s+[—–]\s+/);
  const label = labelRaw.trim();
  const ways = waysParts.join(' — ').trim() || undefined;
  const req: CastleRequirement = { id: `req-${index + 1}`, kind, label };
  if (ways) req.ways = ways;
  if (kind === 'ala') {
    req.nodeId = resolveNodeId(label);
    return req;
  }
  const silver = ways ? parseRequirementSilver(ways) : undefined;
  if (silver !== undefined) req.silver = silver;
  return req;
}

/** Requisito cumprido? `ala` olha o estado da outra ala; o resto, a marca do Mestre. */
export function isRequirementMet(req: CastleRequirement, nodes: readonly CastleNode[]): boolean {
  if (req.kind === 'ala') {
    const target = nodes.find((n) => n.id === req.nodeId);
    return target?.status === 'active';
  }
  return Boolean(req.done);
}

export interface RequirementProgress {
  met: number;
  total: number;
}

/** Quantos requisitos já estão cumpridos. Ala ativa conta como tudo pronto. */
export function requirementProgress(
  node: CastleNode,
  nodes: readonly CastleNode[]
): RequirementProgress | null {
  const reqs = node.requirements ?? [];
  if (reqs.length === 0) return null;
  if (node.status === 'active') return { met: reqs.length, total: reqs.length };
  return { met: reqs.filter((r) => isRequirementMet(r, nodes)).length, total: reqs.length };
}

/** Alguma ala pedida ainda não está ativa? Enquanto isso, não se restaura pela prata. */
export function hasPendingAla(node: CastleNode, nodes: readonly CastleNode[]): boolean {
  return (node.requirements ?? []).some((r) => r.kind === 'ala' && !isRequirementMet(r, nodes));
}

/**
 * Prata que falta para fechar a obra, sem contar requisitos `ala` (esses não se compram nunca).
 * `undefined` quando algum requisito pendente não tem preço.
 */
export function pendingSilver(node: CastleNode): number | undefined {
  let sum = 0;
  for (const r of node.requirements ?? []) {
    if (r.kind === 'ala' || r.done) continue;
    if (typeof r.silver !== 'number') return undefined;
    sum += r.silver;
  }
  return sum;
}

/** Regrava `costSilver` a partir dos requisitos. Nó sem requisitos fica como está. */
export function withRequirementCost(node: CastleNode): CastleNode {
  if (!node.requirements || node.requirements.length === 0) return node;
  const cost = pendingSilver(node);
  if (cost === node.costSilver) return node;
  const next = { ...node };
  if (cost === undefined) delete next.costSilver;
  else next.costSilver = cost;
  return next;
}

/**
 * Marca ou desmarca um requisito. A ala acompanha: o 1º marcado leva de Disponível a Em obra;
 * tudo cumprido leva a Ativa; nada marcado em Em obra volta a Disponível.
 */
export function toggleCastleRequirement(
  state: CampaignState,
  nodeId: string,
  reqId: string
): CampaignState {
  const nodes = state.castle.nodes;
  const node = nodes.find((n) => n.id === nodeId);
  const req = node?.requirements?.find((r) => r.id === reqId);
  if (!node || !req || req.kind === 'ala') return state;

  const requirements = (node.requirements ?? []).map((r) =>
    r.id === reqId ? { ...r, done: !r.done } : r
  );
  const draft: CastleNode = { ...node, requirements };
  const marked = requirements.filter((r) => r.kind !== 'ala' && r.done).length;
  const allMet = requirements.every((r) => isRequirementMet(r, nodes));

  let status: CastleNodeStatus = node.status;
  if (allMet && (status === 'available' || status === 'building')) status = 'active';
  else if (marked > 0 && status === 'available') status = 'building';
  else if (marked === 0 && status === 'building') status = 'available';

  const updated = withRequirementCost({ ...draft, status });
  return {
    ...state,
    castle: { ...state.castle, nodes: nodes.map((n) => (n.id === nodeId ? updated : n)) },
  };
}

/** Ao restaurar pela prata, tudo que se compra fica marcado. */
export function markPurchasableDone(node: CastleNode): CastleNode {
  if (!node.requirements) return node;
  return {
    ...node,
    requirements: node.requirements.map((r) => (r.kind === 'ala' ? r : { ...r, done: true })),
  };
}
