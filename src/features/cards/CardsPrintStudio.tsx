import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useHotkeys } from '../../lib/hotkeys';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FlipHorizontal2,
  HelpCircle,
  Maximize2,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Printer,
  Scissors,
  Search,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CampaignState,
  CardData,
  CardSize,
  CardType,
  ConditionCategory,
  ElementType,
  PrintMode,
  PrintSettings,
} from '../../types';
import { exportCardToMarkdown } from '../../lib/obsidian-exporter';
import { ELEMENT_PALETTES } from './palettes';
import { A4_HEIGHT_MM, A4_WIDTH_MM, countPrintSheets } from './printLayout';
import {
  buildBaseBoardDataFromState,
  buildCharacterTentDataFromSheet,
  getCardOwnerLabel,
} from './cardLogic';
import { PrintDeckSheets } from './PrintDeckSheets';
import { CastleBaseBoardSheet } from './CastleBaseBoardSheet';
import { PocketmodSheet } from './PocketmodSheet';
import { TentCardsSheet, type TentCardItem } from './TentCardsSheet';
import { RitualBackCustomizer } from './RitualBackCustomizer';
import type { BackStyleChoice, ElementBackStyles } from './RitualCardBack';

export type StudioTabId = 'itens' | 'condicoes' | 'rituais' | 'castelo' | 'mesa';
type CastleViewMode = 'alas' | 'prancha' | 'ambos';
type MesaSubTab = 'pocketmod' | 'boatos' | 'tents';

const STUDIO_TABS: Array<{ id: StudioTabId; label: string; short: string }> = [
  { id: 'itens', label: 'Itens e Consumíveis', short: 'Itens' },
  { id: 'condicoes', label: 'Condições e Traumas', short: 'Condições' },
  { id: 'rituais', label: 'Rituais', short: 'Rituais' },
  { id: 'castelo', label: 'Castelo de Valgris', short: 'Castelo' },
  { id: 'mesa', label: 'Mesa e Bolso', short: 'Mesa' },
];

const pluralRules = new Intl.PluralRules('pt-BR');

function formatSheetCount(count: number): string {
  return pluralRules.select(count) === 'one'
    ? `${count} folha A4`
    : `${count} folhas A4`;
}

interface CardsPrintStudioProps {
  campaignState: CampaignState;
  customRitualBacks: Partial<Record<ElementType, string>>;
  ritualBackVariants: ElementBackStyles;
  onSetCustomBack: (el: ElementType, dataUrl: string | undefined) => void;
  onSetBackVariant: (el: ElementType, variant: BackStyleChoice) => void;
  onSetAllBackVariants: (variant: BackStyleChoice) => void;
  onCreateCard: (defaultType: CardType, defaultSize: CardSize) => void;
  onEditCard: (card: CardData) => void;
  onDuplicateCard: (card: CardData) => void;
  onDeleteCard: (card: CardData) => void;
  onToggleVisibility: (card: CardData) => void;
  onOpenImportMarkdown: () => void;
  onImportJsonCards: (cards: CardData[]) => void;
}

export const CardsPrintStudio: React.FC<CardsPrintStudioProps> = ({
  campaignState,
  customRitualBacks,
  ritualBackVariants,
  onSetCustomBack,
  onSetBackVariant,
  onSetAllBackVariants,
  onCreateCard,
  onEditCard,
  onDuplicateCard,
  onDeleteCard,
  onToggleVisibility,
  onOpenImportMarkdown,
  onImportJsonCards,
}) => {
  const { cards, sheets } = campaignState;

  const [activeTab, setActiveTab] = useState<StudioTabId>('itens');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(cards.map((c) => c.id))
  );

  const knownCardIdsRef = useRef<Set<string>>(new Set(cards.map((c) => c.id)));
  useEffect(() => {
    const added: string[] = [];
    for (const c of cards) {
      if (!knownCardIdsRef.current.has(c.id)) {
        added.push(c.id);
        knownCardIdsRef.current.add(c.id);
      }
    }
    if (added.length > 0) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        added.forEach((id) => next.add(id));
        return next;
      });
    }
  }, [cards]);

  const [conditionSize, setConditionSize] = useState<CardSize>('poker');
  const [conditionFilter, setConditionFilter] = useState<'all' | ConditionCategory>('all');
  const [ritualSize, setRitualSize] = useState<CardSize>('tarot');
  const [castleView, setCastleView] = useState<CastleViewMode>('alas');
  const [mesaSubTab, setMesaSubTab] = useState<MesaSubTab>('pocketmod');

  const allTentItems = useMemo<TentCardItem[]>(() => {
    const pjs: TentCardItem[] = sheets.map((s) => ({
      id: s.id,
      kind: 'pj',
      character: buildCharacterTentDataFromSheet(s),
    }));
    return [...pjs, { id: 'tent-membrana-contagem', kind: 'membrana' }];
  }, [sheets]);

  const [selectedTentIds, setSelectedTentIds] = useState<Set<string>>(
    () => new Set(allTentItems.map((t) => t.id))
  );

  const baseBoardData = useMemo(
    () => buildBaseBoardDataFromState(campaignState),
    [campaignState]
  );

  const [printSettings, setPrintSettings] = useState<PrintSettings>({
    mode: 'sleeve',
    cropMarks: true,
    bleed: false,
  });
  const [previewZoom, setPreviewZoom] = useState<number>(0.7);
  const [previewSide, setPreviewSide] = useState<'front' | 'back'>('front');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [elementFilter, setElementFilter] = useState<'all' | ElementType>('all');
  const [lastClickedId, setLastClickedId] = useState<string | null>(null);
  const [showPreflight, setShowPreflight] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onBeforePrint = () => {
      if (printSettings.mode === 'sleeve' && previewSide === 'back') {
        setPreviewSide('front');
      }
    };
    window.addEventListener('beforeprint', onBeforePrint);
    return () => window.removeEventListener('beforeprint', onBeforePrint);
  }, [printSettings.mode, previewSide]);

  useEffect(() => {
    if (printSettings.mode !== 'sleeve') {
      setPreviewSide('front');
    }
  }, [printSettings.mode]);

  const activeCardType: CardType | null = useMemo(() => {
    if (activeTab === 'itens') return 'item';
    if (activeTab === 'condicoes') return 'condicao';
    if (activeTab === 'rituais') return 'ritual';
    if (activeTab === 'castelo') return 'ala';
    if (activeTab === 'mesa' && mesaSubTab === 'boatos') return 'boato';
    return null;
  }, [activeTab, mesaSubTab]);

  const activeDeckSize: CardSize = useMemo(() => {
    if (activeTab === 'itens') return 'poker';
    if (activeTab === 'condicoes') return conditionSize;
    if (activeTab === 'rituais') return ritualSize;
    if (activeTab === 'castelo') return 'tarot';
    return 'mini';
  }, [activeTab, conditionSize, ritualSize]);

  const isDeckEditableView = Boolean(
    activeCardType && !(activeTab === 'castelo' && castleView === 'prancha')
  );

  const conditionCounts = useMemo(() => {
    const counts = { all: 0, essencial: 0, lesao: 0, trauma: 0 };
    for (const c of cards) {
      if (c.tipo !== 'condicao') continue;
      counts.all += 1;
      if (c.categoriaCondicao === 'essencial') counts.essencial += 1;
      else if (c.categoriaCondicao === 'lesao') counts.lesao += 1;
      else if (c.categoriaCondicao === 'trauma') counts.trauma += 1;
    }
    return counts;
  }, [cards]);

  const tabSelectedCounts = useMemo(() => {
    const counts: Record<StudioTabId, number> = {
      itens: 0,
      condicoes: 0,
      rituais: 0,
      castelo: 0,
      mesa: 0,
    };
    for (const c of cards) {
      if (!selectedIds.has(c.id)) continue;
      if (c.tipo === 'item') counts.itens += 1;
      else if (c.tipo === 'condicao') counts.condicoes += 1;
      else if (c.tipo === 'ritual') counts.rituais += 1;
      else if (c.tipo === 'ala') counts.castelo += 1;
      else if (c.tipo === 'boato') counts.mesa += 1;
    }
    return counts;
  }, [cards, selectedIds]);

  const tabCards = useMemo(() => {
    if (!activeCardType) return [];
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((c) => {
      if (c.tipo !== activeCardType) return false;
      if (elementFilter !== 'all' && c.elemento !== elementFilter) return false;
      if (
        activeTab === 'condicoes' &&
        conditionFilter !== 'all' &&
        c.categoriaCondicao !== conditionFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${c.titulo} ${c.subtitulo ?? ''} ${c.efeito} ${c.origem ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cards, activeCardType, elementFilter, activeTab, conditionFilter, searchQuery]);

  const selectedTabCards = useMemo(
    () => tabCards.filter((c) => selectedIds.has(c.id)),
    [tabCards, selectedIds]
  );

  const selectedTents = useMemo(
    () => allTentItems.filter((t) => selectedTentIds.has(t.id)),
    [allTentItems, selectedTentIds]
  );

  const totalA4Sheets = useMemo(() => {
    if (activeTab === 'mesa') {
      if (mesaSubTab === 'pocketmod') return 1;
      if (mesaSubTab === 'tents') return Math.ceil(selectedTents.length / 4);
      return countPrintSheets(selectedTabCards.length, 'mini', printSettings.mode);
    }
    if (activeTab === 'castelo') {
      const alaSheets = countPrintSheets(
        selectedTabCards.length,
        'tarot',
        printSettings.mode
      );
      if (castleView === 'prancha') return 1;
      if (castleView === 'ambos') return alaSheets + 1;
      return alaSheets;
    }
    return countPrintSheets(
      selectedTabCards.length,
      activeDeckSize,
      printSettings.mode
    );
  }, [
    activeTab,
    mesaSubTab,
    castleView,
    selectedTabCards.length,
    selectedTents.length,
    activeDeckSize,
    printSettings.mode,
  ]);

  const isDeckMode =
    activeTab === 'itens' ||
    activeTab === 'condicoes' ||
    activeTab === 'rituais' ||
    (activeTab === 'castelo' && castleView !== 'prancha') ||
    (activeTab === 'mesa' && mesaSubTab === 'boatos');

  const handleFitZoom = useCallback(() => {
    const el = stageRef.current;
    const isLandscape = activeTab === 'mesa' && mesaSubTab === 'pocketmod';
    const sheetWpx = (isLandscape ? A4_HEIGHT_MM : A4_WIDTH_MM) * 3.7795;
    const sheetHpx = (isLandscape ? A4_WIDTH_MM : A4_HEIGHT_MM) * 3.7795;
    if (!el) {
      setPreviewZoom(0.7);
      return;
    }
    const availW = Math.max(320, el.clientWidth - 72);
    const availH = Math.max(320, el.clientHeight - (isLandscape ? 140 : 108));
    const fit = Math.min(availW / sheetWpx, availH / sheetHpx);
    const clamped = Math.max(0.45, Math.min(1.15, Math.round(fit * 100) / 100));
    setPreviewZoom(clamped);
  }, [activeTab, mesaSubTab]);

  const stepZoom = useCallback((delta: number) => {
    setPreviewZoom((z) =>
      Math.max(0.45, Math.min(1.25, Math.round((z + delta) * 100) / 100))
    );
  }, []);

  useHotkeys({
    '+': () => stepZoom(0.08),
    '=': () => stepZoom(0.08),
    '-': () => stepZoom(-0.08),
    '0': () => handleFitZoom(),
  });

  const handleCardRowClick = (card: CardData, e: React.MouseEvent) => {
    if (e.shiftKey && lastClickedId) {
      const startIdx = tabCards.findIndex((c) => c.id === lastClickedId);
      const endIdx = tabCards.findIndex((c) => c.id === card.id);
      if (startIdx >= 0 && endIdx >= 0) {
        const [from, to] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
        const targetState = !selectedIds.has(card.id);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          for (let i = from; i <= to; i++) {
            if (targetState) next.add(tabCards[i].id);
            else next.delete(tabCards[i].id);
          }
          return next;
        });
        setLastClickedId(card.id);
        return;
      }
    }

    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(card.id)) next.delete(card.id);
      else next.add(card.id);
      return next;
    });
    setLastClickedId(card.id);
  };

  const selectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      tabCards.forEach((c) => next.add(c.id));
      return next;
    });
  };

  const clearAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      tabCards.forEach((c) => next.delete(c.id));
      return next;
    });
  };

  const handleCopyCardMd = (card: CardData) => {
    navigator.clipboard?.writeText(exportCardToMarkdown(card));
    setCopiedId(card.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      cards,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valgris-press-baralho-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list: CardData[] = Array.isArray(parsed) ? parsed : parsed.cards;
        if (Array.isArray(list) && list.length > 0) {
          onImportJsonCards(list);
          setSelectedIds(new Set(list.map((c) => c.id)));
        }
      } catch {
        alert('Arquivo JSON inválido.');
      }
    };
    reader.readAsText(file);
  };

  const handlePrint = () => {
    if (printSettings.mode === 'sleeve' && previewSide === 'back') {
      setPreviewSide('front');
      requestAnimationFrame(() => window.print());
      return;
    }
    window.print();
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* ================= STUDIO TOOLBAR (NO-PRINT) ================= */}
      <div className="no-print border-b border-line bg-canvas px-4">
        {/* Row 1: 5 Valgris Press Tabs + Print CTA (only 1 primary button) */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line-subtle">
          <nav
            aria-label="Módulos do Ateliê Valgris Press"
            className="flex items-center gap-5 overflow-x-auto -mb-px"
          >
            {STUDIO_TABS.map((tab) => {
              const active = activeTab === tab.id;
              const badgeCount = tab.id !== 'mesa' ? tabSelectedCounts[tab.id] : undefined;
              return (
                <button
                  key={tab.id}
                  type="button"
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

      {/* ================= WORKSPACE: SIDEBAR (NO-PRINT) + A4 STAGE (PRINTABLE) ================= */}
      <div className="flex flex-1 min-h-0">
        {sidebarOpen ? (
          <aside className="no-print w-80 shrink-0 border-r border-line bg-void flex flex-col max-h-[calc(100dvh-11rem)] sticky top-[11rem]">
            {isDeckEditableView && activeCardType ? (
              <>
                <div className="p-3 border-b border-line space-y-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onCreateCard(activeCardType, activeDeckSize)}
                      className="btn-secondary flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium"
                    >
                      <Plus size={13} aria-hidden="true" />
                      <span>Nova carta</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenImportMarkdown}
                      className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium"
                      title="Colar bloco ```card do Obsidian"
                    >
                      <FileCode2 size={13} aria-hidden="true" className="text-ink-muted" />
                      <span>Colar</span>
                    </button>
                  </div>

                  <div className="relative">
                    <Search
                      size={13}
                      aria-hidden="true"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-label="Filtrar fila de impressão"
                      placeholder="Filtrar fila…"
                      className="dossier-input w-full pl-8 pr-6 py-1.5 text-[13px]"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Limpar filtro da fila"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>

                  {activeTab === 'condicoes' ? (
                    <div className="grid grid-cols-4 rounded-[2px] border border-line divide-x divide-line bg-canvas text-[13px]">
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
                          className={`py-1 font-medium tabular-nums ${
                            conditionFilter === cat.id
                              ? 'bg-crimson-wash text-ink'
                              : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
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
                      className="dossier-input px-2 py-1 text-[13px]"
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
                        className="text-ink-secondary [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink font-medium"
                      >
                        Todas
                      </button>
                      <span className="text-ink-faint" aria-hidden="true">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={clearAllVisible}
                        className="text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
                      >
                        Limpar
                      </button>
                    </div>
                  </div>
                </div>

                {/* Dry 1px divided queue list */}
                <div className="flex-1 overflow-y-auto divide-y divide-line-subtle">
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
                            checked ? 'text-crimson-text' : 'text-ink-faint'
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
                              className="w-[6px] h-[6px] rounded-full shrink-0"
                              style={{ backgroundColor: palette.uiAccent }}
                            />
                            <span className="text-[13px] font-medium text-ink truncate">
                              {card.titulo}
                            </span>
                          </div>
                          <div className="text-[13px] text-ink-muted truncate">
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
                            className={`btn-ghost p-1 ${
                              isHidden ? 'text-brass' : 'text-ink-muted'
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
                            className="btn-ghost p-1 text-ink-muted"
                          >
                            <Pencil size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyCardMd(card)}
                            aria-label={`Copiar bloco card de ${card.titulo}`}
                            title="Copiar ```card"
                            className="btn-ghost p-1 text-ink-muted"
                          >
                            {copiedId === card.id ? (
                              <Check size={13} aria-hidden="true" className="text-[#4E9F6E]" />
                            ) : (
                              <Copy size={13} aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateCard(card)}
                            aria-label={`Duplicar ${card.titulo}`}
                            title="Duplicar"
                            className="btn-ghost px-1 py-0.5 text-[13px] font-medium text-ink-muted"
                          >
                            2×
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCard(card)}
                            aria-label={`Excluir ${card.titulo}`}
                            title="Excluir"
                            className="btn-ghost p-1 text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-crimson-text"
                          >
                            <Trash2 size={13} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {tabCards.length === 0 ? (
                    <div className="p-6 text-center text-[13px] text-ink-muted">
                      Nenhuma carta nesta categoria.
                    </div>
                  ) : null}
                </div>

                {/* Sidebar Footer: JSON backup */}
                <div className="p-3 border-t border-line flex items-center justify-between gap-2 text-[13px]">
                  <span className="text-ink-muted tabular-nums">
                    {selectedTabCards.length}/{tabCards.length} na fila
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      title="Exportar baralho JSON"
                      className="btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[13px]"
                    >
                      <Download size={12} aria-hidden="true" />
                      <span>JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => jsonInputRef.current?.click()}
                      title="Importar baralho JSON"
                      className="btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[13px]"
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
                <div className="font-display font-semibold text-[18px] text-ink">
                  Cavaletes na fila A4
                </div>
                <p className="text-[13px] text-ink-muted leading-[1.45]">
                  Sincronizados ao vivo com as fichas atuais do grupo.
                </p>
                <div className="border-t border-line divide-y divide-line-subtle">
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
                          checked ? 'text-ink font-medium' : 'text-ink-muted'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare
                            size={15}
                            aria-hidden="true"
                            className="text-crimson-text shrink-0"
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
              <div className="p-4 space-y-2 text-[13px] text-ink-secondary">
                <div className="font-display font-semibold text-[18px] text-ink">
                  {activeTab === 'castelo'
                    ? 'Prancha A4 da Base'
                    : 'Pocketmod OP2 Beta 1.2'}
                </div>
                <p className="text-ink-muted leading-[1.5]">
                  {activeTab === 'castelo'
                    ? 'A prancha A4 reflete automaticamente o Tesouro (pratas), Atenção, Dado de Suprimento, Alas Ativas e os 22 Arcanos Maiores da campanha.'
                    : 'Guia de bolso dobrável de 8 páginas A7 em 1 única folha A4 — sem necessidade de grampeador.'}
                </p>
              </div>
            )}
          </aside>
        ) : null}

        {/* Right Stage: PRINT-ONLY CONTAINER for A4 Sheets (100% preserved) */}
        <section
          ref={stageRef}
          className="print-only-container flex-1 min-w-0 overflow-auto"
        >
          {isDeckMode ? (
            <div className="no-print max-w-[820px] mx-auto px-5 pt-4">
              <RitualBackCustomizer
                customBacks={customRitualBacks}
                variants={ritualBackVariants}
                onSetCustomBack={onSetCustomBack}
                onSetVariant={onSetBackVariant}
                onSetAllVariants={onSetAllBackVariants}
              />
            </div>
          ) : null}

          {activeTab === 'mesa' && mesaSubTab === 'pocketmod' ? (
            <PocketmodSheet previewZoom={previewZoom} />
          ) : null}

          {activeTab === 'mesa' && mesaSubTab === 'tents' ? (
            <TentCardsSheet
              items={selectedTents}
              cropMarks={printSettings.cropMarks}
              previewZoom={previewZoom}
            />
          ) : null}

          {activeTab === 'castelo' && castleView === 'prancha' ? (
            <CastleBaseBoardSheet base={baseBoardData} previewZoom={previewZoom} />
          ) : null}

          {activeTab === 'castelo' && castleView === 'ambos' ? (
            <>
              <CastleBaseBoardSheet base={baseBoardData} previewZoom={previewZoom} />
              <PrintDeckSheets
                cards={selectedTabCards}
                size="tarot"
                settings={printSettings}
                previewZoom={previewZoom}
                previewSide={previewSide}
                customRitualBacks={customRitualBacks}
                ritualBackVariants={ritualBackVariants}
                onEditCard={onEditCard}
              />
            </>
          ) : null}

          {isDeckMode && !(activeTab === 'castelo' && castleView === 'ambos') ? (
            <PrintDeckSheets
              cards={selectedTabCards}
              size={activeDeckSize}
              settings={printSettings}
              previewZoom={previewZoom}
              previewSide={previewSide}
              customRitualBacks={customRitualBacks}
              ritualBackVariants={ritualBackVariants}
              onEditCard={onEditCard}
            />
          ) : null}
        </section>
      </div>
    </div>
  );
};
