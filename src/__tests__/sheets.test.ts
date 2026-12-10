import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import vaultSnapshot from '../data/vault-snapshot.json';
import {
  InlineMarkdown,
  MAX_BOND_POINTS,
  PrintableSheetA4,
  applyStepModifierToPool,
  buildAttackRollDraft,
  buildLesionOrTraumaPatch,
  buildSkillRollDraft,
  canEditOperationalSheet,
  canEditStructuralSheet,
  downloadSheetAsMarkdown,
  formatRollForClipboard,
  getCardChargesUsed,
  getCardMaxCharges,
  getCharacterMonogram,
  getRelationPointsRemaining,
  getSheetLinkedCards,
  getVisiblePersonalClocks,
  parseAbilityRollHint,
  parseInlineMarkdown,
  resetAllRelationPoints,
  resolveInitialSheetId,
  rollLesionOrTraumaTable,
  setRelationPointsRemaining,
  toggleCardChargePip,
} from '../features/sheets';
import { LESION_TABLE, TRAUMA_TABLE, executeOp2Roll, lookupTableOutcome } from '../lib/op2-rules';
import { applyPlayerSheetPatch } from '../lib/sanitize';
import type { CardData, CharacterSheet, RelationEntry, RollResult, VaultSnapshot } from '../types';

const snapshot = vaultSnapshot as unknown as VaultSnapshot;
const celine = snapshot.sheets.find((s) => s.id === 'pj-celine')!;
const jacques = snapshot.sheets.find((s) => s.id === 'pj-jacques')!;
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
    expect(resolveInitialSheetId(snapshot.sheets, { playerSheetId: 'pj-louis' }, 'pj-jacques')).toBe('pj-jacques');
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
    const plano = jacques.abilities.find((a) => a.name.includes('Plano Estratégico'))!;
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
});

describe('Cartas vinculadas e bolinhas de carga (○ ○ ○)', () => {
  it('separa cartas pessoais, rituais e cartas do Grupo a partir do vault-snapshot real', () => {
    const { personalCards, partyCards } = getSheetLinkedCards(jacques, snapshot.cards);
    expect(personalCards.map((c) => c.id)).toContain('item-bencao-de-odile');
    expect(personalCards.map((c) => c.id)).toContain('item-armadura-simples-francesa');
    expect(partyCards.map((c) => c.id)).toContain('item-balsamo-de-ervas-secas');
  });

  it('alterna cargas clicáveis e respeita limite de uso único e múltiplas cargas', () => {
    const armor = snapshot.cards.find((c) => c.id === 'item-armadura-simples-francesa') as CardData;
    const blessing = snapshot.cards.find((c) => c.id === 'item-bencao-de-odile') as CardData;

    expect(getCardMaxCharges(armor)).toBe(2);
    expect(getCardMaxCharges(blessing)).toBe(1);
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
    const { personalCards, ritualCards, partyCards } = getSheetLinkedCards(
      sheetWithSecret,
      snapshot.cards
    );

    const html = renderToStaticMarkup(
      React.createElement(PrintableSheetA4, {
        sheet: sheetWithSecret,
        personalCards,
        ritualCards,
        partyCards,
      })
    );

    expect(html).toContain('Céline');
    expect(html).toContain('Princesa');
    expect(html).toContain('Perícias (20 oficiais — Beta 1.2)');
    expect(html).toContain('Arco (À distância)');
    expect(html).toContain('Página 1 / 2');
    expect(html).toContain('Página 2 / 2');
    expect(html).not.toContain('SEGREDO_DM_NAO_IMPRIMIR');
    expect(html).not.toContain('SEGREDO_OCULTO_NAO_IMPRIMIR');
    expect(html).not.toContain('**');
    expect(html).not.toContain('`');
    expect(html).toContain('<code');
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
