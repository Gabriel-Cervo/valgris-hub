import { clamp } from '../../lib/math';
import { newId } from '../../lib/id';
import { isRequirementMet } from '../../lib/castle-requirements';
import type {
  CastleNode,
  CastleNodeBranch,
  CastleNodeStatus,
  CastleRequirement,
  CastleResident,
  CastleState,
  DieStep,
  ElementType,
} from '../../types';

export const LOCKED_TOOLTIP_TEXT = 'Necessário desbloquear';
export const UNKNOWN_TOOLTIP_TEXT = 'Melhoria desconhecida';
export const UNKNOWN_TOOLTIP_HINT = 'Converse com moradores e contatos dos vales para descobrir.';

export const DIE_STEPS: readonly DieStep[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'] as const;

export const BRANCH_LABELS: Record<CastleNodeBranch, string> = {
  nucleo: 'Núcleo',
  sustento: 'Sustento',
  guerra: 'Defesa e Guerra',
  arcano: 'Bruxaria e religião',
  abrigo: 'Abrigo e Comunidade',
  contatos: 'Contatos',
};

/** Lugares do setor Contatos (embaixo, à direita do núcleo), na ordem em que os contatos chegam. */
const CONTACT_SLOTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 300, y: 215 },
  { x: 430, y: 220 },
  { x: 170, y: 250 },
  { x: 530, y: 260 },
];

export const STATUS_LABELS: Record<CastleNodeStatus, string> = {
  unknown: 'Desconhecida',
  locked: 'Bloqueada',
  available: 'Disponível',
  building: 'Em obra',
  active: 'Ativa',
};

/** Ordem dos estados nos seletores do Mestre (do mais escondido ao construído) */
export const STATUS_ORDER: readonly CastleNodeStatus[] = [
  'unknown',
  'locked',
  'available',
  'building',
  'active',
] as const;

/** Estados cujo conteúdo o jogador não vê (só a silhueta na árvore) */
export function isHiddenStatus(status: CastleNodeStatus): boolean {
  return status === 'locked' || status === 'unknown';
}

export const ELEMENT_LABELS: Record<ElementType, string> = {
  mundano: 'Mundano',
  sangue: 'Sangue',
  morte: 'Morte',
  conhecimento: 'Conhecimento',
  energia: 'Energia',
  medo: 'Medo',
};

export interface DisplayCastleNode extends CastleNode {
  /** Verdadeiro quando o nó é bloqueado e deve ocultar TODOS os dados para este visualizador */
  isHiddenFromViewer: boolean;
  /** Verdadeiro para nós de ponta projetados a partir de contatos/moradores ainda não gravados em castle.nodes */
  isVirtualResident?: boolean;
  /** Verdadeiro para nós que representam moradores/contatos nas extremidades da árvore */
  isResidentNode?: boolean;
  /** Ícone normalizado para renderização em gravura (evita conflitos de ícones genéricos do vault) */
  resolvedIcon: string;
  /** Posição escalada em coordenadas do canvas SVG (centro em 0, 0) */
  canvasPos: { x: number; y: number };
  /** Requisitos já avaliados contra a árvore (some quando o nó está oculto para quem vê) */
  requirementView?: RequirementView;
}

export interface RequirementView {
  items: Array<CastleRequirement & { met: boolean }>;
  met: number;
  total: number;
  /** Alas pedidas que ainda não estão ativas: enquanto houver, não se restaura pela prata */
  pendingAla: string[];
}

/** Avalia os requisitos do nó contra a árvore inteira (ala pedida = ala ativa). */
export function buildRequirementView(
  node: CastleNode,
  allNodes: readonly CastleNode[]
): RequirementView | undefined {
  const reqs = node.requirements ?? [];
  if (reqs.length === 0) return undefined;
  const complete = node.status === 'active';
  const hasWorkshop = allNodes.some(
    (n) => n.id === 'ala-oficina-estudio' && n.status === 'active' && !n.stalled
  );
  const items = reqs.map((r) => {
    const met = complete || isRequirementMet(r, allNodes);
    if (!met && hasWorkshop && r.kind === 'material' && /madeira|tábuas?|vigas?/i.test(r.label)) {
      const hint = 'A Oficina fornece a madeira';
      return { ...r, met, ways: r.ways ? `${r.ways} · ${hint}` : hint };
    }
    return { ...r, met };
  });
  return {
    items,
    met: items.filter((r) => r.met).length,
    total: items.length,
    pendingAla: items.filter((r) => r.kind === 'ala' && !r.met).map((r) => r.label),
  };
}

export interface FiligreeEdge {
  id: string;
  fromId: string;
  toId: string;
  status: CastleNodeStatus;
  /** Camada 1: sub-teia barroca larga e escura sob o ramo */
  underWebPath: string;
  /** Camada 2: tronco orgânico principal em curva cúbica */
  mainPath: string;
  /** Filamento paralelo entrelaçado */
  secondaryPath: string;
  /** Volutas e gavinhas ornamentais saindo do tronco */
  scrollPaths: string[];
  /** Brotos/gotas de filigrana nas pontas das volutas */
  budPoints: Array<{ x: number; y: number; r: number }>;
}

export interface TreeViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Normaliza coordenadas brutas de `CastleNode.position` para a tela widescreen 16:9
 * com folga generosa para gravuras e títulos em Cinzel sem sobreposição.
 */
export function toCanvasPosition(pos: { x: number; y: number }): { x: number; y: number } {
  return {
    x: Math.round(pos.x * 1.32),
    y: Math.round(pos.y * 1.28),
  };
}

/**
 * Converte coordenadas do canvas SVG de volta para o sistema salvo em `CastleNode.position`.
 */
export function fromCanvasPosition(pos: { x: number; y: number }): { x: number; y: number } {
  return {
    x: Math.round(pos.x / 1.32),
    y: Math.round(pos.y / 1.28),
  };
}

/**
 * Resolve o emblema gravado mais fiel ao significado da ala (ex.: no vault snapshot
 * Cozinha usa `flame`, que sem esta resolução cairia no ícone de Capela).
 */
export function resolveCastleIcon(node: Pick<CastleNode, 'id' | 'title' | 'icon' | 'status'>): string {
  const raw = (node.icon || '').toLowerCase();
  if (raw === 'lock') return 'lock';

  const haystack = `${node.id} ${node.title}`.toLowerCase();
  if (raw === 'flame' && (haystack.includes('cozinha') || haystack.includes('despensa'))) {
    return 'utensils';
  }
  if (raw === 'compass' && (haystack.includes('oficina') || haystack.includes('estúdio') || haystack.includes('estudio'))) {
    return 'hammer';
  }
  return raw || 'castle';
}

/**
 * Projeção rígida anti-spoiler na camada de UI.
 * Mesmo se receber um `CastleNode` bruto/não-sanitizado em modo jogador,
 * NUNCA expõe título real, subtítulo, custo, descrição, benefício, vantagem,
 * morador ou notas secretas de nós `locked`/`unknown`, e sempre remove `secretNotes`.
 */
export function projectNodeForViewer(
  node: CastleNode,
  isDm: boolean,
  extras?: { isVirtualResident?: boolean; isResidentNode?: boolean }
): DisplayCastleNode {
  const isResidentNode =
    extras?.isResidentNode ??
    (node.icon === 'mask' ||
      node.icon === 'resident' ||
      node.id.startsWith('morador-') ||
      node.id.startsWith('contato-'));

  if (!isDm && isHiddenStatus(node.status)) {
    const isUnknown = node.status === 'unknown';
    return {
      id: node.id,
      title: isUnknown ? UNKNOWN_TOOLTIP_TEXT : LOCKED_TOOLTIP_TEXT,
      branch: node.branch,
      icon: isUnknown ? 'unknown' : 'lock',
      resolvedIcon: isUnknown ? 'unknown' : 'lock',
      status: node.status,
      level: node.level,
      parentIds: [...node.parentIds],
      position: { ...node.position },
      costText: '',
      description: '',
      benefit: '',
      prepAdvantage: '',
      isHiddenFromViewer: true,
      isVirtualResident: extras?.isVirtualResident,
      isResidentNode,
      canvasPos: toCanvasPosition(node.position),
    };
  }

  const resolvedIcon = resolveCastleIcon(node);

  if (!isDm) {
    const { secretNotes: _secretNotes, ...publicFields } = node;
    return {
      ...publicFields,
      resolvedIcon,
      parentIds: [...node.parentIds],
      position: { ...node.position },
      isHiddenFromViewer: false,
      isVirtualResident: extras?.isVirtualResident,
      isResidentNode,
      canvasPos: toCanvasPosition(node.position),
    };
  }

  return {
    ...node,
    resolvedIcon,
    parentIds: [...node.parentIds],
    position: { ...node.position },
    isHiddenFromViewer: false,
    isVirtualResident: extras?.isVirtualResident,
    isResidentNode,
    canvasPos: toCanvasPosition(node.position),
  };
}

function findNodeByKeywords(nodes: CastleNode[], keywords: string[]): CastleNode | undefined {
  return nodes.find((n) => {
    const haystack = `${n.id} ${n.title}`.toLowerCase();
    return keywords.some((kw) => haystack.includes(kw));
  });
}

function computeOuterTipPosition(
  parent: CastleNode | undefined,
  fallback: { x: number; y: number },
  existing: CastleNode[]
): { x: number; y: number } {
  if (!parent) return fallback;

  const px = parent.position.x;
  const py = parent.position.y;
  const len = Math.hypot(px, py) || 1;
  const dirX = Math.abs(px) < 40 ? (fallback.x >= 0 ? 0.92 : -0.92) : px / len;
  const dirY = (py / len) * 0.55;

  let candidate = {
    x: Math.round(px + dirX * 150),
    y: Math.round(py + dirY * 112),
  };

  candidate.x = clamp(candidate.x, -530, 530);
  candidate.y = clamp(candidate.y, -255, 255);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const tooClose = existing.some(
      (other) => Math.hypot(other.position.x - candidate.x, other.position.y - candidate.y) < 102
    );
    if (!tooClose) break;
    candidate = {
      x: clamp(candidate.x + (candidate.x >= 0 ? 34 : -34), -540, 540),
      y: clamp(candidate.y + (attempt % 2 === 0 ? 48 : -48), -265, 265),
    };
  }

  return candidate;
}

function residentNode(
  resident: CastleResident,
  nodeId: string,
  parent: CastleNode,
  branch: CastleNodeBranch,
  position: { x: number; y: number },
  isContact: boolean
): CastleNode {
  return {
    id: nodeId,
    title: resident.name,
    subtitle: resident.role,
    branch,
    icon: 'mask',
    status: 'active',
    parentIds: [parent.id],
    position,
    costText: isContact
      ? 'Contato conquistado nos vales (pode ser convidado a morar no Castelo)'
      : 'Morador residente do Castelo de Valgris',
    description: resident.notes,
    benefit: isContact
      ? 'Fornece 1 boato útil dos bosques ou escambo vantajoso antes de uma viagem.'
      : 'Mantém a instalação ativa enquanto o grupo viaja e reduz custos de obra do seu ofício.',
    prepAdvantage: isContact
      ? 'Escambo e boato: troca provisões ou entrega uma pista recente sobre o vale.'
      : resident.skillMastery
        ? `Mestre (${resident.skillMastery}): habilita Relógio de Treino permanente no Tempo no Castelo.`
        : 'Apoio local: auxilia nos preparativos da ala antes da partida.',
    resident: resident.name,
    element: 'mundano',
  };
}

function buildExtremityResidentNodes(
  castle: CastleState,
  dismissedIds?: ReadonlySet<string>
): CastleNode[] {
  const baseNodes = castle.nodes;
  if (baseNodes.length === 0) return [];

  const existingIds = new Set(baseNodes.map((n) => n.id));
  const existingTitles = new Set(baseNodes.map((n) => n.title.toLowerCase()));
  const extra: CastleNode[] = [];
  const occupied: CastleNode[] = [...baseNodes];

  const rootNode = baseNodes.find((n) => n.parentIds.length === 0) ?? baseNodes[0];
  const hortaNode =
    findNodeByKeywords(baseNodes, ['horta']) ?? findNodeByKeywords(baseNodes, ['cozinha']);
  const forjaNode = findNodeByKeywords(baseNodes, ['forja']);
  const enfermariaNode = findNodeByKeywords(baseNodes, ['enfermaria']);
  const boticarioNode = findNodeByKeywords(baseNodes, ['botic']);
  let contactIdx = 0;

  castle.residents.forEach((resident: CastleResident, idx: number) => {
    const nodeId = `morador-${resident.id}`;
    const lower = `${resident.name} ${resident.role}`.toLowerCase();
    // Odile é aliada externa em Wissembach — não entra como nó do Castelo
    if (lower.includes('odile') || resident.id.toLowerCase().includes('odile')) {
      return;
    }
    if (
      existingIds.has(nodeId) ||
      existingIds.has(resident.id) ||
      existingTitles.has(resident.name.toLowerCase()) ||
      dismissedIds?.has(nodeId)
    ) {
      return;
    }

    const isContact = resident.status === 'contato';
    // Contato não mora numa ala: fica no setor Contatos, ligado ao núcleo
    if (isContact && !resident.wingId) {
      const slot = CONTACT_SLOTS[contactIdx] ?? {
        x: clamp(300 + contactIdx * 110, -530, 530),
        y: 255,
      };
      contactIdx += 1;
      const node = residentNode(resident, nodeId, rootNode, 'contatos', slot, true);
      extra.push(node);
      occupied.push(node);
      return;
    }

    let parent =
      (resident.wingId ? baseNodes.find((n) => n.id === resident.wingId) : undefined) ??
      (lower.includes('gautier') || lower.includes('carvo')
        ? hortaNode
        : lower.includes('ferreir') || lower.includes('raoul')
          ? forjaNode
          : lower.includes('erveir')
            ? boticarioNode
            : /médic|medic|curandeir/.test(lower)
              ? enfermariaNode
              : rootNode);

    if (!parent) parent = rootNode;

    const fallback = idx % 2 === 0 ? { x: -515, y: -45 } : { x: 495, y: -155 };
    const position = computeOuterTipPosition(parent, fallback, occupied);
    const node = residentNode(
      resident,
      nodeId,
      parent,
      parent.branch === 'nucleo' ? 'abrigo' : parent.branch,
      position,
      isContact
    );
    extra.push(node);
    occupied.push(node);
  });

  const artisanSpecs: Array<{
    id: string;
    title: string;
    subtitle: string;
    parent: CastleNode | undefined;
    fallback: { x: number; y: number };
    branch: CastleNodeBranch;
    costText: string;
    description: string;
    benefit: string;
    prepAdvantage: string;
    resident: string;
    secretNotes?: string;
  }> = [
    {
      id: 'morador-ferreiro-artesao',
      title: 'Ferreiro / Artesão',
      subtitle: 'Morador · Ofício de Metalurgia',
      parent: forjaNode,
      fallback: { x: 520, y: 125 },
      branch: 'guerra',
      costText: 'Convidar um ferreiro dos vales (ex.: Raoul) oferecendo abrigo e fornalha ativa',
      description: 'Mestre da bigorna capaz de manter armaduras e forjar ferramentas sob medida.',
      benefit:
        'Mantém a Forja ativa durante viagens, reduz em 25%–50% obras de ferro e habilita Relógio de Treino em Ofício.',
      prepAdvantage:
        'Lâmina temperada: +1 de dano no 1º combate ou reparo completo de PA antes da partida.',
      resident: 'Ferreiro / Artesão (a recrutar)',
      secretNotes: 'Sugestão do mestre: Raoul, o ferreiro itinerante da Tabela de Encontros.',
    },
    {
      id: 'morador-erveiro',
      title: 'Erveiro',
      subtitle: 'Morador · Ervas e bálsamos',
      parent: boticarioNode,
      fallback: { x: -515, y: 155 },
      branch: 'sustento',
      costText: 'Oferecer proteção e um lugar para cultivar ervas.',
      description: 'Cultiva raízes e seca ervas para o Boticário.',
      benefit: 'Mantém o Boticário abastecido e reduz o custo de bálsamos.',
      prepAdvantage: 'Prepara uma dose extra de ervas para a viagem.',
      resident: 'Erveiro (a recrutar)',
    },
    {
      id: 'morador-medico',
      title: 'Médico',
      subtitle: 'Morador · Medicina',
      parent: enfermariaNode,
      fallback: { x: -290, y: 255 },
      branch: 'abrigo',
      costText: 'Oferecer alojamento e uma Enfermaria equipada.',
      description: 'Cuida dos feridos e acompanha a recuperação dos doentes.',
      benefit: 'Habilita o Relógio de Treino em Medicina na Enfermaria.',
      prepAdvantage: 'Orienta o grupo no preparo de curativos para a jornada.',
      resident: 'Médico (a recrutar)',
    },
  ];

  for (const spec of artisanSpecs) {
    if (
      !spec.parent ||
      existingIds.has(spec.id) ||
      existingTitles.has(spec.title.toLowerCase()) ||
      dismissedIds?.has(spec.id)
    ) {
      continue;
    }

    const position = computeOuterTipPosition(spec.parent, spec.fallback, occupied);
    const node: CastleNode = {
      id: spec.id,
      title: spec.title,
      subtitle: spec.subtitle,
      branch: spec.branch,
      icon: 'mask',
      status: 'locked',
      parentIds: [spec.parent.id],
      position,
      costText: spec.costText,
      description: spec.description,
      benefit: spec.benefit,
      prepAdvantage: spec.prepAdvantage,
      resident: spec.resident,
      element: 'mundano',
      secretNotes: spec.secretNotes,
    };

    extra.push(node);
    occupied.push(node);
  }

  return extra;
}

/**
 * Monta todos os nós exibidos na Árvore Radial (nós persistidos + nós de ponta de moradores/contatos),
 * sempre passando por `projectNodeForViewer` para garantir a regra anti-spoiler.
 */
export function buildTreeDisplayNodes(
  castle: CastleState,
  isDm: boolean,
  dismissedVirtualIds?: ReadonlySet<string>
): DisplayCastleNode[] {
  const persisted = castle.nodes.map((node) => {
    const shown = projectNodeForViewer(node, isDm);
    if (shown.isHiddenFromViewer) return shown;
    const requirementView = buildRequirementView(node, castle.nodes);
    return requirementView ? { ...shown, requirementView } : shown;
  });
  const virtualResidents = buildExtremityResidentNodes(castle, dismissedVirtualIds).map((node) =>
    projectNodeForViewer(node, isDm, { isVirtualResident: true, isResidentNode: true })
  );
  return [...persisted, ...virtualResidents];
}

/**
 * Gera caminhos SVG orgânicos em dupla camada barroca/gótica entre cada nó pai e filho:
 * - Camada 1 (`underWebPath`): nervura larga de profundidade em azul-noite
 * - Camada 2 (`mainPath` + `secondaryPath` + `scrollPaths`): ramos fluidos com volutas enroladas
 *   inspirados diretamente na imagem de referência.
 */
export function computeFiligreePaths(nodes: DisplayCastleNode[]): FiligreeEdge[] {
  const byId = new Map<string, DisplayCastleNode>();
  for (const node of nodes) {
    byId.set(node.id, node);
  }

  const edges: FiligreeEdge[] = [];

  for (const child of nodes) {
    for (const parentId of child.parentIds) {
      const parent = byId.get(parentId);
      if (!parent) continue;

      const x1 = parent.canvasPos.x;
      const y1 = parent.canvasPos.y;
      const x2 = child.canvasPos.x;
      const y2 = child.canvasPos.y;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy) || 1;

      const tx = dx / dist;
      const ty = dy / dist;
      const nx = -ty;
      const ny = tx;

      // Espelhamento orgânico esquerda vs direita
      const sideSign = x2 < -15 ? -1 : x2 > 15 ? 1 : y2 < 0 ? 1 : -1;
      const bend = Math.min(54, dist * 0.2) * sideSign;

      const c1x = x1 + dx * 0.28 + nx * bend;
      const c1y = y1 + dy * 0.28 + ny * bend;
      const c2x = x1 + dx * 0.72 - nx * (bend * 0.62);
      const c2y = y1 + dy * 0.72 - ny * (bend * 0.62);

      const mainPath = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

      // Sub-teia barroca mais aberta por trás do tronco
      const u1x = x1 + dx * 0.34 + nx * (bend * 1.45);
      const u1y = y1 + dy * 0.34 + ny * (bend * 1.45);
      const u2x = x1 + dx * 0.66 - nx * (bend * 1.1);
      const u2y = y1 + dy * 0.66 - ny * (bend * 1.1);
      const underWebPath = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${u1x.toFixed(1)} ${u1y.toFixed(1)}, ${u2x.toFixed(1)} ${u2y.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

      // Filamento secundário trançado em contra-curva orgânica
      const s1x = x1 + dx * 0.3 - nx * (bend * 0.55);
      const s1y = y1 + dy * 0.3 - ny * (bend * 0.55);
      const s2x = x1 + dx * 0.74 + nx * (bend * 0.75);
      const s2y = y1 + dy * 0.74 + ny * (bend * 0.75);
      const secondaryPath = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${s1x.toFixed(1)} ${s1y.toFixed(1)}, ${s2x.toFixed(1)} ${s2y.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

      // Pontos ao longo da curva principal (t = 0.34, t = 0.52, t = 0.68) para volutas barrocas
      const pA = evalCubic(x1, y1, c1x, c1y, c2x, c2y, x2, y2, 0.34);
      const pM = evalCubic(x1, y1, c1x, c1y, c2x, c2y, x2, y2, 0.52);
      const pB = evalCubic(x1, y1, c1x, c1y, c2x, c2y, x2, y2, 0.68);

      const curlLen = Math.min(34, dist * 0.16);
      const curl1 = buildBaroqueVolute(pM.x, pM.y, tx, ty, nx, ny, curlLen, 1);
      const curl2 = buildBaroqueVolute(pA.x, pA.y, tx, ty, nx, ny, curlLen * 0.84, -1);
      const curl3 = buildBaroqueVolute(pB.x, pB.y, -tx, -ty, nx, ny, curlLen * 0.72, -1);

      const edgeStatus: CastleNodeStatus =
        child.status === 'active' && parent.status === 'active'
          ? 'active'
          : isHiddenStatus(child.status)
            ? 'locked'
            : 'available';

      edges.push({
        id: `${parent.id}__${child.id}`,
        fromId: parent.id,
        toId: child.id,
        status: edgeStatus,
        underWebPath,
        mainPath,
        secondaryPath,
        scrollPaths: [curl1, curl2, curl3],
        budPoints: [
          {
            x: Number((pM.x + nx * (curlLen * 0.68)).toFixed(1)),
            y: Number((pM.y + ny * (curlLen * 0.68)).toFixed(1)),
            r: 2.0,
          },
          {
            x: Number((pA.x - nx * (curlLen * 0.54)).toFixed(1)),
            y: Number((pA.y - ny * (curlLen * 0.54)).toFixed(1)),
            r: 1.6,
          },
        ],
      });
    }
  }

  return edges;
}

function evalCubic(
  x1: number,
  y1: number,
  c1x: number,
  c1y: number,
  c2x: number,
  c2y: number,
  x2: number,
  y2: number,
  t: number
): { x: number; y: number } {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * x1 + 3 * mt2 * t * c1x + 3 * mt * t2 * c2x + t2 * t * x2,
    y: mt2 * mt * y1 + 3 * mt2 * t * c1y + 3 * mt * t2 * c2y + t2 * t * y2,
  };
}

function buildBaroqueVolute(
  ox: number,
  oy: number,
  tx: number,
  ty: number,
  nx: number,
  ny: number,
  size: number,
  side: 1 | -1
): string {
  const sx = nx * side;
  const sy = ny * side;
  // Espiral barroca em 2 segmentos cúbicos (sai em arco amplo e enrola na ponta)
  const p1x = ox + tx * (size * 0.55) + sx * (size * 0.92);
  const p1y = oy + ty * (size * 0.55) + sy * (size * 0.92);
  const p2x = ox - tx * (size * 0.15) + sx * (size * 1.25);
  const p2y = oy - ty * (size * 0.15) + sy * (size * 1.25);
  const midX = ox - tx * (size * 0.28) + sx * (size * 0.72);
  const midY = oy - ty * (size * 0.28) + sy * (size * 0.72);
  const q1x = ox - tx * (size * 0.34) + sx * (size * 0.42);
  const q1y = oy - ty * (size * 0.34) + sy * (size * 0.42);
  const endX = ox - tx * (size * 0.05) + sx * (size * 0.54);
  const endY = oy - ty * (size * 0.05) + sy * (size * 0.54);

  return `M ${ox.toFixed(1)} ${oy.toFixed(1)} C ${p1x.toFixed(1)} ${p1y.toFixed(1)}, ${p2x.toFixed(1)} ${p2y.toFixed(1)}, ${midX.toFixed(1)} ${midY.toFixed(1)} Q ${q1x.toFixed(1)} ${q1y.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`;
}

/**
 * Calcula um viewBox 16:9 responsivo que garante margem para todos os nós e rótulos.
 */
export function computeDynamicViewBox(nodes: DisplayCastleNode[]): TreeViewBox {
  const minW = 1520;
  const minH = 850;

  if (nodes.length === 0) {
    return { x: -minW / 2, y: -minH / 2, width: minW, height: minH };
  }

  let minX = -580;
  let maxX = 580;
  let minY = -310;
  let maxY = 310;

  for (const n of nodes) {
    minX = Math.min(minX, n.canvasPos.x - 155);
    maxX = Math.max(maxX, n.canvasPos.x + 155);
    minY = Math.min(minY, n.canvasPos.y - 105);
    maxY = Math.max(maxY, n.canvasPos.y + 135);
  }

  let width = Math.max(minW, maxX - minX);
  let height = Math.max(minH, maxY - minY);

  const targetAspect = 16 / 9;
  if (width / height > targetAspect) {
    height = width / targetAspect;
  } else {
    width = height * targetAspect;
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  return {
    x: Math.round(cx - width / 2),
    y: Math.round(cy - height / 2),
    width: Math.round(width),
    height: Math.round(height),
  };
}

export function clampSilver(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

export function stepSupplyDie(current: DieStep, delta: -1 | 1): DieStep {
  const idx = DIE_STEPS.indexOf(current);
  const safeIdx = idx === -1 ? 1 : idx;
  const nextIdx = clamp(safeIdx + delta, 0, DIE_STEPS.length - 1);
  return DIE_STEPS[nextIdx];
}

export function createNewCastleNode(existingNodes: CastleNode[], parentId?: string): CastleNode {
  const root = existingNodes.find((n) => n.parentIds.length === 0) ?? existingNodes[0];
  const parent = (parentId ? existingNodes.find((n) => n.id === parentId) : undefined) ?? root;
  const pos = computeOuterTipPosition(parent, { x: 240, y: 180 }, existingNodes);

  return {
    id: newId('ala-nova'),
    title: 'Nova Instalação',
    subtitle: 'Projeto em Valgris',
    branch: parent && parent.branch !== 'nucleo' ? parent.branch : 'abrigo',
    icon: 'castle',
    status: 'locked',
    level: 1,
    parentIds: parent ? [parent.id] : [],
    position: pos,
    costSilver: 10,
    costText: '10 pratas ou favor equivalente nos vales',
    description: 'Nova ala ou melhoria planejada para o Castelo de Valgris.',
    benefit: 'Benefício permanente no Castelo a definir.',
    prepAdvantage: 'Vantagem de Preparação (1x/jornada) a definir.',
    element: 'mundano',
  };
}
