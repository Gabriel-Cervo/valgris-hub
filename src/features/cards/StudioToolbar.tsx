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
    <div className="no-print border-b-[3px] border-z-rule bg-z-black px-4 sm:px-6">
      {/* Row 1: 5 Valgris Press Tabs + Print CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[2px] border-z-rule py-2">
        <nav
          ref={tabStripRef}
          aria-label="Módulos do Ateliê Valgris Press"
          className="scroll-strip flex items-center gap-1.5 overflow-x-auto"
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
                className={`z-btn ctl-md shrink-0 gap-1.5 ${active ? 'is-active' : ''}`}
              >
                <span className="hidden xl:inline">{tab.label}</span>
                <span className="xl:hidden">{tab.short}</span>
                {badgeCount !== undefined && badgeCount > 0 ? (
                  <span className={`tabular-nums text-[13px] ${active ? 'text-z-black' : 'text-z-ink3'}`}>
                    {badgeCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 relative">
          <button
            type="button"
            onClick={() => setShowPreflight((v) => !v)}
            className="z-btn-ghost ctl-md gap-1.5"
            title="Dicas de impressão A4 em escala 100%"
          >
            <HelpCircle size={14} aria-hidden="true" />
            <span className="hidden sm:inline">Preflight A4</span>
          </button>

          <span className="text-[13px] tabular-nums text-z-ink2 border-l-[2px] border-z-rule pl-2.5">
            {formatSheetCount(totalA4Sheets)}
          </span>

          <button
            type="button"
            disabled={totalA4Sheets === 0}
            onClick={handlePrint}
            className="z-btn-primary ctl-md gap-1.5"
          >
            <Printer size={14} aria-hidden="true" />
            <span>Imprimir / Salvar PDF A4</span>
          </button>

          {showPreflight ? (
            <div className="z-panel z-panel--shadow absolute right-0 top-12 z-50 w-80 p-4 text-[13px] space-y-2.5 text-z-ink2">
              <div className="flex items-center justify-between border-b-[2px] border-z-rule pb-2">
                <strong className="font-anton text-[18px] text-z-app">
                  Checklist de impressão A4
                </strong>
                <button
                  type="button"
                  onClick={() => setShowPreflight(false)}
                  aria-label="Fechar checklist"
                  className="z-btn-ghost p-1"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
              <ul className="space-y-1.5 list-disc pl-4 leading-[1.45]">
                <li>
                  Papel <strong className="font-anton text-z-paper">A4</strong>, margens{' '}
                  <strong className="font-anton text-z-paper">Nenhuma (0 mm)</strong> e escala{' '}
                  <strong className="font-anton text-z-paper">100%</strong>.
                </li>
                <li>
                  Ative <strong className="font-anton text-z-paper">Gráficos de fundo</strong> no diálogo do navegador.
                </li>
                <li>
                  No modo <strong className="font-anton text-z-paper">Duplex Espelhado</strong>, use virada pela{' '}
                  <strong className="font-anton text-z-paper">borda longa</strong>.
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
            className="z-btn ctl-sm gap-1.5"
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
            <div className="inline-flex border-[2px] border-z-rule divide-x-[2px] divide-z-rule bg-z-black">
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
                  className={`px-2.5 py-1 font-anton text-[13px] ${
                    castleView === opt.id
                      ? 'bg-z-app text-z-black'
                      : 'text-z-ink3 [@media(hover:hover)_and_(pointer:fine)]:hover:text-z-paper'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : null}

          {activeTab === 'mesa' ? (
            <div className="inline-flex border-[2px] border-z-rule divide-x-[2px] divide-z-rule bg-z-black">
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
                  className={`px-2.5 py-1 font-anton text-[13px] ${
                    mesaSubTab === opt.id
                      ? 'bg-z-app text-z-black'
                      : 'text-z-ink3 [@media(hover:hover)_and_(pointer:fine)]:hover:text-z-paper'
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
              className="inline-flex border-[2px] border-z-rule divide-x-[2px] divide-z-rule bg-z-black"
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
                  className={`px-2.5 py-1 font-anton text-[13px] whitespace-nowrap ${
                    printSettings.mode === m.id
                      ? 'bg-z-app text-z-black'
                      : 'text-z-ink3 [@media(hover:hover)_and_(pointer:fine)]:hover:text-z-paper'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          ) : null}

          {activeTab === 'condicoes' ? (
            <div className="inline-flex border-[2px] border-z-rule divide-x-[2px] divide-z-rule bg-z-black">
              {(['poker', 'mini'] as CardSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setConditionSize(sz)}
                  className={`px-2.5 py-1 font-anton text-[13px] ${
                    conditionSize === sz
                      ? 'bg-z-app text-z-black'
                      : 'text-z-ink3 [@media(hover:hover)_and_(pointer:fine)]:hover:text-z-paper'
                  }`}
                >
                  {sz === 'poker' ? 'Poker' : 'Mini'}
                </button>
              ))}
            </div>
          ) : null}

          {activeTab === 'rituais' ? (
            <div className="inline-flex border-[2px] border-z-rule divide-x-[2px] divide-z-rule bg-z-black">
              {(['tarot', 'poker'] as CardSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setRitualSize(sz)}
                  className={`px-2.5 py-1 font-anton text-[13px] ${
                    ritualSize === sz
                      ? 'bg-z-app text-z-black'
                      : 'text-z-ink3 [@media(hover:hover)_and_(pointer:fine)]:hover:text-z-paper'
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
              className="z-btn ctl-sm gap-1.5"
            >
              <Scissors size={13} aria-hidden="true" />
              <span>Marcas de corte</span>
            </button>
          ) : null}

          {isDeckMode && printSettings.mode === 'duplex' ? (
            <div
              role="group"
              aria-label="Calibração fina do verso em milímetros"
              className="inline-flex flex-wrap items-center gap-1.5 border-[2px] border-z-rule bg-z-black px-2 py-1 font-typewriter text-[13px] text-z-ink2"
              title="Compensa o desvio de 1–2 mm da impressora doméstica nas folhas de verso"
            >
              <span className="text-z-ink3">Verso</span>
              {(
                [
                  ['duplexOffsetX', 'X'],
                  ['duplexOffsetY', 'Y'],
                ] as const
              ).map(([field, axis]) => {
                const val = printSettings[field] ?? 0;
                const step = (delta: number) =>
                  setPrintSettings((p) => {
                    const next = Math.round(((p[field] ?? 0) + delta) * 2) / 2;
                    return { ...p, [field]: Math.max(-3, Math.min(3, next)) };
                  });
                return (
                  <span key={field} className="inline-flex items-center gap-1 tabular-nums">
                    <span className="font-anton text-z-paper">{axis}</span>
                    <button
                      type="button"
                      onClick={() => step(-0.5)}
                      aria-label={`Deslocar verso ${axis} em menos 0,5 mm`}
                      className="z-btn h-6 w-6 p-0 text-[12px]"
                    >
                      −
                    </button>
                    <span className="min-w-[3.2rem] text-center text-z-app">
                      {val > 0 ? `+${val}` : val}mm
                    </span>
                    <button
                      type="button"
                      onClick={() => step(0.5)}
                      aria-label={`Deslocar verso ${axis} em mais 0,5 mm`}
                      className="z-btn h-6 w-6 p-0 text-[12px]"
                    >
                      +
                    </button>
                  </span>
                );
              })}
            </div>
          ) : null}

          {activeTab === 'castelo' && (castleView === 'prancha' || castleView === 'ambos') ? (
            <button
              type="button"
              onClick={() => setPrintSettings((p) => ({ ...p, inkSaver: !p.inkSaver }))}
              aria-pressed={Boolean(printSettings.inkSaver)}
              className={`z-btn ctl-sm ${printSettings.inkSaver ? 'is-active' : ''}`}
              title="Inverte o fundo escuro da Prancha da Base para economizar tinta em impressora caseira"
            >
              Econômico
            </button>
          ) : null}

          {isDeckMode ? (
            <button
              type="button"
              onClick={() => setPrintSettings((p) => ({ ...p, bleed: !p.bleed }))}
              aria-pressed={printSettings.bleed}
              className="z-btn ctl-sm gap-1.5"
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
              className="z-btn ctl-sm gap-1.5"
              title="Inspecionar verso das cartas na prévia"
            >
              <FlipHorizontal2 size={13} aria-hidden="true" />
              <span>{previewSide === 'front' ? 'Ver versos' : 'Ver frentes'}</span>
            </button>
          ) : null}
        </div>

        <div className="inline-flex items-center border-[2px] border-z-rule divide-x-[2px] divide-z-rule bg-z-black">
          <button
            type="button"
            onClick={() => stepZoom(-0.08)}
            aria-label="Diminuir zoom"
            className="px-2 py-1 text-z-ink2 [@media(hover:hover)_and_(pointer:fine)]:hover:text-z-paper"
          >
            <Minus size={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleFitZoom}
            className="inline-flex items-center gap-1 px-2.5 py-1 font-anton tabular-nums text-z-paper"
            title="Ajustar folha A4 à janela"
          >
            <Maximize2 size={12} aria-hidden="true" className="text-z-ink3" />
            <span>{Math.round(previewZoom * 100)}%</span>
          </button>
          <button
            type="button"
            onClick={() => stepZoom(0.08)}
            aria-label="Aumentar zoom"
            className="px-2 py-1 text-z-ink2 [@media(hover:hover)_and_(pointer:fine)]:hover:text-z-paper"
          >
            <Plus size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
