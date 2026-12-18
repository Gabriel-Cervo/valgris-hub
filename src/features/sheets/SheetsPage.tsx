import React, { useEffect, useMemo, useState } from 'react';
import { SELECT_SHEET_EVENT, requestSheetSelection, setUrlParam, sheetFromUrl } from '../../lib/hotkeys';
import { Dices, Download, History, Moon, Printer, Smartphone } from 'lucide-react';
import { useUndoToast } from '../../components/UndoToast';
import { appendVitalLog } from '../../lib/vital-log';
import { useWakeLock } from '../../lib/wake-lock';
import { NextSessionCard } from '../../components/NextSessionCard';
import { applyPlayerSheetPatch } from '../../lib/sanitize';
import { useCampaignState, useCampaignActions } from '../../lib/store';
import { pickRecap } from '../../lib/recap';
import type { CardData, CharacterSheet, DieStep, PlayerSheetPatch, RollResult } from '../../types';
import { DiceRollerModal } from './DiceRollerModal';
import { LesionTraumaModal, type Op2ModalMode } from './LesionTraumaModal';
import { PartyVitalsBar } from './PartyVitalsBar';
import { PrintPreviewModal, PrintableSheetA4 } from './PrintableSheetA4';
import { RestInterludeModal } from './RestInterludeModal';
import { RollHistoryDrawer } from './RollHistoryDrawer';
import { SheetBack } from './SheetBack';
import { SheetFront } from './SheetFront';
import {
  canEditOperationalSheet,
  canEditStructuralSheet,
  downloadSheetAsMarkdown,
  findArmorCard,
  getSheetLinkedCards,
  syncArmorPatch,
  syncArmorSheet,
  screenAccent,
  resolveInitialSheetId,
  type DiceRollDraft,
} from './sheet-utils';

type SheetSide = 'front' | 'back';

const DREAD_CYCLE: (DieStep | null)[] = [null, 'd6', 'd8', 'd10', 'd12'];

const STATUS_LABELS: Record<CharacterSheet['status'], string> = {
  ativo: 'Ativo',
  ferido: 'Ferido',
  moribundo: 'Moribundo',
  inativo: 'Inativo',
};

export const SheetsPage: React.FC = () => {
  const { state, session, effectiveRole } = useCampaignState();
  const { updateCampaign, updatePlayerSheet, appendRoll } = useCampaignActions();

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
  // Seleção vinda do menu lateral ou da paleta de comandos
  useEffect(() => {
    const onSelect = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id) setSelectedSheetIdState(id);
    };
    window.addEventListener(SELECT_SHEET_EVENT, onSelect);
    return () => window.removeEventListener(SELECT_SHEET_EVENT, onSelect);
  }, []);
  const [sessionMode, setSessionMode] = useState(false);
  const inSession = sessionMode;
  const wakeLock = useWakeLock();
  const offerUndo = useUndoToast();
  const [side, setSide] = useState<SheetSide>('front');
  const [rollerOpen, setRollerOpen] = useState(false);
  const [rollDraft, setRollDraft] = useState<DiceRollDraft | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [op2ModalMode, setOp2ModalMode] = useState<Op2ModalMode | null>(null);
  const [restModalOpen, setRestModalOpen] = useState(false);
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

  const rawSheet = useMemo(
    () => state.sheets.find((s) => s.id === selectedSheetId) ?? state.sheets[0] ?? null,
    [state.sheets, selectedSheetId]
  );
  // Armadura equipada: a barra de PA e as cargas da carta são a mesma coisa
  const armorCard = useMemo(
    () => (rawSheet ? findArmorCard(getSheetLinkedCards(rawSheet, state.cards).personalCards) : null),
    [rawSheet, state.cards]
  );
  const activeSheet = useMemo(
    () => (rawSheet ? syncArmorSheet(rawSheet, armorCard) : null),
    [rawSheet, armorCard]
  );

  const isDmView = effectiveRole === 'dm';
  const canEditOperational = activeSheet
    ? canEditOperationalSheet(activeSheet.id, effectiveRole, session)
    : false;
  const canEditStructural = canEditStructuralSheet(effectiveRole) && !inSession;

  const { personalCards, ritualCards } = useMemo(() => {
    if (!activeSheet) return { personalCards: [], ritualCards: [] };
    return getSheetLinkedCards(activeSheet, state.cards);
  }, [activeSheet, state.cards]);

  const latestSheetRoll = useMemo(
    () =>
      activeSheet
        ? state.rollHistory.find((r) => r.sheetId === activeSheet.id && !r.secret && r.kind !== 'rest') ?? null
        : null,
    [activeSheet, state.rollHistory]
  );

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
    const synced = syncArmorPatch(activeSheet, armorCard, patch);
    const prevPv = activeSheet.pv;
    const prevPd = activeSheet.pd;
    const prevPa = activeSheet.pa;

    const tracked: Array<{
      stat: 'PV' | 'PD' | 'PA';
      from: number;
      to: number;
      revert: PlayerSheetPatch;
    }> = [];
    if (synced.pv && synced.pv.current !== prevPv.current) {
      tracked.push({ stat: 'PV', from: prevPv.current, to: synced.pv.current, revert: { pv: prevPv } });
    }
    if (synced.pd && synced.pd.current !== prevPd.current) {
      tracked.push({ stat: 'PD', from: prevPd.current, to: synced.pd.current, revert: { pd: prevPd } });
    }
    if (synced.pa && synced.pa.current !== prevPa.current) {
      tracked.push({ stat: 'PA', from: prevPa.current, to: synced.pa.current, revert: { pa: prevPa } });
    }

    for (const item of tracked) {
      appendVitalLog({
        sheetId: activeSheet.id,
        sheetName: activeSheet.name,
        stat: item.stat,
        from: item.from,
        to: item.to,
      });
    }

    void updatePlayerSheet(activeSheet.id, synced);

    const notable = tracked.find((t) => Math.abs(t.to - t.from) >= 2 || t.to === 0);
    if (notable) {
      const sheetId = activeSheet.id;
      const prevCards = activeSheet.cardChargesUsed;
      offerUndo(`${notable.stat}: ${notable.from} → ${notable.to}.`, () => {
        void updatePlayerSheet(sheetId, {
          ...notable.revert,
          ...(notable.stat === 'PA' ? { cardChargesUsed: prevCards } : {}),
        });
      });
    }
  };

  const handleUpdateFullSheet = (updater: (prev: CharacterSheet) => CharacterSheet) => {
    if (!canEditStructural) return;
    void updateCampaign((prev) => ({
      ...prev,
      sheets: prev.sheets.map((s) => (s.id === activeSheet.id ? updater(s) : s)),
    }));
  };

  const handleTransferCard = (card: CardData, targetSheetId: string | 'group') => {
    if (!canEditStructural) return;
    const prevSheets = state.sheets;
    const prevCards = state.cards;
    const fromId = activeSheet.id;
    const targetName =
      targetSheetId === 'group'
        ? 'Grupo'
        : state.sheets.find((s) => s.id === targetSheetId)?.name ?? 'outro PJ';
    void updateCampaign((prev) => ({
      ...prev,
      cards: prev.cards.map((c) =>
        c.id === card.id
          ? {
              ...c,
              ownerSheetId: targetSheetId === 'group' ? null : targetSheetId,
            }
          : c
      ),
      sheets: prev.sheets.map((s) => {
        if (s.id === fromId) {
          return { ...s, assignedCardIds: s.assignedCardIds.filter((id) => id !== card.id) };
        }
        if (targetSheetId !== 'group' && s.id === targetSheetId) {
          return {
            ...s,
            assignedCardIds: s.assignedCardIds.includes(card.id)
              ? s.assignedCardIds
              : [...s.assignedCardIds, card.id],
          };
        }
        return s;
      }),
    }));
    offerUndo(`${card.titulo} passada para ${targetName}.`, () => {
      void updateCampaign((prev) => ({ ...prev, sheets: prevSheets, cards: prevCards }));
    });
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

  const handleApplyInterlude = (sheetId: string, patch: PlayerSheetPatch) => {
    if (!isDmView && !canEditOperational) return;
    void updatePlayerSheet(
      sheetId,
      sheetId === activeSheet.id ? syncArmorPatch(activeSheet, armorCard, patch) : patch
    );
  };

  const handleApplySheetRest = (sheetId: string, patch: PlayerSheetPatch, log: RollResult) => {
    if (!isDmView && !canEditOperational) return;
    const target = state.sheets.find((s) => s.id === sheetId);
    const revertPatch: PlayerSheetPatch | null = target
      ? { pv: target.pv, pd: target.pd, pa: target.pa, dreadDie: target.dreadDie }
      : null;
    if (target) {
      appendVitalLog({
        sheetId: target.id,
        sheetName: target.name,
        stat: 'Descanso',
        from: target.pv.current,
        to: patch.pv?.current ?? target.pv.current,
        detail: log.label,
      });
    }
    handleApplyInterlude(sheetId, patch);
    void appendRoll(log);
    if (revertPatch) {
      offerUndo('Descanso aplicado à ficha.', () => {
        handleApplyInterlude(sheetId, revertPatch);
      });
    }
  };

  const handleApplyPartyRest = (patches: Array<{ sheetId: string; patch: PlayerSheetPatch; log: RollResult }>) => {
    if (!isDmView) return;
    const byId = new Map(patches.map((entry) => [entry.sheetId, entry.patch]));
    void updateCampaign((prev) => ({
      ...prev,
      rollHistory: [...patches.map((entry) => entry.log), ...prev.rollHistory].slice(0, 80),
      sheets: prev.sheets.map((s) => {
        const patch = byId.get(s.id);
        if (!patch) return s;
        const armor = findArmorCard(getSheetLinkedCards(s, prev.cards).personalCards);
        return applyPlayerSheetPatch(s, syncArmorPatch(s, armor, patch));
      }),
    }));
  };

  const handleUpdateSupplyDie = (nextDie: DieStep) => {
    if (!isDmView) return;
    void updateCampaign((prev) => ({
      ...prev,
      castle: {
        ...prev.castle,
        supplyDie: nextDie,
      },
    }));
  };

  const sheetAccent = screenAccent(activeSheet.profile);

  return (
    <>
      <div
        style={{ '--main': sheetAccent } as React.CSSProperties}
        className="no-print mx-auto max-w-[1600px] px-2 pb-10 pt-3 sm:px-4 lg:px-6"
      >
        {/* Seletor compacto do grupo apenas no celular (no desktop fica na barra lateral sob Fichas) */}
        <PartyVitalsBar
          variant="mobile-only"
          sheets={state.sheets}
          activeSheetId={activeSheet.id}
          ownSheetId={session.playerSheetId}
          isDmView={isDmView}
          canSwitch
          onSelectSheet={(id) => {
            setSelectedSheetId(id);
            requestSheetSelection(id);
          }}
        />

        {!inSession && <NextSessionCard />}

        {/* Barra de ações enxuta abaixo do grupo: Frente/Verso + Estado + Descanso + Rolar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-z-rule px-2 py-2 lg:px-0">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex border-2 border-z-rule"
              role="tablist"
              aria-label="Lado da ficha"
            >
              <button
                type="button"
                role="tab"
                aria-selected={side === 'front'}
                onClick={() => setSide('front')}
                className={`font-anton h-8 px-3 text-[15px] ${
                  side === 'front'
                    ? 'bg-[var(--main)] text-z-black'
                    : 'bg-z-black text-z-ink3 hover:text-z-paper'
                }`}
              >
                <span className="nav-tab-stable" data-text="Frente">
                  Frente
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={side === 'back'}
                onClick={() => setSide('back')}
                className={`font-anton h-8 border-l-2 border-z-rule px-3 text-[15px] ${
                  side === 'back'
                    ? 'bg-[var(--main)] text-z-black'
                    : 'bg-z-black text-z-ink3 hover:text-z-paper'
                }`}
              >
                <span className="nav-tab-stable" data-text="Verso">
                  Verso
                </span>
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
              className="z-input h-8 px-2.5 text-[14px] disabled:opacity-60"
            >
              {(Object.keys(STATUS_LABELS) as CharacterSheet['status'][]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>

            {canEditOperational || isDmView ? (
              <button
                type="button"
                onClick={() => setRestModalOpen(true)}
                className="z-btn ctl-md gap-1.5"
                title="Abrir assistente de descanso e interlúdio OP2"
              >
                <Moon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--main)' }} aria-hidden="true" />
                <span>Descanso</span>
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={inSession}
              className={`z-btn ctl-md ${inSession ? 'is-active' : ''}`}
              title="Ocultar agendamento, exportação e edição estrutural durante a sessão"
              onClick={() => setSessionMode((enabled) => !enabled)}
            >
              {inSession ? 'Sair do modo sessão' : 'Modo sessão'}
            </button>
            {inSession && wakeLock.supported ? (
              <button
                type="button"
                aria-pressed={wakeLock.enabled}
                className={`z-btn ctl-md gap-1.5 ${wakeLock.enabled ? 'is-active' : ''}`}
                title={wakeLock.enabled ? 'Permitir que a tela apague normalmente' : 'Manter a tela ligada durante a mesa'}
                onClick={wakeLock.toggle}
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Tela ativa</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => handleOpenRoller()}
              className="z-btn-primary ctl-md gap-1.5"
            >
              <Dices className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Rolar<span className="sr-only min-[400px]:not-sr-only"> dados</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="z-btn ctl-md gap-1.5"
              title="Abrir histórico de rolagens da mesa"
            >
              <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Histórico</span>
              {state.rollHistory.length > 0 ? (
                <span className="tabular-nums text-[13px]">
                  ({state.rollHistory.length})
                </span>
              ) : null}
            </button>

            {!inSession && (
              <>
                <button
                  type="button"
                  onClick={() => setPrintPreviewOpen(true)}
                  className="z-btn ctl-md gap-1.5"
                  title="Abrir folha A4 pronta para imprimir ou salvar em PDF"
                >
                  <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only md:not-sr-only">PDF A4</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="z-btn-ghost ctl-md gap-1.5"
                  title="Baixar ficha em Markdown (.md) compatível com Obsidian"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only xl:not-sr-only">.md</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Conteúdo Frente ou Verso */}
        {side === 'front' ? (
          <SheetFront
            key={activeSheet.id}
            inSession={inSession}
            sheet={activeSheet}
            partySheets={state.sheets}
            allCards={state.cards}
            personalCards={personalCards}
            ritualCards={ritualCards}
            canEditOperational={canEditOperational}
            canEditStructural={canEditStructural}
            onTransferCard={handleTransferCard}
            latestRoll={latestSheetRoll}
            onUpdateOperational={handleUpdateOperational}
            onUpdateFullSheet={handleUpdateFullSheet}
            onOpenRoller={handleOpenRoller}
            onRollCommitted={handleRollCommitted}
            onOpenHistory={() => setHistoryOpen(true)}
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
            recap={pickRecap(state.meta)}
            privateDiarySlug={
              // Só o jogador dono da ficha: nem o Mestre, nem a prévia dele
              session.role === 'player' && session.playerSheetId === activeSheet.id
                ? session.slug
                : undefined
            }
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

      <RestInterludeModal
        open={restModalOpen}
        sheet={activeSheet}
        allSheets={state.sheets}
        castle={state.castle}
        isDm={isDmView}
        canEditOperational={canEditOperational}
        onClose={() => setRestModalOpen(false)}
        onApplySheetRest={handleApplySheetRest}
        onApplyInterlude={handleApplyInterlude}
        onApplyPartyRest={isDmView ? handleApplyPartyRest : undefined}
        onUpdateSupplyDie={isDmView ? handleUpdateSupplyDie : undefined}
        onRollCommitted={handleRollCommitted}
      />

      <PrintPreviewModal
        open={printPreviewOpen}
        sheet={activeSheet}
        personalCards={personalCards}
        ritualCards={ritualCards}
        onClose={() => setPrintPreviewOpen(false)}
      />

      {!printPreviewOpen ? (
        <div className="hidden print:block print-only-container">
          <PrintableSheetA4
            sheet={activeSheet}
            personalCards={personalCards}
            ritualCards={ritualCards}
          />
        </div>
      ) : null}
    </>
  );
};
