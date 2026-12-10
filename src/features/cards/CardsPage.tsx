import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { useCampaign } from '../../lib/store';
import { exportCardToMarkdown } from '../../lib/obsidian-exporter';
import type { CardData, CardSize, CardType, ElementType } from '../../types';
import {
  applyCardAssignmentToCampaign,
  applyDmCardChargeChange,
  deleteCardFromCampaign,
  isCardOwnedBySheet,
  isGroupCard,
} from './cardLogic';
import { CardsGalleryView } from './CardsGalleryView';
import { CardsPrintStudio } from './CardsPrintStudio';
import { CardEditorModal } from './CardEditorModal';
import { MarkdownImportModal } from './MarkdownImportModal';
import type { BackStyleChoice, ElementBackStyles } from './RitualCardBack';

const STORAGE_KEY_BACKS = 'valgris-hub.card-backs.v1';
const STORAGE_KEY_BACK_VARIANTS = 'valgris-hub.card-back-variants.v1';

type CardsWorkspaceMode = 'gallery' | 'studio';

const pluralRules = new Intl.PluralRules('pt-BR');

function formatCardCount(count: number): string {
  return pluralRules.select(count) === 'one' ? `${count} carta` : `${count} cartas`;
}

function loadSavedBacks(): Partial<Record<ElementType, string>> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BACKS);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return {};
}

function loadSavedVariants(): ElementBackStyles {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BACK_VARIANTS);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return {};
}

export const CardsPage: React.FC = () => {
  const {
    state,
    session,
    effectiveRole,
    updateCampaign,
    updatePlayerSheet,
  } = useCampaign();

  const isDmView = effectiveRole === 'dm';
  const [mode, setMode] = useState<CardsWorkspaceMode>('gallery');

  // Force Gallery view whenever not in effective DM mode (player or DM previewAsPlayer)
  useEffect(() => {
    if (!isDmView && mode === 'studio') {
      setMode('gallery');
    }
  }, [isDmView, mode]);

  const [customRitualBacks, setCustomRitualBacks] =
    useState<Partial<Record<ElementType, string>>>(loadSavedBacks);
  const [ritualBackVariants, setRitualBackVariants] =
    useState<ElementBackStyles>(loadSavedVariants);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BACKS, JSON.stringify(customRitualBacks));
    } catch {
      // ignore quota
    }
  }, [customRitualBacks]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_BACK_VARIANTS,
        JSON.stringify(ritualBackVariants)
      );
    } catch {
      // ignore quota
    }
  }, [ritualBackVariants]);

  const [editorState, setEditorState] = useState<{
    card: CardData | null;
    defaultType: CardType;
    defaultSize: CardSize;
  } | null>(null);
  const [showMarkdownImport, setShowMarkdownImport] = useState(false);
  const [deletedUndo, setDeletedUndo] = useState<CardData | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  const handleSetCustomBack = useCallback(
    (el: ElementType, dataUrl: string | undefined) => {
      setCustomRitualBacks((prev) => {
        const next = { ...prev };
        if (dataUrl) next[el] = dataUrl;
        else delete next[el];
        return next;
      });
    },
    []
  );

  const handleSetBackVariant = useCallback(
    (el: ElementType, variant: BackStyleChoice) => {
      setRitualBackVariants((prev) => ({ ...prev, [el]: variant }));
    },
    []
  );

  const handleSetAllBackVariants = useCallback((variant: BackStyleChoice) => {
    setRitualBackVariants({
      sangue: variant,
      morte: variant,
      conhecimento: variant,
      energia: variant,
      medo: variant === 'heraldic' ? 'heraldic' : 1,
    });
  }, []);

  const handleToggleCharge = useCallback(
    (card: CardData, nextUsed: number) => {
      if (isDmView) {
        void updateCampaign((prev) =>
          applyDmCardChargeChange(prev, card.id, nextUsed)
        );
        return;
      }

      const boundSheetId = session.playerSheetId;
      if (!boundSheetId) return;
      const boundSheet = state.sheets.find((s) => s.id === boundSheetId);
      if (!boundSheet) return;

      if (!isCardOwnedBySheet(card, boundSheet) && !isGroupCard(card)) {
        return;
      }

      void updatePlayerSheet(boundSheetId, {
        cardChargesUsed: {
          ...boundSheet.cardChargesUsed,
          [card.id]: nextUsed,
        },
      });
    },
    [isDmView, session.playerSheetId, state.sheets, updateCampaign, updatePlayerSheet]
  );

  const handleSaveCard = useCallback(
    (savedCard: CardData) => {
      void updateCampaign((prev) => applyCardAssignmentToCampaign(prev, savedCard));
      setEditorState(null);
    },
    [updateCampaign]
  );

  const handleDuplicateCard = useCallback(
    (card: CardData) => {
      const clone: CardData = {
        ...card,
        id: `${card.id}-copia-${Date.now().toString(36)}`,
        titulo: `${card.titulo} (Cópia)`,
        exemplo: false,
        custom: true,
      };
      void updateCampaign((prev) => applyCardAssignmentToCampaign(prev, clone));
    },
    [updateCampaign]
  );

  const handleDeleteCard = useCallback(
    (card: CardData) => {
      void updateCampaign((prev) => deleteCardFromCampaign(prev, card.id));
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      setDeletedUndo(card);
      undoTimerRef.current = window.setTimeout(() => {
        setDeletedUndo(null);
        undoTimerRef.current = null;
      }, 5000);
    },
    [updateCampaign]
  );

  const handleUndoDelete = useCallback(() => {
    if (!deletedUndo) return;
    void updateCampaign((prev) => applyCardAssignmentToCampaign(prev, deletedUndo));
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setDeletedUndo(null);
  }, [deletedUndo, updateCampaign]);

  const handleToggleVisibility = useCallback(
    (card: CardData) => {
      const currentlyHidden = card.visibility === 'dm_only' || card.hidden === true;
      const updated: CardData = {
        ...card,
        visibility: currentlyHidden ? 'public' : 'dm_only',
        hidden: !currentlyHidden,
      };
      void updateCampaign((prev) => applyCardAssignmentToCampaign(prev, updated));
    },
    [updateCampaign]
  );

  const handleQuickAssignOwner = useCallback(
    (card: CardData, ownerId: string | null) => {
      const updated: CardData = {
        ...card,
        ownerSheetId: ownerId,
      };
      void updateCampaign((prev) => applyCardAssignmentToCampaign(prev, updated));
    },
    [updateCampaign]
  );

  const handleImportMarkdownCards = useCallback(
    (imported: CardData[]) => {
      void updateCampaign((prev) => {
        let next = prev;
        for (const c of imported) {
          next = applyCardAssignmentToCampaign(next, c);
        }
        return next;
      });
      setShowMarkdownImport(false);
    },
    [updateCampaign]
  );

  const handleImportJsonCards = useCallback(
    (importedCards: CardData[]) => {
      void updateCampaign((prev) => {
        let next = prev;
        for (const c of importedCards) {
          next = applyCardAssignmentToCampaign(next, c);
        }
        return next;
      });
    },
    [updateCampaign]
  );

  const handleCopyMarkdown = useCallback((card: CardData) => {
    navigator.clipboard?.writeText(exportCardToMarkdown(card));
  }, []);

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      {/* Editorial Module Header & DM Mode Switcher (Hidden when printing) */}
      <div className="no-print border-b border-line bg-void px-4 py-2.5">
        <div className="mx-auto max-w-[1520px] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="font-display font-semibold text-[22px] leading-[1.15] tracking-[-0.015em] text-ink">
              {isDmView ? 'Cartas e Ateliê' : 'Cartas da Mesa'}
            </h1>
            <span className="text-[13px] text-ink-muted tabular-nums">
              {formatCardCount(state.cards.length)}
            </span>
          </div>

          {isDmView ? (
            <div
              role="tablist"
              aria-label="Modo do módulo Cartas"
              className="inline-flex rounded-[2px] border border-line divide-x divide-line bg-canvas"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'gallery'}
                onClick={() => setMode('gallery')}
                className={`px-3.5 py-1.5 text-[13px] whitespace-nowrap ${
                  mode === 'gallery'
                    ? 'bg-crimson-wash text-ink font-medium'
                    : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                }`}
              >
                <span className="nav-tab-stable" data-text="Galeria da Mesa">
                  Galeria da Mesa
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'studio'}
                onClick={() => setMode('studio')}
                className={`px-3.5 py-1.5 text-[13px] whitespace-nowrap ${
                  mode === 'studio'
                    ? 'bg-crimson-wash text-ink font-medium'
                    : 'text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
                }`}
              >
                <span className="nav-tab-stable" data-text="Ateliê A4">
                  Ateliê A4
                </span>
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Main Content */}
      {isDmView && mode === 'studio' ? (
        <CardsPrintStudio
          campaignState={state}
          customRitualBacks={customRitualBacks}
          ritualBackVariants={ritualBackVariants}
          onSetCustomBack={handleSetCustomBack}
          onSetBackVariant={handleSetBackVariant}
          onSetAllBackVariants={handleSetAllBackVariants}
          onCreateCard={(defaultType, defaultSize) =>
            setEditorState({ card: null, defaultType, defaultSize })
          }
          onEditCard={(card) =>
            setEditorState({
              card,
              defaultType: card.tipo,
              defaultSize: card.tamanho,
            })
          }
          onDuplicateCard={handleDuplicateCard}
          onDeleteCard={handleDeleteCard}
          onToggleVisibility={handleToggleVisibility}
          onOpenImportMarkdown={() => setShowMarkdownImport(true)}
          onImportJsonCards={handleImportJsonCards}
        />
      ) : (
        <CardsGalleryView
          cards={state.cards}
          sheets={state.sheets}
          effectiveRole={effectiveRole}
          playerSheetId={session.playerSheetId}
          customRitualBacks={customRitualBacks}
          ritualBackVariants={ritualBackVariants}
          onToggleCharge={handleToggleCharge}
          onCreateCard={
            isDmView
              ? () =>
                  setEditorState({
                    card: null,
                    defaultType: 'item',
                    defaultSize: 'poker',
                  })
              : undefined
          }
          onOpenImport={isDmView ? () => setShowMarkdownImport(true) : undefined}
          onEditCard={
            isDmView
              ? (card) =>
                  setEditorState({
                    card,
                    defaultType: card.tipo,
                    defaultSize: card.tamanho,
                  })
              : undefined
          }
          onDuplicateCard={isDmView ? handleDuplicateCard : undefined}
          onDeleteCard={isDmView ? handleDeleteCard : undefined}
          onToggleVisibility={isDmView ? handleToggleVisibility : undefined}
          onQuickAssignOwner={isDmView ? handleQuickAssignOwner : undefined}
          onCopyMarkdown={isDmView ? handleCopyMarkdown : undefined}
        />
      )}

      {/* DM Modals */}
      {isDmView && editorState ? (
        <CardEditorModal
          initialCard={editorState.card}
          defaultType={editorState.defaultType}
          defaultSize={editorState.defaultSize}
          sheets={state.sheets}
          customRitualBacks={customRitualBacks}
          ritualBackVariants={ritualBackVariants}
          onSave={handleSaveCard}
          onClose={() => setEditorState(null)}
        />
      ) : null}

      {isDmView && showMarkdownImport ? (
        <MarkdownImportModal
          sheets={state.sheets}
          onImport={handleImportMarkdownCards}
          onClose={() => setShowMarkdownImport(false)}
        />
      ) : null}

      {/* Undo Delete Toast */}
      {deletedUndo ? (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 dossier-frame dossier-modal-surface animate-dossier-in px-4 py-2.5 flex items-center gap-3 text-[13px] text-ink"
        >
          <span>
            Carta <strong className="font-medium">{deletedUndo.titulo}</strong> removida.
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="btn-primary inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium"
          >
            <Undo2 size={13} aria-hidden="true" />
            <span>Desfazer</span>
          </button>
        </div>
      ) : null}
    </div>
  );
};
