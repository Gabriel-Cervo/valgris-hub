import type { CardData, CardSize, PrintMode } from '../../types/cards';

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;
export const BLEED_MM = 3;

export interface CardSizeSpec {
  id: CardSize;
  label: string;
  widthMm: number;
  heightMm: number;
  cols: number;
  rows: number;
  perPage: number;
  gutterPairsPerRow: number;
  gutterRows: number;
  gutterPerPage: number;
}

export const CARD_SIZE_SPECS: Record<CardSize, CardSizeSpec> = {
  poker: {
    id: 'poker',
    label: 'Poker (63 × 88 mm)',
    widthMm: 63,
    heightMm: 88,
    cols: 3,
    rows: 3,
    perPage: 9,
    gutterPairsPerRow: 1,
    gutterRows: 3,
    gutterPerPage: 3,
  },
  tarot: {
    id: 'tarot',
    label: 'Tarot (70 × 120 mm)',
    widthMm: 70,
    heightMm: 120,
    cols: 2,
    rows: 2,
    perPage: 4,
    gutterPairsPerRow: 1,
    gutterRows: 2,
    gutterPerPage: 2,
  },
  mini: {
    id: 'mini',
    label: 'Mini Euro (45 × 68 mm)',
    widthMm: 45,
    heightMm: 68,
    cols: 4,
    rows: 4,
    perPage: 16,
    gutterPairsPerRow: 2,
    gutterRows: 4,
    gutterPerPage: 8,
  },
};

export interface GridSlot {
  card: CardData | null;
  side: 'front' | 'back';
  row: number;
  col: number;
}

export interface GutterPair {
  card: CardData;
  row: number;
  pairCol: number;
}

export interface PrintSheet {
  sheetNumber: number;
  kind: 'front' | 'back' | 'gutter';
  size: CardSize;
  cols: number;
  rows: number;
  slots?: GridSlot[];
  gutterPairs?: GutterPair[];
}

/**
 * Mirrors a single sheet of front slots horizontally (row by row)
 * so that long-edge A4 duplex printing aligns every back directly behind its front.
 */
export function mirrorSlotsHorizontally(
  cards: Array<CardData | null>,
  cols: number,
  rows: number
): GridSlot[] {
  const padded = [...cards];
  const total = cols * rows;
  while (padded.length < total) padded.push(null);

  const mirrored: GridSlot[] = [];
  for (let r = 0; r < rows; r++) {
    const rowSlice = padded.slice(r * cols, (r + 1) * cols);
    const reversed = [...rowSlice].reverse();
    for (let c = 0; c < cols; c++) {
      mirrored.push({
        card: reversed[c] ?? null,
        side: 'back',
        row: r,
        col: c,
      });
    }
  }
  return mirrored;
}

/**
 * Builds A4 print sheets for any list of cards, card size, and print mode.
 */
export function buildPrintSheets(
  cards: CardData[],
  size: CardSize,
  mode: PrintMode
): PrintSheet[] {
  if (cards.length === 0) return [];
  const spec = CARD_SIZE_SPECS[size];
  const sheets: PrintSheet[] = [];

  if (mode === 'gutter') {
    const perPage = spec.gutterPerPage;
    for (let i = 0; i < cards.length; i += perPage) {
      const slice = cards.slice(i, i + perPage);
      const pairs: GutterPair[] = slice.map((card, idx) => ({
        card,
        row: Math.floor(idx / spec.gutterPairsPerRow),
        pairCol: idx % spec.gutterPairsPerRow,
      }));
      sheets.push({
        sheetNumber: sheets.length + 1,
        kind: 'gutter',
        size,
        cols: spec.gutterPairsPerRow,
        rows: spec.gutterRows,
        gutterPairs: pairs,
      });
    }
    return sheets;
  }

  for (let i = 0; i < cards.length; i += spec.perPage) {
    const slice: Array<CardData | null> = cards.slice(i, i + spec.perPage);
    while (slice.length < spec.perPage) slice.push(null);

    const frontSlots: GridSlot[] = slice.map((card, idx) => ({
      card,
      side: 'front',
      row: Math.floor(idx / spec.cols),
      col: idx % spec.cols,
    }));

    sheets.push({
      sheetNumber: sheets.length + 1,
      kind: 'front',
      size,
      cols: spec.cols,
      rows: spec.rows,
      slots: frontSlots,
    });

    if (mode === 'duplex') {
      sheets.push({
        sheetNumber: sheets.length + 1,
        kind: 'back',
        size,
        cols: spec.cols,
        rows: spec.rows,
        slots: mirrorSlotsHorizontally(slice, spec.cols, spec.rows),
      });
    }
  }

  return sheets;
}

/**
 * Computes how many physical A4 pages (faces) will be printed.
 */
export function countPrintSheets(
  cardCount: number,
  size: CardSize,
  mode: PrintMode
): number {
  if (cardCount <= 0) return 0;
  const spec = CARD_SIZE_SPECS[size];
  if (mode === 'gutter') {
    return Math.ceil(cardCount / spec.gutterPerPage);
  }
  const frontPages = Math.ceil(cardCount / spec.perPage);
  return mode === 'duplex' ? frontPages * 2 : frontPages;
}

/**
 * Validates that a sheet's grid fits inside A4 (210mm x 297mm).
 */
export function getSheetGridDimensionsMm(
  size: CardSize,
  mode: PrintMode,
  bleed: boolean
): { totalWidthMm: number; totalHeightMm: number; fitsA4: boolean } {
  const spec = CARD_SIZE_SPECS[size];
  const bleedExtra = bleed ? BLEED_MM * 2 : 0;

  if (mode === 'gutter') {
    const pairWidth = spec.widthMm * 2 + bleedExtra;
    const pairGap = spec.gutterPairsPerRow > 1 ? 4 : 0;
    const totalWidthMm =
      spec.gutterPairsPerRow * pairWidth + (spec.gutterPairsPerRow - 1) * pairGap;
    const totalHeightMm = spec.gutterRows * (spec.heightMm + bleedExtra);
    return {
      totalWidthMm,
      totalHeightMm,
      fitsA4: totalWidthMm <= A4_WIDTH_MM && totalHeightMm <= A4_HEIGHT_MM,
    };
  }

  const totalWidthMm = spec.cols * (spec.widthMm + bleedExtra);
  const totalHeightMm = spec.rows * (spec.heightMm + bleedExtra);
  return {
    totalWidthMm,
    totalHeightMm,
    fitsA4: totalWidthMm <= A4_WIDTH_MM && totalHeightMm <= A4_HEIGHT_MM,
  };
}
