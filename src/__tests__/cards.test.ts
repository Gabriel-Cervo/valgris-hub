import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { CardData } from '../types';
import { createInitialCampaignState } from '../lib/seed-campaign';
import { extractCardsFromMarkdown } from '../lib/obsidian-parser';
import { exportCardToMarkdown } from '../lib/obsidian-exporter';
import {
  AVAILABLE_ICONS,
  ELEMENT_PALETTES,
  buildBaseBoardDataFromState,
  buildCharacterTentDataFromSheet,
  buildPrintSheets,
  canToggleCardCharges,
  computeNextChargesUsed,
  countPrintSheets,
  deleteCardFromCampaign,
  filterGalleryCards,
  getCardChargesUsed,
  getCardOwnerLabel,
  getSheetGridDimensionsMm,
  getTotalCharges,
  GROUP_OWNER_ID,
  isCardOwnedBySheet,
  isGroupCard,
  mirrorSlotsHorizontally,
  applyCardAssignmentToCampaign,
  applyDmCardChargeChange,
} from '../features/cards';
import { getCardBackAssetUrl, isIllustratedElement } from '../features/cards/RitualCardBack';

function makeCard(overrides: Partial<CardData> = {}): CardData {
  return {
    id: overrides.id ?? 'item-teste',
    tipo: overrides.tipo ?? 'item',
    titulo: overrides.titulo ?? 'Bálsamo de Teste',
    elemento: overrides.elemento ?? 'mundano',
    icone: overrides.icone ?? 'flask',
    efeito: overrides.efeito ?? 'Recupera **2d4 PV**.',
    tamanho: overrides.tamanho ?? 'poker',
    visibility: overrides.visibility ?? 'public',
    ...overrides,
  };
}

describe('Valgris Press — Paletas, Ícones & Versos Elementais Reais', () => {
  it('expõe exatamente 31 ícones vetoriais e 6 elementos OP2', () => {
    expect(AVAILABLE_ICONS).toHaveLength(31);
    expect(AVAILABLE_ICONS).toContain('bow');
    expect(Object.keys(ELEMENT_PALETTES)).toEqual([
      'mundano',
      'sangue',
      'morte',
      'conhecimento',
      'energia',
      'medo',
    ]);
  });

  it('possui os 8 arquivos PNG reais de verso elemental em public/assets/card-backs/', () => {
    const dir = path.resolve(process.cwd(), 'public/assets/card-backs');
    const elements = ['sangue', 'morte', 'conhecimento', 'energia'] as const;
    for (const el of elements) {
      expect(isIllustratedElement(el)).toBe(true);
      for (const variant of [1, 2] as const) {
        const assetUrl = getCardBackAssetUrl(el, variant);
        expect(assetUrl.endsWith(`assets/card-backs/${el}-${variant}.png`)).toBe(true);
        const diskPath = path.join(dir, `${el}-${variant}.png`);
        expect(fs.existsSync(diskPath)).toBe(true);
      }
    }
    expect(isIllustratedElement('medo')).toBe(false);
    expect(isIllustratedElement('mundano')).toBe(false);
  });
});

describe('Valgris Press — Motor de Impressão A4 (printLayout)', () => {
  it('espelha cada linha horizontalmente para impressão Duplex borda longa', () => {
    const cards = ['A', 'B', 'C', 'D', 'E'].map((id) => makeCard({ id, titulo: id }));
    const mirrored = mirrorSlotsHorizontally(cards, 3, 3);
    expect(mirrored).toHaveLength(9);
    // Linha 0: [A, B, C] -> [C, B, A]
    expect(mirrored.slice(0, 3).map((s) => s.card?.id ?? null)).toEqual(['C', 'B', 'A']);
    // Linha 1: [D, E, null] -> [null, E, D]
    expect(mirrored.slice(3, 6).map((s) => s.card?.id ?? null)).toEqual([null, 'E', 'D']);
    // Linha 2: vazia
    expect(mirrored.slice(6, 9).map((s) => s.card?.id ?? null)).toEqual([null, null, null]);
  });

  it('calcula exatamente o número de folhas A4 para Sleeve, Gutter Fold e Duplex', () => {
    expect(countPrintSheets(0, 'poker', 'sleeve')).toBe(0);
    expect(countPrintSheets(9, 'poker', 'sleeve')).toBe(1);
    expect(countPrintSheets(10, 'poker', 'sleeve')).toBe(2);
    expect(countPrintSheets(10, 'poker', 'duplex')).toBe(4);
    expect(countPrintSheets(7, 'poker', 'gutter')).toBe(3); // 3 pares/folha
    expect(countPrintSheets(5, 'tarot', 'gutter')).toBe(3); // 2 pares/folha
    expect(countPrintSheets(16, 'mini', 'sleeve')).toBe(1);
    expect(countPrintSheets(16, 'mini', 'gutter')).toBe(2); // 8 pares/folha
  });

  it('constrói folhas A4 corretas em todos os 3 modos e cabe no papel A4 210×297 mm', () => {
    const deck = Array.from({ length: 5 }, (_, i) => makeCard({ id: `c-${i}` }));
    const duplex = buildPrintSheets(deck, 'tarot', 'duplex');
    expect(duplex).toHaveLength(4); // 2 frentes + 2 versos
    expect(duplex.map((s) => s.kind)).toEqual(['front', 'back', 'front', 'back']);

    const gutter = buildPrintSheets(deck, 'poker', 'gutter');
    expect(gutter).toHaveLength(2);
    expect(gutter[0].gutterPairs).toHaveLength(3);
    expect(gutter[1].gutterPairs).toHaveLength(2);

    for (const size of ['poker', 'tarot', 'mini'] as const) {
      for (const mode of ['sleeve', 'gutter', 'duplex'] as const) {
        expect(getSheetGridDimensionsMm(size, mode, false).fitsA4).toBe(true);
        expect(getSheetGridDimensionsMm(size, mode, true).fitsA4).toBe(true);
      }
    }
  });
});

describe('Cartas & Ateliê — Lógica de Posse, Cargas Interativas e Filtros', () => {
  it('identifica corretamente cartas do Grupo (ownerSheetId="grupo" ou origem Recursos do Grupo)', () => {
    const explicitGroup = makeCard({ id: 'g1', ownerSheetId: GROUP_OWNER_ID });
    const vaultGroup = makeCard({
      id: 'item-balsamo-de-ervas-secas',
      origem: 'Recursos e Relações do Grupo',
    });
    const catalog = makeCard({ id: 'cat-1', origem: 'Ferramentas e Itens Paranormais (Homebrew)' });

    expect(isGroupCard(explicitGroup)).toBe(true);
    expect(isGroupCard(vaultGroup)).toBe(true);
    expect(isGroupCard(catalog)).toBe(false);
  });

  it('permite ao jogador marcar/desmarcar cargas apenas nas próprias cartas ou do Grupo, e ao DM em qualquer carta', () => {
    const state = createInitialCampaignState('teste');
    const louis = state.sheets.find((s) => s.name === 'Louis')!;
    const jacques = state.sheets.find((s) => s.name === 'Céline')!;

    const louisItem = makeCard({ id: 'item-louis-1', ownerSheetId: louis.id, cargas: 3 });
    const jacquesItem = makeCard({ id: 'item-jacques-1', ownerSheetId: jacques.id, cargas: 2 });
    const groupItem = makeCard({ id: 'item-grupo-1', ownerSheetId: GROUP_OWNER_ID, cargas: 'unico' });
    const catalogItem = makeCard({ id: 'item-cat-1', ownerSheetId: null, cargas: 3 });

    expect(canToggleCardCharges(louisItem, 'player', louis.id, state.sheets)).toBe(true);
    expect(canToggleCardCharges(groupItem, 'player', louis.id, state.sheets)).toBe(true);
    expect(canToggleCardCharges(jacquesItem, 'player', louis.id, state.sheets)).toBe(false);
    expect(canToggleCardCharges(catalogItem, 'player', louis.id, state.sheets)).toBe(false);
    expect(canToggleCardCharges(catalogItem, 'dm', null, state.sheets)).toBe(true);

    // Toggle logic
    expect(getTotalCharges(groupItem)).toBe(1);
    expect(computeNextChargesUsed(0, 0, 1)).toBe(1);
    expect(computeNextChargesUsed(1, 0, 1)).toBe(0);
    expect(computeNextChargesUsed(0, 1, 3)).toBe(2); // clica na 2ª bolinha -> 2 gastas
    expect(computeNextChargesUsed(2, 1, 3)).toBe(1); // clica novamente na 2ª -> volta para 1
  });

  it('sincroniza atribuição de carta e cargas entre state.cards e state.sheets', () => {
    const initial = createInitialCampaignState('teste');
    const celine = initial.sheets.find((s) => s.name === 'Céline')!;
    const louis = initial.sheets.find((s) => s.name === 'Louis')!;

    const newCard = makeCard({
      id: 'item-amuleto-yule',
      titulo: 'Amuleto de Yule',
      cargas: 3,
      ownerSheetId: celine.id,
    });

    // Atribui à Céline
    const withAssigned = applyCardAssignmentToCampaign(initial, newCard);
    const celineAfter = withAssigned.sheets.find((s) => s.id === celine.id)!;
    expect(isCardOwnedBySheet(newCard, celineAfter)).toBe(true);
    expect(celineAfter.assignedCardIds).toContain('item-amuleto-yule');
    expect(getCardOwnerLabel(newCard, withAssigned.sheets)).toBe('Céline');

    // DM marca 2 cargas gastas -> reflete na carta e na ficha de Céline
    const withCharges = applyDmCardChargeChange(withAssigned, newCard.id, 2);
    expect(getCardChargesUsed(withCharges.cards[0], withCharges.sheets, celine.id)).toBe(2);
    expect(
      withCharges.sheets.find((s) => s.id === celine.id)!.cardChargesUsed['item-amuleto-yule']
    ).toBe(2);

    // Transfere para Louis -> remove de Céline e adiciona em Louis
    const transferred = applyCardAssignmentToCampaign(withCharges, {
      ...newCard,
      ownerSheetId: louis.id,
    });
    expect(
      transferred.sheets.find((s) => s.id === celine.id)!.assignedCardIds
    ).not.toContain('item-amuleto-yule');
    expect(
      transferred.sheets.find((s) => s.id === louis.id)!.assignedCardIds
    ).toContain('item-amuleto-yule');

    // Excluir carta limpa das fichas
    const afterDelete = deleteCardFromCampaign(transferred, newCard.id);
    expect(afterDelete.cards.some((c) => c.id === newCard.id)).toBe(false);
    expect(
      afterDelete.sheets.find((s) => s.id === louis.id)!.assignedCardIds
    ).not.toContain('item-amuleto-yule');
  });

  it('filtra a Galeria corretamente pelos 6 filtros + elemento + busca + visibilidade', () => {
    const state = createInitialCampaignState('teste');
    const jacques = state.sheets.find((s) => s.name === 'Louis')!;

    const mine = filterGalleryCards(state.cards, {
      tab: 'mine',
      element: 'all',
      search: '',
      targetSheetId: jacques.id,
      sheets: state.sheets,
    });
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((c) => isCardOwnedBySheet(c, jacques))).toBe(true);

    const group = filterGalleryCards(state.cards, {
      tab: 'group',
      element: 'all',
      search: '',
      targetSheetId: jacques.id,
      sheets: state.sheets,
    });
    expect(group.length).toBeGreaterThanOrEqual(2);

    const rituals = filterGalleryCards(state.cards, {
      tab: 'rituals',
      element: 'all',
      search: '',
      targetSheetId: jacques.id,
      sheets: state.sheets,
    });
    expect(rituals.every((c) => c.tipo === 'ritual')).toBe(true);

    const conditions = filterGalleryCards(state.cards, {
      tab: 'conditions',
      element: 'all',
      search: '',
      targetSheetId: jacques.id,
      sheets: state.sheets,
    });
    expect(conditions.length).toBeGreaterThan(0);
    expect(conditions.every((c) => c.tipo === 'condicao')).toBe(true);

    const dmOnly = filterGalleryCards(state.cards, {
      tab: 'rumors_wings',
      element: 'all',
      search: '',
      targetSheetId: jacques.id,
      sheets: state.sheets,
      visibilityFilter: 'dm_only',
    });
    expect(dmOnly.length).toBeGreaterThan(0);
    expect(dmOnly.every((c) => c.visibility === 'dm_only' || c.hidden)).toBe(true);
  });

  it('faz roundtrip de blocos ```card do Obsidian preservando dono, visibilidade e cargas', () => {
    const original = makeCard({
      id: 'item-frasco-solsticio',
      titulo: 'Frasco de Água do Solstício',
      elemento: 'conhecimento',
      icone: 'droplet',
      cargas: 3,
      cargasUsadas: 1,
      ownerSheetId: GROUP_OWNER_ID,
      visibility: 'dm_only',
      efeito: 'Concede **+1 passo** em `Disciplina`.',
      flavor: 'Água que não congela.',
    });

    const md = exportCardToMarkdown(original);
    const parsed = extractCardsFromMarkdown(md);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].titulo).toBe(original.titulo);
    expect(parsed[0].elemento).toBe('conhecimento');
    expect(parsed[0].cargas).toBe(3);
    expect(parsed[0].cargasUsadas).toBe(1);
    expect(parsed[0].ownerSheetId).toBe(GROUP_OWNER_ID);
    expect(parsed[0].visibility).toBe('dm_only');
  });

  it('gera dados ao vivo de Prancha do Castelo e Cavaletes a partir do CampaignState', () => {
    const state = createInitialCampaignState('teste');
    const board = buildBaseBoardDataFromState(state);
    expect(board.nome).toContain('Valgris');
    expect(board.arcanos.length).toBe(22);

    const tents = state.sheets.map(buildCharacterTentDataFromSheet);
    expect(tents).toHaveLength(4);
    expect(tents.some((t) => t.apelido === 'Pierre')).toBe(true);
  });
});
