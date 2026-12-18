import { clamp } from '../../lib/math';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, X } from 'lucide-react';
import type { CardData, CharacterSheet, PlayerSheetPatch } from '../../types';
import { CardFace } from '../cards/CardFace';
import { AddItemDialog } from './AddItemDialog';
import { ChargePips } from './ChargePips';
import { getCardChargesUsed, getCardMaxCharges } from './sheet-utils';

interface SheetEquipmentSectionProps {
  sheet: CharacterSheet;
  partySheets?: CharacterSheet[];
  allCards: CardData[];
  personalCards: CardData[];
  canEditOperational: boolean;
  inSession?: boolean;
  canEditStructural: boolean;
  /** Lista do alforge aberta (o estado é lembrado por aparelho na `SheetFront`). */
  open?: boolean;
  onToggleOpen?: () => void;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onTransferCard?: (card: CardData, targetSheetId: string | 'group') => void;
  handleToggleCardCharge: (card: CardData, pipIndex: number) => void;
}

/** Renderiza CardFace real (240×336 base) ampliado com nitidez vetorial via CSS transform. */
const ScaledCardFace: React.FC<{
  card: CardData;
  chargesUsed: number;
  scale: number;
}> = ({ card, chargesUsed, scale }) => {
  const baseW = 240;
  const baseH = 336;
  return (
    <div
      className="relative shrink-0 overflow-hidden bg-paper"
      style={{ width: Math.round(baseW * scale), height: Math.round(baseH * scale) }}
    >
      <div
        style={{
          width: baseW,
          height: baseH,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        <CardFace card={card} displaySize="poker" chargesUsed={chargesUsed} />
      </div>
    </div>
  );
};

/**
 * Alforge Zine do Fim: etiqueta torta recolhível, lista em Special Elite com cargas ■ □ □ e
 * prévia/modal do CardFace real. A zona é âmbar (`.zine-zone-gear`), separada da cor da atribuição.
 * As cartas e a prata já descrevem o que o PJ carrega: o texto livre `equipmentNotes` (vindo da
 * "Referência rápida de mesa" do vault) não aparece mais na ficha, mas continua no `.md`.
 */
export const SheetEquipmentSection: React.FC<SheetEquipmentSectionProps> = ({
  sheet,
  partySheets = [],
  allCards,
  personalCards,
  canEditOperational,
  inSession = false,
  canEditStructural,
  open = true,
  onToggleOpen,
  onUpdateOperational,
  onUpdateFullSheet,
  onTransferCard,
  handleToggleCardCharge,
}) => {
  const [hoverPreview, setHoverPreview] = useState<{
    cardId: string;
    left: number;
    bottom: number;
  } | null>(null);
  const [pinnedCardId, setPinnedCardId] = useState<string | null>(null);
  const personalSilver = sheet.silver ?? 0;
  const [linkingCard, setLinkingCard] = useState(false);
  const [addingItem, setAddingItem] = useState(false);
  const [cardLinkSearch, setCardLinkSearch] = useState('');
  const sectionRef = useRef<HTMLElement>(null);

  const linkableCards = useMemo(() => {
    if (!linkingCard) return [];
    const q = cardLinkSearch.trim().toLowerCase();
    return allCards
      .filter((c) => c.tipo === 'item' || c.tipo === 'ritual')
      .filter((c) => !q || c.titulo.toLowerCase().includes(q))
      .slice(0, 16);
  }, [linkingCard, cardLinkSearch, allCards]);

  const handleToggleAssignedCard = (cardId: string) => {
    if (!canEditStructural) return;
    onUpdateFullSheet((prev) => {
      const exists = prev.assignedCardIds.includes(cardId);
      return {
        ...prev,
        assignedCardIds: exists
          ? prev.assignedCardIds.filter((id) => id !== cardId)
          : [...prev.assignedCardIds, cardId],
      };
    });
  };

  useEffect(() => {
    setLinkingCard(false);
    setAddingItem(false);
    setHoverPreview(null);
    setPinnedCardId(null);
  }, [sheet.id]);

  useEffect(() => {
    if (!hoverPreview) return;
    const clear = () => setHoverPreview(null);
    window.addEventListener('scroll', clear, { passive: true, capture: true });
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('scroll', clear, { capture: true });
      window.removeEventListener('blur', clear);
    };
  }, [hoverPreview]);

  useEffect(() => {
    if (!pinnedCardId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPinnedCardId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pinnedCardId]);

  // Itens do grupo ficam fora da ficha: listados aqui, confundiam os jogadores
  const equipmentEntries = useMemo(
    () => personalCards.map((card) => ({ card })),
    [personalCards]
  );

  const hoverEntry = useMemo(
    () =>
      !pinnedCardId && hoverPreview
        ? equipmentEntries.find((e) => e.card.id === hoverPreview.cardId) ?? null
        : null,
    [equipmentEntries, hoverPreview, pinnedCardId]
  );

  const pinnedEntry = useMemo(
    () => (pinnedCardId ? equipmentEntries.find((e) => e.card.id === pinnedCardId) ?? null : null),
    [equipmentEntries, pinnedCardId]
  );

  const openHoverPreview = (cardId: string, el: HTMLElement) => {
    if (typeof window === 'undefined' || window.innerWidth < 640) return;
    const rect = el.getBoundingClientRect();
    const previewWidth = 288;
    const previewHeight = 403;
    const margin = 16;
    const clampedLeft = clamp(window.innerWidth - previewWidth - margin, margin, rect.left);
    const idealBottom = window.innerHeight - rect.top + 10;
    const maxBottom = Math.max(margin, window.innerHeight - previewHeight - margin);
    const bottom = clamp(maxBottom, margin, idealBottom);
    setHoverPreview({ cardId, left: clampedLeft, bottom });
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="section-equipment"
      className="zine-zone-gear flex flex-col items-start gap-2.5 border-t-[3px] border-z-rule pt-3"
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          className="zine-th"
        >
          <h2 id="section-equipment" className="z-tag m-0">
            alforge
          </h2>
          <span
            aria-hidden="true"
            className="zine-th-arrow"
            style={{ transform: open ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          >
            ▾
          </span>
          {!open && equipmentEntries.length > 0 ? (
            <span className="font-typewriter tabular-nums text-[14px] text-z-ink3">
              {equipmentEntries.length}
            </span>
          ) : null}
        </button>

        {open && !inSession ? (
          <div className="flex items-center gap-1.5">
            {canEditStructural ? (
              <button
                type="button"
                onClick={() => setLinkingCard((v) => !v)}
                className="z-btn ctl-sm"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Carta
              </button>
            ) : canEditOperational ? (
              <button
                type="button"
                data-testid="add-item-open"
                onClick={() => setAddingItem(true)}
                aria-label="Adicionar item ao alforge"
                title="Adicionar item"
                className="z-btn ctl-sm"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Lista Zine em Special Elite com cargas ■ □ □ */}
      <div hidden={!open} className="w-full space-y-1 font-typewriter text-[15px] leading-[1.6] text-z-ink2 lg:text-[16px]">
        {equipmentEntries.map(({ card }) => {
          const maxCharges = getCardMaxCharges(card);
          const used = getCardChargesUsed(sheet, card);
          const remaining = Math.max(0, maxCharges - used);
          const depleted = maxCharges > 0 && used >= maxCharges;
          const isPinned = pinnedCardId === card.id;

          return (
            <div key={card.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <button
                type="button"
                data-pinned={isPinned ? 'true' : 'false'}
                aria-expanded={isPinned}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'mouse') return;
                  openHoverPreview(card.id, e.currentTarget);
                }}
                onPointerLeave={() =>
                  setHoverPreview((cur) => (cur?.cardId === card.id ? null : cur))
                }
                onClick={() => {
                  setHoverPreview(null);
                  setPinnedCardId((cur) => (cur === card.id ? null : card.id));
                }}
                className={`bg-transparent p-0 text-left text-z-ink2 transition-colors duration-150 hover:text-z-paper hover:underline ${
                  depleted ? 'opacity-55 line-through' : ''
                }`}
              >
                {card.titulo}
              </button>

              {maxCharges > 0 ? (
                <span
                  aria-label={`${remaining} de ${maxCharges} cargas restantes`}
                  className="inline-flex items-center text-[15px]"
                  style={{ color: 'var(--main)' }}
                >
                  {Array.from({ length: maxCharges }, (_, i) => {
                    // Gastas à esquerda (como o clique marca até o pip), restantes à direita
                    const filled = i >= used;
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={!canEditOperational}
                        onClick={() => handleToggleCardCharge(card, i)}
                        aria-label={`${card.titulo}: carga ${i + 1}`}
                        className="no-hit inline-flex h-6 w-6 items-center justify-center bg-transparent p-0 leading-none disabled:cursor-default"
                        style={{ color: 'var(--main)' }}
                      >
                        {filled ? '■' : '□'}
                      </button>
                    );
                  })}
                </span>
              ) : null}
            </div>
          );
        })}

        {/* Prata pessoal do PJ. O cofre do grupo fica só na aba Castelo; bálsamos são cartas (lista acima) */}
        <div data-testid="sheet-silver" className="inline-flex items-center gap-2 text-[14px] text-z-ink3">
          <span>prata</span>
          {canEditOperational ? (
            <button
              type="button"
              onClick={() => onUpdateOperational({ silver: Math.max(0, personalSilver - 1) })}
              disabled={personalSilver <= 0}
              aria-label="Diminuir minhas moedas de prata"
              className="z-btn h-8 w-8 p-0"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
          <span className="tabular-nums min-w-[2rem] text-center font-anton text-[22px] leading-none text-z-paper">
            {personalSilver}
          </span>
          {canEditOperational ? (
            <button
              type="button"
              onClick={() => onUpdateOperational({ silver: personalSilver + 1 })}
              aria-label="Aumentar minhas moedas de prata"
              className="z-btn h-8 w-8 p-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

      </div>

      {/* Prévia flutuante em Portal */}
      {hoverEntry && hoverPreview && typeof document !== 'undefined'
        ? createPortal(
            <div
              aria-hidden="true"
              className="pointer-events-none fixed z-50 hidden sm:block"
              style={{ left: hoverPreview.left, bottom: hoverPreview.bottom }}
            >
              <div className="border-[3px] border-z-black shadow-[8px_8px_0_#000]">
                <ScaledCardFace
                  card={hoverEntry.card}
                  chargesUsed={getCardChargesUsed(sheet, hoverEntry.card)}
                  scale={1.2}
                />
              </div>
            </div>,
            document.body
          )
        : null}

      {/* Visualizador ampliado ao clicar numa carta */}
      {pinnedEntry && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Carta: ${pinnedEntry.card.titulo}`}
              onClick={() => setPinnedCardId(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-z-black/85 p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="zine-drop flex flex-col items-center gap-3"
              >
                <div className="border-[3px] border-z-paper shadow-[8px_8px_0_#000]">
                  <div className="hidden sm:block">
                    <ScaledCardFace
                      card={pinnedEntry.card}
                      chargesUsed={getCardChargesUsed(sheet, pinnedEntry.card)}
                      scale={1.55}
                    />
                  </div>
                  <div className="block sm:hidden">
                    <ScaledCardFace
                      card={pinnedEntry.card}
                      chargesUsed={getCardChargesUsed(sheet, pinnedEntry.card)}
                      scale={1.3}
                    />
                  </div>
                </div>

                <div className="z-panel flex w-full items-center justify-between gap-4 px-4 py-2.5 text-[14px]">
                  <div className="flex items-center gap-3">
                    {getCardMaxCharges(pinnedEntry.card) > 0 ? (
                      <>
                        <span className="font-anton text-[15px] text-z-ink2">
                          Cargas
                        </span>
                        <ChargePips
                          title={pinnedEntry.card.titulo}
                          max={getCardMaxCharges(pinnedEntry.card)}
                          used={getCardChargesUsed(sheet, pinnedEntry.card)}
                          editable={canEditOperational}
                          onToggle={(idx) => handleToggleCardCharge(pinnedEntry.card, idx)}
                        />
                      </>
                    ) : (
                      <span className="font-typewriter text-z-ink3">
                        Equipamento do personagem
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPinnedCardId(null)}
                    className="z-btn ctl-sm"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Fechar</span>
                  </button>
                </div>

                {canEditStructural && onTransferCard && partySheets.length > 0 ? (
                  <div className="z-panel flex w-full flex-wrap items-center justify-between gap-2 px-4 py-2 text-[13px]">
                    <span className="font-typewriter text-z-ink3">Passar carta para:</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {partySheets
                        .filter((other) => other.id !== sheet.id)
                        .map((other) => (
                          <button
                            key={other.id}
                            type="button"
                            onClick={() => {
                              onTransferCard(pinnedEntry.card, other.id);
                              setPinnedCardId(null);
                            }}
                            className="z-btn ctl-sm"
                          >
                            {other.name}
                          </button>
                        ))}
                      <button
                        type="button"
                        onClick={() => {
                          onTransferCard(pinnedEntry.card, 'group');
                          setPinnedCardId(null);
                        }}
                        className="z-btn ctl-sm border-z-app text-z-app"
                      >
                        Grupo
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>,
            document.body
          )
        : null}

      {addingItem && !canEditStructural && !inSession ? (
        <AddItemDialog
          sheet={sheet}
          allCards={allCards}
          onClose={() => setAddingItem(false)}
          onUpdateOperational={onUpdateOperational}
        />
      ) : null}

      {/* Seletor DM de vínculo de cartas */}
      {canEditStructural && open && linkingCard ? (
        <div className="z-panel w-full max-w-md p-3">
          <div className="flex items-center justify-between gap-2">
            <input
              type="text"
              value={cardLinkSearch}
              onChange={(e) => setCardLinkSearch(e.target.value)}
              placeholder="Buscar carta de item ou ritual…"
              aria-label="Buscar carta para vincular"
              className="z-input min-w-0 flex-1 px-2.5 py-1 text-[16px]"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setLinkingCard(false)}
              aria-label="Fechar busca de cartas"
              className="z-btn-ghost flex h-8 w-8 shrink-0 items-center justify-center p-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 max-h-44 divide-y divide-z-rule overflow-y-auto">
            {linkableCards.map((c) => {
              const assigned = sheet.assignedCardIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleToggleAssignedCard(c.id)}
                  className={`flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left font-typewriter text-[14px] ${
                    assigned ? 'bg-[var(--main-wash)] text-z-paper' : 'text-z-ink2 hover:text-z-paper'
                  }`}
                >
                  <span className="truncate">{c.titulo}</span>
                  <span className="font-anton shrink-0 text-[13px]" style={{ color: 'var(--main)' }}>
                    {assigned ? 'Vinculada ✓' : '+ Vincular'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

    </section>
  );
};
