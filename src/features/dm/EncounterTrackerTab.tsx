import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckSquare,
  Dices,
  Eye,
  EyeOff,
  Minus,
  Plus,
  RotateCcw,
  Square,
  Timer,
  Trash2,
} from 'lucide-react';
import {
  COMBAT_PHASES,
  ELEMENTS,
  ESSENTIAL_CONDITIONS,
  MEMBRANE_STATES,
} from '../../lib/op2-rules';
import type {
  CharacterSheet,
  CombatPhase,
  EncounterState,
  MembraneState,
  NamedDescription,
  PlayerSheetPatch,
  RollResult,
  ThreatEntry,
} from '../../types';
import {
  addThreatToEncounter,
  adjustCombatantHp,
  advanceEncounterPhase,
  ELEMENT_STYLE_MAP,
  toggleCombatantCondition,
} from './dm-utils';

interface EncounterTrackerTabProps {
  encounter: EncounterState;
  sheets: CharacterSheet[];
  threats: ThreatEntry[];
  rollHistory: RollResult[];
  onUpdateEncounter: (updater: (prev: EncounterState) => EncounterState) => void;
  onUpdateSheet: (sheetId: string, patch: PlayerSheetPatch) => void;
  onRollAttack: (
    threat: ThreatEntry,
    attack: NamedDescription,
    secret: boolean,
    actorName?: string
  ) => void;
}

function getMembraneActiveClasses(id: MembraneState): string {
  if (id === 'rompida' || id === 'arruinada') {
    return 'bg-crimson-wash text-crimson-text border-t-2 border-t-crimson';
  }
  if (id === 'danificada') {
    return 'bg-brass-wash text-brass border-t-2 border-t-brass';
  }
  return 'bg-surface-hover text-ink border-t-2 border-t-ink-secondary';
}

export const EncounterTrackerTab: React.FC<EncounterTrackerTabProps> = ({
  encounter,
  sheets,
  threats,
  rollHistory,
  onUpdateEncounter,
  onUpdateSheet,
  onRollAttack,
}) => {
  const [selectedThreatId, setSelectedThreatId] = useState<string>(threats[0]?.id ?? '');
  const [addQty, setAddQty] = useState<number>(1);
  const [secretRolls, setSecretRolls] = useState<boolean>(true);
  const [customConditionByCmb, setCustomConditionByCmb] = useState<Record<string, string>>({});
  const [openConditionPickerId, setOpenConditionPickerId] = useState<string | null>(null);

  const threatById = useMemo(
    () => new Map(threats.map((t) => [t.id, t])),
    [threats]
  );

  const currentPhaseObj =
    COMBAT_PHASES.find((p) => p.id === encounter.currentPhase) ?? COMBAT_PHASES[0];
  const currentMembraneObj =
    MEMBRANE_STATES.find((m) => m.id === encounter.membraneState) ?? MEMBRANE_STATES[1];

  const countdownMax = Math.max(1, encounter.countdownMax ?? 5);
  const countdownCurrent = Math.max(0, Math.min(countdownMax, encounter.countdownCurrent ?? 0));

  const adjustSheetStat = (
    sheet: CharacterSheet,
    stat: 'pv' | 'pd' | 'pa',
    delta: number
  ) => {
    const cur = sheet[stat];
    const nextVal = Math.max(0, Math.min(cur.max, cur.current + delta));
    onUpdateSheet(sheet.id, {
      [stat]: { ...cur, current: nextVal },
    });
  };

  const handleQuickAddThreat = () => {
    const threat = threatById.get(selectedThreatId) ?? threats[0];
    if (!threat) return;
    onUpdateEncounter((prev) => addThreatToEncounter(prev, threat, addQty));
  };

  const handleResetEncounter = () => {
    if (
      encounter.combatants.length > 0 &&
      !window.confirm('Reiniciar rodada para 1 e limpar todos os oponentes do encontro?')
    ) {
      return;
    }
    onUpdateEncounter((prev) => ({
      ...prev,
      active: false,
      round: 1,
      currentPhase: 'geral',
      combatants: [],
      countdownCurrent: 0,
    }));
  };

  const recentRolls = rollHistory.slice(0, 8);

  return (
    <div className="space-y-6">
      {/* Bloco de Comando da Cena (sem gaiolas aninhadas) */}
      <section className="space-y-3">
        {/* Linha de comando: título inline, Rodada, único CTA primário Avançar fase e Limpar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                encounter.active ? 'bg-crimson' : 'bg-ink-faint'
              }`}
              title={encounter.active ? 'Encontro ativo' : 'Preparando cena'}
              aria-hidden="true"
            />
            <span className="shrink-0 text-[13px] font-medium text-ink-muted">
              {encounter.active ? 'Em combate' : 'Preparando cena'}
            </span>
            <span className="text-line-strong" aria-hidden="true">
              |
            </span>
            <input
              type="text"
              aria-label="Nome do encontro"
              value={encounter.name}
              onChange={(e) =>
                onUpdateEncounter((prev) => ({ ...prev, name: e.target.value }))
              }
              className="min-w-[160px] flex-1 border-b border-transparent bg-transparent font-display text-[22px] font-semibold text-ink hover:border-line focus:border-crimson-line"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Controle de rodada contíguo (0ms) */}
            <div className="inline-flex items-center divide-x divide-line rounded-[2px] border border-line bg-surface">
              <span className="px-2.5 py-1.5 text-[13px] text-ink-muted">Rodada</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateEncounter((prev) => ({
                    ...prev,
                    round: Math.max(1, prev.round - 1),
                  }))
                }
                className="flex h-8 w-8 items-center justify-center text-ink-secondary hover:bg-surface-hover hover:text-ink"
                aria-label="Diminuir rodada"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="min-w-[34px] px-2 text-center font-display text-[20px] font-semibold leading-none tabular-nums text-ink">
                {encounter.round}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateEncounter((prev) => ({ ...prev, round: prev.round + 1 }))
                }
                className="flex h-8 w-8 items-center justify-center text-ink-secondary hover:bg-surface-hover hover:text-ink"
                aria-label="Aumentar rodada"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Único botão primário da visão */}
            <button
              type="button"
              onClick={() => onUpdateEncounter((prev) => advanceEncounterPhase(prev))}
              className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium"
            >
              Avançar fase
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleResetEncounter}
              className="btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium"
              title="Reiniciar rodada e limpar oponentes"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Limpar
            </button>
          </div>
        </div>

        {/* 3 Fases oficiais do OP2 Beta 1.2 numa única faixa contínua (divide-x) */}
        <div
          role="group"
          aria-label="Fases de combate OP2 Beta 1.2"
          className="grid grid-cols-1 divide-y divide-line rounded-[2px] border border-line bg-surface md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          {COMBAT_PHASES.map((phase) => {
            const active = encounter.currentPhase === phase.id;
            return (
              <button
                key={phase.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onUpdateEncounter((prev) => ({
                    ...prev,
                    active: true,
                    currentPhase: phase.id,
                  }))
                }
                className={`relative px-4 py-3 text-left ${
                  active
                    ? 'bg-crimson-wash text-ink'
                    : 'bg-transparent text-ink-secondary hover:bg-surface-hover'
                }`}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[2px] bg-crimson"
                  />
                ) : null}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-medium text-ink">{phase.label}</span>
                  {active ? (
                    <span className="text-[13px] font-medium text-crimson-text">Ativa</span>
                  ) : null}
                </div>
                <p className="mt-1 text-[13px] leading-snug text-ink-muted">{phase.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Faixa unificada: Estado da Membrana + Contagem Regressiva divididas por 1px */}
        <div className="grid grid-cols-1 divide-y divide-line rounded-[2px] border border-line bg-surface lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Esquerda: Estado da Membrana */}
          <div className="p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-ink-secondary">
                Estado da Membrana
              </span>
              <div
                role="group"
                aria-label="Estado da Membrana"
                className="inline-flex flex-wrap divide-x divide-line rounded-[2px] border border-line bg-canvas"
              >
                {MEMBRANE_STATES.map((ms) => {
                  const active = encounter.membraneState === ms.id;
                  return (
                    <button
                      key={ms.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onUpdateEncounter((prev) => ({
                          ...prev,
                          membraneState: ms.id as MembraneState,
                        }))
                      }
                      className={`px-2 py-1 text-[13px] font-medium ${
                        active
                          ? getMembraneActiveClasses(ms.id)
                          : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
                      }`}
                    >
                      {ms.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="mt-2 text-[13px] leading-snug text-ink-muted">
              {currentMembraneObj.ruleSummary}
            </p>
          </div>

          {/* Direita: Contagem Regressiva */}
          <div className="p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-[180px] flex-1 items-center gap-1.5">
                <Timer className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                <input
                  type="text"
                  aria-label="Nome da contagem regressiva"
                  value={encounter.countdownName ?? 'Contagem Regressiva da Cena'}
                  onChange={(e) =>
                    onUpdateEncounter((prev) => ({
                      ...prev,
                      countdownName: e.target.value,
                    }))
                  }
                  className="w-full min-w-0 border-b border-transparent bg-transparent text-[14px] font-medium text-ink hover:border-line focus:border-crimson-line"
                />
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <div className="inline-flex items-center divide-x divide-line rounded-[2px] border border-line bg-canvas">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateEncounter((prev) => ({
                        ...prev,
                        countdownCurrent: Math.max(0, (prev.countdownCurrent ?? 0) - 1),
                      }))
                    }
                    className="flex h-7 w-7 items-center justify-center text-ink-secondary hover:bg-surface-hover hover:text-ink"
                    aria-label="Diminuir contagem"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="min-w-[44px] px-1.5 text-center font-mono text-[13px] font-medium tabular-nums text-ink">
                    {countdownCurrent}/{countdownMax}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateEncounter((prev) => ({
                        ...prev,
                        countdownCurrent: Math.min(
                          countdownMax,
                          (prev.countdownCurrent ?? 0) + 1
                        ),
                      }))
                    }
                    className="flex h-7 w-7 items-center justify-center text-ink-secondary hover:bg-surface-hover hover:text-ink"
                    aria-label="Avançar contagem"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <select
                  aria-label="Máximo da contagem regressiva"
                  value={countdownMax}
                  onChange={(e) => {
                    const nextMax = Number(e.target.value);
                    onUpdateEncounter((prev) => ({
                      ...prev,
                      countdownMax: nextMax,
                      countdownCurrent: Math.min(prev.countdownCurrent ?? 0, nextMax),
                    }));
                  }}
                  className="dossier-input px-2 py-1 text-[13px] tabular-nums"
                >
                  {[3, 4, 5, 6, 8, 10].map((m) => (
                    <option key={m} value={m}>
                      máx {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Entalhes secos da contagem regressiva */}
            <div className="mt-2.5 flex items-center gap-1.5">
              {Array.from({ length: countdownMax }).map((_, i) => {
                const filled = i < countdownCurrent;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      onUpdateEncounter((prev) => ({
                        ...prev,
                        countdownCurrent: i + 1 === countdownCurrent ? i : i + 1,
                      }))
                    }
                    className={`h-2.5 flex-1 rounded-[1px] border ${
                      filled
                        ? 'border-crimson-line bg-crimson'
                        : 'border-line bg-canvas hover:border-line-strong'
                    }`}
                    aria-label={`Marco ${i + 1} de ${countdownMax}`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Grade Principal: 4 PJs em tempo real | Oponentes no Encontro (sem caixas aninhadas) */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        {/* Esquerda: Personagens do Grupo */}
        <section>
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <h2 className="font-display text-[20px] font-semibold text-ink">
              Personagens do grupo ({sheets.length})
            </h2>
            <span className="text-[13px] text-ink-muted">Sincronizado com Fichas</span>
          </div>

          <div className="divide-y divide-line border-y border-line bg-surface">
            {sheets.map((sheet) => {
              const pvPct =
                sheet.pv.max > 0 ? Math.round((sheet.pv.current / sheet.pv.max) * 100) : 0;
              const pdPct =
                sheet.pd.max > 0 ? Math.round((sheet.pd.current / sheet.pd.max) * 100) : 0;
              const allMarks = [...sheet.conditions, ...sheet.lesions, ...sheet.traumas];

              return (
                <div key={sheet.id} className="px-4 py-3.5">
                  {/* Linha 1: Nome, perfil/vocação, Pavor e PA */}
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-display text-[20px] font-semibold leading-tight text-ink">
                        {sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name}
                      </span>
                      <span className="ml-2 text-[13px] text-ink-muted">
                        {sheet.profile} · {sheet.vocation}
                        {sheet.playerName ? ` · ${sheet.playerName}` : ''}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 text-[13px]">
                      {sheet.dreadDie ? (
                        <span className="rounded-[2px] border border-crimson-line bg-crimson-wash px-1.5 py-0.5 font-mono text-[13px] font-medium text-crimson-text">
                          Pavor {sheet.dreadDie}
                        </span>
                      ) : null}

                      <div className="inline-flex items-center gap-1.5 font-mono tabular-nums text-ink-secondary">
                        <span>
                          PA {sheet.pa.current}/{sheet.pa.max}
                        </span>
                        <div className="inline-flex divide-x divide-line rounded-[2px] border border-line bg-canvas">
                          <button
                            type="button"
                            onClick={() => adjustSheetStat(sheet, 'pa', -1)}
                            className="px-1.5 py-0.5 text-[13px] text-ink-secondary hover:bg-surface-hover hover:text-ink"
                            aria-label={`Diminuir PA de ${sheet.name}`}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustSheetStat(sheet, 'pa', 1)}
                            className="px-1.5 py-0.5 text-[13px] text-ink-secondary hover:bg-surface-hover hover:text-ink"
                            aria-label={`Aumentar PA de ${sheet.name}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Linha 2: PV (Carmesim) e PD (Azul-Real) lado a lado sem subcaixas */}
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    {/* PV */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-medium text-crimson-text">PV</span>
                        <span className="font-mono font-medium tabular-nums text-ink">
                          {sheet.pv.current}/{sheet.pv.max}
                        </span>
                      </div>
                      <div className="h-1 w-full bg-canvas">
                        <div
                          className="h-full bg-crimson"
                          style={{ width: `${Math.max(0, Math.min(100, pvPct))}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-4 divide-x divide-line rounded-[2px] border border-line bg-canvas">
                        {[-5, -1, +1, +5].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => adjustSheetStat(sheet, 'pv', d)}
                            className={`py-1 font-mono text-[13px] font-medium tabular-nums ${
                              d < 0
                                ? 'text-crimson-text hover:bg-crimson-wash'
                                : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
                            }`}
                          >
                            {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* PD (Azul-Real reservado) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-medium text-valgris-bright">PD</span>
                        <span className="font-mono font-medium tabular-nums text-ink">
                          {sheet.pd.current}/{sheet.pd.max}
                        </span>
                      </div>
                      <div className="h-1 w-full bg-canvas">
                        <div
                          className="h-full bg-valgris"
                          style={{ width: `${Math.max(0, Math.min(100, pdPct))}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-4 divide-x divide-line rounded-[2px] border border-line bg-canvas">
                        {[-2, -1, +1, +2].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => adjustSheetStat(sheet, 'pd', d)}
                            className={`py-1 font-mono text-[13px] font-medium tabular-nums ${
                              d < 0
                                ? 'text-valgris-bright hover:bg-valgris-wash'
                                : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
                            }`}
                          >
                            {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Marcas ativas */}
                  {allMarks.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {allMarks.map((m) => (
                        <span
                          key={m.id}
                          title={m.effect}
                          className="rounded-[2px] border border-brass-line bg-brass-wash px-1.5 py-0.5 text-[13px] text-brass"
                        >
                          {m.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        {/* Direita: Oponentes no Encontro */}
        <section className="flex flex-col">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[20px] font-semibold text-ink">
              Oponentes no encontro ({encounter.combatants.length})
            </h2>

            <button
              type="button"
              onClick={() => setSecretRolls((v) => !v)}
              aria-pressed={secretRolls}
              className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 text-[13px] font-medium ${
                secretRolls
                  ? 'border-brass-line bg-brass-wash text-brass'
                  : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'
              }`}
              title="Define se rolagens rápidas dos oponentes ficam secretas ou visíveis aos jogadores"
            >
              {secretRolls ? (
                <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              {secretRolls ? 'Rolagens secretas' : 'Rolagens públicas'}
            </button>
          </div>

          {/* Barra compacta de adição */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <select
              aria-label="Escolher ameaça para adicionar"
              value={selectedThreatId}
              onChange={(e) => setSelectedThreatId(e.target.value)}
              className="dossier-input min-w-[180px] flex-1 px-2.5 py-1.5 text-[13px]"
            >
              {threats.length === 0 ? (
                <option value="">Nenhuma ameaça no bestiário</option>
              ) : (
                threats.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (PV {t.pv} · {ELEMENTS[t.element].label})
                  </option>
                ))
              )}
            </select>
            <select
              aria-label="Quantidade de instâncias"
              value={addQty}
              onChange={(e) => setAddQty(Number(e.target.value))}
              className="dossier-input w-20 px-2 py-1.5 text-[13px] tabular-nums"
            >
              {[1, 2, 3, 4, 6].map((n) => (
                <option key={n} value={n}>
                  ×{n}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleQuickAddThreat}
              disabled={threats.length === 0}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              Adicionar
            </button>
          </div>

          {/* Lista de Oponentes (linhas editoriais densas ou empty state tipográfico) */}
          {encounter.combatants.length === 0 ? (
            <div className="border-y border-line bg-surface px-5 py-8 text-center">
              <p className="text-[14px] font-medium text-ink">
                Nenhum oponente ativo na cena.
              </p>
              <p className="mt-1 text-[13px] text-ink-muted">
                Escolha uma criatura acima ou adicione direto pelo Bestiário.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line border-y border-line bg-surface">
              {encounter.combatants.map((cmb) => {
                const threat = threatById.get(cmb.refId);
                const defeated = cmb.pvCurrent <= 0;
                const pvPct =
                  cmb.pvMax > 0 ? Math.round((cmb.pvCurrent / cmb.pvMax) * 100) : 0;
                const elemStyle = ELEMENT_STYLE_MAP[cmb.element ?? 'mundano'];
                const customCond = customConditionByCmb[cmb.id] ?? '';

                return (
                  <div
                    key={cmb.id}
                    className={`border-l-2 px-4 py-3.5 ${defeated ? 'opacity-50' : ''}`}
                    style={{ borderLeftColor: elemStyle.accent }}
                  >
                    {/* Linha 1: Checkbox agiu, Nome, Elemento/RD, Fase declarada e Remover */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateEncounter((prev) => ({
                              ...prev,
                              combatants: prev.combatants.map((item) =>
                                item.id === cmb.id
                                  ? { ...item, actedThisRound: !item.actedThisRound }
                                  : item
                              ),
                            }))
                          }
                          title="Marcar se já agiu nesta rodada"
                          aria-label={`Marcar ação de ${cmb.name}`}
                          className="shrink-0 text-ink-muted hover:text-ink"
                        >
                          {cmb.actedThisRound ? (
                            <CheckSquare className="h-4 w-4 text-[#4E9F6E]" aria-hidden="true" />
                          ) : (
                            <Square className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                        <span
                          className={`truncate font-display text-[19px] font-semibold leading-tight ${
                            defeated ? 'line-through text-ink-muted' : 'text-ink'
                          }`}
                        >
                          {cmb.name}
                        </span>
                        {cmb.element ? (
                          <span className={`text-[13px] font-medium ${elemStyle.text}`}>
                            · {ELEMENTS[cmb.element].label}
                          </span>
                        ) : null}
                        {cmb.rd && cmb.rd !== '—' ? (
                          <span className="text-[13px] tabular-nums text-ink-muted">
                            · RD {cmb.rd}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <select
                          aria-label={`Fase declarada de ${cmb.name}`}
                          value={cmb.declaredPhase ?? ''}
                          onChange={(e) => {
                            const val = (e.target.value || null) as CombatPhase | null;
                            onUpdateEncounter((prev) => ({
                              ...prev,
                              combatants: prev.combatants.map((item) =>
                                item.id === cmb.id ? { ...item, declaredPhase: val } : item
                              ),
                            }));
                          }}
                          className="dossier-input px-2 py-1 text-[13px]"
                        >
                          <option value="">Fase…</option>
                          {COMBAT_PHASES.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.shortLabel}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateEncounter((prev) => ({
                              ...prev,
                              combatants: prev.combatants.filter((item) => item.id !== cmb.id),
                            }))
                          }
                          className="btn-ghost p-1.5 text-ink-muted hover:text-crimson-text"
                          aria-label={`Remover ${cmb.name}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Linha 2: PV + Controles contíguos 0ms */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <div className="min-w-[140px] flex-1 space-y-1">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="text-ink-muted">
                            {defeated ? 'Derrotado' : 'PV'}
                          </span>
                          <span className="font-mono font-medium tabular-nums text-ink">
                            {cmb.pvCurrent}/{cmb.pvMax}
                          </span>
                        </div>
                        <div className="h-1 w-full bg-canvas">
                          <div
                            className="h-full bg-crimson"
                            style={{ width: `${Math.max(0, Math.min(100, pvPct))}%` }}
                          />
                        </div>
                      </div>

                      <div className="inline-flex divide-x divide-line rounded-[2px] border border-line bg-canvas">
                        {[-5, -1, +1, +5].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() =>
                              onUpdateEncounter((prev) => adjustCombatantHp(prev, cmb.id, d))
                            }
                            className={`px-2.5 py-1 font-mono text-[13px] font-medium tabular-nums ${
                              d < 0
                                ? 'text-crimson-text hover:bg-crimson-wash'
                                : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
                            }`}
                          >
                            {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Ataques rápidos da ameaça */}
                    {threat && threat.attacks.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {threat.attacks.map((atk, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onRollAttack(threat, atk, secretRolls, cmb.name)}
                            className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium"
                            title={atk.desc}
                          >
                            <Dices className="h-3.5 w-3.5 shrink-0 text-crimson-text" aria-hidden="true" />
                            {atk.name}
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {/* Condições & Nota rápida */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {cmb.conditions.map((cond) => (
                        <button
                          key={cond}
                          type="button"
                          onClick={() =>
                            onUpdateEncounter((prev) =>
                              toggleCombatantCondition(prev, cmb.id, cond)
                            )
                          }
                          className="rounded-[2px] border border-brass-line bg-brass-wash px-2 py-0.5 text-[13px] text-brass hover:border-crimson-line hover:text-crimson-text"
                          title="Clique para remover condição"
                        >
                          {cond} ×
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setOpenConditionPickerId((cur) => (cur === cmb.id ? null : cmb.id))
                        }
                        className="rounded-[2px] border border-line bg-canvas px-2 py-0.5 text-[13px] text-ink-secondary hover:border-line-strong hover:text-ink"
                      >
                        + Condição
                      </button>
                      <input
                        type="text"
                        aria-label={`Nota tática de ${cmb.name}`}
                        value={cmb.notes ?? ''}
                        onChange={(e) =>
                          onUpdateEncounter((prev) => ({
                            ...prev,
                            combatants: prev.combatants.map((item) =>
                              item.id === cmb.id ? { ...item, notes: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Nota rápida (alvo, zona, postura…)"
                        className="dossier-input min-w-[160px] flex-1 px-2.5 py-1 text-[13px]"
                      />
                    </div>

                    {openConditionPickerId === cmb.id ? (
                      <div className="mt-2.5 border-t border-line-subtle pt-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {ESSENTIAL_CONDITIONS.map((ec) => {
                            const has = cmb.conditions.includes(ec.name);
                            return (
                              <button
                                key={ec.name}
                                type="button"
                                title={ec.effect}
                                onClick={() =>
                                  onUpdateEncounter((prev) =>
                                    toggleCombatantCondition(prev, cmb.id, ec.name)
                                  )
                                }
                                className={`rounded-[2px] border px-2 py-0.5 text-[13px] ${
                                  has
                                    ? 'border-brass-line bg-brass-wash text-brass'
                                    : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                                }`}
                              >
                                {ec.name}
                              </button>
                            );
                          })}
                        </div>
                        <div className="mt-2 flex gap-2">
                          <input
                            type="text"
                            value={customCond}
                            onChange={(e) =>
                              setCustomConditionByCmb((prev) => ({
                                ...prev,
                                [cmb.id]: e.target.value,
                              }))
                            }
                            placeholder="Outra condição…"
                            className="dossier-input flex-1 px-2.5 py-1 text-[13px]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!customCond.trim()) return;
                              onUpdateEncounter((prev) =>
                                toggleCombatantCondition(prev, cmb.id, customCond)
                              );
                              setCustomConditionByCmb((prev) => ({ ...prev, [cmb.id]: '' }));
                            }}
                            className="btn-secondary px-3 py-1 text-[13px] font-medium"
                          >
                            Aplicar
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Rodapé operacional: Notas do encontro + Últimas rolagens */}
      <div className="grid gap-6 border-t border-line pt-5 lg:grid-cols-2">
        <div>
          <label className="block text-[14px] font-medium text-ink">
            Notas do encontro ({currentPhaseObj.shortLabel})
            <textarea
              rows={3}
              value={encounter.dmNotes}
              onChange={(e) =>
                onUpdateEncounter((prev) => ({ ...prev, dmNotes: e.target.value }))
              }
              placeholder="Zonas da cena, reforços na rodada 3, condições ambientais…"
              className="dossier-input mt-2 w-full px-3 py-2 text-[14px] font-normal leading-relaxed"
            />
          </label>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[14px] font-medium text-ink">
              Últimas rolagens ({recentRolls.length})
            </h3>
          </div>
          {recentRolls.length === 0 ? (
            <p className="border-t border-line-subtle pt-3 text-[13px] text-ink-muted">
              Nenhuma rolagem registrada ainda. Use os botões de ataque acima.
            </p>
          ) : (
            <div className="max-h-36 divide-y divide-line-subtle overflow-y-auto border-y border-line bg-surface">
              {recentRolls.map((roll) => (
                <div
                  key={roll.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[13px]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    {roll.secret ? (
                      <span className="shrink-0 text-[13px] font-medium text-brass">
                        Secreta ·
                      </span>
                    ) : null}
                    <span className="truncate font-medium text-ink">{roll.actorName}</span>
                    <span className="truncate text-ink-muted">{roll.label}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                    <span className="text-ink-muted">
                      [{roll.dice.map((d) => `${d.value}`).join(', ')}]
                    </span>
                    <span
                      className={`font-medium ${
                        roll.isCritSuccess
                          ? 'text-[#7FD39F]'
                          : roll.isCritFailure
                            ? 'text-crimson-text'
                            : 'text-ink'
                      }`}
                    >
                      {roll.total}
                    </span>
                    <span className="text-ink-secondary">RA {roll.ra}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
