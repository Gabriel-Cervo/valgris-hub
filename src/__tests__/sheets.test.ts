import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import vaultSnapshot from '../data/vault-snapshot.json';
import {
  InlineMarkdown,
  MAX_BOND_POINTS,
  PartyVitalsBar,
  PrintableSheetA4,
  applyStepModifierToPool,
  buildAttackRollDraft,
  buildLesionOrTraumaPatch,
  buildRestSheetPatch,
  buildSkillRollDraft,
  canEditOperationalSheet,
  canEditStructuralSheet,
  computeRestRecovery,
  findArmorCard,
  syncArmorPatch,
  syncArmorSheet,
  computeRitualSpendPatch,
  detectCastleRestBonuses,
  downloadSheetAsMarkdown,
  extractRitualCostPd,
  extractRitualDt,
  formatRollForClipboard,
  getCardChargesUsed,
  getCardMaxCharges,
  getCharacterMonogram,
  getRelationPointsRemaining,
  getSheetActiveMarksCount,
  getSheetConditionReminders,
  getSheetLinkedCards,
  getSheetVitalState,
  getVisiblePersonalClocks,
  isRelationNegative,
  isRitualAbility,
  parseAbilityRollHint,
  parseInlineMarkdown,
  profileAccent,
  removeRelationClocks,
  resetAllRelationPoints,
  resolveInitialSheetId,
  rollLesionOrTraumaTable,
  rollSupplyDieCheck,
  setRelationNegative,
  setRelationPointsRemaining,
  toRoman,
  toggleCardChargePip,
} from '../features/sheets';
import { LESION_TABLE, TRAUMA_TABLE, executeOp2Roll, lookupTableOutcome } from '../lib/op2-rules';
import { applyPlayerSheetPatch } from '../lib/sanitize';
import type { CardData, CharacterSheet, RelationEntry, RollResult, VaultSnapshot } from '../types';

const snapshot = vaultSnapshot as unknown as VaultSnapshot;
const celine = snapshot.sheets.find((s) => s.id === 'pj-celine')!;
const jacques = snapshot.sheets.find((s) => s.id === 'pj-vivienne-de-lioncourt')!;
const louis = snapshot.sheets.find((s) => s.id === 'pj-louis')!;
const vivienne = snapshot.sheets.find((s) => s.id === 'pj-vivienne-de-lioncourt')!;

describe('Permissões e seleção inicial de fichas', () => {
  it('permite DM editar todas as fichas e restringe Jogador somente ao seu próprio PJ', () => {
    expect(canEditOperationalSheet('pj-celine', 'dm', { playerSheetId: null })).toBe(true);
    expect(canEditStructuralSheet('dm')).toBe(true);

    expect(canEditOperationalSheet('pj-celine', 'player', { playerSheetId: 'pj-celine' })).toBe(true);
    expect(canEditOperationalSheet('pj-jacques', 'player', { playerSheetId: 'pj-celine' })).toBe(false);
    expect(canEditOperationalSheet('pj-celine', 'player', { playerSheetId: null })).toBe(false);
    expect(canEditStructuralSheet('player')).toBe(false);
  });

  it('abre diretamente na ficha do jogador autenticado quando vinculada', () => {
    expect(resolveInitialSheetId(snapshot.sheets, { playerSheetId: 'pj-louis' }, null)).toBe('pj-louis');
    expect(resolveInitialSheetId(snapshot.sheets, { playerSheetId: null }, null)).toBe(snapshot.sheets[0].id);
    expect(resolveInitialSheetId(snapshot.sheets, { playerSheetId: 'pj-louis' }, 'pj-celine')).toBe('pj-celine');
  });

  it('gera monogramas gravados limpos para os PJs', () => {
    expect(getCharacterMonogram('Céline')).toBe('CÉ');
    expect(getCharacterMonogram('Vivienne de Lioncourt')).toBe('VL');
  });
});

describe('Motor de parada de dados, ataques e habilidades inline (OP2 Beta 1.2)', () => {
  it('aplica modificadores de passo respeitando o limite humano (d12) e paranormal (d20)', () => {
    expect(applyStepModifierToPool(['d6', 'd8'], 1, false)).toEqual(['d8', 'd8']);
    expect(applyStepModifierToPool(['d6', 'd8'], 2, false)).toEqual(['d8', 'd10']);
    expect(applyStepModifierToPool(['d12', 'd12'], 1, false)).toEqual(['d12', 'd12']);
    expect(applyStepModifierToPool(['d12', 'd10'], 1, true)).toEqual(['d20', 'd10']);
    expect(applyStepModifierToPool(['d6', 'd4'], -2, false)).toEqual(['d4', 'd4']);
  });

  it('monta ataque de Céline com dado extra do lobo e detecta Crítico 5+ na espada de Vivienne', () => {
    const wolfAttack = celine.attacks.find((a) => a.name.toLowerCase().includes('espectro'))!;
    const celineDraft = buildAttackRollDraft(celine, wolfAttack);
    expect(celineDraft.dice).toEqual(['d6', 'd4', 'd6']);
    expect(celineDraft.dt).toBe(7);
    expect(celineDraft.critThreshold).toBe(6);

    const swordAttack = vivienne.attacks[0];
    const vivienneDraft = buildAttackRollDraft(vivienne, swordAttack);
    expect(vivienneDraft.dice).toEqual(['d8', 'd8']);
    expect(vivienneDraft.critThreshold).toBe(5);
  });

  it('constrói rolagem de perícia combinando atributo padrão + dado da perícia', () => {
    const draft = buildSkillRollDraft(celine, 'persuasao');
    expect(draft.label).toContain('Persuasão');
    expect(draft.label).toContain('Emoção');
    expect(draft.dice).toEqual(['d12', 'd8']);
  });

  it('extrai dica de rolagem inline em habilidades com dados ou DT', () => {
    // Habilidade que era de Jacques (hoje NPC no castelo), com dados e DT no texto
    const plano = {
      id: 'hab-plano',
      name: 'Plano Estratégico',
      desc: 'Gasta 1 ação e 3 PD para testar Aptidão (Guerra) DT 7 (d8 + d10).',
    } as CharacterSheet['abilities'][number];
    const hint = parseAbilityRollHint(jacques, plano);
    expect(hint).not.toBeNull();
    expect(hint?.dice).toEqual(['d8', 'd10']);
    expect(hint?.dt).toBe(7);

    const arsenal = louis.abilities.find((a) => a.name.includes('Arsenal de Herborista'))!;
    const healHint = parseAbilityRollHint(louis, arsenal);
    expect(healHint).not.toBeNull();
    expect(healHint?.dice).toEqual(['d4', 'd4']);
  });
});

describe('Relações (3 pontos + reset de missão) compatíveis com PlayerSheetPatch', () => {
  const relation: RelationEntry = {
    id: 'rel-louis',
    target: 'Louis',
    bond: 'Abriu a Biblioteca Infinita juntos.',
  };

  it('controla 3 pontos por vínculo via clocks sem poluir relógios pessoais e persiste no patch do jogador', () => {
    const baseSheet: CharacterSheet = {
      ...jacques,
      relations: [relation],
      clocks: [{ id: 'clk-treino', title: 'Treino de lança', kind: 'treino', filled: 1, total: 4 }],
    };

    expect(getRelationPointsRemaining(baseSheet, relation.id)).toBe(MAX_BOND_POINTS);

    const afterSpendClocks = setRelationPointsRemaining(baseSheet.clocks, relation, 2);
    const patched = applyPlayerSheetPatch(baseSheet, { clocks: afterSpendClocks });

    expect(getRelationPointsRemaining(patched, relation.id)).toBe(2);
    expect(getVisiblePersonalClocks(patched.clocks)).toHaveLength(1);
    expect(getVisiblePersonalClocks(patched.clocks)[0].id).toBe('clk-treino');

    const resetClocks = resetAllRelationPoints(patched.clocks);
    const afterReset = applyPlayerSheetPatch(patched, { clocks: resetClocks });
    expect(getRelationPointsRemaining(afterReset, relation.id)).toBe(3);
    expect(getVisiblePersonalClocks(afterReset.clocks)).toHaveLength(1);
  });

  it('marca relação negativa pelo patch do jogador, mantém no reset e limpa ao remover', () => {
    const base: CharacterSheet = { ...jacques, relations: [relation], clocks: [] };

    const marked = applyPlayerSheetPatch(base, {
      clocks: setRelationNegative(base.clocks, relation, true),
    });
    expect(isRelationNegative(marked, relation.id)).toBe(true);
    expect(getVisiblePersonalClocks(marked.clocks)).toHaveLength(0);
    expect(getRelationPointsRemaining(marked, relation.id)).toBe(MAX_BOND_POINTS);

    const spent = setRelationPointsRemaining(marked.clocks, relation, 1);
    const reset = { ...marked, clocks: resetAllRelationPoints(spent) };
    expect(isRelationNegative(reset, relation.id)).toBe(true);

    expect(removeRelationClocks(spent, relation.id)).toHaveLength(0);
    expect(setRelationNegative(marked.clocks, relation, false)).toHaveLength(0);
  });
});

describe('Cartas vinculadas e bolinhas de carga (○ ○ ○)', () => {
  it('separa cartas pessoais e rituais e deixa os itens do Grupo fora da ficha', () => {
    const { personalCards, ritualCards } = getSheetLinkedCards(jacques, snapshot.cards);
    expect(personalCards.map((c) => c.id)).toContain('item-espada-do-castelo');
    expect(personalCards.map((c) => c.id)).toContain('item-armadura-de-pierre');
    const linked = [...personalCards, ...ritualCards].map((c) => c.id);
    expect(linked).not.toContain('item-balsamo-de-ervas-secas');
  });

  it('alterna cargas clicáveis e respeita limite de uso único e múltiplas cargas', () => {
    const armor = snapshot.cards.find((c) => c.id === 'item-armadura-simples-francesa') as CardData;
    const balm = snapshot.cards.find((c) => c.id === 'item-balsamo-de-ervas-secas') as CardData;

    expect(getCardMaxCharges(armor)).toBe(2);
    expect(getCardMaxCharges(balm)).toBe(1);
    expect(getCardChargesUsed(jacques, armor)).toBe(0);

    // Clicar no pip 0 marca 1 carga gasta; clicar novamente no pip 0 desmarca para 0
    expect(toggleCardChargePip(0, 0, 2)).toBe(1);
    expect(toggleCardChargePip(1, 1, 2)).toBe(2);
    expect(toggleCardChargePip(2, 1, 2)).toBe(1);
    expect(toggleCardChargePip(1, 0, 1)).toBe(0);
  });
});

describe('Ferramentas OP2 — Lesões (0 PV) e Traumas (0 PD)', () => {
  it('rola 1d20 + patamar corretamente nas tabelas oficiais', () => {
    const res = rollLesionOrTraumaTable('lesion', 'elite', 18);
    expect(res.d20).toBe(18);
    expect(res.tierBonus).toBe(2);
    expect(res.total).toBe(20);
    expect(res.outcome.name).toBe('Surto de adrenalina');
  });

  it('aplica Laceração profunda (-2 PV máx) e Pânico (Dado de Pavor d6 -> d8) diretamente na ficha', () => {
    const laceracao = lookupTableOutcome(LESION_TABLE, 10);
    const lesionPatch = buildLesionOrTraumaPatch(celine, 'lesion', laceracao, true);
    const afterLesion = applyPlayerSheetPatch(celine, lesionPatch);

    expect(afterLesion.lesions).toHaveLength(1);
    expect(afterLesion.lesions[0].name).toBe('Laceração profunda');
    expect(afterLesion.pv.max).toBe(celine.pv.max - 2);
    expect(afterLesion.lesionTestsInScene).toBe(1);

    const panico = lookupTableOutcome(TRAUMA_TABLE, 16);
    const firstPanic = applyPlayerSheetPatch(
      celine,
      buildLesionOrTraumaPatch(celine, 'trauma', panico, true)
    );
    expect(firstPanic.dreadDie).toBe('d6');

    const secondPanic = applyPlayerSheetPatch(
      firstPanic,
      buildLesionOrTraumaPatch(firstPanic, 'trauma', panico, true)
    );
    expect(secondPanic.dreadDie).toBe('d8');
    expect(secondPanic.traumaTestsInScene).toBe(2);
  });
});

describe('Formatação de rolagem, exportação Markdown e folha A4 imprimível', () => {
  it('formata rolagem com Total, RA, RB, DT e Pavor para área de transferência', () => {
    const sampleRoll: RollResult = {
      id: 'roll-1',
      timestamp: '2026-12-10T19:00:00Z',
      actorName: 'Céline',
      sheetId: 'pj-celine',
      label: 'Pontaria (Físico)',
      dice: [
        { sides: 6, value: 6, kind: 'normal' },
        { sides: 8, value: 6, kind: 'normal' },
      ],
      total: 12,
      ra: 6,
      rb: 6,
      dt: 7,
      success: true,
      isCritSuccess: true,
      isCritFailure: false,
    };

    const text = formatRollForClipboard(sampleRoll);
    expect(text).toContain('Céline — Pontaria (Físico)');
    expect(text).toContain('Total 12 | RA 6 | RB 6');
    expect(text).toContain('DT 7: Sucesso');
    expect(text).toContain('SUCESSO CRÍTICO');

    // Sanity check com executeOp2Roll real
    const live = executeOp2Roll({
      actorName: 'Louis',
      label: 'Medicina (Mente)',
      dice: ['d8', 'd10'],
    });
    expect(formatRollForClipboard(live)).toContain('Louis — Medicina (Mente)');
  });

  it('exporta Markdown compatível com o Obsidian vault', () => {
    const { personalCards, ritualCards } = getSheetLinkedCards(celine, snapshot.cards);
    const md = downloadSheetAsMarkdown(celine, [...personalCards, ...ritualCards]);
    expect(md).toContain('# Céline');
    expect(md).toContain('```statblock');
    expect(md).toContain('layout: OP2 - Criatura');
  });

  it('renderiza folha A4 com todos os dados públicos do PJ e ZERO vazamento de dmNotes/secretNotes', () => {
    const sheetWithSecret: CharacterSheet = {
      ...celine,
      dmNotes: 'SEGREDO_DM_NAO_IMPRIMIR',
      secretNotes: 'SEGREDO_OCULTO_NAO_IMPRIMIR',
    };
    const { personalCards, ritualCards } = getSheetLinkedCards(
      sheetWithSecret,
      snapshot.cards
    );

    const html = renderToStaticMarkup(
      React.createElement(PrintableSheetA4, {
        sheet: sheetWithSecret,
        personalCards,
        ritualCards,
      })
    );

    expect(html).toContain('Céline');
    expect(html).toContain('Princesa');
    expect(html).toContain('perícias');
    expect(html).toContain('Arco (À distância)');
    expect(html).toContain('a4-sheet-zine');
    expect(html).toContain('vida · risque ao sangrar');
    expect(html).not.toContain('SEGREDO_DM_NAO_IMPRIMIR');
    expect(html).not.toContain('SEGREDO_OCULTO_NAO_IMPRIMIR');
    expect(html).not.toContain('**');
    expect(html).not.toContain('`');
  });

  it('folha A4 imprime o verso com história, vínculos e relógios, sem segredos nem os pontos internos dos vínculos', () => {
    const sheetWithBack: CharacterSheet = {
      ...celine,
      publicNotes: 'HISTORIA_PUBLICA_DO_VERSO',
      dmNotes: 'SEGREDO_DM_NAO_IMPRIMIR',
      secretNotes: 'SEGREDO_OCULTO_NAO_IMPRIMIR',
      relations: [{ id: 'rel-1', target: 'Vidente Odile', bond: 'Deve um favor', bonus: '+d6' }],
      clocks: [
        { id: 'clk-1', title: 'Treino com o arco', kind: 'treino', filled: 1, total: 4 },
        { id: 'bond-pips:rel-1', title: 'RELOGIO_INTERNO_DO_VINCULO', kind: 'outro', filled: 3, total: 3 },
      ],
    };
    const html = renderToStaticMarkup(
      React.createElement(PrintableSheetA4, { sheet: sheetWithBack, personalCards: [], ritualCards: [] })
    );

    expect(html.match(/class="a4-sheet-zine"/g)).toHaveLength(2);
    expect(html).toContain('história e notas');
    expect(html).toContain('HISTORIA_PUBLICA_DO_VERSO');
    expect(html).toContain('Vidente Odile');
    expect(html).toContain('Treino com o arco');
    expect(html).not.toContain('RELOGIO_INTERNO_DO_VINCULO');
    expect(html).not.toContain('SEGREDO_DM_NAO_IMPRIMIR');
    expect(html).not.toContain('SEGREDO_OCULTO_NAO_IMPRIMIR');
  });

  it('formata inline Markdown (**negrito**, *itálico*, `código`, [[link|alias]]) sem deixar marcadores crus', () => {
    const sample = 'Arco (`RA + 1`), concede **`+d6`** com *Espectro* e [[Vidente Odile|Odile]].';
    const tokens = parseInlineMarkdown(sample);
    expect(tokens.some((t) => t.type === 'bold')).toBe(true);
    expect(tokens.some((t) => t.type === 'italic')).toBe(true);
    expect(tokens.some((t) => t.type === 'code')).toBe(true);

    const rendered = renderToStaticMarkup(
      React.createElement(InlineMarkdown, { text: sample, variant: 'screen' })
    );
    expect(rendered).not.toContain('**');
    expect(rendered).not.toContain('`');
    expect(rendered).not.toContain('[[');
    expect(rendered).toContain('<strong');
    expect(rendered).toContain('<em');
    expect(rendered).toContain('<code');
    expect(rendered).toContain('Odile');
  });
});

describe('Retrato reativo e Barra de Grupo ao Vivo', () => {
  it('classifica estados vitais na ordem de prioridade morrendo > machucado > perturbado > estavel', () => {
    expect(getSheetVitalState({ pv: { current: 18, max: 18 }, pd: { current: 14, max: 14 } })).toBe(
      'estavel'
    );
    expect(getSheetVitalState({ pv: { current: 9, max: 18 }, pd: { current: 14, max: 14 } })).toBe(
      'machucado'
    );
    expect(getSheetVitalState({ pv: { current: 16, max: 18 }, pd: { current: 4, max: 14 } })).toBe(
      'perturbado'
    );
    expect(getSheetVitalState({ pv: { current: 0, max: 18 }, pd: { current: 1, max: 14 } })).toBe(
      'morrendo'
    );
    expect(getSheetVitalState({ pv: { current: 10, max: 10 }, pd: { current: 0, max: 0 } })).toBe(
      'estavel'
    );
  });

  it('renderiza os 4 PJs na Barra de Grupo com PV/PD e contador de condições sem colidir alt de retrato', () => {
    const markedSheets: CharacterSheet[] = snapshot.sheets.map((s) =>
      s.id === 'pj-louis'
        ? {
            ...s,
            avatarUrl: 'data:image/png;base64,abc',
            conditions: [
              { id: 'c1', name: 'Caído', category: 'combate', effect: '–1 passo em testes físicos.' },
            ],
            lesions: [
              { id: 'l1', name: 'Contusão', category: 'lesao', effect: 'Físico –1 passo.' },
            ],
          }
        : s
    );

    expect(getSheetActiveMarksCount(markedSheets.find((s) => s.id === 'pj-louis')!)).toBe(2);

    const html = renderToStaticMarkup(
      React.createElement(PartyVitalsBar, {
        sheets: markedSheets,
        activeSheetId: 'pj-celine',
        ownSheetId: 'pj-louis',
        isDmView: false,
        onSelectSheet: () => {},
      })
    );

    expect(html).toContain('Céline');
    expect(html).toContain('Menino');
    expect(html).toContain('Louis');
    expect(html).toContain('Vivienne (Pierre)');
    expect(html).toContain('2 condições ativas');
    expect(html).not.toContain('alt="Retrato de Louis"');
  });
});

describe('Assistente de Descanso & Interlúdio (Homebrew OP2)', () => {
  const woundedJacques: CharacterSheet = {
    ...jacques,
    status: 'ferido',
    pv: { current: 5, max: 20, nonLethal: 2 },
    pd: { current: 3, max: 12 },
    pa: { current: 0, max: 2 },
    lesionTestsInScene: 2,
    traumaTestsInScene: 1,
  };

  it('detecta automaticamente Capela e Forja ativas em castle.nodes', () => {
    const defaultBonuses = detectCastleRestBonuses(snapshot.castle.nodes);
    expect(defaultBonuses.hasActiveCapela).toBe(false);
    expect(defaultBonuses.hasActiveForja).toBe(false);

    const upgradedNodes = snapshot.castle.nodes.map((node) =>
      node.id.includes('capela') || node.id.includes('forja')
        ? { ...node, status: 'active' as const }
        : node
    );
    const activeBonuses = detectCastleRestBonuses(upgradedNodes);
    expect(activeBonuses.hasActiveCapela).toBe(true);
    expect(activeBonuses.hasActiveForja).toBe(true);
  });

  it('calcula recuperação por tipo: em campo (1d4), em estalagem (metade) e em Valgris (alas ativas)', () => {
    // Em campo: +1d4 PV e +1d4 PD vindos de `rolls`; nada sem rolagem; sem PA mesmo com Forja
    const camp = computeRestRecovery(woundedJacques, 'camp', { hasActiveForja: true }, { pv: 3, pd: 2 });
    expect(camp.pvAfter).toBe(woundedJacques.pv.current + 3);
    expect(camp.pdAfter).toBe(woundedJacques.pd.current + 2);
    expect(camp.restoresPa).toBe(false);
    expect(camp.resetsSceneTests).toBe(true);
    expect(computeRestRecovery(woundedJacques, 'camp', { hasActiveForja: true }).pvAfter).toBe(
      woundedJacques.pv.current
    );

    // Em estalagem: +50% PV (+10 -> 15) / +50% PD (+6 -> 9), sem PA
    const inn = computeRestRecovery(woundedJacques, 'inn', { hasActiveForja: true });
    expect(inn.pvAfter).toBe(15);
    expect(inn.pdAfter).toBe(9);
    expect(inn.paAfter).toBe(0);
    expect(inn.restoresPa).toBe(false);

    // Em Valgris sem alas: PV total (20) / +50% PD (9), PA mantido
    const plain = computeRestRecovery(woundedJacques, 'valgris', {
      hasActiveForja: false,
      hasActiveCapela: false,
    });
    expect(plain.pvAfter).toBe(20);
    expect(plain.pdAfter).toBe(9);
    expect(plain.restoresPa).toBe(false);

    // Em Valgris com Capela e Forja ativas: PV, PD e PA totais
    const patch = buildRestSheetPatch(woundedJacques, 'valgris', {
      hasActiveForja: true,
      hasActiveCapela: true,
    });
    const rested = applyPlayerSheetPatch(woundedJacques, patch);
    expect(rested.pv.current).toBe(20);
    expect(rested.pv.nonLethal).toBe(0);
    expect(rested.pd.current).toBe(12);
    expect(rested.pa.current).toBe(2);
    expect(rested.lesionTestsInScene).toBe(0);
    expect(rested.traumaTestsInScene).toBe(0);
    expect(rested.status).toBe('ativo');
  });

  it('rola Dado de Suprimento reduzindo passo em 1–2 (d12->d10->d8->d6->d4->esgotado) e mantendo em 3+', () => {
    expect(rollSupplyDieCheck('d20', 2).nextDie).toBe('d12');
    expect(rollSupplyDieCheck('d12', 1)).toEqual({
      die: 'd12',
      rolled: 1,
      steppedDown: true,
      exhausted: false,
      nextDie: 'd10',
    });
    expect(rollSupplyDieCheck('d10', 2).nextDie).toBe('d8');
    expect(rollSupplyDieCheck('d8', 2).nextDie).toBe('d6');
    expect(rollSupplyDieCheck('d6', 1).nextDie).toBe('d4');
    expect(rollSupplyDieCheck('d4', 2)).toEqual({
      die: 'd4',
      rolled: 2,
      steppedDown: true,
      exhausted: true,
      nextDie: null,
    });
    expect(rollSupplyDieCheck('d8', 3)).toEqual({
      die: 'd8',
      rolled: 3,
      steppedDown: false,
      exhausted: false,
      nextDie: 'd8',
    });
  });
});

describe('Lembrete de condições no rolador e conjuração de rituais', () => {
  it('consolida condições, lesões e traumas e detecta penalidade de passo', () => {
    const clean = getSheetConditionReminders({ conditions: [], lesions: [], traumas: [] });
    expect(clean.totalCount).toBe(0);
    expect(clean.hasStepPenaltyHint).toBe(false);
    expect(clean.suggestedStepDelta).toBe(0);

    const affected = getSheetConditionReminders({
      conditions: [
        {
          id: 'c-caido',
          name: 'Caído',
          category: 'combate',
          effect: '–1 passo em testes físicos. Corpo a corpo contra ele +1 passo.',
        },
      ],
      lesions: [
        {
          id: 'l-pe',
          name: 'Sem pé',
          category: 'lesao',
          effect: 'Duas reduções de passo em testes de movimentar-se.',
        },
      ],
      traumas: [
        {
          id: 't-macula',
          name: 'Mácula psíquica',
          category: 'trauma',
          effect: '–1 em Emoção.',
        },
      ],
    });

    expect(affected.totalCount).toBe(3);
    expect(affected.hasStepPenaltyHint).toBe(true);
    expect(affected.suggestedStepDelta).toBe(-1);
    expect(affected.items.map((i) => i.kind)).toEqual(['condition', 'lesion', 'trauma']);
    expect(affected.items[0].stepPenalty).toBe(-1);
    expect(affected.items[1].stepPenalty).toBe(-2);
    expect(affected.items[2].stepPenalty).toBe(0);
  });

  it('identifica rituais e calcula gasto normal em PD ou Pagar com a Vida em PV', () => {
    const ritualAbility = {
      id: 'rit-decadencia',
      name: 'Decadência',
      source: 'ritual' as const,
      costPd: 3,
      desc: '1º círculo (DT 7). Causa dano de Morte.',
    };
    const normalAbility = {
      id: 'hab-prontidao',
      name: 'Prontidão',
      source: 'perfil' as const,
      costPd: 2,
      desc: 'Rerrola 1 dado.',
    };

    expect(isRitualAbility(ritualAbility)).toBe(true);
    expect(isRitualAbility(normalAbility)).toBe(false);
    expect(extractRitualCostPd(ritualAbility)).toBe(3);
    expect(extractRitualDt(ritualAbility.desc)).toBe(7);

    const normalPatch = computeRitualSpendPatch(louis, 3, false);
    expect(normalPatch?.pd?.current).toBe(louis.pd.current - 3);
    expect(normalPatch?.pv).toBeUndefined();

    const bloodPatch = computeRitualSpendPatch(louis, 3, true);
    expect(bloodPatch?.pv?.current).toBe(louis.pv.current - 3);
    expect(bloodPatch?.pd).toBeUndefined();
  });

  it('mapeia cor única (--main) por atribuição e nível romano no padrão Zine do Fim', () => {
    expect(profileAccent('Vigilante')).toBe('#6bbd7a');
    expect(profileAccent('Executor')).toBe('#d65a6e');
    expect(profileAccent('Analista')).toBe('#5a9ec4');
    expect(profileAccent(undefined)).toBe('#6bbd7a');

    expect(toRoman(1)).toBe('i');
    expect(toRoman(3)).toBe('iii');
    expect(toRoman(4)).toBe('iv');
    expect(toRoman(9)).toBe('ix');
    expect(toRoman(14)).toBe('xiv');
  });
});


describe('armadura: barra de PA e cargas da carta são a mesma coisa', () => {
  const armor = {
    id: 'item-armadura-x',
    tipo: 'item',
    titulo: 'Armadura Simples Francesa',
    cargas: 2,
  } as unknown as CardData;
  const base = { pa: { current: 2, max: 2 }, cardChargesUsed: {} } as unknown as CharacterSheet;

  it('acha a carta de armadura equipada', () => {
    expect(findArmorCard([{ ...armor, titulo: 'Faca', cargas: 1 } as CardData, armor])).toBe(armor);
    expect(findArmorCard([{ ...armor, cargas: undefined } as CardData])).toBeNull();
  });

  it('mostra a PA como cargas restantes da carta', () => {
    const synced = syncArmorSheet({ ...base, cardChargesUsed: { [armor.id]: 1 } } as CharacterSheet, armor);
    expect(synced.pa).toEqual({ current: 1, max: 2 });
  });

  it('marcar carga atualiza a PA, e mexer na PA grava as cargas', () => {
    const fromCard = syncArmorPatch(base, armor, { cardChargesUsed: { [armor.id]: 1 } });
    expect(fromCard.pa).toEqual({ current: 1, max: 2 });
    const fromBar = syncArmorPatch(base, armor, { pa: { current: 0, max: 2 } });
    expect(fromBar.cardChargesUsed?.[armor.id]).toBe(2);
    expect(syncArmorPatch(base, null, { pa: { current: 0 } }).cardChargesUsed).toBeUndefined();
  });
});

it('soma Segredo do Aço só na ficha e permite gastar o terceiro PA', () => {
  const armor: CardData = {
    id: 'item-armadura-de-pierre',
    tipo: 'item',
    titulo: 'Armadura Real',
    elemento: 'mundano',
    tamanho: 'poker',
    icone: 'shield',
    efeito: 'Você tem 2 PA.',
    cargas: 2,
  };
  const wearer = {
    ...vivienne,
    assignedCardIds: [armor.id],
    cardChargesUsed: { [armor.id]: 2 },
  };
  const [equipped] = getSheetLinkedCards(wearer, [armor]).personalCards;
  expect(equipped.custo).toContain('+1 PA de Segredo do Aço');
  expect(syncArmorSheet(wearer, equipped).pa).toMatchObject({ current: 1, max: 3 });
  const spent = syncArmorPatch(wearer, equipped, { pa: { current: 0, max: 3 } });
  expect(spent.cardChargesUsed?.[armor.id]).toBe(3);
  const [ordinary] = getSheetLinkedCards({ ...wearer, abilities: [] }, [armor]).personalCards;
  expect(ordinary.cargas).toBe(2);
  expect(armor.cargas).toBe(2);
});
