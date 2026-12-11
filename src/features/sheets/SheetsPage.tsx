import React, { useEffect, useMemo, useState } from 'react';
import { setUrlParam, sheetFromUrl } from '../../lib/hotkeys';
import { Dices, Download, History, Printer } from 'lucide-react';
import { useCampaign } from '../../lib/store';
import type { CharacterSheet, DieStep, PlayerSheetPatch, RollResult } from '../../types';
import { DiceRollerModal } from './DiceRollerModal';
import { LesionTraumaModal, type Op2ModalMode } from './LesionTraumaModal';
import { PrintPreviewModal, PrintableSheetA4 } from './PrintableSheetA4';
import { RollHistoryDrawer } from './RollHistoryDrawer';
import { SheetBack } from './SheetBack';
import { SheetFront } from './SheetFront';
import {
  canEditOperationalSheet,
  canEditStructuralSheet,
  downloadSheetAsMarkdown,
  getSheetLinkedCards,
  resolveInitialSheetId,
  type DiceRollDraft,
} from './sheet-utils';

type SheetSide = 'front' | 'back';

const DREAD_CYCLE: (DieStep | null)[] = [null, 'd6', 'd8', 'd10', 'd12'];

const STATUS_DOT: Record<CharacterSheet['status'], string> = {
  ativo: 'bg-[#4E9F6E]',
  ferido: 'bg-brass',
  moribundo: 'bg-crimson',
  inativo: 'bg-ink-faint',
};

const STATUS_LABELS: Record<CharacterSheet['status'], string> = {
  ativo: 'Ativo',
  ferido: 'Ferido',
  moribundo: 'Moribundo',
  inativo: 'Inativo',
};

export const SheetsPage: React.FC = () => {
  const {
    state,
    session,
    effectiveRole,
    updateCampaign,
    updatePlayerSheet,
    appendRoll,
  } = useCampaign();

  const [selectedSheetId, setSelectedSheetIdState] = useState<string | null>(() =>
    resolveInitialSheetId(state.sheets, session, sheetFromUrl())
  );
  const setSelectedSheetId: React.Dispatch<React.SetStateAction<string | null>> = (value) => {
    setSelectedSheetIdState((prev) => {
      const next = typeof value === 'function' ? value(prev) : value;
      if (next !== prev) setUrlParam('ficha', next);
      return next;
    });
  };
  const [side, setSide] = useState<SheetSide>('front');
  const [rollerOpen, setRollerOpen] = useState(false);
  const [rollDraft, setRollDraft] = useState<DiceRollDraft | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [op2ModalMode, setOp2ModalMode] = useState<Op2ModalMode | null>(null);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);

  useEffect(() => {
    const playerSheetId = session.playerSheetId;
    setSelectedSheetIdState((prev) => resolveInitialSheetId(state.sheets, { playerSheetId }, prev));
  }, [state.sheets, session.playerSheetId]);

  useEffect(() => {
    if (session.playerSheetId && state.sheets.some((s) => s.id === session.playerSheetId)) {
      setSelectedSheetId(session.playerSheetId);
    }
  }, [session.playerSheetId, state.sheets]);

  const activeSheet = useMemo(
    () => state.sheets.find((s) => s.id === selectedSheetId) ?? state.sheets[0] ?? null,
    [state.sheets, selectedSheetId]
  );

  const isDmView = effectiveRole === 'dm';
  const canEditOperational = activeSheet
    ? canEditOperationalSheet(activeSheet.id, effectiveRole, session)
    : false;
  const canEditStructural = canEditStructuralSheet(effectiveRole);

  const { personalCards, ritualCards, partyCards } = useMemo(() => {
    if (!activeSheet) return { personalCards: [], ritualCards: [], partyCards: [] };
    return getSheetLinkedCards(activeSheet, state.cards);
  }, [activeSheet, state.cards]);

  if (!activeSheet) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12">
        <div className="border-y border-line py-8 text-center">
          <h1 className="font-display text-[24px] font-bold text-ink">
            Nenhuma ficha carregada
          </h1>
          <p className="mt-2 text-[14px] text-ink-muted">
            Sincronize o vault do Obsidian ou verifique o estado inicial da campanha.
          </p>
        </div>
      </div>
    );
  }

  const handleUpdateOperational = (patch: PlayerSheetPatch) => {
    if (!canEditOperational) return;
    void updatePlayerSheet(activeSheet.id, patch);
  };

  const handleUpdateFullSheet = (updater: (prev: CharacterSheet) => CharacterSheet) => {
    if (!canEditStructural) return;
    void updateCampaign((prev) => ({
      ...prev,
      sheets: prev.sheets.map((s) => (s.id === activeSheet.id ? updater(s) : s)),
    }));
  };

  const handleOpenRoller = (draft?: DiceRollDraft) => {
    setRollDraft(draft ?? null);
    setRollerOpen(true);
  };

  const handleRollCommitted = (entry: RollResult) => {
    void appendRoll(entry);
  };

  const handleCycleDread = () => {
    if (!canEditOperational) return;
    const idx = DREAD_CYCLE.indexOf(activeSheet.dreadDie);
    const next = DREAD_CYCLE[(idx + 1) % DREAD_CYCLE.length];
    handleUpdateOperational({ dreadDie: next });
  };

  const handleExportMarkdown = () => {
    downloadSheetAsMarkdown(activeSheet, [...personalCards, ...ritualCards]);
  };

  const handleClearHistory = () => {
    if (!isDmView) return;
    void updateCampaign((prev) => ({ ...prev, rollHistory: [] }));
  };

  return (
    <>
      <div className="no-print mx-auto max-w-[1600px] px-4 pb-10 pt-3 sm:px-6">
        {/* Barra única e enxuta acima da ficha: seletor de PJ + Frente/Verso + Estado + Rolar */}
        <div className="mb-4 flex flex-wrap items-stretch justify-between gap-3 border-b border-line-subtle">
          <div
            className="flex flex-wrap items-stretch divide-x divide-line-subtle overflow-x-auto"
            role="tablist"
            aria-label="Selecionar personagem"
          >
            {state.sheets.map((sheet) => {
              const selected = sheet.id === activeSheet.id;
              const isOwnSheet = session.playerSheetId === sheet.id;
              const shortLabel = sheet.alias
                ? `${sheet.name.split(' ')[0]} (${sheet.alias})`
                : sheet.name;
              return (
                <button
                  key={sheet.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSelectedSheetId(sheet.id)}
                  className={`relative flex min-h-[48px] flex-col justify-center px-3.5 py-2 text-left ${
                    selected
                      ? 'bg-[rgba(233,228,218,0.06)] text-ink'
                      : 'text-ink-muted [@media(hover:hover)]:hover:bg-[rgba(233,228,218,0.04)] [@media(hover:hover)]:hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[sheet.status]}`}
                      title={STATUS_LABELS[sheet.status]}
                    />
                    <span className="font-display whitespace-nowrap text-[15px] font-bold tracking-[0.04em] leading-none">
                      {shortLabel}
                    </span>
                    {isOwnSheet && !isDmView ? (
                      <span className="font-ui text-[13px] font-semibold text-crimson-text">
                        · Seu PJ
                      </span>
                    ) : null}
                  </span>
                  <span className="font-ui tabular-nums mt-1 whitespace-nowrap pl-3.5 text-[13px] leading-none text-ink-muted">
                    PV {sheet.pv.current}/{sheet.pv.max} · PD {sheet.pd.current}/{sheet.pd.max}
                  </span>
                  {selected ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-crimson"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 py-2">
            <div
              className="inline-flex divide-x divide-line rounded-[4px] border border-line font-ui text-[13px]"
              role="tablist"
              aria-label="Lado da ficha"
            >
              <button
                type="button"
                role="tab"
                aria-selected={side === 'front'}
                onClick={() => setSide('front')}
                className={`relative h-8 px-3 font-semibold ${
                  side === 'front'
                    ? 'bg-[rgba(233,228,218,0.08)] text-ink'
                    : 'bg-transparent text-ink-muted [@media(hover:hover)]:hover:text-ink'
                }`}
              >
                <span className="nav-tab-stable" data-text="Frente">
                  Frente
                </span>
                {side === 'front' ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-crimson"
                  />
                ) : null}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={side === 'back'}
                onClick={() => setSide('back')}
                className={`relative h-8 px-3 font-semibold ${
                  side === 'back'
                    ? 'bg-[rgba(233,228,218,0.08)] text-ink'
                    : 'bg-transparent text-ink-muted [@media(hover:hover)]:hover:text-ink'
                }`}
              >
                <span className="nav-tab-stable" data-text="Verso">
                  Verso
                </span>
                {side === 'back' ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-crimson"
                  />
                ) : null}
              </button>
            </div>

            <select
              id="sheet-status-select"
              aria-label="Estado do personagem"
              value={activeSheet.status}
              disabled={!canEditOperational}
              onChange={(e) =>
                handleUpdateOperational({ status: e.target.value as CharacterSheet['status'] })
              }
              className="dossier-input font-ui h-8 px-2.5 text-[13px] font-semibold disabled:opacity-60"
            >
              {(Object.keys(STATUS_LABELS) as CharacterSheet['status'][]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleOpenRoller()}
              className="btn-primary ctl-md gap-1.5"
            >
              <Dices className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Rolar<span className="sr-only min-[400px]:not-sr-only"> dados</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="btn-secondary ctl-md gap-1.5"
              title="Abrir histórico de rolagens da mesa"
            >
              <History className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Histórico</span>
              {state.rollHistory.length > 0 ? (
                <span className="tabular-nums text-[13px] text-ink-muted">
                  ({state.rollHistory.length})
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setPrintPreviewOpen(true)}
              className="btn-secondary ctl-md gap-1.5"
              title="Abrir folha A4 pronta para imprimir ou salvar em PDF"
            >
              <Printer className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="sr-only md:not-sr-only">PDF A4</span>
            </button>

            <button
              type="button"
              onClick={handleExportMarkdown}
              className="btn-ghost ctl-md gap-1.5"
              title="Baixar ficha em Markdown (.md) compatível com Obsidian"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="sr-only xl:not-sr-only">.md</span>
            </button>
          </div>
        </div>

        {/* Conteúdo Frente ou Verso */}
        {side === 'front' ? (
          <SheetFront
            sheet={activeSheet}
            allCards={state.cards}
            personalCards={personalCards}
            ritualCards={ritualCards}
            partyCards={partyCards}
            resources={state.resources}
            canEditOperational={canEditOperational}
            canEditStructural={canEditStructural}
            onUpdateOperational={handleUpdateOperational}
            onUpdateFullSheet={handleUpdateFullSheet}
            onOpenRoller={handleOpenRoller}
            onOpenOp2Modal={(mode) => setOp2ModalMode(mode)}
            onCycleDread={handleCycleDread}
          />
        ) : (
          <SheetBack
            sheet={activeSheet}
            isDm={isDmView}
            canEditOperational={canEditOperational}
            canEditStructural={canEditStructural}
            onUpdateOperational={handleUpdateOperational}
            onUpdateFullSheet={handleUpdateFullSheet}
            onOpenRoller={handleOpenRoller}
          />
        )}
      </div>

      {/* Modais e Gavetas */}
      <DiceRollerModal
        open={rollerOpen}
        sheet={activeSheet}
        draft={rollDraft}
        isDm={isDmView}
        onClose={() => setRollerOpen(false)}
        onRollCommitted={handleRollCommitted}
        onClearDreadDie={
          canEditOperational ? () => handleUpdateOperational({ dreadDie: null }) : undefined
        }
      />

      <RollHistoryDrawer
        open={historyOpen}
        rolls={state.rollHistory}
        activeSheetId={activeSheet.id}
        isDm={isDmView}
        onClose={() => setHistoryOpen(false)}
        onClearHistory={handleClearHistory}
      />

      <LesionTraumaModal
        open={op2ModalMode !== null}
        mode={op2ModalMode ?? 'lesion'}
        sheet={activeSheet}
        editable={canEditOperational}
        onClose={() => setOp2ModalMode(null)}
        onApplyPatch={handleUpdateOperational}
      />

      <PrintPreviewModal
        open={printPreviewOpen}
        sheet={activeSheet}
        personalCards={personalCards}
        ritualCards={ritualCards}
        partyCards={partyCards}
        onClose={() => setPrintPreviewOpen(false)}
      />

      {!printPreviewOpen ? (
        <div className="hidden print:block print-only-container">
          <PrintableSheetA4
            sheet={activeSheet}
            personalCards={personalCards}
            ritualCards={ritualCards}
            partyCards={partyCards}
          />
        </div>
      ) : null}
    </>
  );
};
