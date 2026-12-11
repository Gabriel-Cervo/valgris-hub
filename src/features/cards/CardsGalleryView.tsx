import React, { useMemo, useRef, useState } from 'react';
import { useHotkeys } from '../../lib/hotkeys';
import { useScrollStrip } from '../../lib/useScrollStrip';
import { FileCode2, Plus, Search, X } from 'lucide-react';
import type {
  CardData,
  CharacterSheet,
  ElementType,
  UserRole,
} from '../../types';
import { ELEMENT_PALETTES } from './palettes';
import {
  canToggleCardCharges,
  filterGalleryCards,
  formatSheetLabel,
  getCardChargesUsed,
  type GalleryFilterTab,
  type VisibilityFilter,
} from './cardLogic';
import { InteractiveCardTile } from './InteractiveCardTile';
import { CardInspectModal } from './CardInspectModal';
import type { ElementBackStyles } from './RitualCardBack';

interface CardsGalleryViewProps {
  cards: CardData[];
  sheets: CharacterSheet[];
  effectiveRole: UserRole;
  playerSheetId: string | null;
  customRitualBacks?: Partial<Record<ElementType, string>>;
  ritualBackVariants?: ElementBackStyles;
  onToggleCharge: (card: CardData, nextUsed: number) => void;
  onCreateCard?: () => void;
  onOpenImport?: () => void;
  onEditCard?: (card: CardData) => void;
  onDuplicateCard?: (card: CardData) => void;
  onDeleteCard?: (card: CardData) => void;
  onToggleVisibility?: (card: CardData) => void;
  onQuickAssignOwner?: (card: CardData, ownerId: string | null) => void;
  onCopyMarkdown?: (card: CardData) => void;
}

const GALLERY_TABS: Array<{ id: GalleryFilterTab; label: string }> = [
  { id: 'mine', label: 'Minhas' },
  { id: 'group', label: 'Grupo' },
  { id: 'items', label: 'Itens' },
  { id: 'conditions', label: 'Condições' },
  { id: 'rituals', label: 'Rituais' },
  { id: 'rumors_wings', label: 'Boatos e Alas' },
];

const ELEMENTS: Array<{ id: 'all' | ElementType; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'mundano', label: 'Mundano' },
  { id: 'sangue', label: 'Sangue' },
  { id: 'morte', label: 'Morte' },
  { id: 'conhecimento', label: 'Conhecimento' },
  { id: 'energia', label: 'Energia' },
  { id: 'medo', label: 'Medo' },
];

export const CardsGalleryView: React.FC<CardsGalleryViewProps> = ({
  cards,
  sheets,
  effectiveRole,
  playerSheetId,
  customRitualBacks,
  ritualBackVariants,
  onToggleCharge,
  onCreateCard,
  onOpenImport,
  onEditCard,
  onDuplicateCard,
  onDeleteCard,
  onToggleVisibility,
  onQuickAssignOwner,
  onCopyMarkdown,
}) => {
  const isDmView = effectiveRole === 'dm';
  const [activeTab, setActiveTab] = useState<GalleryFilterTab>(
    playerSheetId ? 'mine' : 'items'
  );
  const [dmSelectedPjId, setDmSelectedPjId] = useState<string>(
    sheets[0]?.id ?? ''
  );
  const [elementFilter, setElementFilter] = useState<'all' | ElementType>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('all');
  const [search, setSearch] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  useHotkeys({
    '/': () => searchRef.current?.focus(),
    n: () => {
      if (isDmView && onCreateCard) onCreateCard();
    },
  });
  const [inspectingId, setInspectingId] = useState<string | null>(null);

  const targetSheetId = playerSheetId || (isDmView ? dmSelectedPjId : null);

  const tabCounts = useMemo(() => {
    const out = {} as Record<GalleryFilterTab, number>;
    for (const t of GALLERY_TABS) {
      out[t.id] = filterGalleryCards(cards, {
        tab: t.id,
        element: 'all',
        search: '',
        targetSheetId,
        sheets,
        visibilityFilter: isDmView ? visibilityFilter : 'all',
      }).length;
    }
    return out;
  }, [cards, targetSheetId, sheets, isDmView, visibilityFilter]);

  const visibleCards = useMemo(
    () =>
      filterGalleryCards(cards, {
        tab: activeTab,
        element: elementFilter,
        search,
        targetSheetId,
        sheets,
        visibilityFilter: isDmView ? visibilityFilter : 'all',
      }),
    [
      cards,
      activeTab,
      elementFilter,
      search,
      targetSheetId,
      sheets,
      isDmView,
      visibilityFilter,
    ]
  );

  const inspectingCard = useMemo(
    () => (inspectingId ? cards.find((c) => c.id === inspectingId) ?? null : null),
    [cards, inspectingId]
  );

  const dmHiddenCount = useMemo(
    () => cards.filter((c) => c.visibility === 'dm_only' || c.hidden).length,
    [cards]
  );

  const tabStripRef = useScrollStrip<HTMLDivElement>(activeTab);

  return (
    <div className="no-print mx-auto max-w-[1520px] w-full px-4 py-5 space-y-5">
      {/* 2-Row Editorial Filter Bar (Zero SaaS boxes, zero pills) */}
      <div className="space-y-0">
        {/* Row 1: Category Tabs + Search + DM Primary Action */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-0">
          <div
            ref={tabStripRef}
            role="tablist"
            aria-label="Filtrar cartas por categoria"
            className="scroll-strip flex max-w-full items-center gap-5 overflow-x-auto -mb-px"
          >
            {GALLERY_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`nav-tab-btn relative inline-flex items-baseline gap-1.5 py-2.5 text-[14px] whitespace-nowrap border-b-2 ${
                    active
                      ? 'border-crimson text-ink font-medium'
                      : 'border-transparent text-ink-muted font-normal'
                  }`}
                >
                  <span className="nav-tab-stable" data-text={tab.label}>
                    {tab.label}
                  </span>
                  <span className="text-[13px] text-ink-muted tabular-nums">
                    {tabCounts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-2 flex-1 sm:flex-initial justify-end">
            <div className="relative min-w-[200px] flex-1 sm:w-64 sm:flex-initial">
              <Search
                size={14}
                aria-hidden="true"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
              />
              <input
                ref={searchRef}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Buscar carta"
                aria-keyshortcuts="/"
                placeholder="Buscar carta, regra ou origem…"
                className="dossier-input w-full pl-8 pr-7 py-1.5 text-[13px]"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpar busca"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {isDmView && onOpenImport ? (
              <button
                type="button"
                onClick={onOpenImport}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium"
              >
                <FileCode2 size={14} aria-hidden="true" className="text-ink-muted" />
                <span>Colar card</span>
              </button>
            ) : null}

            {isDmView && onCreateCard ? (
              <button
                type="button"
                onClick={onCreateCard}
                className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium"
              >
                <Plus size={14} aria-hidden="true" />
                <span>Nova carta</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Row 2: Typographic Element Links + PJ Selector / Visibility Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-line-subtle">
          <div
            role="group"
            aria-label="Filtrar por elemento"
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]"
          >
            <span className="text-ink-muted">Elemento:</span>
            {ELEMENTS.map((el) => {
              const active = elementFilter === el.id;
              const palette = el.id !== 'all' ? ELEMENT_PALETTES[el.id] : null;
              return (
                <button
                  key={el.id}
                  type="button"
                  onClick={() => setElementFilter(el.id)}
                  className={`inline-flex items-center gap-1.5 py-0.5 ${
                    active
                      ? 'text-ink font-medium underline underline-offset-[6px] decoration-2 decoration-crimson'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  {palette ? (
                    <span
                      aria-hidden="true"
                      className="w-[6px] h-[6px] rounded-full shrink-0"
                      style={{ backgroundColor: palette.uiAccent }}
                    />
                  ) : null}
                  <span>{el.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {activeTab === 'mine' && !playerSheetId && sheets.length > 0 ? (
              <label className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                <span>Personagem:</span>
                <select
                  value={dmSelectedPjId}
                  onChange={(e) => setDmSelectedPjId(e.target.value)}
                  className="dossier-input px-2.5 py-1 text-[13px]"
                >
                  {sheets.map((s) => (
                    <option key={s.id} value={s.id}>
                      {formatSheetLabel(s)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {isDmView ? (
              <div
                role="group"
                aria-label="Filtrar visibilidade na mesa"
                className="inline-flex items-center rounded-[2px] border border-line divide-x divide-line bg-void text-[13px]"
              >
                <button
                  type="button"
                  onClick={() => setVisibilityFilter('all')}
                  className={`px-2.5 py-1 font-medium ${
                    visibilityFilter === 'all'
                      ? 'bg-surface text-ink'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  Todas
                </button>
                <button
                  type="button"
                  onClick={() => setVisibilityFilter('public')}
                  className={`px-2.5 py-1 font-medium ${
                    visibilityFilter === 'public'
                      ? 'bg-surface text-ink'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  Mesa
                </button>
                <button
                  type="button"
                  onClick={() => setVisibilityFilter('dm_only')}
                  className={`px-2.5 py-1 font-medium tabular-nums ${
                    visibilityFilter === 'dm_only'
                      ? 'bg-brass-wash text-brass'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  Só DM ({dmHiddenCount})
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Título só para leitor de tela: liga o H1 da aba aos H3 das cartas */}
      <h2 className="sr-only" aria-live="polite">
        {visibleCards.length === 1 ? '1 carta encontrada' : `${visibleCards.length} cartas encontradas`}
      </h2>

      {/* Empty State or Cards Grid */}
      {visibleCards.length === 0 ? (
        <div className="py-16 px-6 text-center space-y-2">
          <p className="font-display font-semibold text-[22px] text-ink">
            {activeTab === 'mine' && !targetSheetId
              ? 'Vincule seu personagem em Acesso para ver suas cartas.'
              : 'Nenhuma carta encontrada com os filtros atuais.'}
          </p>
          <p className="text-[14px] text-ink-muted">
            {activeTab === 'mine' && !targetSheetId
              ? 'Explore as abas Grupo, Itens, Condições ou Rituais acima.'
              : 'Limpe a busca ou troque o filtro de elemento.'}
          </p>
          {search || elementFilter !== 'all' || visibilityFilter !== 'all' ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setElementFilter('all');
                setVisibilityFilter('all');
              }}
              className="btn-secondary mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium"
            >
              Limpar filtros
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {visibleCards.map((card) => {
            const chargesUsed = getCardChargesUsed(card, sheets, targetSheetId);
            const canToggle = canToggleCardCharges(
              card,
              effectiveRole,
              playerSheetId,
              sheets
            );
            return (
              <InteractiveCardTile
                key={card.id}
                card={card}
                sheets={sheets}
                chargesUsed={chargesUsed}
                canToggleCharges={canToggle}
                isDmView={isDmView}
                customRitualBacks={customRitualBacks}
                ritualBackVariants={ritualBackVariants}
                onToggleCharge={onToggleCharge}
                onInspect={(c) => setInspectingId(c.id)}
                onEdit={onEditCard}
                onDuplicate={onDuplicateCard}
                onToggleVisibility={onToggleVisibility}
                onCopyMarkdown={onCopyMarkdown}
              />
            );
          })}
        </div>
      )}

      {/* Inspect Modal */}
      {inspectingCard ? (
        <CardInspectModal
          card={inspectingCard}
          sheets={sheets}
          chargesUsed={getCardChargesUsed(inspectingCard, sheets, targetSheetId)}
          canToggleCharges={canToggleCardCharges(
            inspectingCard,
            effectiveRole,
            playerSheetId,
            sheets
          )}
          isDmView={isDmView}
          customRitualBacks={customRitualBacks}
          ritualBackVariants={ritualBackVariants}
          onToggleCharge={onToggleCharge}
          onQuickAssignOwner={onQuickAssignOwner}
          onToggleVisibility={onToggleVisibility}
          onEdit={(c) => {
            setInspectingId(null);
            onEditCard?.(c);
          }}
          onDelete={(c) => {
            setInspectingId(null);
            onDeleteCard?.(c);
          }}
          onClose={() => setInspectingId(null)}
        />
      ) : null}
    </div>
  );
};
