import { describe, expect, it } from 'vitest';
import {
  parseRequirementLine,
  pendingSilver,
  toggleCastleRequirement,
  withRequirementCost,
} from '../lib/castle-requirements';
import { restoreCastleNode, sanitizeCastleNodeForPlayer } from '../lib/sanitize';
import { createInitialCampaignState } from '../lib/seed-campaign';
import { mergeCastleNodes } from '../lib/vault-merge';
import { buildRequirementView, buildTreeDisplayNodes } from '../features/castle/castleUtils';
import type { CampaignState, CastleNode } from '../types';

const toId = (title: string) =>
  `ala-${title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()}`;

function ala(over: Partial<CastleNode> & { id: string }): CastleNode {
  return {
    title: over.id,
    branch: 'sustento',
    icon: 'wheat',
    status: 'available',
    parentIds: [],
    position: { x: 0, y: 0 },
    costText: '',
    description: '',
    benefit: '',
    prepAdvantage: '',
    ...over,
  };
}

const poco = ala({ id: 'ala-poco', title: 'Poço' });
const horta = withRequirementCost(
  ala({
    id: 'ala-horta',
    title: 'Horta',
    requirements: [
      parseRequirementLine('ala', 'Poço', 0, toId),
      parseRequirementLine('ferramenta', 'Ferramentas de lavoura — 2 pratas · escambo', 1, toId),
      parseRequirementLine('material', 'Sementes — 1 prata · abadia', 2, toId),
    ],
  })
);

function stateWith(nodes: CastleNode[], silver = 10): CampaignState {
  const base = createInitialCampaignState();
  return { ...base, castle: { ...base.castle, silver, nodes } };
}

describe('requisitos de obra do Castelo', () => {
  it('lê tipo, preço e ala ligada da linha do vault', () => {
    expect(parseRequirementLine('mão de obra', 'Bênção formal — não se compra', 0, toId)).toEqual({
      id: 'req-1',
      kind: 'mao-de-obra',
      label: 'Bênção formal',
      ways: 'não se compra',
    });
    expect(parseRequirementLine('material', 'Tábuas — de graça, é só juntar', 0, toId).silver).toBe(0);
    expect(parseRequirementLine('ala', 'Poço', 0, toId).nodeId).toBe('ala-poco');
  });

  it('o preço é o que falta comprar; requisito sem preço tira o preço', () => {
    expect(horta.costSilver).toBe(3);
    const bencao = ala({
      id: 'ala-capela-abencoada',
      requirements: [parseRequirementLine('mão de obra', 'Bênção — não se compra', 0, toId)],
    });
    expect(pendingSilver(bencao)).toBeUndefined();
  });

  it('marcar leva a Em obra, tudo pronto leva a Ativa, desmarcar tudo volta', () => {
    let s = stateWith([poco, horta]);
    s = toggleCastleRequirement(s, 'ala-horta', 'req-2');
    let h = s.castle.nodes.find((n) => n.id === 'ala-horta')!;
    expect(h.status).toBe('building');
    expect(h.costSilver).toBe(1);

    s = toggleCastleRequirement(s, 'ala-horta', 'req-3');
    h = s.castle.nodes.find((n) => n.id === 'ala-horta')!;
    expect(h.status).toBe('building'); // o Poço ainda não está ativo

    s = toggleCastleRequirement(s, 'ala-horta', 'req-3');
    s = toggleCastleRequirement(s, 'ala-horta', 'req-2');
    expect(s.castle.nodes.find((n) => n.id === 'ala-horta')!.status).toBe('available');

    s = stateWith([{ ...poco, status: 'active' }, horta]);
    s = toggleCastleRequirement(s, 'ala-horta', 'req-2');
    s = toggleCastleRequirement(s, 'ala-horta', 'req-3');
    expect(s.castle.nodes.find((n) => n.id === 'ala-horta')!.status).toBe('active');
  });

  it('a ala pedida aparece como pendente na visão', () => {
    const view = buildRequirementView(horta, [poco, horta])!;
    expect(view.pendingAla).toEqual(['Poço']);
    expect(view.met).toBe(0);
    expect(buildRequirementView(horta, [{ ...poco, status: 'active' }, horta])!.met).toBe(1);
  });

  it('restaurar pela prata marca os requisitos e o Mestre fecha uma obra em andamento', () => {
    let s = stateWith([{ ...poco, status: 'active' }, horta], 10);
    s = toggleCastleRequirement(s, 'ala-horta', 'req-2');
    expect(restoreCastleNode(s, 'ala-horta')).toBe(s); // jogador: só em Disponível
    const done = restoreCastleNode(s, 'ala-horta', { allowBuilding: true });
    const h = done.castle.nodes.find((n) => n.id === 'ala-horta')!;
    expect(h.status).toBe('active');
    expect(h.requirements!.filter((r) => r.kind !== 'ala').every((r) => r.done)).toBe(true);
    expect(done.castle.silver).toBe(9);
  });

  it('ala trancada ou desconhecida não mostra requisitos nem reposição ao jogador', () => {
    for (const status of ['locked', 'unknown'] as const) {
      const hidden = sanitizeCastleNodeForPlayer({ ...horta, status, upkeep: 'sementes' });
      expect(hidden.requirements).toBeUndefined();
      expect(hidden.upkeep).toBeUndefined();
    }
    expect(sanitizeCastleNodeForPlayer(horta).requirements).toHaveLength(3);
  });

  it('a fusão do vault mantém estado e marcas da mesa e tira a ala antiga do vault', () => {
    const marked = { ...horta, status: 'building' as const, requirements: horta.requirements!.map((r) => (r.id === 'req-2' ? { ...r, done: true } : r)) };
    const antiga = ala({ id: 'ala-horta-e-galinheiro' });
    const doApp = ala({ id: 'ala-nova-123' });
    const fresh = { ...horta, description: 'Texto novo' };
    const merged = mergeCastleNodes([poco, marked, antiga, doApp], [poco, fresh]);
    expect(merged.map((n) => n.id)).toEqual(['ala-poco', 'ala-horta', 'ala-nova-123']);
    const h = merged.find((n) => n.id === 'ala-horta')!;
    expect(h.status).toBe('building');
    expect(h.description).toBe('Texto novo');
    expect(h.requirements!.find((r) => r.id === 'req-2')!.done).toBe(true);
    expect(h.costSilver).toBe(1);
  });

  it('contato fica no setor Contatos, ligado ao núcleo', () => {
    const castle = createInitialCampaignState().castle;
    const nodes = buildTreeDisplayNodes(
      {
        ...castle,
        residents: [{ id: 'c-gautier', name: 'Gautier', role: 'Contato local', status: 'contato', notes: '' }],
      },
      true
    );
    const gautier = nodes.find((n) => n.title === 'Gautier')!;
    expect(gautier.branch).toBe('contatos');
    expect(gautier.parentIds).toEqual(['castelo-coracao']);
  });
});
