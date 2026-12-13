import type { CardData, CastleNode, CastleState } from '../types';
import { withRequirementCost } from './castle-requirements';

export const workshop = {
  title: 'Oficina',
  subtitle: 'Carpintaria',
  icon: 'hammer',
  element: 'mundano' as const,
  costText: '5 pratas ou ferramentas de carpintaria e uma bancada',
  description: 'Uma bancada para serrar troncos, aparelhar tábuas e reaproveitar vigas das ruínas.',
  benefit:
    'No Tempo no Castelo, recolha e prepare madeira para adiantar outra obra. A madeira sai de graça. Marque o requisito quando reunir também os outros materiais.',
  prepAdvantage: 'Ferramentas revisadas dão +d4 em um teste de Ofício (Carpintaria).',
};

// Só reposiciona alas que ainda estão nas coordenadas da árvore antiga.
const moves: Record<string, [number, number, number, number]> = {
  'ala-biblioteca-infinita': [-160, -130, -85, -162],
  'ala-capela': [160, -130, 70, -162],
  'ala-capela-abencoada': [40, -245, 70, -252],
  'ala-muralha-e-portao': [320, -195, 300, -116],
  'ala-cozinha-e-despensa': [-200, 20, -210, -75],
  'ala-galinheiro': [-290, -50, -375, -150],
  'ala-poco': [-335, 65, -215, 45],
  'ala-horta': [-380, -105, -375, -35],
  'ala-boticario': [-295, 200, -365, 85],
  'ala-enfermaria': [-450, 150, -142, 155],
  'ala-oficina-estudio': [-340, -185, 138, 165],
};

function upgradeNode(node: CastleNode): CastleNode {
  const move = moves[node.id];
  if (move && node.position.x === move[0] && node.position.y === move[1]) {
    node = { ...node, position: { x: move[2], y: move[3] } };
  }
  if (node.id === 'ala-poco' && node.parentIds.includes('ala-cozinha-e-despensa')) {
    return { ...node, parentIds: ['castelo-coracao'] };
  }
  if (node.id === 'ala-enfermaria' && node.branch === 'sustento') {
    return {
      ...node,
      branch: 'abrigo',
      requirements: node.requirements?.map((r) =>
        r.ways?.includes('erveira')
          ? { ...r, ways: '3 pratas por um médico · PJ com Medicina d8+ · médico morador' }
          : r
      ),
    };
  }
  if (node.id === 'ala-oficina-estudio' && node.parentIds.includes('ala-biblioteca-infinita')) {
    const linked = { ...node, branch: 'abrigo' as const, parentIds: ['castelo-coracao'] };
    if (node.title !== 'Oficina / Estúdio') return linked;
    return withRequirementCost({
      ...linked,
      ...workshop,
      costSilver: 5,
      requirements: node.requirements?.filter((r) => !/alquimia|pergaminho|tinta/i.test(r.label)),
    });
  }
  return node;
}

export function upgradeCastle<T extends { castle: CastleState; cards: CardData[] }>(data: T): T {
  const nodes = data.castle.nodes.filter((n) => n.id !== 'morador-erveira-sabio').map(upgradeNode);
  const cards = data.cards.map((card) =>
    card.id === 'ala-oficina-estudio' && card.titulo === 'Oficina / Estúdio'
      ? {
          ...card,
          titulo: workshop.title,
          subtitulo: workshop.subtitle,
          icone: workshop.icon,
          elemento: workshop.element,
          custo: workshop.costText,
          beneficio: workshop.benefit,
          efeito: workshop.benefit,
          preparo: workshop.prepAdvantage,
        }
      : card
  );
  if (
    nodes.length === data.castle.nodes.length &&
    nodes.every((n, i) => n === data.castle.nodes[i]) &&
    cards.every((c, i) => c === data.cards[i])
  )
    return data;
  return { ...data, castle: { ...data.castle, nodes }, cards };
}
