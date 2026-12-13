import { upgradeCastle } from '../lib/castle-layout';
import { buildRequirementView } from '../features/castle/castleUtils';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  CastleNodeTooltip,
  CastleWorkspaceView,
  LOCKED_TOOLTIP_TEXT,
  UNKNOWN_TOOLTIP_TEXT,
  buildTreeDisplayNodes,
  clampSilver,
  computeDynamicViewBox,
  computeFiligreePaths,
  createNewCastleNode,
  projectNodeForViewer,
  resolveCastleIcon,
  stepSupplyDie,
} from '../features/castle';
import { computeBranchWatermarks } from '../features/castle/CastleRadialTree';
import { sanitizeCastleForPlayer } from '../lib/sanitize';
import { createDefaultCastleState } from '../lib/seed-campaign';
import type { CastleNode, CastleState } from '../types';

function makeRichLockedNode(): CastleNode {
  return {
    id: 'ala-cripta-oculta',
    title: 'Cripta da Serpente Dourada',
    subtitle: 'Passagem Sob o Altar',
    branch: 'arcano',
    icon: 'flame',
    status: 'locked',
    level: 2,
    parentIds: ['nucleo-valgris'],
    position: { x: 260, y: -220 },
    costSilver: 27,
    costText: '27 pratas e a chave de bronze da abadia de Haguenau',
    description: 'Câmara selada há dois séculos contendo sarcófagos intactos.',
    benefit: 'Concede +2 em testes de Ocultismo contra rituais de Sangue.',
    prepAdvantage: 'Relíquia selada: absorve 1d6 de dano paranormal na jornada.',
    resident: 'Irmão Bastien, o Arquivista',
    element: 'conhecimento',
    secretNotes: 'SEGREDO_DM_CRIPTA: o fundador de Valgris ainda respira lá embaixo.',
  };
}

function makeCastleWithSecretLockedNode(): CastleState {
  const base = createDefaultCastleState();
  return {
    ...base,
    nodes: [...base.nodes, makeRichLockedNode()],
  };
}

describe('Castelo de Valgris — Regra Anti-Spoiler Rígida', () => {
  it('projeta nós locked para jogadores ocultando 100% de título, custo, benefício, morador e segredos', () => {
    const rawLocked = makeRichLockedNode();
    const projected = projectNodeForViewer(rawLocked, false);

    expect(projected.isHiddenFromViewer).toBe(true);
    expect(projected.title).toBe(LOCKED_TOOLTIP_TEXT);
    expect(projected.icon).toBe('lock');
    expect(projected.subtitle).toBeUndefined();
    expect(projected.costSilver).toBeUndefined();
    expect(projected.costText).toBe('');
    expect(projected.description).toBe('');
    expect(projected.benefit).toBe('');
    expect(projected.prepAdvantage).toBe('');
    expect(projected.resident).toBeUndefined();
    expect(projected.secretNotes).toBeUndefined();
  });

  it('NÃO renderiza título real, custo, benefício, vantagem, morador ou notas secretas de nós locked na visão de jogador (mesmo sem sanitização prévia)', () => {
    const rawCastle = makeCastleWithSecretLockedNode();
    const lockedNode = makeRichLockedNode();

    const html = renderToStaticMarkup(
      React.createElement(CastleWorkspaceView, {
        castle: rawCastle,
        isDm: false,
        initialSelectedNodeId: lockedNode.id,
      })
    );

    // Exibe apenas "Necessário desbloquear"
    expect(html).toContain(LOCKED_TOOLTIP_TEXT);
    expect(html).toContain('data-testid="castle-node-tooltip-locked"');

    // Nunca vaza nenhum campo do nó bloqueado
    expect(html).not.toContain(lockedNode.title);
    expect(html).not.toContain(lockedNode.subtitle!);
    expect(html).not.toContain(lockedNode.costText);
    expect(html).not.toContain('27 pratas');
    expect(html).not.toContain(lockedNode.description);
    expect(html).not.toContain(lockedNode.benefit);
    expect(html).not.toContain(lockedNode.prepAdvantage);
    expect(html).not.toContain(lockedNode.resident!);
    expect(html).not.toContain('SEGREDO_DM_CRIPTA');

    // Também não vaza nós bloqueados pré-populados (Estábulo Nv. 2, Muralha e Portão, artesãos bloqueados)
    expect(html).not.toContain('Estábulo (Nv. 2)');
    expect(html).not.toContain('Muralha e Portão');
    expect(html).not.toContain('Ferreiro / Artesão');
    expect(html).not.toContain('Erveiro');
    expect(html).not.toContain('Médico');
  });

  it('mantém o tooltip minimalista para nó locked também quando o estado já foi sanitizado pelo store', () => {
    const sanitizedCastle = sanitizeCastleForPlayer(makeCastleWithSecretLockedNode());
    const locked = sanitizedCastle.nodes.find((n) => n.id === 'ala-cripta-oculta')!;
    const projected = projectNodeForViewer(locked, false);

    const tooltipHtml = renderToStaticMarkup(
      React.createElement(CastleNodeTooltip, {
        node: projected,
        isDm: false,
        pinned: true,
      })
    );

    expect(tooltipHtml).toContain(LOCKED_TOOLTIP_TEXT);
    expect(tooltipHtml).not.toContain('Custo de Restauração');
    expect(tooltipHtml).not.toContain('Benefício Permanente');
    expect(tooltipHtml).not.toContain('Vantagem de Preparação');
    expect(tooltipHtml).not.toContain('Bloqueada para jogadores');
  });

  it('oculta secretNotes de nós ativos e disponíveis na visão de jogador', () => {
    const rawCastle = makeCastleWithSecretLockedNode();
    const html = renderToStaticMarkup(
      React.createElement(CastleWorkspaceView, {
        castle: rawCastle,
        isDm: false,
        initialSelectedNodeId: 'biblioteca-infinita',
      })
    );

    expect(html).toContain('Biblioteca Infinita');
    expect(html).toContain('Benefício Permanente no Castelo');
    expect(html).toContain('Vantagem de Preparação (1x/jornada)');
    expect(html).not.toContain('maldição de Espectro');
    expect(html).not.toContain('Notas Secretas do Mestre');
  });

  it('exibe custo e prévia em nós available na visão de jogador', () => {
    const rawCastle = createDefaultCastleState();
    const html = renderToStaticMarkup(
      React.createElement(CastleWorkspaceView, {
        castle: rawCastle,
        isDm: false,
        initialSelectedNodeId: 'estabulo-1',
      })
    );

    expect(html).toContain('Estábulo (Nv. 1)');
    expect(html).toContain('>Disponível<');
    expect(html).toContain('Custo de Restauração');
    expect(html).toContain('12 pratas');
    expect(html).toContain('consertar o telhado');
  });

  it('exibe tudo no modo DM para nó locked com selo "Bloqueada para jogadores" e controles de edição', () => {
    const rawCastle = makeCastleWithSecretLockedNode();
    const lockedNode = makeRichLockedNode();

    const html = renderToStaticMarkup(
      React.createElement(CastleWorkspaceView, {
        castle: rawCastle,
        isDm: true,
        initialSelectedNodeId: lockedNode.id,
        onAdjustSilver: () => undefined,
        onStepSupplyDie: () => undefined,
        onSaveNode: () => undefined,
        onAddNode: () => undefined,
        onDeleteNode: () => undefined,
      })
    );

    expect(html).toContain(lockedNode.title);
    expect(html).toContain('Bloqueada para jogadores');
    expect(html).toContain(lockedNode.costText);
    expect(html).toContain(lockedNode.benefit);
    expect(html).toContain(lockedNode.prepAdvantage);
    expect(html).toContain(lockedNode.resident!);
    expect(html).toContain('SEGREDO_DM_CRIPTA');
    expect(html).toContain('data-testid="castle-dm-drawer"');
    expect(html).toContain('data-testid="dm-status-btn-locked"');
    expect(html).toContain('data-testid="dm-status-btn-available"');
    expect(html).toContain('data-testid="dm-status-btn-active"');
    expect(html).toContain('data-testid="dm-add-castle-node"');
    expect(html).toContain('data-testid="dm-status-btn-unknown"');
    expect(html).toContain('data-testid="dm-status-btn-building"');
    expect(html).toContain('Diminuir prata no cofre do castelo');
    expect(html).toContain('Aumentar passo do dado de suprimento');
    // A Atenção saiu da tela do Castelo (fica no planejamento da sessão do Mestre)
    expect(html).not.toContain('data-testid="base-attention"');
  });

  it('oculta todos os controles exclusivos do DM na visão de jogador (mesmo se callbacks forem passados)', () => {
    const rawCastle = createDefaultCastleState();
    const html = renderToStaticMarkup(
      React.createElement(CastleWorkspaceView, {
        castle: rawCastle,
        isDm: false,
        initialSelectedNodeId: 'cozinha-despensa',
        onAdjustSilver: () => undefined,
        onStepSupplyDie: () => undefined,
        onSaveNode: () => undefined,
        onAddNode: () => undefined,
        onDeleteNode: () => undefined,
      })
    );

    expect(html).toContain('data-testid="base-silver"');
    expect(html).toContain('prata no cofre do castelo');
    expect(html).not.toContain('data-testid="base-attention"');
    expect(html).toContain('data-testid="base-supply-die"');
    expect(html).toContain('d6');

    expect(html).not.toContain('data-testid="castle-dm-drawer"');
    expect(html).not.toContain('data-testid="dm-add-castle-node"');
    // A prata do castelo é o cofre do grupo: o jogador também ajusta (as outras métricas seguem só do DM)
    expect(html).toContain('Diminuir prata no cofre do castelo');
    expect(html).not.toContain('Aumentar passo do dado de suprimento');
  });
});

describe('Castelo de Valgris — Em obra e Desconhecida', () => {
  function makeUnknownNode(): CastleNode {
    return {
      ...makeRichLockedNode(),
      id: 'ala-adega-secreta',
      title: 'Adega do Velho Pierre',
      status: 'unknown',
      secretNotes: 'SEGREDO_DM_ADEGA: Pierre conta da adega se ganhar a confiança dele.',
    };
  }

  it('esconde nós desconhecidos do jogador (projeção, sanitização e tela), com "?" em vez do cadeado', () => {
    const raw = makeUnknownNode();
    const projected = projectNodeForViewer(raw, false);
    expect(projected.isHiddenFromViewer).toBe(true);
    expect(projected.status).toBe('unknown');
    expect(projected.title).toBe(UNKNOWN_TOOLTIP_TEXT);
    expect(projected.benefit).toBe('');
    expect(projected.secretNotes).toBeUndefined();

    const sanitized = sanitizeCastleForPlayer({ ...createDefaultCastleState(), nodes: [raw] });
    expect(sanitized.nodes[0].status).toBe('unknown');
    expect(sanitized.nodes[0].title).toBe(UNKNOWN_TOOLTIP_TEXT);
    expect(JSON.stringify(sanitized)).not.toContain('Adega');
    expect(JSON.stringify(sanitized)).not.toContain('SEGREDO_DM_ADEGA');

    const base = createDefaultCastleState();
    const html = renderToStaticMarkup(
      React.createElement(CastleWorkspaceView, {
        castle: { ...base, nodes: [...base.nodes, raw] },
        isDm: false,
        initialSelectedNodeId: raw.id,
      })
    );
    expect(html).toContain('data-testid="castle-node-tooltip-unknown"');
    expect(html).toContain(UNKNOWN_TOOLTIP_TEXT);
    expect(html).not.toContain('Adega');
    expect(html).not.toContain(raw.benefit);
    expect(html).not.toContain('SEGREDO_DM_ADEGA');
  });

  it('mostra nós em obra ao jogador como estado próprio, sem botão de restaurar', () => {
    const base = createDefaultCastleState();
    const building: CastleNode = {
      ...base.nodes.find((n) => n.status === 'available')!,
      status: 'building',
    };
    const castle = {
      ...base,
      nodes: base.nodes.map((n) => (n.id === building.id ? building : n)),
    };
    const html = renderToStaticMarkup(
      React.createElement(CastleWorkspaceView, {
        castle,
        isDm: false,
        initialSelectedNodeId: building.id,
        onRestoreNode: () => undefined,
      })
    );
    expect(html).toContain('data-node-status="building"');
    expect(html).toContain('data-testid="castle-building-hint"');
    expect(html).toContain('1 em obra');
    expect(html).not.toContain('data-testid="castle-restore-button"');
    expect(html).not.toContain('Disponível / Em Obra');
  });

  it('põe o nome de cada setor fora dos blocos do setor', () => {
    const nodes = buildTreeDisplayNodes(createDefaultCastleState(), true);
    const marks = computeBranchWatermarks(nodes);
    expect(marks.map((m) => m.branch).sort()).toEqual(
      [...new Set(nodes.filter((n) => n.branch !== 'nucleo' && n.parentIds.length > 0).map((n) => n.branch))].sort()
    );
    for (const mark of marks) {
      // Nenhum bloco (164 x 62) fica sob a linha de base do nome
      const overlaps = nodes.some(
        (n) => Math.abs(n.canvasPos.x - mark.x) < 82 && Math.abs(n.canvasPos.y - mark.y) < 31
      );
      expect(overlaps).toBe(false);
    }
  });
});

describe('Castelo de Valgris — Estrutura da Árvore, Filigrana e Utilitários', () => {
  it('monta a árvore completa pré-populada com alas do Homebrew e moradores/contatos nas extremidades', () => {
    const castle = createDefaultCastleState();
    const dmNodes = buildTreeDisplayNodes(castle, true);
    const titles = dmNodes.map((n) => n.title);

    expect(titles).toContain('Castelo de Valgris');
    expect(titles).toContain('Cozinha e Despensa');
    expect(titles).toContain('Biblioteca Infinita');
    expect(titles).toContain('Horta e Galinheiro');
    expect(titles).toContain('Estábulo (Nv. 1)');
    expect(titles).toContain('Estábulo (Nv. 2)');
    expect(titles).toContain('Forja de Valgris');
    expect(titles).toContain('Enfermaria');
    expect(titles).toContain('Boticário');
    expect(titles).toContain('Capela de Valgris');
    expect(titles).toContain('Salão Comunal e Alojamentos');
    expect(titles).toContain('Oficina');
    expect(titles).toContain('Muralha e Portão');

    // Extremidades de moradores / contatos
    expect(titles).toContain('Gautier, o Carvoeiro');
    expect(titles).toContain('Ferreiro / Artesão');
    expect(dmNodes.find(n => n.title === 'Erveiro')?.parentIds).toEqual(['boticario']);
    expect(dmNodes.find(n => n.title === 'Médico')?.parentIds).toEqual(['enfermaria']);

    // Estado canônico pós-Sessão 2
    const cozinha = dmNodes.find((n) => n.id === 'cozinha-despensa');
    const biblioteca = dmNodes.find((n) => n.id === 'biblioteca-infinita');
    expect(cozinha?.status).toBe('active');
    expect(biblioteca?.status).toBe('active');
  });

  it('gera ramos SVG curvos em filigrana diferenciando estados active, available e locked', () => {
    const castle = createDefaultCastleState();
    const nodes = buildTreeDisplayNodes(castle, true);
    const edges = computeFiligreePaths(nodes);

    expect(edges.length).toBeGreaterThanOrEqual(12);

    const activeEdge = edges.find((e) => e.toId === 'cozinha-despensa');
    const availableEdge = edges.find((e) => e.toId === 'estabulo-1');
    const lockedEdge = edges.find((e) => e.toId === 'estabulo-2');

    expect(activeEdge?.status).toBe('active');
    expect(activeEdge?.mainPath).toMatch(/^M .+ C .+/);
    expect(activeEdge?.scrollPaths.length).toBeGreaterThanOrEqual(2);

    expect(availableEdge?.status).toBe('available');
    expect(lockedEdge?.status).toBe('locked');
  });

  it('calcula viewBox proporcional ~16:9 abrangendo todos os nós', () => {
    const castle = createDefaultCastleState();
    const nodes = buildTreeDisplayNodes(castle, true);
    const vb = computeDynamicViewBox(nodes);

    expect(vb.width).toBeGreaterThanOrEqual(1480);
    expect(vb.height).toBeGreaterThanOrEqual(820);
    const ratio = vb.width / vb.height;
    expect(ratio).toBeGreaterThan(1.7);
    expect(ratio).toBeLessThan(1.85);
  });

  it('aplica limites corretos de Prata, Dado de Suprimento e criação de novos nós', () => {
    expect(clampSilver(-5)).toBe(0);
    expect(clampSilver(14)).toBe(14);

    expect(stepSupplyDie('d4', -1)).toBe('d4');
    expect(stepSupplyDie('d6', 1)).toBe('d8');
    expect(stepSupplyDie('d12', 1)).toBe('d20');
    expect(stepSupplyDie('d20', 1)).toBe('d20');

    const castle = createDefaultCastleState();
    const created = createNewCastleNode(castle.nodes, 'forja');
    expect(created.parentIds).toEqual(['forja']);
    expect(created.status).toBe('locked');
    expect(created.id).toMatch(/^ala-nova-/);
  });

  it('renderiza inline markdown do vault (**negrito**, *itálico*, `código` e aninhamentos) sem vazar marcações cruas no tooltip', () => {
    const markdownNode: CastleNode = {
      id: 'ala-cozinha-e-despensa',
      title: 'Cozinha e Despensa',
      subtitle: 'Ala Restaurada (Pierre)',
      branch: 'sustento',
      icon: 'flame',
      status: 'active',
      parentIds: ['castelo-coracao'],
      position: { x: -200, y: 20 },
      costSilver: 5,
      costText: '`4–6 pratas` *ou* limpar e equipar a ala com utensílios/provisões',
      description: 'Lareira acesa e despensa limpa.',
      benefit:
        'Garante comida quente e abrigo seco; o grupo parte com **Dado de Suprimento `d6`** mesmo a pé',
      prepAdvantage:
        '**Refeição reforçada:** `+d4` em 1 teste de `Vigor` ou `Sobrevivência` na viagem *(ou recupera `+1d4 PV` extra no 1º acampamento)* e **`+d6`** no bônus',
      resident: 'Arrumada por [[Vivienne de Lioncourt|Pierre]]',
      element: 'mundano',
    };

    const projected = projectNodeForViewer(markdownNode, true);
    const html = renderToStaticMarkup(
      React.createElement(CastleNodeTooltip, {
        node: projected,
        isDm: true,
        pinned: true,
      })
    );

    // Verifica que elementos semânticos JSX foram renderizados
    expect(html).toContain('<strong');
    expect(html).toContain('<em');
    expect(html).toContain('<code');
    expect(html).toContain('4–6 pratas');
    expect(html).toContain('Dado de Suprimento ');
    expect(html).toContain('Refeição reforçada:');
    expect(html).toContain('+1d4 PV');
    expect(html).toContain('Pierre');

    // Garante ausência total de tokens crus de markdown/wikilink
    expect(html).not.toContain('**');
    expect(html).not.toContain('`');
    expect(html).not.toContain('*ou*');
    expect(html).not.toContain('*(');
    expect(html).not.toContain(')*');
    expect(html).not.toContain('[[');
    expect(html).not.toContain(']]');
  });

  it('respeita o sistema Dossiê de Ferro e Lacre (v2.0): sem rounded-xl, sem caixas aninhadas, filigrana em 2 camadas e resolução de ícone da Cozinha', () => {
    const castle = createDefaultCastleState();
    const dmHtml = renderToStaticMarkup(
      React.createElement(CastleWorkspaceView, {
        castle,
        isDm: true,
        initialSelectedNodeId: 'cozinha-despensa',
        onAdjustSilver: () => undefined,
        onStepSupplyDie: () => undefined,
        onSaveNode: () => undefined,
        onAddNode: () => undefined,
      })
    );

    // Zero estética AI legada e padrão Zine v5
    expect(dmHtml).not.toContain('rounded-xl');
    expect(dmHtml).not.toContain('rounded-lg');
    expect(dmHtml).not.toContain('transition-all');
    expect(dmHtml).not.toContain('grimoire-');
    expect(dmHtml).toContain('z-panel');

    // Resolução de ícone do vault snapshot (`flame` na Cozinha -> caldeirão `utensils`)
    expect(
      resolveCastleIcon({
        id: 'ala-cozinha-e-despensa',
        title: 'Cozinha e Despensa',
        icon: 'flame',
        status: 'active',
      })
    ).toBe('utensils');

    // Filigrana barroca em 2 camadas
    const nodes = buildTreeDisplayNodes(castle, true);
    const edges = computeFiligreePaths(nodes);
    const activeEdge = edges.find((e) => e.toId === 'cozinha-despensa')!;
    expect(activeEdge.underWebPath).toMatch(/^M .+ C .+/);
    expect(activeEdge.scrollPaths.length).toBeGreaterThanOrEqual(3);
  });
});

describe('painel do nó — cofre e layout estável', () => {
  const available: CastleNode = {
    ...makeRichLockedNode(),
    id: 'capela-teste',
    status: 'available',
    isHiddenFromViewer: undefined,
  } as CastleNode;

  it('mostra saldo e botão Restaurar com custo; sem permissão, só o aviso', () => {
    const withAction = renderToStaticMarkup(
      React.createElement(CastleNodeTooltip, {
        node: projectNodeForViewer(available, false),
        isDm: false,
        pinned: true,
        partySilver: 10,
        onClose: () => undefined,
        onRestoreNode: () => undefined,
      })
    );
    expect(withAction).toContain('data-testid="castle-restore-button"');
    expect(withAction).toContain('Restaurar (');

    const readOnly = renderToStaticMarkup(
      React.createElement(CastleNodeTooltip, {
        node: projectNodeForViewer(available, false),
        isDm: false,
        pinned: true,
        partySilver: 10,
      })
    );
    expect(readOnly).toContain('castle-vault-hint');
    expect(readOnly).not.toContain('castle-restore-button');
  });

  it('reserva o lugar do botão de fechar também na prévia (sem pular ao fixar)', () => {
    const hover = renderToStaticMarkup(
      React.createElement(CastleNodeTooltip, {
        node: projectNodeForViewer(available, false),
        isDm: false,
        pinned: false,
        onClose: () => undefined,
      })
    );
    expect(hover).not.toContain('aria-label="Fechar detalhes"');
    expect(hover).toContain('-mr-1 -mt-0.5 inline-flex h-8 w-8 shrink-0');
  });
});

describe('Carpintaria no Castelo', () => {
  it('preserva a posição personalizada e as marcas úteis da Oficina antiga', () => {
    const castle = createDefaultCastleState();
    const old = {
      ...castle.nodes[1],
      id: 'ala-oficina-estudio',
      title: 'Oficina / Estúdio',
      parentIds: ['ala-biblioteca-infinita'],
      position: { x: 127, y: 202 },
      requirements: [
        { id: 'a', kind: 'material' as const, label: 'Pergaminho e tinta', silver: 2 },
        { id: 'b', kind: 'material' as const, label: 'Bancada', silver: 2, done: true },
      ],
    };
    castle.nodes = [old];
    const updated = upgradeCastle({ castle, cards: [] });
    expect(updated.castle.nodes[0]).toMatchObject({
      title: 'Oficina',
      position: old.position,
      parentIds: ['castelo-coracao'],
      requirements: [old.requirements[1]],
    });
    expect(upgradeCastle(updated)).toBe(updated);
  });

  it('oferece madeira apenas com a Oficina em funcionamento, sem concluir a obra', () => {
    const castle = createDefaultCastleState();
    const obra: CastleNode = {
      ...castle.nodes[1],
      status: 'available',
      requirements: [{ id: 'a', kind: 'material', label: 'Madeira e ferragens' }],
    };
    const oficina: CastleNode = { ...castle.nodes[0], id: 'ala-oficina-estudio', status: 'active' };
    const item = buildRequirementView(obra, [oficina])?.items[0];
    expect(item?.ways).toContain('Oficina');
    expect(item?.met).toBe(false);
    expect(buildRequirementView(obra, [{ ...oficina, stalled: true }])?.items[0].ways).toBeUndefined();
  });
});
