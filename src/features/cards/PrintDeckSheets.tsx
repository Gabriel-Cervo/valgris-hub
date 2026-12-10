import React, { useState } from 'react';
import { AlertTriangle, FlipHorizontal2, Pencil } from 'lucide-react';
import type {
  CardData,
  CardSize,
  ElementType,
  PrintSettings,
} from '../../types/cards';
import {
  A4_HEIGHT_MM,
  A4_WIDTH_MM,
  BLEED_MM,
  CARD_SIZE_SPECS,
  buildPrintSheets,
  type PrintSheet,
} from './printLayout';
import { ELEMENT_PALETTES } from './palettes';
import { CardFace } from './CardFace';
import { CardBack, usesParchmentPlateBack } from './CardBack';
import type { ElementBackStyles } from './RitualCardBack';

interface PrintDeckSheetsProps {
  cards: CardData[];
  size: CardSize;
  settings: PrintSettings;
  previewZoom: number;
  previewSide?: 'front' | 'back';
  customRitualBacks?: Partial<Record<ElementType, string>>;
  ritualBackVariants?: ElementBackStyles;
  onEditCard?: (card: CardData) => void;
}

const CropMarksOverlay: React.FC<{
  trimX: number;
  trimY: number;
  trimW: number;
  trimH: number;
  cols: number;
  rows: number;
  stepX: number;
  stepY: number;
  cellPadX: number;
  cellPadY: number;
  isGutter?: boolean;
}> = ({
  trimX,
  trimY,
  trimW,
  trimH,
  cols,
  rows,
  stepX,
  stepY,
  cellPadX,
  cellPadY,
  isGutter,
}) => {
  const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const markLen = 3.2;
  const gap = 0.8;

  const xSet = new Set<number>();
  const ySet = new Set<number>();

  for (let c = 0; c < cols; c++) {
    const left = trimX + c * stepX + cellPadX;
    if (isGutter) {
      xSet.add(left);
      xSet.add(left + trimW);
      xSet.add(left + trimW * 2);
    } else {
      xSet.add(left);
      xSet.add(left + trimW);
    }
  }
  for (let r = 0; r < rows; r++) {
    const top = trimY + r * stepY + cellPadY;
    ySet.add(top);
    ySet.add(top + trimH);
  }

  const xs = Array.from(xSet).sort((a, b) => a - b);
  const ys = Array.from(ySet).sort((a, b) => a - b);
  const minX = xs[0];
  const maxX = xs[xs.length - 1];
  const minY = ys[0];
  const maxY = ys[ys.length - 1];

  for (const x of xs) {
    lines.push({
      x1: x,
      y1: Math.max(0.5, minY - gap - markLen),
      x2: x,
      y2: Math.max(0.5, minY - gap),
    });
    lines.push({
      x1: x,
      y1: Math.min(A4_HEIGHT_MM - 0.5, maxY + gap),
      x2: x,
      y2: Math.min(A4_HEIGHT_MM - 0.5, maxY + gap + markLen),
    });
  }
  for (const y of ys) {
    lines.push({
      x1: Math.max(0.5, minX - gap - markLen),
      y1: y,
      x2: Math.max(0.5, minX - gap),
      y2: y,
    });
    lines.push({
      x1: Math.min(A4_WIDTH_MM - 0.5, maxX + gap),
      y1: y,
      x2: Math.min(A4_WIDTH_MM - 0.5, maxX + gap + markLen),
      y2: y,
    });
  }

  // Dual-contrast strokes: white halo + dark ink so marks stay sharp over white margins or dark bleed
  return (
    <svg
      viewBox={`0 0 ${A4_WIDTH_MM} ${A4_HEIGHT_MM}`}
      className="absolute inset-0 w-full h-full pointer-events-none z-30"
    >
      {lines.map((l, i) => (
        <g key={i}>
          <line
            x1={l.x1}
            y1={l.y1}
            x2={l.x2}
            y2={l.y2}
            stroke="rgba(255, 255, 255, 0.78)"
            strokeWidth="0.52"
          />
          <line
            x1={l.x1}
            y1={l.y1}
            x2={l.x2}
            y2={l.y2}
            stroke="#1E2024"
            strokeWidth="0.22"
          />
        </g>
      ))}
    </svg>
  );
};

const CardSlotBox: React.FC<{
  card: CardData;
  side: 'front' | 'back';
  size: CardSize;
  bleed: boolean;
  customRitualBacks?: Partial<Record<ElementType, string>>;
  ritualBackVariants?: ElementBackStyles;
  bleedEdges?: { top: number; right: number; bottom: number; left: number };
  onEditCard?: (card: CardData) => void;
  allowIndividualFlip?: boolean;
  isFlipped?: boolean;
  onToggleFlip?: () => void;
}> = ({
  card,
  side,
  size,
  bleed,
  customRitualBacks,
  ritualBackVariants,
  bleedEdges,
  onEditCard,
  allowIndividualFlip,
  isFlipped,
  onToggleFlip,
}) => {
  const spec = CARD_SIZE_SPECS[size];
  const palette = ELEMENT_PALETTES[card.elemento];
  const effectiveSide: 'front' | 'back' = isFlipped
    ? side === 'front'
      ? 'back'
      : 'front'
    : side;

  const b = bleedEdges ?? {
    top: bleed ? BLEED_MM : 0,
    right: bleed ? BLEED_MM : 0,
    bottom: bleed ? BLEED_MM : 0,
    left: bleed ? BLEED_MM : 0,
  };

  const bleedBg =
    effectiveSide === 'back'
      ? card.tipo === 'boato'
        ? '#141518'
        : usesParchmentPlateBack(card, ritualBackVariants)
          ? palette.backPlateEdge
          : palette.backBg
      : palette.paperBg;

  return (
    <div
      className="group/slot"
      style={{
        width: `${spec.widthMm + b.left + b.right}mm`,
        height: `${spec.heightMm + b.top + b.bottom}mm`,
        paddingTop: `${b.top}mm`,
        paddingRight: `${b.right}mm`,
        paddingBottom: `${b.bottom}mm`,
        paddingLeft: `${b.left}mm`,
        backgroundColor: bleedBg,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        onClick={() => onEditCard?.(card)}
        role={onEditCard ? 'button' : undefined}
        title={onEditCard ? `Clique para editar "${card.titulo}"` : undefined}
        className={onEditCard ? 'cursor-pointer' : undefined}
        style={{
          width: `${spec.widthMm}mm`,
          height: `${spec.heightMm}mm`,
          position: 'relative',
          overflow: 'hidden',
          boxShadow: bleed ? 'none' : 'inset 0 0 0 0.15mm rgba(60,49,39,0.22)',
        }}
      >
        {effectiveSide === 'front' ? (
          <CardFace card={card} displaySize={size} />
        ) : (
          <CardBack
            card={card}
            customRitualBacks={customRitualBacks}
            ritualBackVariants={ritualBackVariants}
          />
        )}

        {onEditCard && (
          <div className="no-print opacity-0 group-hover/slot:opacity-100 transition-opacity duration-150 absolute inset-0 bg-black/35 flex items-start justify-end p-1.5 gap-1 z-20">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEditCard(card);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-[2px] text-[11px] font-medium bg-void/95 text-ink border border-line hover:border-crimson-line hover:bg-crimson hover:text-crimson-ink transition-colors duration-150"
            >
              <Pencil size={10} aria-hidden="true" />
              <span>Editar</span>
            </button>
            {allowIndividualFlip && onToggleFlip && (
              <button
                type="button"
                title="Alternar frente/verso desta carta na prévia"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFlip();
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-[2px] text-[11px] font-medium bg-void/95 text-ink border border-line hover:border-line-strong transition-colors duration-150"
              >
                <FlipHorizontal2 size={10} aria-hidden="true" />
                <span>{effectiveSide === 'front' ? 'Verso' : 'Frente'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const PrintDeckSheets: React.FC<PrintDeckSheetsProps> = ({
  cards,
  size,
  settings,
  previewZoom,
  previewSide = 'front',
  customRitualBacks,
  ritualBackVariants,
  onEditCard,
}) => {
  const [flippedSlots, setFlippedSlots] = useState<Record<string, boolean>>({});
  const sheets = buildPrintSheets(cards, size, settings.mode);
  const spec = CARD_SIZE_SPECS[size];
  const bleedPad = settings.bleed ? BLEED_MM : 0;

  const toggleSlotFlip = (slotKey: string) => {
    setFlippedSlots((prev) => ({ ...prev, [slotKey]: !prev[slotKey] }));
  };

  if (sheets.length === 0) {
    return (
      <div className="no-print text-center py-20 px-6 text-ink-muted">
        <p className="font-display font-semibold text-[22px] text-ink">
          Nenhuma carta selecionada para impressão
        </p>
        <p className="text-[14px] mt-1.5 text-ink-muted">
          Marque uma ou mais cartas na barra lateral para montar as folhas A4.
        </p>
      </div>
    );
  }

  const showMiniBleedWarning = settings.bleed && size === 'mini';

  return (
    <div className="a4-preview-wrapper">
      {showMiniBleedWarning && (
        <div className="no-print max-w-[760px] w-full rounded-[2px] px-3.5 py-2.5 text-[13px] flex items-center gap-2.5 border border-brass-line bg-brass-wash text-ink">
          <AlertTriangle size={15} aria-hidden="true" className="shrink-0 text-brass" />
          <span>
            <strong className="font-medium text-brass">Preflight A4:</strong> Mini Euro 4×4 com sangria (+3 mm) ocupa{' '}
            <strong className="font-medium tabular-nums">296 mm</strong> de altura (margem A4 de{' '}
            <strong className="font-medium tabular-nums">0,5 mm</strong>) — verifique impressão sem bordas ou desative a sangria.
          </span>
        </div>
      )}

      {sheets.map((sheet: PrintSheet) => {
        const isGutter = sheet.kind === 'gutter';
        const pairGap = isGutter && spec.gutterPairsPerRow > 1 ? 4 : 0;

        const cellW = isGutter
          ? spec.widthMm * 2 + bleedPad * 2
          : spec.widthMm + bleedPad * 2;
        const cellH = spec.heightMm + bleedPad * 2;
        const gridW = sheet.cols * cellW + (sheet.cols - 1) * pairGap;
        const gridH = sheet.rows * cellH;
        const offsetX = (A4_WIDTH_MM - gridW) / 2;
        const offsetY = (A4_HEIGHT_MM - gridH) / 2;

        const isSleeveInspectingBack =
          settings.mode === 'sleeve' && sheet.kind === 'front' && previewSide === 'back';

        return (
          <div
            key={sheet.sheetNumber}
            className="a4-scale-box relative"
            style={{
              width: `${A4_WIDTH_MM * previewZoom}mm`,
              height: `${A4_HEIGHT_MM * previewZoom}mm`,
            }}
          >
            <div className="no-print absolute -top-6 left-0 right-0 flex items-center justify-between text-[13px] font-medium text-ink-secondary">
              <span>
                Folha {sheet.sheetNumber} de {sheets.length} ·{' '}
                {isSleeveInspectingBack
                  ? 'Prévia do Verso (modo Só Frente imprime apenas Frente)'
                  : sheet.kind === 'front'
                    ? 'Frente'
                    : sheet.kind === 'back'
                      ? 'Verso (Espelhado Horizontalmente)'
                      : 'Gutter Fold (Dobra em Sanfona)'}
              </span>
              <span className="tabular-nums text-ink-muted">
                A4 210 × 297 mm · {spec.label}
              </span>
            </div>

            <div
              className="a4-sheet origin-top-left"
              style={{
                transform: `scale(${previewZoom})`,
              }}
            >
              <div
                className="absolute bottom-[1.8mm] left-[8mm] right-[8mm] flex justify-between text-[7px] text-[#64615A] font-sans pointer-events-none"
                style={{ opacity: settings.bleed && size === 'mini' ? 0 : 0.78 }}
              >
                <span>
                  Valgris Press · Folha {sheet.sheetNumber}/{sheets.length} ·{' '}
                  {sheet.kind === 'back'
                    ? 'VERSO ESPELHADO (Borda Longa)'
                    : sheet.kind === 'gutter'
                      ? 'DOBRA CENTRAL (Gutter Fold)'
                      : 'FRENTE'}
                </span>
                <span>Escala 100% · {spec.label}</span>
              </div>

              {settings.cropMarks && (
                <CropMarksOverlay
                  trimX={offsetX}
                  trimY={offsetY}
                  trimW={spec.widthMm}
                  trimH={spec.heightMm}
                  cols={sheet.cols}
                  rows={sheet.rows}
                  stepX={cellW + pairGap}
                  stepY={cellH}
                  cellPadX={bleedPad}
                  cellPadY={bleedPad}
                  isGutter={isGutter}
                />
              )}

              {isGutter && sheet.gutterPairs && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${offsetX}mm`,
                    top: `${offsetY}mm`,
                    display: 'grid',
                    gridTemplateColumns: `repeat(${sheet.cols}, ${cellW}mm)`,
                    columnGap: `${pairGap}mm`,
                    rowGap: '0mm',
                  }}
                >
                  {sheet.gutterPairs.map((pair, idx) => (
                    <div
                      key={`${pair.card.id}-${idx}`}
                      className="relative flex"
                      style={{ width: `${cellW}mm`, height: `${cellH}mm` }}
                    >
                      <CardSlotBox
                        card={pair.card}
                        side="front"
                        size={size}
                        bleed={settings.bleed}
                        bleedEdges={{
                          top: bleedPad,
                          bottom: bleedPad,
                          left: bleedPad,
                          right: 0,
                        }}
                        customRitualBacks={customRitualBacks}
                        ritualBackVariants={ritualBackVariants}
                        onEditCard={onEditCard}
                      />
                      <CardSlotBox
                        card={pair.card}
                        side="back"
                        size={size}
                        bleed={settings.bleed}
                        bleedEdges={{
                          top: bleedPad,
                          bottom: bleedPad,
                          left: 0,
                          right: bleedPad,
                        }}
                        customRitualBacks={customRitualBacks}
                        ritualBackVariants={ritualBackVariants}
                        onEditCard={onEditCard}
                      />
                      <div
                        className="absolute top-0 bottom-0 pointer-events-none z-20"
                        style={{
                          left: `${spec.widthMm + bleedPad}mm`,
                          borderLeft: '0.28mm dashed rgba(30,25,20,0.65)',
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              {!isGutter && sheet.slots && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${offsetX}mm`,
                    top: `${offsetY}mm`,
                    display: 'grid',
                    gridTemplateColumns: `repeat(${sheet.cols}, ${cellW}mm)`,
                    gridTemplateRows: `repeat(${sheet.rows}, ${cellH}mm)`,
                  }}
                >
                  {sheet.slots.map((slot, idx) => {
                    const slotKey = `${sheet.sheetNumber}-${idx}`;
                    const effectiveBaseSide: 'front' | 'back' =
                      isSleeveInspectingBack ? 'back' : slot.side;
                    return (
                      <div
                        key={idx}
                        style={{ width: `${cellW}mm`, height: `${cellH}mm` }}
                      >
                        {slot.card ? (
                          <CardSlotBox
                            card={slot.card}
                            side={effectiveBaseSide}
                            size={size}
                            bleed={settings.bleed}
                            customRitualBacks={customRitualBacks}
                            ritualBackVariants={ritualBackVariants}
                            onEditCard={onEditCard}
                            allowIndividualFlip={settings.mode === 'sleeve'}
                            isFlipped={Boolean(flippedSlots[slotKey])}
                            onToggleFlip={() => toggleSlotFlip(slotKey)}
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
