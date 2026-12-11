import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Plus, X } from 'lucide-react';
import type { CardData, CharacterSheet, PartyResources, PlayerSheetPatch } from '../../types';
import { CardFace } from '../cards/CardFace';
import { InlineMarkdown } from './InlineMarkdown';
import { ChargePips } from './ChargePips';
import { getCardChargesUsed, getCardMaxCharges } from './sheet-utils';
import { pluralize } from './sheet-front-shared';

/**
 * Equipamento R3: fita "Equipamento" e, abaixo dela, itens como botões 36px (cantos 4px).
 * Passar o mouse mostra o CardFace real (240×336) por cima da ficha; clicar fixa/fecha.
 * Pratas e bálsamos em texto ao lado.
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
  const [hoverCardId, setHoverCardId] = useState<string | null>(null);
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
    setHoverCardId(null);
    setPinnedCardId(null);
  }, [sheet.id, sheet.equipmentNotes]);

  // Esc ou clique fora fecha a carta fixada
  useEffect(() => {
    if (!pinnedCardId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPinnedCardId(null);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (sectionRef.current && !sectionRef.current.contains(e.target as Node)) {
        setPinnedCardId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [pinnedCardId]);

  const activeCardId = pinnedCardId || hoverCardId;
  const equipmentEntries = useMemo(
    () => [
      ...personalCards.map((card) => ({ card, isParty: false })),
      ...partyCards.map((card) => ({ card, isParty: true })),
    ],
    [personalCards, partyCards]
  );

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

      {/* Botões R3 de item (36px, cantos 4px) com popover de CardFace real + pratas e bálsamos */}
      <div className="flex flex-wrap items-center gap-3">
        {equipmentEntries.map(({ card, isParty }) => {
          const maxCharges = getCardMaxCharges(card);
          const used = getCardChargesUsed(sheet, card);
          const depleted = maxCharges > 0 && used >= maxCharges;
          const isPinned = pinnedCardId === card.id;
          const isShown = activeCardId === card.id;

          return (
            <div
              key={card.id}
              className="relative"
              onMouseEnter={() => setHoverCardId(card.id)}
              onMouseLeave={() => setHoverCardId((cur) => (cur === card.id ? null : cur))}
            >
              <button
                type="button"
                data-pinned={isPinned ? 'true' : 'false'}
                aria-expanded={isShown}
                onClick={() => setPinnedCardId((cur) => (cur === card.id ? null : card.id))}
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

              {isShown ? (
                <div
                  role="dialog"
                  aria-label={card.titulo}
                  className="animate-dossier-in fixed bottom-20 left-1/2 z-40 -translate-x-1/2 sm:absolute sm:bottom-[44px] sm:left-0 sm:translate-x-0"
                >
                  <div className="flex flex-col overflow-hidden rounded-[8px] shadow-[0_18px_40px_rgba(0,0,0,0.65),0_0_0_1px_rgba(0,0,0,0.45)]">
                    <div className="h-[336px] w-[240px] shrink-0 overflow-hidden bg-paper">
                      <CardFace card={card} displaySize="poker" chargesUsed={used} />
                    </div>
                    {isPinned && (maxCharges > 0 || isParty) ? (
                      <div className="flex items-center justify-between gap-2 border-t border-line bg-void px-3 py-2 text-[13px]">
                        <span className="font-ui font-medium text-ink-muted">
                          {isParty ? 'Grupo' : 'Cargas'}
                        </span>
                        {maxCharges > 0 ? (
                          <ChargePips
                            title={card.titulo}
                            max={maxCharges}
                            used={used}
                            editable={canEditOperational}
                            onToggle={(idx) => handleToggleCardCharge(card, idx)}
                            tone={isParty ? 'brass' : 'ink'}
                          />
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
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

      {/* Notas livres de equipamento (discreto, sem poluir os botões R3) */}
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
