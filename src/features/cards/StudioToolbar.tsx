import React from 'react';
import { FlipHorizontal2, HelpCircle, Maximize2, Minus, PanelLeftClose, PanelLeftOpen, Plus, Printer, Scissors, X } from 'lucide-react';
import type { CardSize, ElementType, PrintMode, PrintSettings } from '../../types';
import { useScrollStrip } from '../../lib/useScrollStrip';
import { type StudioTabId, type CastleViewMode, type MesaSubTab, STUDIO_TABS, formatSheetCount } from './studio-shared';

interface StudioToolbarProps {
  activeTab: StudioTabId;
  setActiveTab: React.Dispatch<React.SetStateAction<StudioTabId>>;
  conditionSize: CardSize;
  setConditionSize: React.Dispatch<React.SetStateAction<CardSize>>;
  ritualSize: CardSize;
  setRitualSize: React.Dispatch<React.SetStateAction<CardSize>>;
  castleView: CastleViewMode;
  setCastleView: React.Dispatch<React.SetStateAction<CastleViewMode>>;
  mesaSubTab: MesaSubTab;
  setMesaSubTab: React.Dispatch<React.SetStateAction<MesaSubTab>>;
  printSettings: PrintSettings;
  setPrintSettings: React.Dispatch<React.SetStateAction<PrintSettings>>;
  previewZoom: number;
  previewSide: "front" | "back";
  setPreviewSide: React.Dispatch<React.SetStateAction<"front" | "back">>;
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  setElementFilter: React.Dispatch<React.SetStateAction<"all" | ElementType>>;
  showPreflight: boolean;
  setShowPreflight: React.Dispatch<React.SetStateAction<boolean>>;
  tabSelectedCounts: Record<StudioTabId, number>;
  totalA4Sheets: number;
  isDeckMode: boolean;
  handleFitZoom: () => void;
  stepZoom: (delta: number) => void;
  handlePrint: () => void;
}

/** Barra de ferramentas do Ateliê: as 5 abas de impressão, modo de impressão, marcas de corte, sangria, verso e zoom. */
export const StudioToolbar: React.FC<StudioToolbarProps> = ({
  activeTab,
  setActiveTab,
  conditionSize,
  setConditionSize,
  ritualSize,
  setRitualSize,
  castleView,
  setCastleView,
  mesaSubTab,
  setMesaSubTab,
  printSettings,
  setPrintSettings,
  previewZoom,
  previewSide,
  setPreviewSide,
  sidebarOpen,
  setSidebarOpen,
  setSearchQuery,
  setElementFilter,
  showPreflight,
  setShowPreflight,
  tabSelectedCounts,
  totalA4Sheets,
  isDeckMode,
  handleFitZoom,
  stepZoom,
  handlePrint,
}) => {
  const tabStripRef = useScrollStrip<HTMLElement>(activeTab);
  return (
    <div className="no-print border-b border-line bg-canvas px-4">
      {/* Row 1: 5 Valgris Press Tabs + Print CTA (only 1 primary button) */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line-subtle">
        <nav
          ref={tabStripRef}
          aria-label="Módulos do Ateliê Valgris Press"
          className="scroll-strip flex items-center gap-5 overflow-x-auto -mb-px"
        >
          {STUDIO_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const badgeCount = tab.id !== 'mesa' ? tabSelectedCounts[tab.id] : undefined;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearchQuery('');
                  setElementFilter('all');
                }}
                className={`nav-tab-btn inline-flex items-baseline gap-1.5 py-2.5 text-[14px] whitespace-nowrap border-b-2 ${
                  active
                    ? 'border-crimson text-ink font-medium'
                    : 'border-transparent text-ink-muted font-normal'
                }`}
              >
                <span className="hidden xl:inline nav-tab-stable" data-text={tab.label}>
                  {tab.label}
                </span>
                <span className="xl:hidden nav-tab-stable" data-text={tab.short}>
                  {tab.short}
                </span>
                {badgeCount !== undefined && badgeCount > 0 ? (
                  <span className="text-[13px] text-ink-muted tabular-nums">
                    {badgeCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 py-2 relative">
          <button
            type="button"
            onClick={() => setShowPreflight((v) => !v)}
            className="btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium"
            title="Dicas de impressão A4 em escala 100%"
          >
            <HelpCircle size={14} aria-hidden="true" className="text-ink-muted" />
            <span className="hidden sm:inline">Preflight A4</span>
          </button>

          <span className="text-[13px] tabular-nums text-ink-secondary border-l border-line pl-2.5">
            {formatSheetCount(totalA4Sheets)}
          </span>

          <button
            type="button"
            disabled={totalA4Sheets === 0}
            onClick={handlePrint}
            className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium"
          >
            <Printer size={14} aria-hidden="true" />
            <span>Imprimir / Salvar PDF A4</span>
          </button>

          {showPreflight ? (
            <div className="dossier-frame dossier-modal-surface animate-dossier-in absolute right-0 top-12 z-50 w-80 p-4 text-[13px] space-y-2.5 text-ink-secondary">
              <div className="flex items-center justify-between border-b border-line-subtle pb-2">
                <strong className="font-display font-semibold text-[18px] text-ink">
                  Checklist de impressão A4
                </strong>
                <button
                  type="button"
                  onClick={() => setShowPreflight(false)}
                  aria-label="Fechar checklist"
                  className="btn-ghost p-1"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
              <ul className="space-y-1.5 list-disc pl-4 leading-[1.45]">
                <li>
                  Papel <strong className="font-medium text-ink">A4</strong>, margens{' '}
                  <strong className="font-medium text-ink">Nenhuma (0 mm)</strong> e escala{' '}
                  <strong className="font-medium text-ink">100%</strong>.
                </li>
                <li>
                  Ative <strong className="font-medium text-ink">Gráficos de fundo</strong> no diálogo do navegador.
                </li>
                <li>
                  No modo <strong className="font-medium text-ink">Duplex Espelhado</strong>, use virada pela{' '}
                  <strong className="font-medium text-ink">borda longa</strong>.
                </li>
                <li>
                  A barra superior e a fila lateral do Valgris Hub são ocultadas ao imprimir.
                </li>
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      {/* Row 2: Print Mode, Marks, Bleed, Sub-mode & Zoom */}
      <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium"
            title={sidebarOpen ? 'Recolher fila de cartas' : 'Abrir fila de cartas'}
          >
            {sidebarOpen ? (
              <PanelLeftClose size={14} aria-hidden="true" />
            ) : (
              <PanelLeftOpen size={14} aria-hidden="true" />
            )}
            <span className="hidden md:inline">Fila</span>
          </button>

          {activeTab === 'castelo' ? (
            <div className="inline-flex rounded-[2px] border border-line divide-x divide-line bg-void">
              {(
                [
                  { id: 'alas', label: 'Cartas de Alas' },
                  { id: 'prancha', label: 'Prancha A4' },
                  { id: 'ambos', label: 'Ambos' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCastleView(opt.id)}
                  className={`px-2.5 py-1 font-medium ${
                    castleView === opt.id
                      ? 'bg-crimson-wash text-ink'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : null}

          {activeTab === 'mesa' ? (
            <div className="inline-flex rounded-[2px] border border-line divide-x divide-line bg-void">
              {(
                [
                  { id: 'pocketmod', label: 'Pocketmod OP2' },
                  { id: 'boatos', label: 'Boatos (Mini)' },
                  { id: 'tents', label: 'Cavaletes (Tent)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMesaSubTab(opt.id)}
                  className={`px-2.5 py-1 font-medium ${
                    mesaSubTab === opt.id
                      ? 'bg-crimson-wash text-ink'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : null}

          {isDeckMode ? (
            <div
              role="group"
              aria-label="Modo de impressão A4"
              className="inline-flex rounded-[2px] border border-line divide-x divide-line bg-void"
            >
              {(
                [
                  { id: 'sleeve', label: 'Só Frente' },
                  { id: 'gutter', label: 'Gutter Fold' },
                  { id: 'duplex', label: 'Duplex Espelhado' },
                ] as Array<{ id: PrintMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setPrintSettings((prev) => ({ ...prev, mode: m.id }))
                  }
                  className={`px-2.5 py-1 font-medium whitespace-nowrap ${
                    printSettings.mode === m.id
                      ? 'bg-crimson-wash text-ink'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          ) : null}

          {activeTab === 'condicoes' ? (
            <div className="inline-flex rounded-[2px] border border-line divide-x divide-line bg-void">
              {(['poker', 'mini'] as CardSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setConditionSize(sz)}
                  className={`px-2.5 py-1 font-medium ${
                    conditionSize === sz
                      ? 'bg-surface text-ink'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  {sz === 'poker' ? 'Poker' : 'Mini'}
                </button>
              ))}
            </div>
          ) : null}

          {activeTab === 'rituais' ? (
            <div className="inline-flex rounded-[2px] border border-line divide-x divide-line bg-void">
              {(['tarot', 'poker'] as CardSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setRitualSize(sz)}
                  className={`px-2.5 py-1 font-medium ${
                    ritualSize === sz
                      ? 'bg-surface text-ink'
                      : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                  }`}
                >
                  {sz === 'tarot' ? 'Tarot' : 'Poker'}
                </button>
              ))}
            </div>
          ) : null}

          {isDeckMode || (activeTab === 'mesa' && mesaSubTab === 'tents') ? (
            <button
              type="button"
              onClick={() =>
                setPrintSettings((p) => ({ ...p, cropMarks: !p.cropMarks }))
              }
              aria-pressed={printSettings.cropMarks}
              className={`btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium ${
                printSettings.cropMarks ? 'border-crimson-line bg-crimson-wash text-ink' : ''
              }`}
            >
              <Scissors size={13} aria-hidden="true" />
              <span>Marcas de corte</span>
            </button>
          ) : null}

          {isDeckMode ? (
            <button
              type="button"
              onClick={() => setPrintSettings((p) => ({ ...p, bleed: !p.bleed }))}
              aria-pressed={printSettings.bleed}
              className={`btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium ${
                printSettings.bleed ? 'border-crimson-line bg-crimson-wash text-ink' : ''
              }`}
            >
              <span>Sangria +3 mm</span>
            </button>
          ) : null}

          {isDeckMode && printSettings.mode === 'sleeve' ? (
            <button
              type="button"
              onClick={() =>
                setPreviewSide((s) => (s === 'front' ? 'back' : 'front'))
              }
              className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium"
              title="Inspecionar verso das cartas na prévia"
            >
              <FlipHorizontal2 size={13} aria-hidden="true" className="text-ink-muted" />
              <span>{previewSide === 'front' ? 'Ver versos' : 'Ver frentes'}</span>
            </button>
          ) : null}
        </div>

        <div className="inline-flex items-center rounded-[2px] border border-line divide-x divide-line bg-void">
          <button
            type="button"
            onClick={() => stepZoom(-0.08)}
            aria-label="Diminuir zoom"
            className="px-2 py-1 text-ink-secondary [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
          >
            <Minus size={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleFitZoom}
            className="inline-flex items-center gap-1 px-2.5 py-1 font-medium tabular-nums text-ink"
            title="Ajustar folha A4 à janela"
          >
            <Maximize2 size={12} aria-hidden="true" className="text-ink-muted" />
            <span>{Math.round(previewZoom * 100)}%</span>
          </button>
          <button
            type="button"
            onClick={() => stepZoom(0.08)}
            aria-label="Aumentar zoom"
            className="px-2 py-1 text-ink-secondary [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
          >
            <Plus size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
