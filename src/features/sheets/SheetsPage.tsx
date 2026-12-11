import React, { useEffect, useMemo, useState } from 'react';
import { setUrlParam, sheetFromUrl } from '../../lib/hotkeys';
import {
  Activity,
  Brain,
  Dices,
  Download,
  Flame,
  History,
  Printer,
  Skull,
} from 'lucide-react';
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

  // Sincroniza a seleção inicial quando o jogador muda de vínculo ou a lista carrega
  useEffect(() => {
    const playerSheetId = session.playerSheetId;
    setSelectedSheetIdState((prev) => resolveInitialSheetId(state.sheets, { playerSheetId }, prev));
  }, [state.sheets, session.playerSheetId]);

  // Se o usuário entrar como um PJ específico, foca imediatamente no seu personagem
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
      <div className="mx-auto max-w-[1440px] px-4 py-12">
        <div className="border-y border-line py-8 text-center">
          <h1 className="font-display text-[26px] font-semibold text-ink">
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

  const handleQuickPdDelta = (delta: number) => {
    if (!canEditOperational) return;
    const next = Math.max(0, Math.min(activeSheet.pd.max, activeSheet.pd.current + delta));
    handleUpdateOperational({ pd: { ...activeSheet.pd, current: next } });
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
      <div className="no-print mx-auto max-w-[1440px] px-4 pb-10 pt-3 sm:px-6">
        {/* Faixa 1: Seletor de PJs em barra editorial de dossiê (fios 1px) + Ações */}
        <div className="flex flex-wrap items-stretch justify-between gap-3 border-b border-line">
          {/* Seletor de Personagens (abas de dossiê divididas por 1px, troca 0ms) */}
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
                      ? 'bg-surface text-ink'
                      : 'text-ink-muted [@media(hover:hover)]:hover:bg-surface-hover [@media(hover:hover)]:hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[sheet.status]}`}
                      title={STATUS_LABELS[sheet.status]}
                    />
                    <span className="font-display whitespace-nowrap text-[17px] font-semibold leading-none">
                      {shortLabel}
                    </span>
                    {isOwnSheet && !isDmView ? (
                      <span className="text-[13px] font-medium text-crimson-text">· Seu PJ</span>
                    ) : null}
                  </span>
                  <span className="tabular-nums mt-1 whitespace-nowrap pl-3.5 text-[13px] leading-none text-ink-muted">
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

          {/* Alternador Frente / Verso + Ações (exatamente 1 botão .btn-primary carmesim) */}
          <div className="flex flex-wrap items-center gap-2 py-2">
            <div
              className="inline-flex divide-x divide-line rounded-[2px] border border-line text-[13px]"
              role="tablist"
              aria-label="Lado da ficha"
            >
              <button
                type="button"
                role="tab"
                aria-selected={side === 'front'}
                onClick={() => setSide('front')}
                className={`relative px-3 py-1.5 font-medium ${
                  side === 'front'
                    ? 'bg-surface text-ink'
                    : 'bg-canvas text-ink-muted [@media(hover:hover)]:hover:text-ink'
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
                className={`relative px-3 py-1.5 font-medium ${
                  side === 'back'
                    ? 'bg-surface text-ink'
                    : 'bg-canvas text-ink-muted [@media(hover:hover)]:hover:text-ink'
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

            <button
              type="button"
              onClick={() => handleOpenRoller()}
              className="btn-primary inline-flex items-center gap-1.5 rounded-[2px] px-3.5 py-1.5 text-[13px] font-medium"
            >
              <Dices className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Rolar<span className="sr-only min-[400px]:not-sr-only"> dados</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="btn-secondary inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[13px] font-medium"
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
              className="btn-secondary inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[13px] font-medium"
              title="Abrir folha A4 pronta para imprimir ou salvar em PDF"
            >
              <Printer className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="sr-only md:not-sr-only">PDF A4</span>
            </button>

            <button
              type="button"
              onClick={handleExportMarkdown}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-[2px] px-2 py-1.5 text-[13px] font-medium"
              title="Baixar ficha em Markdown (.md) compatível com Obsidian"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="sr-only xl:not-sr-only">.md</span>
            </button>
          </div>
        </div>

        {/* Faixa 2: Barra Operacional OP2 delimitada por fio 1px (sem caixa arredondada) */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line py-2.5 text-[13px]">
          <div className="flex flex-wrap items-center gap-2">
            {/* Dado de Pavor */}
            <button
              type="button"
              disabled={!canEditOperational}
              onClick={handleCycleDread}
              title={
                canEditOperational
                  ? 'Alternar Dado de Pavor (desligado → d6 → d8 → d10 → d12)'
                  : 'Dado de Pavor atual'
              }
              className={`tabular-nums inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-medium ${
                activeSheet.dreadDie
                  ? 'border-brass-line bg-brass-wash text-brass'
                  : 'border-line bg-transparent text-ink-secondary [@media(hover:hover)]:hover:border-line-strong [@media(hover:hover)]:hover:text-ink'
              } disabled:cursor-default`}
            >
              <Skull className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
              <span>{activeSheet.dreadDie ? `Pavor: ${activeSheet.dreadDie}` : '+ Pavor'}</span>
            </button>

            {/* Atalhos rápidos de PD (0ms) */}
            {canEditOperational ? (
              <div className="inline-flex divide-x divide-line rounded-[2px] border border-line">
                <button
                  type="button"
                  disabled={activeSheet.pd.current <= 0}
                  onClick={() => handleQuickPdDelta(-1)}
                  className="tabular-nums px-2.5 py-1 text-[13px] text-ink-secondary [@media(hover:hover)]:hover:bg-surface-hover [@media(hover:hover)]:hover:text-ink disabled:opacity-40"
                  title="Gastar ou perder 1 PD"
                >
                  −1 PD
                </button>
                <button
                  type="button"
                  disabled={activeSheet.pd.current <= 0}
                  onClick={() => handleQuickPdDelta(-5)}
                  className="tabular-nums px-2.5 py-1 text-[13px] text-ink-secondary [@media(hover:hover)]:hover:bg-surface-hover [@media(hover:hover)]:hover:text-ink disabled:opacity-40"
                  title="Perder 5 PD (ex.: Presença Perturbadora)"
                >
                  −5 PD
                </button>
              </div>
            ) : null}

            <span className="hidden h-4 w-px bg-line sm:inline-block" aria-hidden="true" />

            {/* Modais OP2: Lesões, Traumas e Condições */}
            <button
              type="button"
              onClick={() => setOp2ModalMode('lesion')}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-[2px] px-2 py-1 font-medium text-ink-secondary"
            >
              <Activity className="h-3.5 w-3.5 shrink-0 text-crimson-text" aria-hidden="true" />
              <span>Lesões</span>
              {activeSheet.lesions.length > 0 ? (
                <span className="tabular-nums text-crimson-text">
                  ({activeSheet.lesions.length})
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setOp2ModalMode('trauma')}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-[2px] px-2 py-1 font-medium text-ink-secondary"
            >
              <Brain className="h-3.5 w-3.5 shrink-0 text-valgris-bright" aria-hidden="true" />
              <span>Traumas</span>
              {activeSheet.traumas.length > 0 ? (
                <span className="tabular-nums text-valgris-bright">
                  ({activeSheet.traumas.length})
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setOp2ModalMode('condition')}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-[2px] px-2 py-1 font-medium text-ink-secondary"
            >
              <Flame className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
              <span>Condições</span>
              {activeSheet.conditions.length > 0 ? (
                <span className="tabular-nums text-brass">
                  ({activeSheet.conditions.length})
                </span>
              ) : null}
            </button>
          </div>

          {/* Estado do personagem */}
          <div className="flex items-center gap-2">
            <label htmlFor="sheet-status-select" className="text-ink-muted">
              Estado
            </label>
            <select
              id="sheet-status-select"
              value={activeSheet.status}
              disabled={!canEditOperational}
              onChange={(e) =>
                handleUpdateOperational({ status: e.target.value as CharacterSheet['status'] })
              }
              className="dossier-input rounded-[2px] px-2.5 py-1 text-[13px] disabled:opacity-60"
            >
              {(Object.keys(STATUS_LABELS) as CharacterSheet['status'][]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>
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

      {/* Folha A4 oculta na tela para Cmd+P / Ctrl+P direto (evita duplicidade quando a prévia está aberta) */}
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
