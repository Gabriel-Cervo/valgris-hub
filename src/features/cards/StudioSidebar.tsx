import React from 'react';
import { Check, CheckSquare, Copy, Download, Eye, EyeOff, FileCode2, Pencil, Plus, Search, Square, Trash2, Upload, X } from 'lucide-react';
import type { CampaignState, CardData, CardSize, CardType, ConditionCategory, ElementType } from '../../types';
import { ELEMENT_PALETTES } from './palettes';
import { getCardOwnerLabel } from './cardLogic';
import type { TentCardItem } from './TentCardsSheet';
import type { MesaSubTab, StudioTabId } from './studio-shared';

interface StudioSidebarProps {
  sheets: CampaignState['sheets'];
  onCreateCard: (defaultType: CardType, defaultSize: CardSize) => void;
  onEditCard: (card: CardData) => void;
  onDuplicateCard: (card: CardData) => void;
  onDeleteCard: (card: CardData) => void;
  onToggleVisibility: (card: CardData) => void;
  onOpenImportMarkdown: () => void;
  activeTab: StudioTabId;
  selectedIds: Set<string>;
  conditionFilter: ConditionCategory | "all";
  setConditionFilter: React.Dispatch<React.SetStateAction<ConditionCategory | "all">>;
  mesaSubTab: MesaSubTab;
  allTentItems: TentCardItem[];
  selectedTentIds: Set<string>;
  setSelectedTentIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  elementFilter: "all" | ElementType;
  setElementFilter: React.Dispatch<React.SetStateAction<"all" | ElementType>>;
  copiedId: string | null;
  jsonInputRef: React.RefObject<HTMLInputElement>;
  activeCardType: CardType | null;
  activeDeckSize: CardSize;
  isDeckEditableView: boolean;
  conditionCounts: { all: number; essencial: number; lesao: number; trauma: number; };
  tabCards: CardData[];
  selectedTabCards: CardData[];
  handleCardRowClick: (card: CardData, e: React.MouseEvent) => void;
  selectAllVisible: () => void;
  clearAllVisible: () => void;
  handleCopyCardMd: (card: CardData) => void;
  handleExportJson: () => void;
  handleImportJson: (file: File | undefined) => void;
}

/** Painel lateral do Ateliê: fila de cartas da aba (busca, filtros, seleção, ações por carta) e backup JSON. */
export const StudioSidebar: React.FC<StudioSidebarProps> = ({
  sheets,
  onCreateCard,
  onEditCard,
  onDuplicateCard,
  onDeleteCard,
  onToggleVisibility,
  onOpenImportMarkdown,
  activeTab,
  selectedIds,
  conditionFilter,
  setConditionFilter,
  mesaSubTab,
  allTentItems,
  selectedTentIds,
  setSelectedTentIds,
  searchQuery,
  setSearchQuery,
  elementFilter,
  setElementFilter,
  copiedId,
  jsonInputRef,
  activeCardType,
  activeDeckSize,
  isDeckEditableView,
  conditionCounts,
  tabCards,
  selectedTabCards,
  handleCardRowClick,
  selectAllVisible,
  clearAllVisible,
  handleCopyCardMd,
  handleExportJson,
  handleImportJson,
}) => (
  <aside className="no-print w-80 shrink-0 border-r-[3px] border-z-rule bg-z-black flex flex-col max-h-[calc(100dvh-7.5rem-var(--app-top-h))] sticky top-[calc(7.5rem+var(--app-top-h))]">
    {isDeckEditableView && activeCardType ? (
      <>
        <div className="p-3 border-b-[2px] border-z-rule space-y-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onCreateCard(activeCardType, activeDeckSize)}
              className="z-btn ctl-md flex-1 gap-1.5"
            >
              <Plus size={13} aria-hidden="true" />
              <span>Nova carta</span>
            </button>
            <button
              type="button"
              onClick={onOpenImportMarkdown}
              className="z-btn ctl-md gap-1.5"
              title="Colar bloco ```card do Obsidian"
            >
              <FileCode2 size={13} aria-hidden="true" />
              <span>Colar</span>
            </button>
          </div>

          <div className="relative">
            <Search
              size={13}
              aria-hidden="true"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-z-ink3 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Filtrar fila de impressão"
              placeholder="Filtrar fila…"
              className="z-input w-full pl-8 pr-6 py-1.5 text-[13px]"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar filtro da fila"
                className="no-hit absolute right-1.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center text-z-ink3 [@media(hover:hover)_and_(pointer:fine)]:hover:text-z-paper"
              >
                <X size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {activeTab === 'condicoes' ? (
            <div className="grid grid-cols-4 border-[2px] border-z-rule divide-x-[2px] divide-z-rule bg-z-black text-[13px]">
              {(
                [
                  { id: 'all', label: `All ${conditionCounts.all}` },
                  { id: 'essencial', label: `Ess ${conditionCounts.essencial}` },
                  { id: 'lesao', label: `Les ${conditionCounts.lesao}` },
                  { id: 'trauma', label: `Tra ${conditionCounts.trauma}` },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setConditionFilter(cat.id)}
                  className={`py-1 font-anton tabular-nums ${
                    conditionFilter === cat.id
                      ? 'bg-z-app text-z-black'
                      : 'text-z-ink3 [@media(hover:hover)_and_(pointer:fine)]:hover:text-z-paper'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 text-[13px]">
            <select
              value={elementFilter}
              onChange={(e) =>
                setElementFilter(e.target.value as 'all' | ElementType)
              }
              aria-label="Filtrar elemento na fila"
              className="z-input px-2 py-1 text-[13px]"
            >
              <option value="all">Todos elementos</option>
              {Object.values(ELEMENT_PALETTES).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectAllVisible}
                className="z-btn-ghost px-1 text-z-ink2"
              >
                Todas
              </button>
              <span className="text-z-ink3" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={clearAllVisible}
                className="z-btn-ghost px-1"
              >
                Limpar
              </button>
            </div>
          </div>
        </div>

        {/* Queue list */}
        <div className="flex-1 overflow-y-auto divide-y-[2px] divide-z-rule">
          {tabCards.map((card) => {
            const checked = selectedIds.has(card.id);
            const palette = ELEMENT_PALETTES[card.elemento];
            const isHidden = card.visibility === 'dm_only' || card.hidden;
            return (
              <div
                key={card.id}
                className={`px-3 py-2 flex items-start gap-2 ${
                  checked
                    ? 'bg-surface'
                    : '[@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => handleCardRowClick(card, e)}
                  className={`mt-0.5 shrink-0 ${
                    checked ? 'text-z-app' : 'text-z-ink3'
                  }`}
                  aria-label={
                    checked
                      ? `Remover ${card.titulo} da fila`
                      : `Adicionar ${card.titulo} à fila`
                  }
                >
                  {checked ? (
                    <CheckSquare size={15} aria-hidden="true" />
                  ) : (
                    <Square size={15} aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => handleCardRowClick(card, e)}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 shrink-0"
                      style={{ backgroundColor: palette.uiAccent }}
                    />
                    <span className="font-anton text-[14px] text-z-paper truncate">
                      {card.titulo}
                    </span>
                  </div>
                  <div className="text-[13px] text-z-ink3 truncate">
                    {getCardOwnerLabel(card, sheets)}
                    {isHidden ? ' · Só DM' : ''}
                  </div>
                </button>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleVisibility(card)}
                    aria-label={
                      isHidden
                        ? `Liberar ${card.titulo}`
                        : `Ocultar ${card.titulo}`
                    }
                    title={
                      isHidden
                        ? 'Oculta (Só DM) — liberar na mesa'
                        : 'Visível na mesa — ocultar'
                    }
                    className={`z-btn-ghost p-1 ${
                      isHidden ? 'text-z-app2' : 'text-z-ink3'
                    }`}
                  >
                    {isHidden ? (
                      <EyeOff size={13} aria-hidden="true" />
                    ) : (
                      <Eye size={13} aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditCard(card)}
                    aria-label={`Editar ${card.titulo}`}
                    title="Editar"
                    className="z-btn-ghost p-1"
                  >
                    <Pencil size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyCardMd(card)}
                    aria-label={`Copiar bloco card de ${card.titulo}`}
                    title="Copiar ```card"
                    className="z-btn-ghost p-1"
                  >
                    {copiedId === card.id ? (
                      <Check size={13} aria-hidden="true" className="text-z-app" />
                    ) : (
                      <Copy size={13} aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateCard(card)}
                    aria-label={`Duplicar ${card.titulo}`}
                    title="Duplicar"
                    className="z-btn-ghost ctl-sm"
                  >
                    2×
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCard(card)}
                    aria-label={`Excluir ${card.titulo}`}
                    title="Excluir"
                    className="z-btn-ghost p-1 [@media(hover:hover)_and_(pointer:fine)]:hover:text-z-app2"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
          {tabCards.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-z-ink3">
              Nenhuma carta nesta categoria.
            </div>
          ) : null}
        </div>

        {/* Sidebar Footer: JSON backup */}
        <div className="p-3 border-t-[2px] border-z-rule flex items-center justify-between gap-2 text-[13px]">
          <span className="text-z-ink3 tabular-nums">
            {selectedTabCards.length}/{tabCards.length} na fila
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportJson}
              title="Exportar baralho JSON"
              className="z-btn ctl-sm gap-1"
            >
              <Download size={12} aria-hidden="true" />
              <span>JSON</span>
            </button>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              title="Importar baralho JSON"
              className="z-btn ctl-sm gap-1"
            >
              <Upload size={12} aria-hidden="true" />
              <span>Importar</span>
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => handleImportJson(e.target.files?.[0])}
            />
          </div>
        </div>
      </>
    ) : activeTab === 'mesa' && mesaSubTab === 'tents' ? (
      <div className="p-4 space-y-3">
        <div className="font-anton text-[18px] text-z-app">
          Cavaletes na fila A4
        </div>
        <p className="text-[13px] text-z-ink3 leading-[1.45]">
          Sincronizados ao vivo com as fichas atuais do grupo.
        </p>
        <div className="border-t-[2px] border-z-rule divide-y-[2px] divide-z-rule">
          {allTentItems.map((item) => {
            const checked = selectedTentIds.has(item.id);
            const label =
              item.kind === 'membrana'
                ? 'Membrana e Contagem (1–5)'
                : item.character?.apelido
                  ? `${item.character.apelido} (${item.character.nome})`
                  : item.character?.nome ?? item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setSelectedTentIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(item.id)) next.delete(item.id);
                    else next.add(item.id);
                    return next;
                  })
                }
                className={`w-full flex items-center gap-2.5 px-2 py-2.5 text-left text-[13px] ${
                  checked ? 'text-z-paper' : 'text-z-ink3'
                }`}
              >
                {checked ? (
                  <CheckSquare
                    size={15}
                    aria-hidden="true"
                    className="text-z-app shrink-0"
                  />
                ) : (
                  <Square size={15} aria-hidden="true" className="shrink-0" />
                )}
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    ) : (
      <div className="p-4 space-y-2 text-[13px] text-z-ink2">
        <div className="font-anton text-[18px] text-z-app">
          {activeTab === 'castelo'
            ? 'Prancha A4 da Base'
            : 'Pocketmod OP2 Beta 1.2'}
        </div>
        <p className="text-z-ink3 leading-[1.5]">
          {activeTab === 'castelo'
            ? 'A prancha A4 reflete automaticamente o Tesouro (pratas), Atenção, Dado de Suprimento, Alas Ativas e os 22 Arcanos Maiores da campanha.'
            : 'Guia de bolso dobrável de 8 páginas A7 em 1 única folha A4 — sem necessidade de grampeador.'}
        </p>
      </div>
    )}
  </aside>
);
