import React, { useState } from 'react';
import { useHotkeys } from '../../lib/hotkeys';
import { buildSessionSummaryMarkdown, localDateKey } from './session-summary';
import {
  Check,
  ClipboardCopy,
  Compass,
  Dices,
  EyeOff,
  FileCode2,
  KeyRound,
  Lock,
  PanelRightClose,
  PanelRightOpen,
  Skull,
  Swords,
  X,
} from 'lucide-react';
import type { ParsedObsidianNote } from '../../lib/obsidian-parser';
import { COMBAT_PHASES } from '../../lib/op2-rules';
import { useCampaign } from '../../lib/store';
import { restoreAt, useUndoToast } from '../../components/UndoToast';
import type {
  EncounterState,
  NamedDescription,
  PointOfInterestEntry,
  RollResult,
  ThreatEntry,
} from '../../types';
import { ChallengesPoiTab } from './ChallengesPoiTab';
import {
  addThreatToEncounter,
  mergeImportedNotesIntoCampaign,
  pluralizePt,
  rollThreatAttack,
} from './dm-utils';
import { DmPinsPanel } from './DmPinsPanel';
import { EncounterSidePanel } from './EncounterSidePanel';
import { EncounterTrackerTab } from './EncounterTrackerTab';
import { ObsidianSyncModal } from './ObsidianSyncModal';
import { ThreatBestiaryTab } from './ThreatBestiaryTab';

export type DmSubTab = 'threats' | 'challenges' | 'encounter';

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
      <div className="dossier-frame w-full p-6 text-center">
        <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-[2px] border border-line bg-canvas">
          <Lock className="h-4 w-4 text-brass" aria-hidden="true" />
        </div>
        <h1 className="font-display text-[22px] font-semibold leading-tight text-ink">
          Acesso restrito ao Mestre
        </h1>
        <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
          O Escudo Tático do DM reúne ameaças, pistas ocultas, controles de encontro e chaves
          privadas da mesa. Ele não é exibido para jogadores.
        </p>
        {isPreviewMode && onExitPreview && (
          <button
            type="button"
            onClick={onExitPreview}
            className="btn-primary mt-5 inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium"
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
  } = useCampaign();
  const offerUndo = useUndoToast();

  const [activeSubTab, setActiveSubTab] = useState<DmSubTab>('threats');
  const [splitEncounterOpen, setSplitEncounterOpen] = useState<boolean>(true);
  const [obsidianOpen, setObsidianOpen] = useState<boolean>(false);
  const [pinsOpen, setPinsOpen] = useState<boolean>(false);
  const [lastRoll, setLastRoll] = useState<RollResult | null>(null);
  const [summaryCopied, setSummaryCopied] = useState(false);
  useHotkeys({
    '1': () => setActiveSubTab('threats'),
    '2': () => setActiveSubTab('challenges'),
    '3': () => setActiveSubTab('encounter'),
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
    const markdown = buildSessionSummaryMarkdown(state);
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

  const showSideSplit = activeSubTab !== 'encounter' && splitEncounterOpen;

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 px-4 py-4 sm:px-6">
      {/* Faixa editorial plana do Escudo (zero caixa arredondada envolvendo tudo) */}
      <header className="border-b border-line pb-3">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-[24px] font-semibold leading-tight text-ink">
              Escudo Tático do Mestre
            </h1>
            <p className="mt-1 text-[13px] tabular-nums text-ink-muted">
              Rodada {dm.encounter.round} · {currentPhaseObj.shortLabel} ·{' '}
              {pluralizePt(dm.encounter.combatants.length, 'oponente ativo', 'oponentes ativos')}
            </p>
          </div>

          {/* 3 Sub-abas limpas com fio inferior 2px carmesim (0ms) */}
          <nav
            aria-label="Seções do Escudo DM"
            className="-mb-[13px] flex flex-wrap items-center gap-5"
          >
            {(
              [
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
                  id: 'encounter',
                  label: 'Encontro ao Vivo',
                  count: dm.encounter.combatants.length,
                  icon: Swords,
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
                  className={`nav-tab-btn relative inline-flex items-center gap-2 border-b-2 pb-3 pt-1 text-[14px] ${
                    active
                      ? 'border-crimson font-medium text-ink'
                      : 'border-transparent font-normal text-ink-muted'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-crimson-text' : 'text-ink-muted'}`}
                    aria-hidden="true"
                  />
                  <span className="nav-tab-stable" data-text={tab.label}>
                    {tab.label}
                  </span>
                  <span className="tabular-nums text-[13px] text-ink-muted">{tab.count}</span>
                </button>
              );
            })}
          </nav>

          {/* Ações secundárias secas */}
          <div className="flex flex-wrap items-center gap-2">
            {activeSubTab !== 'encounter' && (
              <button
                type="button"
                onClick={() => setSplitEncounterOpen((v) => !v)}
                className="btn-ghost hidden items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium xl:inline-flex"
                title="Exibir ou ocultar painel lateral de encontro"
              >
                {splitEncounterOpen ? (
                  <PanelRightClose className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                ) : (
                  <PanelRightOpen className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                )}
                Encontro lateral
              </button>
            )}

            <button
              type="button"
              onClick={() => setObsidianOpen(true)}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium"
            >
              <FileCode2 className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
              Obsidian (.md)
            </button>

            <button
              type="button"
              onClick={() => void handleExportSummary()}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium"
              title="Copia PV/PD dos PJs, recursos, encontro e rolagens de hoje em Markdown, para colar em ## 2. Ao Vivo, e baixa o .md"
            >
              {summaryCopied ? (
                <Check className="h-4 w-4 shrink-0 text-[#4E9F6E]" aria-hidden="true" />
              ) : (
                <ClipboardCopy className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
              )}
              <span className="btn-swap-label">
                <span className={summaryCopied ? 'invisible' : ''}>Resumo da sessão</span>
                <span className={summaryCopied ? '' : 'invisible'}>Copiado</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPinsOpen(true)}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium"
              title="Gerenciar PINs e links dos jogadores"
            >
              <KeyRound className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
              PINs
            </button>
          </div>
        </div>
      </header>

      {/* Faixa de resultado da última rolagem */}
      {lastRoll ? (
        <div
          role="status"
          aria-live="polite"
          className={`dossier-surface flex flex-wrap items-center justify-between gap-3 border-l-2 px-4 py-2.5 text-[13px] ${
            lastRoll.secret ? 'border-l-brass' : 'border-l-crimson'
          }`}
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Dices className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
            <span
              className={`rounded-[2px] border px-1.5 py-0.5 text-[13px] font-medium ${
                lastRoll.secret
                  ? 'border-brass-line bg-brass-wash text-brass'
                  : 'border-line bg-canvas text-ink-secondary'
              }`}
            >
              {lastRoll.secret ? 'Secreta' : 'Pública'}
            </span>
            <span className="font-medium text-ink">{lastRoll.actorName}</span>
            <span className="truncate text-ink-secondary">· {lastRoll.label}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-[13px] tabular-nums">
            <span className="text-ink-muted">
              [
              {lastRoll.dice
                .map((d) => `d${d.sides}:${d.value}${d.dropped ? '↓' : ''}`)
                .join(' + ')}
              ]
            </span>
            <span
              className={`rounded-[2px] border px-2 py-0.5 font-medium ${
                lastRoll.isCritSuccess
                  ? 'border-[#4E9F6E]/45 bg-[#4E9F6E]/15 text-[#7FD39F]'
                  : lastRoll.isCritFailure
                    ? 'border-crimson-line bg-crimson-wash text-crimson-text'
                    : 'border-line-strong bg-canvas text-ink'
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
            <span className="text-ink-secondary">
              RA <span className="font-medium text-ink">{lastRoll.ra}</span> · RB {lastRoll.rb}
            </span>
            <button
              type="button"
              onClick={() => setLastRoll(null)}
              className="btn-ghost p-1 text-ink-muted"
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
            />
          )}

          {activeSubTab === 'encounter' && (
            <EncounterTrackerTab
              encounter={dm.encounter}
              sheets={state.sheets}
              threats={dm.threats}
              rollHistory={state.rollHistory}
              onUpdateEncounter={handleUpdateEncounter}
              onUpdateSheet={(sheetId, patch) => void updatePlayerSheet(sheetId, patch)}
              onRollAttack={handleRollAttack}
            />
          )}
        </div>

        {showSideSplit && (
          <EncounterSidePanel
            encounter={dm.encounter}
            sheets={state.sheets}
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
