import React, { useEffect, useState } from 'react';
import { DM_SUBTAB_CHANGED_EVENT, DM_SUBTAB_EVENT, dmSubTabFromUrl, setUrlParam, DM_SUBTAB_SLUGS, useHotkeys } from '../../lib/hotkeys';
import { buildSessionSummaryMarkdown, localDateKey } from '../../lib/session-summary';
import {
  CalendarDays,
  Check,
  ClipboardCopy,
  Compass,
  Dices,
  EyeOff,
  Plus,
  Star,
  FileCode2,
  History,
  KeyRound,
  Lock,
  PanelRightClose,
  PanelRightOpen,
  Skull,
  Swords,
  Users,
  X,
} from 'lucide-react';
import type { ParsedObsidianNote } from '../../lib/obsidian-parser';
import { buildPublicRecap } from '../../lib/obsidian/chronicle';
import { feedbackRequest, feedbackRows } from '../../lib/session-feedback';
import { calendarDate, formatCalendarDate, normalizeCalendar } from '../../lib/calendar';
import { advanceDaysOnState, advanceTravel, INITIAL_TRAVEL, watchLabel } from '../../lib/travel';
import { COMBAT_PHASES } from '../../lib/op2-rules';
import { useCampaign } from '../../lib/store';
import { getLoadedVaultSnapshot } from '@campaign-seed';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import type {
  CampaignState,
  DmState,
  EncounterState,
  NamedDescription,
  PointOfInterestEntry,
  RollResult,
  ThreatEntry,
} from '../../types';
import { ChallengesPoiTab } from './ChallengesPoiTab';
import {
  addThreatToEncounter,
  sceneTargets,
  togglePoiInTarget,
  mergeImportedNotesIntoCampaign,
  pluralizePt,
  rollThreatAttack,
} from './dm-utils';
import { DmPinsPanel } from './DmPinsPanel';
import { EncounterSidePanel } from './EncounterSidePanel';
import { EncounterTrackerTab } from './EncounterTrackerTab';
import { ImprovTab } from './improv/ImprovTab';
import { NpcTab } from './chronicle/NpcTab';
import { TimelineTab } from './chronicle/TimelineTab';
import { ObsidianSyncModal } from './ObsidianSyncModal';
import { SessionFeedbackDialog } from './SessionFeedbackDialog';
import { ThreatBestiaryTab } from './ThreatBestiaryTab';

export type DmSubTab = 'threats' | 'challenges' | 'encounter' | 'improv' | 'npcs' | 'timeline';

const DM_SUBTABS: readonly DmSubTab[] = [
  'encounter',
  'threats',
  'challenges',
  'improv',
  'npcs',
  'timeline',
];

function isDmSubTab(value: string | null | undefined): value is DmSubTab {
  return DM_SUBTABS.includes(value as DmSubTab);
}

interface DmRestrictedViewProps {
  isPreviewMode?: boolean;
  onExitPreview?: () => void;
}

export const DmRestrictedView: React.FC<DmRestrictedViewProps> = ({
  isPreviewMode = false,
  onExitPreview,
}) => {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-md items-center justify-center px-4 py-12">
      <div className="z-panel w-full p-6 text-center">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center border-[3px] border-z-paper bg-z-black">
          <Lock className="h-4 w-4 text-z-app" aria-hidden="true" />
        </div>
        <h1 className="z-title text-[26px] leading-tight text-z-paper">
          Acesso restrito ao Mestre
        </h1>
        <p className="mt-2.5 text-[14px] leading-relaxed text-z-ink2">
          As Ferramentas do Mestre reúnem ameaças, pistas ocultas, controles de encontro e chaves
          privadas da mesa. Elas não são exibidas para jogadores.
        </p>
        {isPreviewMode && onExitPreview && (
          <button
            type="button"
            onClick={onExitPreview}
            className="z-btn-primary ctl-lg mt-5 gap-2"
          >
            <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            Sair da prévia de jogador
          </button>
        )}
      </div>
    </div>
  );
};

export const DmScreenPage: React.FC = () => {
  const {
    state,
    session,
    isDm,
    effectiveRole,
    updateCampaign,
    updatePlayerSheet,
    appendRoll,
    setPlayerPin,
    togglePreviewAsPlayer,
    sessionFeedback,
    sendWhisper,
  } = useCampaign();
  const offerUndo = useUndoToast();

  const [activeSubTab, setActiveSubTabState] = useState<DmSubTab>(() => {
    const fromUrl = dmSubTabFromUrl();
    return isDmSubTab(fromUrl) ? fromUrl : 'encounter';
  });
  const setActiveSubTab = (tab: DmSubTab) => {
    setActiveSubTabState(tab);
    setUrlParam('escudo', tab === 'encounter' ? null : DM_SUBTAB_SLUGS[tab]);
  };
  useEffect(() => {
    const onRequest = (e: Event) => {
      const sub = (e as CustomEvent<string>).detail;
      if (isDmSubTab(sub)) setActiveSubTabState(sub);
    };
    window.addEventListener(DM_SUBTAB_EVENT, onRequest);
    return () => window.removeEventListener(DM_SUBTAB_EVENT, onRequest);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent<string>(DM_SUBTAB_CHANGED_EVENT, { detail: activeSubTab }));
  }, [activeSubTab]);
  const [splitEncounterOpen, setSplitEncounterOpen] = useState<boolean>(false);
  // Desafio a abrir quando o Mestre vem da cena ("Abrir")
  const [focusChallengeId, setFocusChallengeId] = useState<string | null>(null);
  const [obsidianOpen, setObsidianOpen] = useState<boolean>(false);
  const [pinsOpen, setPinsOpen] = useState<boolean>(false);
  const [lastRoll, setLastRoll] = useState<RollResult | null>(null);
  const [summaryCopied, setSummaryCopied] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  useHotkeys({
    '1': () => setActiveSubTab('encounter'),
    '2': () => setActiveSubTab('threats'),
    '3': () => setActiveSubTab('challenges'),
    '4': () => setActiveSubTab('improv'),
    '5': () => setActiveSubTab('npcs'),
    '6': () => setActiveSubTab('timeline'),
  });

  // Guarda estrita de papel: nunca expõe dados do DM para jogadores ou em modo prévia
  if (!isDm || session.previewAsPlayer || effectiveRole !== 'dm' || !state.dm) {
    return (
      <DmRestrictedView
        isPreviewMode={isDm && session.previewAsPlayer}
        onExitPreview={togglePreviewAsPlayer}
      />
    );
  }

  const dm = state.dm;

  const handleExportSummary = async () => {
    const markdown = buildSessionSummaryMarkdown(state, new Date(), {
      feedback: feedbackRows(sessionFeedback, state.sheets).filter((r) => r.status === 'answered'),
    });
    try {
      await navigator.clipboard.writeText(markdown);
    } catch {
      // Sem permissão de área de transferência: o download abaixo ainda entrega o arquivo
    }
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${localDateKey(new Date())} - Registro do Valgris Hub.md`;
    link.click();
    URL.revokeObjectURL(url);
    setSummaryCopied(true);
    window.setTimeout(() => setSummaryCopied(false), 1800);
  };
  const currentPhaseObj =
    COMBAT_PHASES.find((p) => p.id === dm.encounter.currentPhase) ?? COMBAT_PHASES[0];

  const handleSaveThreat = (threat: ThreatEntry, isNew: boolean) => {
    void updateCampaign((prev) => {
      if (!prev.dm) return prev;
      const exists = prev.dm.threats.some((t) => t.id === threat.id);
      const threats =
        !isNew || exists
          ? prev.dm.threats.map((t) => (t.id === threat.id ? threat : t))
          : [...prev.dm.threats, threat];
      return { ...prev, dm: { ...prev.dm, threats } };
    });
  };

  const handleDeleteThreat = (threatId: string) => {
    const list = state.dm?.threats ?? [];
    const index = list.findIndex((t) => t.id === threatId);
    const removed = list[index];
    void updateCampaign((prev) => {
      if (!prev.dm) return prev;
      return {
        ...prev,
        dm: {
          ...prev.dm,
          threats: prev.dm.threats.filter((t) => t.id !== threatId),
        },
      };
    });
    if (removed) {
      offerUndo(
        <>
          <strong className="font-medium">{removed.name}</strong> saiu do bestiário.
        </>,
        () =>
          void updateCampaign((prev) =>
            prev.dm ? { ...prev, dm: { ...prev.dm, threats: restoreAt(prev.dm.threats, index, removed) } } : prev
          )
      );
    }
  };

  const handleSaveChallenge = (poi: PointOfInterestEntry, isNew: boolean) => {
    void updateCampaign((prev) => {
      if (!prev.dm) return prev;
      const exists = prev.dm.challenges.some((c) => c.id === poi.id);
      const challenges =
        !isNew || exists
          ? prev.dm.challenges.map((c) => (c.id === poi.id ? poi : c))
          : [...prev.dm.challenges, poi];
      return { ...prev, dm: { ...prev.dm, challenges } };
    });
  };

  const handleDeleteChallenge = (poiId: string) => {
    const list = state.dm?.challenges ?? [];
    const index = list.findIndex((c) => c.id === poiId);
    const removed = list[index];
    void updateCampaign((prev) => {
      if (!prev.dm) return prev;
      return {
        ...prev,
        dm: {
          ...prev.dm,
          challenges: prev.dm.challenges.filter((c) => c.id !== poiId),
        },
      };
    });
    if (removed) {
      offerUndo(
        <>
          <strong className="font-medium">{removed.name}</strong> removido.
        </>,
        () =>
          void updateCampaign((prev) =>
            prev.dm
              ? { ...prev, dm: { ...prev.dm, challenges: restoreAt(prev.dm.challenges, index, removed) } }
              : prev
          )
      );
    }
  };

  const handleUpdateEncounter = (updater: (prev: EncounterState) => EncounterState) => {
    void updateCampaign((prev) => {
      if (!prev.dm) return prev;
      return {
        ...prev,
        dm: {
          ...prev.dm,
          encounter: updater(prev.dm.encounter),
        },
      };
    });
  };

  const handleUpdateDm = (updater: (prev: DmState) => DmState) => {
    void updateCampaign((prev) => (prev.dm ? { ...prev, dm: updater(prev.dm) } : prev));
  };

  const handleAddToEncounter = (threat: ThreatEntry, count: number) => {
    handleUpdateEncounter((prev) => addThreatToEncounter(prev, threat, count));
    setSplitEncounterOpen(true);
  };

  const handleRollAttack = (
    threat: ThreatEntry,
    attack: NamedDescription,
    secret: boolean,
    actorName?: string
  ) => {
    const result = rollThreatAttack(threat, attack, { secret, actorName });
    setLastRoll(result);
    void appendRoll(result);
  };

  const handleImportNotes = (parsedItems: ParsedObsidianNote[]) => {
    void updateCampaign((prev) => mergeImportedNotesIntoCampaign(prev, parsedItems).nextState);
  };

  // Só o build local traz o vault; no publicado os dados chegam pelo Supabase ou pela importação
  const vault = getLoadedVaultSnapshot();
  const handleRefreshChronicle = vault
    ? () =>
        void updateCampaign((prev) =>
          prev.dm
            ? {
                ...prev,
                meta: { ...prev.meta, vaultRecap: buildPublicRecap(vault.timeline ?? []) },
                dm: {
                  ...prev.dm,
                  npcs: structuredClone(vault.npcs ?? []),
                  timeline: structuredClone(vault.timeline ?? []),
                },
              }
            : prev
        )
    : undefined;

  const isImprov = activeSubTab === 'improv';
  const showSideSplit = !isImprov && activeSubTab !== 'encounter' && splitEncounterOpen;

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 px-4 py-4 sm:px-6">
      {isImprov ? (
        <h1 className="z-title text-[26px] leading-none text-z-paper sm:text-[30px]">Improviso</h1>
      ) : (
        <header className="border-b-[3px] border-z-paper pb-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="w-full">
              <h1 className="z-title text-[26px] leading-none text-z-paper sm:text-[30px]">
                Ferramentas do Mestre
              </h1>
              <p className="mt-2 font-typewriter text-[13px] tabular-nums text-z-ink3">
                Rodada {dm.encounter.round} · {currentPhaseObj.shortLabel} ·{' '}
                {pluralizePt(dm.encounter.combatants.length, 'oponente ativo', 'oponentes ativos')}
              </p>
            </div>

            {/* Sub-abas Zine com Encontro ao Vivo em 1º lugar */}
            <nav
              aria-label="Seções das Ferramentas"
              className="flex flex-wrap items-center gap-1.5 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[&>*]:shrink-0 max-sm:-mx-4 max-sm:w-[calc(100%+2rem)] max-sm:px-4 max-sm:pb-1"
            >
              {(
                [
                  {
                    id: 'encounter',
                    label: 'Encontro ao Vivo',
                    count: dm.encounter.combatants.length,
                    icon: Swords,
                  },
                  {
                    id: 'threats',
                    label: 'Ameaças',
                    count: dm.threats.length,
                    icon: Skull,
                  },
                  {
                    id: 'challenges',
                    label: 'Desafios e Pontos',
                    count: dm.challenges.length,
                    icon: Compass,
                  },
                  {
                    id: 'npcs',
                    label: 'NPCs',
                    count: dm.npcs?.length ?? 0,
                    icon: Users,
                  },
                  {
                    id: 'timeline',
                    label: 'Linha do Tempo',
                    count: dm.timeline?.length ?? 0,
                    icon: History,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeSubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSubTab(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`z-btn ctl-md gap-2 ${active ? 'is-active' : ''}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                    <span className="tabular-nums opacity-80">({tab.count})</span>
                  </button>
                );
              })}
            </nav>

            {/* Ações secundárias */}
            <div className="flex flex-wrap items-center gap-2 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[&>*]:shrink-0 max-sm:-mx-4 max-sm:w-[calc(100%+2rem)] max-sm:px-4 max-sm:pb-1">
              {activeSubTab !== 'encounter' && (
                <button
                  type="button"
                  onClick={() => setSplitEncounterOpen((v) => !v)}
                  aria-pressed={splitEncounterOpen}
                  className={`z-btn ctl-md hidden gap-1.5 xl:inline-flex ${
                    splitEncounterOpen ? 'is-active' : ''
                  }`}
                  title="Exibir ou ocultar painel lateral de encontro"
                >
                  {splitEncounterOpen ? (
                    <PanelRightClose className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <PanelRightOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  Encontro lateral
                </button>
              )}

              <button
                type="button"
                onClick={() => setObsidianOpen(true)}
                className="z-btn ctl-md gap-1.5"
              >
                <FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Obsidian
              </button>

              <button type="button" onClick={() => setFeedbackOpen(true)} className="z-btn ctl-md gap-1.5">
                <Star className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Encerrar sessão
              </button>

              <button
                type="button"
                onClick={() => void handleExportSummary()}
                className="z-btn ctl-md gap-1.5"
                title="Copia estado dos PJs, recursos, Castelo, Mapa 3D, encontro e rolagens públicas em Markdown, para colar em ## 2. Ao Vivo / ## 3. Pós-Sessão, e baixa o .md"
              >
                {summaryCopied ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-z-ok" aria-hidden="true" />
                ) : (
                  <ClipboardCopy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="btn-swap-label">
                  <span className={summaryCopied ? 'invisible' : ''}>Resumo da sessão</span>
                  <span className={summaryCopied ? '' : 'invisible'}>Copiado</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPinsOpen(true)}
                className="z-btn ctl-md gap-1.5"
                title="Gerenciar PINs e links dos jogadores"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                PINs
              </button>
            </div>
          </div>

          {/* Faixa compacta de tempo do mundo (Calendário · Estação · Vigília · Clima) */}
          {(() => {
            const cal = normalizeCalendar(dm.calendar);
            const cDate = calendarDate(cal);
            const tr = dm.travel ?? INITIAL_TRAVEL;
            const handleStepWatch = () => {
              void updateCampaign((prev) => {
                if (!prev.dm) return prev;
                const { travel: nextTravel, daysAdvanced } = advanceTravel(prev.dm.travel, 1);
                let next: CampaignState = {
                  ...prev,
                  dm: { ...prev.dm, travel: { ...nextTravel, days: Math.max(0, nextTravel.days) } },
                };
                if (daysAdvanced !== 0) next = advanceDaysOnState(next, daysAdvanced, 'Vigília');
                return next;
              });
            };
            return (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-z-rule pt-2 font-typewriter text-[13px] text-z-ink2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1.5 text-z-paper">
                    <CalendarDays className="h-3.5 w-3.5 text-z-app" aria-hidden="true" />
                    <span className="tabular-nums">{formatCalendarDate(cal)}</span>
                  </span>
                  <span className="text-z-ink3">{cDate.season}</span>
                  <span className="text-z-app">{watchLabel(tr.watch)}</span>
                  {tr.weather ? <span className="text-z-ink3">· {tr.weather}</span> : null}
                </div>
                <button
                  type="button"
                  onClick={handleStepWatch}
                  className="z-btn ctl-sm gap-1"
                  title="Avançar 1 vigília (6 horas) no relógio da campanha"
                >
                  <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>1 vigília</span>
                </button>
              </div>
            );
          })()}
        </header>
      )}

      {/* Faixa de resultado da última rolagem */}
      {lastRoll ? (
        <div
          role="status"
          aria-live="polite"
          className={`z-panel flex flex-wrap items-center justify-between gap-3 border-l-[6px] px-4 py-2.5 text-[13px] ${
            lastRoll.secret ? 'border-l-z-app' : 'border-l-z-app2'
          }`}
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Dices className="h-4 w-4 shrink-0 text-z-ink3" aria-hidden="true" />
            <span className={lastRoll.secret ? 'z-tag' : 'z-tag--pink'}>
              {lastRoll.secret ? 'Secreta' : 'Pública'}
            </span>
            <span className="font-anton text-[15px] uppercase tracking-[0.04em] text-z-paper">
              {lastRoll.actorName}
            </span>
            <span className="truncate text-z-ink2">· {lastRoll.label}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-[13px] tabular-nums">
            <span className="text-z-ink3">
              [
              {lastRoll.dice
                .map((d) => `d${d.sides}:${d.value}${d.dropped ? '↓' : ''}`)
                .join(' + ')}
              ]
            </span>
            <span
              className={`border-2 px-2 py-0.5 font-anton uppercase tracking-[0.04em] ${
                lastRoll.isCritSuccess
                  ? 'border-z-ok bg-z-black text-z-ok'
                  : lastRoll.isCritFailure
                    ? 'border-z-app2 bg-z-app2 text-z-black'
                    : 'border-z-paper bg-z-black text-z-paper'
              }`}
            >
              Total {lastRoll.total}
              {lastRoll.dt !== undefined ? ` / DT ${lastRoll.dt}` : ''}
              {lastRoll.isCritSuccess
                ? ' · Crítico'
                : lastRoll.isCritFailure
                  ? ' · Falha crítica'
                  : lastRoll.success === true
                    ? ' · Sucesso'
                    : lastRoll.success === false
                      ? ' · Falha'
                      : ''}
            </span>
            <span className="text-z-ink2">
              RA <span className="text-z-paper">{lastRoll.ra}</span> · RB {lastRoll.rb}
            </span>
            <button
              type="button"
              onClick={() => setLastRoll(null)}
              className="z-btn-ghost flex h-7 w-7 items-center justify-center p-0"
              aria-label="Dispensar resultado da rolagem"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Área principal (com coluna lateral de encontro opcional em xl) */}
      <div
        className={
          showSideSplit
            ? 'grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_316px]'
            : 'block'
        }
      >
        <div className="min-w-0">
          {activeSubTab === 'threats' && (
            <ThreatBestiaryTab
              slug={session.slug}
              threats={dm.threats}
              onSaveThreat={handleSaveThreat}
              onDeleteThreat={handleDeleteThreat}
              onAddToEncounter={handleAddToEncounter}
              onRollAttack={(threat, atk, secret) => handleRollAttack(threat, atk, secret)}
            />
          )}

          {activeSubTab === 'challenges' && (
            <ChallengesPoiTab
              slug={session.slug}
              challenges={dm.challenges}
              onSaveChallenge={handleSaveChallenge}
              onDeleteChallenge={handleDeleteChallenge}
              scenes={sceneTargets(dm)}
              onToggleInScene={(sceneId, poiId) =>
                handleUpdateDm((prev) => togglePoiInTarget(prev, sceneId, poiId))
              }
              onOpenScene={() => setActiveSubTab('encounter')}
              focusId={focusChallengeId}
            />
          )}

          {isImprov && (
            <ImprovTab state={state} dm={dm} onUpdateDm={handleUpdateDm} onUpdateState={(fn) => void updateCampaign(fn)} onSendWhisper={sendWhisper} />
          )}

          {activeSubTab === 'npcs' && (
            <NpcTab npcs={dm.npcs ?? []} onRefresh={handleRefreshChronicle} />
          )}

          {activeSubTab === 'timeline' && (
            <TimelineTab entries={dm.timeline ?? []} onRefresh={handleRefreshChronicle} />
          )}

          {activeSubTab === 'encounter' && (
            <EncounterTrackerTab
              dm={dm}
              encounter={dm.encounter}
              sheets={state.sheets}
              threats={dm.threats}
              rollHistory={state.rollHistory}
              onUpdateEncounter={handleUpdateEncounter}
              onUpdateSheet={(sheetId, patch) => void updatePlayerSheet(sheetId, patch)}
              onUpdateDm={handleUpdateDm}
              onSendWhisper={sendWhisper}
              onSaveChallenge={handleSaveChallenge}
              onOpenChallenge={(poiId) => {
                setFocusChallengeId(poiId);
                setActiveSubTab('challenges');
              }}
              onRollAttack={handleRollAttack}
            />
          )}
        </div>

        {showSideSplit && (
          <EncounterSidePanel
            encounter={dm.encounter}
            sheets={state.sheets}
            challenges={dm.challenges}
            onUpdateEncounter={handleUpdateEncounter}
            onOpenFullEncounter={() => setActiveSubTab('encounter')}
          />
        )}
      </div>

      {/* Modais */}
      <ObsidianSyncModal
        open={obsidianOpen}
        state={state}
        onImportNotes={handleImportNotes}
        onClose={() => setObsidianOpen(false)}
      />

      {feedbackOpen ? (
        <SessionFeedbackDialog
          rows={feedbackRows(sessionFeedback, state.sheets)}
          savedWishes={dm.savedWishes ?? []}
          onRequest={async (sheetIds) => {
            const sent = await Promise.all(sheetIds.map((id) => sendWhisper(feedbackRequest(id))));
            return sent.every(Boolean);
          }}
          onSaveWish={(who, text) =>
            handleUpdateDm((prev) => {
              const list = prev.savedWishes ?? [];
              if (list.some((w) => w.who === who && w.text === text)) return prev;
              return {
                ...prev,
                savedWishes: [
                  {
                    id: `wish-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
                    who,
                    text,
                    savedAt: new Date().toISOString(),
                  },
                  ...list,
                ],
              };
            })
          }
          onToggleWishDone={(wishId) =>
            handleUpdateDm((prev) => ({
              ...prev,
              savedWishes: (prev.savedWishes ?? []).map((w) =>
                w.id === wishId ? { ...w, done: !w.done } : w
              ),
            }))
          }
          onDeleteWish={(wishId) =>
            handleUpdateDm((prev) => ({
              ...prev,
              savedWishes: (prev.savedWishes ?? []).filter((w) => w.id !== wishId),
            }))
          }
          onClose={() => setFeedbackOpen(false)}
        />
      ) : null}

      <DmPinsPanel
        open={pinsOpen}
        session={session}
        sheets={state.sheets}
        playerPins={dm.playerPins}
        onSetPlayerPin={(sheetId, pin) => void setPlayerPin(sheetId, pin)}
        onClose={() => setPinsOpen(false)}
      />
    </div>
  );
};
