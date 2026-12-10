import React, { useEffect, useMemo, useState } from 'react';
import { Coins, Plus, X } from 'lucide-react';
import { ELEMENTS } from '../../lib/op2-rules';
import type { CardData, CharacterSheet, PartyResources, PlayerSheetPatch } from '../../types';
import { InlineMarkdown } from './InlineMarkdown';
import { ChargePips } from './ChargePips';
import { getCardChargesUsed, getCardMaxCharges } from './sheet-utils';
import { pluralize } from './sheet-front-shared';

/** Equipamento, carga, notas e cartas vinculadas do PJ, com o seletor de cartas do mestre e o tesouro do grupo. */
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

export const SheetEquipmentSection: React.FC<SheetEquipmentSectionProps> = ({ sheet, allCards, personalCards, partyCards, resources, canEditOperational, canEditStructural, onUpdateOperational, onUpdateFullSheet, handleToggleCardCharge }) => {
  const [editingEquipment, setEditingEquipment] = useState(false);
  const [equipmentDraft, setEquipmentDraft] = useState(sheet.equipmentNotes);
  const [linkingCard, setLinkingCard] = useState(false);
  const [cardLinkSearch, setCardLinkSearch] = useState('');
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

  // Trocar de ficha fecha formulários e descarta rascunhos
  useEffect(() => {
    setEditingEquipment(false);
    setEquipmentDraft(sheet.equipmentNotes);
    setLinkingCard(false);
     
  }, [sheet.id, sheet.equipmentNotes]);

  return (
    <section
      aria-labelledby="section-equipment"
      className="border-t border-line-strong pt-6"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="section-equipment"
          className="font-display text-[22px] font-semibold leading-tight text-ink"
        >
          Equipamento e cartas
        </h2>
        {canEditStructural ? (
          <button
            type="button"
            onClick={() => setLinkingCard((v) => !v)}
            className="btn-ghost inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[13px] text-ink-secondary"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Vincular carta
          </button>
        ) : null}
      </div>

      {/* Notas de equipamento (botão semântico quando editável) */}
      <div className="mt-3">
        {editingEquipment ? (
          <div className="space-y-2">
            <textarea
              rows={3}
              value={equipmentDraft}
              onChange={(e) => setEquipmentDraft(e.target.value)}
              aria-label="Anotações de equipamento"
              className="dossier-input w-full rounded-[2px] px-3 py-2 text-[14px]"
              placeholder="Itens carregados, armas, mantimentos…"
              autoFocus
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setEditingEquipment(false)}
                className="btn-ghost rounded-[2px] px-2.5 py-1 text-[13px]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateOperational({ equipmentNotes: equipmentDraft });
                  setEditingEquipment(false);
                }}
                className="btn-secondary rounded-[2px] px-3 py-1 text-[13px] font-medium"
              >
                Salvar notas
              </button>
            </div>
          </div>
        ) : canEditOperational ? (
          <button
            type="button"
            onClick={() => {
              setEquipmentDraft(sheet.equipmentNotes);
              setEditingEquipment(true);
            }}
            title="Clique para editar anotações de equipamento"
            className="w-full rounded-[2px] border border-line-subtle bg-surface/60 p-3 text-left text-[14px] leading-[1.55] text-ink-secondary [@media(hover:hover)]:hover:border-line-strong"
          >
            {sheet.equipmentNotes ? (
              <InlineMarkdown text={sheet.equipmentNotes} />
            ) : (
              <span className="italic text-ink-muted">
                Clique para anotar equipamentos carregados…
              </span>
            )}
          </button>
        ) : (
          <div className="border-b border-line-subtle pb-3 text-[14px] leading-[1.55] text-ink-secondary">
            {sheet.equipmentNotes ? (
              <InlineMarkdown text={sheet.equipmentNotes} />
            ) : (
              <span className="italic text-ink-muted">Sem notas de equipamento.</span>
            )}
          </div>
        )}
      </div>

      {/* Seletor DM de vínculo de cartas */}
      {canEditStructural && linkingCard ? (
        <div className="dossier-surface mt-3 p-3">
          <div className="flex items-center justify-between gap-2">
            <input
              type="text"
              value={cardLinkSearch}
              onChange={(e) => setCardLinkSearch(e.target.value)}
              placeholder="Buscar carta de item ou ritual…"
              aria-label="Buscar carta para vincular"
              className="dossier-input min-w-0 flex-1 rounded-[2px] px-2.5 py-1 text-[14px]"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setLinkingCard(false)}
              aria-label="Fechar busca de cartas"
              className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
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
                      ? 'bg-surface-hover font-medium text-ink'
                      : 'text-ink-secondary [@media(hover:hover)]:hover:bg-surface-hover'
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

      {/* Cartas atribuídas ao PJ (separadas por fio 1px, sem subcards) */}
      <div className="mt-3 divide-y divide-line-subtle">
        {personalCards.map((card) => {
          const maxCharges = getCardMaxCharges(card);
          const used = getCardChargesUsed(sheet, card);
          const elem = ELEMENTS[card.elemento];
          const depleted = maxCharges > 0 && used >= maxCharges;

          return (
            <div
              key={card.id}
              className={`border-l-2 py-3 pl-3 ${depleted ? 'opacity-60' : ''}`}
              style={{ borderLeftColor: elem.color }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="truncate text-[14px] font-medium text-ink">
                      {card.titulo}
                    </span>
                    {card.cargas === 'unico' ? (
                      <span className="text-[13px] text-ink-muted">(1 uso)</span>
                    ) : null}
                  </div>
                  {card.custo ? (
                    <div className="text-[13px] text-ink-muted">
                      <InlineMarkdown text={card.custo} />
                    </div>
                  ) : null}
                </div>

                <ChargePips
                  title={card.titulo}
                  max={maxCharges}
                  used={used}
                  editable={canEditOperational}
                  onToggle={(idx) => handleToggleCardCharge(card, idx)}
                  className="pt-0.5"
                />
              </div>
              <p className="mt-1 max-w-[64ch] text-[14px] leading-[1.55] text-ink-secondary">
                <InlineMarkdown text={card.efeito} />
              </p>
            </div>
          );
        })}

        {personalCards.length === 0 ? (
          <p className="py-3 text-[14px] text-ink-muted">
            Nenhuma carta atribuída a este personagem.
          </p>
        ) : null}
      </div>

      {/* Grupo e Tesouro */}
      <div className="mt-4 border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className="font-medium text-ink">Grupo e tesouro</span>
          <span className="tabular-nums inline-flex items-center gap-2 text-ink-secondary">
            <Coins className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
            <span>{pluralize(resources.silver, 'prata', 'pratas')}</span>
            <span className="text-ink-faint" aria-hidden="true">·</span>
            <span>{pluralize(resources.balms, 'bálsamo', 'bálsamos')}</span>
          </span>
        </div>

        {partyCards.length > 0 ? (
          <div className="mt-2 divide-y divide-line-subtle">
            {partyCards.map((card) => {
              const maxCharges = getCardMaxCharges(card);
              const used = getCardChargesUsed(sheet, card);
              return (
                <div
                  key={card.id}
                  className="flex items-center justify-between gap-3 py-2 text-[13px]"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-medium text-ink">{card.titulo}</span>
                    <p className="truncate text-[13px] text-ink-muted">
                      <InlineMarkdown text={card.efeito} />
                    </p>
                  </div>
                  <ChargePips
                    title={card.titulo}
                    max={maxCharges}
                    used={used}
                    editable={canEditOperational}
                    onToggle={(idx) => handleToggleCardCharge(card, idx)}
                    tone="brass"
                  />
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
};
