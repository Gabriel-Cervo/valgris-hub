import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Plus, X } from 'lucide-react';
import type { CardData, CharacterSheet, PartyResources, PlayerSheetPatch } from '../../types';
import { CardFace } from '../cards/CardFace';
import { InlineMarkdown } from './InlineMarkdown';
import { ChargePips } from './ChargePips';
import { getCardChargesUsed, getCardMaxCharges } from './sheet-utils';
import { pluralize } from './sheet-front-shared';

/**
 * Equipamento R3: fita "Equipamento" e, abaixo dela, itens como botões 36px (cantos 4px).
 * Passar o mouse mostra prévia do CardFace real acima do botão; clicar abre a carta em tamanho
 * ampliado (372×521px no desktop) para leitura confortável + controle de cargas.
 */
interface SheetEquipmentSectionProps {
  sheet: CharacterSheet;
  allCards: CardData[];
  personalCards: CardData[];
  partyCards: CardData[];
  resources: PartyResources;
  canEditOperational: boolean;
  canEditStructural: boolean;
  onUpdateOperational: (patch: PlayerSheetPatch) => void;
  onUpdateFullSheet: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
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

export const SheetEquipmentSection: React.FC<SheetEquipmentSectionProps> = ({
  sheet,
  allCards,
  personalCards,
  partyCards,
  resources,
  canEditOperational,
  canEditStructural,
  onUpdateOperational,
  onUpdateFullSheet,
  handleToggleCardCharge,
}) => {
  const [hoverPreview, setHoverPreview] = useState<{
    cardId: string;
    left: number;
    bottom: number;
  } | null>(null);
  const [pinnedCardId, setPinnedCardId] = useState<string | null>(null);
  const [editingEquipment, setEditingEquipment] = useState(false);
  const [equipmentDraft, setEquipmentDraft] = useState(sheet.equipmentNotes);
  const [linkingCard, setLinkingCard] = useState(false);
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
    setEditingEquipment(false);
    setEquipmentDraft(sheet.equipmentNotes);
    setLinkingCard(false);
    setHoverPreview(null);
    setPinnedCardId(null);
  }, [sheet.id, sheet.equipmentNotes]);

  // Limpa prévia flutuante ao rolar a página ou perder foco da janela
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

  // Esc fecha a carta ampliada
  useEffect(() => {
    if (!pinnedCardId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPinnedCardId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pinnedCardId]);

  const equipmentEntries = useMemo(
    () => [
      ...personalCards.map((card) => ({ card, isParty: false })),
      ...partyCards.map((card) => ({ card, isParty: true })),
    ],
    [personalCards, partyCards]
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
    const clampedLeft = Math.max(
      margin,
      Math.min(rect.left, window.innerWidth - previewWidth - margin)
    );
    const idealBottom = window.innerHeight - rect.top + 10;
    const maxBottom = Math.max(margin, window.innerHeight - previewHeight - margin);
    const bottom = Math.max(margin, Math.min(idealBottom, maxBottom));
    setHoverPreview({ cardId, left: clampedLeft, bottom });
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="section-equipment"
      className="flex flex-col items-start gap-4"
    >
      <div className="flex w-full min-h-9 flex-wrap items-center justify-between gap-2">
        <h2 id="section-equipment" className="r3-ribbon">
          Equipamento
        </h2>

        <div className="flex items-center gap-1.5">
          {canEditOperational ? (
            <button
              type="button"
              onClick={() => {
                setEquipmentDraft(sheet.equipmentNotes);
                setEditingEquipment((v) => !v);
              }}
              className="r3-tg"
            >
              <FileText className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              <span>{editingEquipment ? 'Fechar notas' : 'Notas'}</span>
            </button>
          ) : null}
          {canEditStructural ? (
            <button
              type="button"
              onClick={() => setLinkingCard((v) => !v)}
              className="r3-tg"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Vincular carta
            </button>
          ) : null}
        </div>
      </div>

      {/* Botões R3 de item (36px, cantos 4px) com prévia no hover + pratas e bálsamos */}
      <div className="flex flex-wrap items-center gap-3">
        {equipmentEntries.map(({ card, isParty }) => {
          const maxCharges = getCardMaxCharges(card);
          const used = getCardChargesUsed(sheet, card);
          const depleted = maxCharges > 0 && used >= maxCharges;
          const isPinned = pinnedCardId === card.id;

          return (
            <button
              key={card.id}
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
              className={`r3-item-btn ${depleted ? 'opacity-55 line-through' : ''}`}
            >
              {isParty ? (
                <span
                  aria-hidden="true"
                  title="Item do grupo"
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-brass"
                />
              ) : null}
              <span>{card.titulo}</span>
              {maxCharges > 0 ? (
                <span className="tabular-nums text-[13px] text-ink-muted">
                  {maxCharges - used}/{maxCharges}
                </span>
              ) : null}
            </button>
          );
        })}

        {equipmentEntries.length === 0 ? (
          <span className="font-ui text-[13px] text-ink-muted">Sem cartas vinculadas</span>
        ) : null}

        <span className="font-ui tabular-nums ml-1 text-[13px] font-semibold text-ink-muted">
          {pluralize(resources.silver, 'prata', 'pratas')} ·{' '}
          {pluralize(resources.balms, 'bálsamo', 'bálsamos')}
        </span>
      </div>

      {/* Prévia flutuante em Portal (evita rastros de sombra/GPU dentro do .sheet-dossier) */}
      {hoverEntry && hoverPreview && typeof document !== 'undefined'
        ? createPortal(
            <div
              aria-hidden="true"
              className="pointer-events-none fixed z-50 hidden sm:block"
              style={{ left: hoverPreview.left, bottom: hoverPreview.bottom }}
            >
              <div className="rounded-[8px] shadow-[0_14px_28px_rgba(0,0,0,0.62)] ring-1 ring-black/60">
                <div className="overflow-hidden rounded-[8px]">
                  <ScaledCardFace
                    card={hoverEntry.card}
                    chargesUsed={getCardChargesUsed(sheet, hoverEntry.card)}
                    scale={1.2}
                  />
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {/* Visualizador ampliado ao clicar numa carta (Portal em document.body) */}
      {pinnedEntry && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Carta: ${pinnedEntry.card.titulo}`}
              onClick={() => setPinnedCardId(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-void/75 p-4 backdrop-blur-[3px]"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="animate-dossier-in flex flex-col items-center gap-3"
              >
                <div className="rounded-[10px] shadow-[0_24px_60px_rgba(0,0,0,0.8)] ring-1 ring-[rgba(233,228,218,0.22)]">
                  <div className="overflow-hidden rounded-[10px]">
                    {/* Desktop: 372×521 (scale 1.55) · Celular: 312×437 (scale 1.3) */}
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
                </div>

                <div className="dossier-frame flex w-full items-center justify-between gap-4 px-4 py-2.5 text-[13px]">
                  <div className="flex items-center gap-3">
                    {getCardMaxCharges(pinnedEntry.card) > 0 ? (
                      <>
                        <span className="font-ui font-semibold text-ink-muted">
                          {pinnedEntry.isParty ? 'Cargas (Grupo)' : 'Cargas'}
                        </span>
                        <ChargePips
                          title={pinnedEntry.card.titulo}
                          max={getCardMaxCharges(pinnedEntry.card)}
                          used={getCardChargesUsed(sheet, pinnedEntry.card)}
                          editable={canEditOperational}
                          onToggle={(idx) => handleToggleCardCharge(pinnedEntry.card, idx)}
                          tone={pinnedEntry.isParty ? 'brass' : 'ink'}
                        />
                      </>
                    ) : (
                      <span className="font-ui font-medium text-ink-muted">
                        {pinnedEntry.isParty ? 'Item do grupo' : 'Equipamento do personagem'}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPinnedCardId(null)}
                    className="r3-tg"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Fechar</span>
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {/* Seletor DM de vínculo de cartas */}
      {canEditStructural && linkingCard ? (
        <div className="dossier-surface w-full max-w-md p-3">
          <div className="flex items-center justify-between gap-2">
            <input
              type="text"
              value={cardLinkSearch}
              onChange={(e) => setCardLinkSearch(e.target.value)}
              placeholder="Buscar carta de item ou ritual…"
              aria-label="Buscar carta para vincular"
              className="dossier-input min-w-0 flex-1 px-2.5 py-1 text-[14px]"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setLinkingCard(false)}
              aria-label="Fechar busca de cartas"
              className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center text-ink-muted"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 max-h-44 divide-y divide-line-subtle overflow-y-auto">
            {linkableCards.map((c) => {
              const assigned = sheet.assignedCardIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleToggleAssignedCard(c.id)}
                  className={`flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-[13px] ${
                    assigned
                      ? 'bg-[rgba(233,228,218,0.08)] font-medium text-ink'
                      : 'text-ink-secondary [@media(hover:hover)]:hover:bg-[rgba(233,228,218,0.06)]'
                  }`}
                >
                  <span className="truncate">{c.titulo}</span>
                  <span className="shrink-0 text-[13px] text-brass">
                    {assigned ? 'Vinculada ✓' : '+ Vincular'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Notas livres de equipamento */}
      {editingEquipment ? (
        <div className="w-full max-w-xl space-y-2">
          <textarea
            rows={3}
            value={equipmentDraft}
            onChange={(e) => setEquipmentDraft(e.target.value)}
            aria-label="Anotações de equipamento"
            className="dossier-input w-full px-3 py-2 text-[14px]"
            placeholder="Itens carregados, armas, mantimentos…"
            autoFocus
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setEditingEquipment(false)}
              className="btn-ghost ctl-sm"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateOperational({ equipmentNotes: equipmentDraft });
                setEditingEquipment(false);
              }}
              className="btn-secondary ctl-sm"
            >
              Salvar notas
            </button>
          </div>
        </div>
      ) : sheet.equipmentNotes ? (
        <p className="m-0 max-w-[68ch] text-[14px] leading-[1.5] text-ink-muted">
          <InlineMarkdown text={sheet.equipmentNotes} />
        </p>
      ) : null}
    </section>
  );
};
