import { clamp } from '../../lib/math';
import { readJson, writeJson } from '../../lib/storage';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useHotkeys } from '../../lib/hotkeys';
import type { CampaignState, CardData, CardSize, CardType, ConditionCategory, ElementType, PrintSettings } from '../../types';
import { exportCardToMarkdown } from '../../lib/obsidian-exporter';
import { A4_HEIGHT_MM, A4_WIDTH_MM, countPrintSheets } from './printLayout';
import { buildBaseBoardDataFromState, buildCharacterTentDataFromSheet } from './cardLogic';
import { PrintDeckSheets } from './PrintDeckSheets';
import { CastleBaseBoardSheet } from './CastleBaseBoardSheet';
import { PocketmodSheet } from './PocketmodSheet';
import { TentCardsSheet, type TentCardItem } from './TentCardsSheet';
import { RitualBackCustomizer } from './RitualBackCustomizer';
import type { BackStyleChoice, ElementBackStyles } from './RitualCardBack';
import { StudioSidebar } from './StudioSidebar';
import { StudioToolbar } from './StudioToolbar';
import type { CastleViewMode, MesaSubTab, StudioTabId } from './studio-shared';

export type { StudioTabId } from './studio-shared';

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

  const [printSettings, setPrintSettings] = useState<PrintSettings>(() => {
    const savedOffset = readJson<{ x?: number; y?: number }>('valgris-hub:duplex-offset:v1', {});
    return {
      mode: 'sleeve',
      cropMarks: true,
      bleed: false,
      duplexOffsetX: typeof savedOffset.x === 'number' ? clamp(savedOffset.x, -3, 3) : 0,
      duplexOffsetY: typeof savedOffset.y === 'number' ? clamp(savedOffset.y, -3, 3) : 0,
      inkSaver: false,
    };
  });

  useEffect(() => {
    writeJson('valgris-hub:duplex-offset:v1', {
      x: printSettings.duplexOffsetX ?? 0,
      y: printSettings.duplexOffsetY ?? 0,
    });
  }, [printSettings.duplexOffsetX, printSettings.duplexOffsetY]);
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
    const clamped = clamp(Math.round(fit * 100) / 100, 0.45, 1.15);
    setPreviewZoom(clamped);
  }, [activeTab, mesaSubTab]);

  const stepZoom = useCallback((delta: number) => {
    setPreviewZoom((z) =>
      clamp(Math.round((z + delta) * 100) / 100, 0.45, 1.25)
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
      <StudioToolbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        conditionSize={conditionSize}
        setConditionSize={setConditionSize}
        ritualSize={ritualSize}
        setRitualSize={setRitualSize}
        castleView={castleView}
        setCastleView={setCastleView}
        mesaSubTab={mesaSubTab}
        setMesaSubTab={setMesaSubTab}
        printSettings={printSettings}
        setPrintSettings={setPrintSettings}
        previewZoom={previewZoom}
        previewSide={previewSide}
        setPreviewSide={setPreviewSide}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        setSearchQuery={setSearchQuery}
        setElementFilter={setElementFilter}
        showPreflight={showPreflight}
        setShowPreflight={setShowPreflight}
        tabSelectedCounts={tabSelectedCounts}
        totalA4Sheets={totalA4Sheets}
        isDeckMode={isDeckMode}
        handleFitZoom={handleFitZoom}
        stepZoom={stepZoom}
        handlePrint={handlePrint}
      />

      {/* ================= WORKSPACE: SIDEBAR (NO-PRINT) + A4 STAGE (PRINTABLE) ================= */}
      <div className="flex flex-1 min-h-0">
        {sidebarOpen ? (
          <StudioSidebar
            sheets={sheets}
            onCreateCard={onCreateCard}
            onEditCard={onEditCard}
            onDuplicateCard={onDuplicateCard}
            onDeleteCard={onDeleteCard}
            onToggleVisibility={onToggleVisibility}
            onOpenImportMarkdown={onOpenImportMarkdown}
            activeTab={activeTab}
            selectedIds={selectedIds}
            conditionFilter={conditionFilter}
            setConditionFilter={setConditionFilter}
            mesaSubTab={mesaSubTab}
            allTentItems={allTentItems}
            selectedTentIds={selectedTentIds}
            setSelectedTentIds={setSelectedTentIds}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            elementFilter={elementFilter}
            setElementFilter={setElementFilter}
            copiedId={copiedId}
            jsonInputRef={jsonInputRef}
            activeCardType={activeCardType}
            activeDeckSize={activeDeckSize}
            isDeckEditableView={isDeckEditableView}
            conditionCounts={conditionCounts}
            tabCards={tabCards}
            selectedTabCards={selectedTabCards}
            handleCardRowClick={handleCardRowClick}
            selectAllVisible={selectAllVisible}
            clearAllVisible={clearAllVisible}
            handleCopyCardMd={handleCopyCardMd}
            handleExportJson={handleExportJson}
            handleImportJson={handleImportJson}
          />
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
            <div className={printSettings.inkSaver ? 'print-ink-saver' : undefined}>
              <CastleBaseBoardSheet base={baseBoardData} previewZoom={previewZoom} />
            </div>
          ) : null}

          {activeTab === 'castelo' && castleView === 'ambos' ? (
            <>
              <div className={printSettings.inkSaver ? 'print-ink-saver' : undefined}>
                <CastleBaseBoardSheet base={baseBoardData} previewZoom={previewZoom} />
              </div>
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
