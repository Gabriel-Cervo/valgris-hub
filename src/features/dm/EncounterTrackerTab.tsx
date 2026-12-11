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
  SlidersHorizontal,
  Square,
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
    return 'border-crimson-line bg-crimson-wash text-crimson-text';
  }
  if (id === 'danificada') {
    return 'border-brass-line bg-brass-wash text-brass';
  }
  return 'border-line-strong bg-[rgba(233,228,218,0.1)] text-ink';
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
  const [expandedCmbId, setExpandedCmbId] = useState<string | null>(null);
  const [extrasOpen, setExtrasOpen] = useState<boolean>(
    () => Boolean(encounter.dmNotes?.trim()) || rollHistory.length > 0
  );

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
    <div className="space-y-8">
      {/* ── Nível 1: Faixa focal de combate (Título · Rodada · 3 Fases · Avançar) ── */}
      <section aria-label="Controle da rodada e fases" className="space-y-3 border-b border-line-subtle pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                encounter.active ? 'bg-crimson' : 'bg-ink-faint'
              }`}
              title={encounter.active ? 'Encontro ativo' : 'Preparando cena'}
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Nome do encontro"
              value={encounter.name}
              onChange={(e) =>
                onUpdateEncounter((prev) => ({ ...prev, name: e.target.value }))
              }
              className="min-w-[180px] flex-1 border-b border-transparent bg-transparent font-display text-[22px] font-semibold tracking-[0.04em] text-ink hover:border-line focus:border-ink"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Rodada */}
            <div className="inline-flex items-center gap-1.5">
              <span className="font-ui text-[13px] font-semibold text-ink-muted">Rodada</span>
              <div className="inline-flex items-center divide-x divide-line rounded-[4px] border border-line bg-canvas/85">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEncounter((prev) => ({
                      ...prev,
                      round: Math.max(1, prev.round - 1),
                    }))
                  }
                  className="flex h-8 w-8 items-center justify-center text-ink-secondary hover:bg-[rgba(233,228,218,0.08)] hover:text-ink"
                  aria-label="Diminuir rodada"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[34px] px-2 text-center font-display text-[19px] font-semibold leading-none tabular-nums text-ink">
                  {encounter.round}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEncounter((prev) => ({ ...prev, round: prev.round + 1 }))
                  }
                  className="flex h-8 w-8 items-center justify-center text-ink-secondary hover:bg-[rgba(233,228,218,0.08)] hover:text-ink"
                  aria-label="Aumentar rodada"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* 3 Fases compactas numa linha limpa */}
            <div
              role="group"
              aria-label="Fases de combate OP2 Beta 1.2"
              className="inline-flex divide-x divide-line rounded-[4px] border border-line bg-canvas/85 font-ui text-[13px]"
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
                    className={`relative h-8 px-3 font-semibold ${
                      active
                        ? 'bg-crimson-wash text-ink'
                        : 'text-ink-muted hover:bg-[rgba(233,228,218,0.06)] hover:text-ink'
                    }`}
                  >
                    {phase.shortLabel}
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-crimson"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Único botão primário */}
            <button
              type="button"
              onClick={() => onUpdateEncounter((prev) => advanceEncounterPhase(prev))}
              className="btn-primary ctl-md gap-1.5"
            >
              <span>Avançar fase</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleResetEncounter}
              className="btn-ghost ctl-sm gap-1 text-ink-muted"
              title="Reiniciar rodada e limpar oponentes"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Limpar</span>
            </button>
          </div>
        </div>

        {/* Resumo discreto só da fase ativa */}
        <p className="font-ui text-[13px] text-ink-muted">
          <span className="font-semibold text-ink-secondary">{currentPhaseObj.label}:</span>{' '}
          {currentPhaseObj.desc}
        </p>
      </section>

      {/* ── Nível 2: Palco Principal — Grupo à esquerda · Oponentes à direita (sem caixas pesadas) ── */}
      <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* Esquerda: Grupo (4 PJs sincronizados ao vivo) */}
        <section aria-labelledby="enc-party-heading">
          <div className="mb-4 flex min-h-9 items-center justify-between gap-2">
            <h2 id="enc-party-heading" className="r3-ribbon">
              Grupo ({sheets.length})
            </h2>
            <span className="font-ui text-[13px] text-ink-muted">Ao vivo com Fichas</span>
          </div>

          <div className="divide-y divide-line-subtle">
            {sheets.map((sheet) => {
              const pvPct =
                sheet.pv.max > 0 ? Math.round((sheet.pv.current / sheet.pv.max) * 100) : 0;
              const pdPct =
                sheet.pd.max > 0 ? Math.round((sheet.pd.current / sheet.pd.max) * 100) : 0;
              const allMarks = [...sheet.conditions, ...sheet.lesions, ...sheet.traumas];

              return (
                <div key={sheet.id} className="py-4 first:pt-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-display text-[19px] font-semibold tracking-[0.04em] text-ink">
                        {sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name}
                      </span>
                      <span className="font-ui ml-2 text-[13px] text-ink-muted">
                        {sheet.vocation}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 font-ui text-[13px]">
                      {sheet.dreadDie ? (
                        <span className="rounded-[4px] border border-brass-line bg-brass-wash px-2 py-0.5 font-semibold text-brass">
                          Pavor {sheet.dreadDie}
                        </span>
                      ) : null}

                      {sheet.pa.max > 0 ? (
                        <div className="inline-flex items-center gap-1.5 tabular-nums text-ink-secondary">
                          <span>
                            PA {sheet.pa.current}/{sheet.pa.max}
                          </span>
                          <div className="inline-flex divide-x divide-line rounded-[4px] border border-line bg-canvas/85">
                            <button
                              type="button"
                              onClick={() => adjustSheetStat(sheet, 'pa', -1)}
                              className="flex h-7 w-7 items-center justify-center text-[13px] text-ink-secondary hover:bg-[rgba(233,228,218,0.08)] hover:text-ink"
                              aria-label={`Diminuir PA de ${sheet.name}`}
                            >
                              −
                            </button>
                            <button
                              type="button"
                              onClick={() => adjustSheetStat(sheet, 'pa', 1)}
                              className="flex h-7 w-7 items-center justify-center text-[13px] text-ink-secondary hover:bg-[rgba(233,228,218,0.08)] hover:text-ink"
                              aria-label={`Aumentar PA de ${sheet.name}`}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* PV e PD lado a lado, leitura limpa e rápida */}
                  <div className="mt-3 grid gap-5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-ui text-[13px]">
                        <span className="font-semibold text-crimson-text">PV</span>
                        <span className="font-mono font-semibold tabular-nums text-ink">
                          {sheet.pv.current}/{sheet.pv.max}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-[rgba(233,228,218,0.1)]">
                        <div
                          className="h-full bg-crimson transition-[width] duration-200"
                          style={{ width: `${Math.max(0, Math.min(100, pvPct))}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-4 divide-x divide-line rounded-[4px] border border-line bg-canvas/75">
                        {[-5, -1, +1, +5].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => adjustSheetStat(sheet, 'pv', d)}
                            className={`py-1 font-ui text-[13px] font-semibold tabular-nums ${
                              d < 0
                                ? 'text-crimson-text hover:bg-crimson-wash'
                                : 'text-ink-secondary hover:bg-[rgba(233,228,218,0.08)] hover:text-ink'
                            }`}
                          >
                            {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-ui text-[13px]">
                        <span className="font-semibold text-valgris-bright">PD</span>
                        <span className="font-mono font-semibold tabular-nums text-ink">
                          {sheet.pd.current}/{sheet.pd.max}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-[rgba(233,228,218,0.1)]">
                        <div
                          className="h-full bg-valgris-bright transition-[width] duration-200"
                          style={{ width: `${Math.max(0, Math.min(100, pdPct))}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-4 divide-x divide-line rounded-[4px] border border-line bg-canvas/75">
                        {[-2, -1, +1, +2].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => adjustSheetStat(sheet, 'pd', d)}
                            className={`py-1 font-ui text-[13px] font-semibold tabular-nums ${
                              d < 0
                                ? 'text-valgris-bright hover:bg-valgris-wash'
                                : 'text-ink-secondary hover:bg-[rgba(233,228,218,0.08)] hover:text-ink'
                            }`}
                          >
                            {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {allMarks.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {allMarks.map((m) => (
                        <span
                          key={m.id}
                          title={m.effect}
                          className="font-ui rounded-[4px] border border-brass-line bg-brass-wash px-2 py-0.5 text-[13px] text-brass"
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
        <section aria-labelledby="enc-foes-heading" className="flex flex-col">
          <div className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-2">
            <h2 id="enc-foes-heading" className="r3-ribbon">
              Oponentes ({encounter.combatants.length})
            </h2>

            <button
              type="button"
              onClick={() => setSecretRolls((v) => !v)}
              aria-pressed={secretRolls}
              className={`r3-tg ${secretRolls ? '!border-brass-line !bg-brass-wash !text-brass' : ''}`}
              title="Define se rolagens rápidas dos oponentes ficam secretas ou visíveis aos jogadores"
            >
              {secretRolls ? (
                <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{secretRolls ? 'Rolagens secretas' : 'Rolagens públicas'}</span>
            </button>
          </div>

          {/* Barra enxuta para adicionar criatura */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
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
              className="btn-secondary ctl-md gap-1.5"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Adicionar</span>
            </button>
          </div>

          {encounter.combatants.length === 0 ? (
            <div className="border-y border-line-subtle py-10 text-center">
              <p className="text-[15px] text-ink-secondary">
                Nenhum oponente em cena.
              </p>
              <p className="mt-1 text-[13px] text-ink-muted">
                Selecione uma ameaça acima ou adicione direto na aba Ameaças.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line-subtle">
              {encounter.combatants.map((cmb) => {
                const threat = threatById.get(cmb.refId);
                const defeated = cmb.pvCurrent <= 0;
                const pvPct =
                  cmb.pvMax > 0 ? Math.round((cmb.pvCurrent / cmb.pvMax) * 100) : 0;
                const elemStyle = ELEMENT_STYLE_MAP[cmb.element ?? 'mundano'];
                const customCond = customConditionByCmb[cmb.id] ?? '';
                const detailsOpen = expandedCmbId === cmb.id;

                return (
                  <div
                    key={cmb.id}
                    className={`border-l-2 py-4 pl-3.5 ${defeated ? 'opacity-50' : ''}`}
                    style={{ borderLeftColor: elemStyle.accent }}
                  >
                    {/* Linha principal do oponente: Agiu · Nome · PV · Ações */}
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
                          className={`truncate font-display text-[18px] font-semibold tracking-[0.04em] ${
                            defeated ? 'line-through text-ink-muted' : 'text-ink'
                          }`}
                        >
                          {cmb.name}
                        </span>
                        {cmb.rd && cmb.rd !== '—' ? (
                          <span className="font-ui text-[13px] tabular-nums text-ink-muted">
                            · RD {cmb.rd}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setExpandedCmbId(detailsOpen ? null : cmb.id)}
                          aria-expanded={detailsOpen}
                          className="r3-tg"
                          title="Condições, fase declarada e nota tática"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Opções</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateEncounter((prev) => ({
                              ...prev,
                              combatants: prev.combatants.filter((item) => item.id !== cmb.id),
                            }))
                          }
                          className="btn-ghost flex h-7 w-7 items-center justify-center text-ink-muted hover:text-crimson-text"
                          aria-label={`Remover ${cmb.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* PV + Controles -5 / -1 / +1 / +5 */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <div className="min-w-[140px] flex-1 space-y-1">
                        <div className="flex items-center justify-between font-ui text-[13px]">
                          <span className="text-ink-muted">
                            {defeated ? 'Derrotado' : 'PV'}
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-ink">
                            {cmb.pvCurrent}/{cmb.pvMax}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-[rgba(233,228,218,0.1)]">
                          <div
                            className="h-full bg-crimson transition-[width] duration-200"
                            style={{ width: `${Math.max(0, Math.min(100, pvPct))}%` }}
                          />
                        </div>
                      </div>

                      <div className="inline-flex divide-x divide-line rounded-[4px] border border-line bg-canvas/75">
                        {[-5, -1, +1, +5].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() =>
                              onUpdateEncounter((prev) => adjustCombatantHp(prev, cmb.id, d))
                            }
                            className={`px-2.5 py-1 font-ui text-[13px] font-semibold tabular-nums ${
                              d < 0
                                ? 'text-crimson-text hover:bg-crimson-wash'
                                : 'text-ink-secondary hover:bg-[rgba(233,228,218,0.08)] hover:text-ink'
                            }`}
                          >
                            {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Ataques rápidos + condições ativas (só o essencial visível) */}
                    {(threat && threat.attacks.length > 0) || cmb.conditions.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {threat?.attacks.map((atk, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onRollAttack(threat, atk, secretRolls, cmb.name)}
                            className="r3-tg"
                            title={atk.desc}
                          >
                            <Dices className="h-3.5 w-3.5 shrink-0 text-crimson-text" aria-hidden="true" />
                            <span>{atk.name}</span>
                          </button>
                        ))}
                        {cmb.conditions.map((cond) => (
                          <button
                            key={cond}
                            type="button"
                            onClick={() =>
                              onUpdateEncounter((prev) =>
                                toggleCombatantCondition(prev, cmb.id, cond)
                              )
                            }
                            className="font-ui rounded-[4px] border border-brass-line bg-brass-wash px-2 py-0.5 text-[13px] text-brass hover:border-crimson-line hover:text-crimson-text"
                            title="Clique para remover condição"
                          >
                            {cond} ×
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {/* Gaveta compacta de opções secundárias (Fase, Condições, Nota) */}
                    {detailsOpen ? (
                      <div className="r3-accordion-body mt-3 space-y-2.5 border-t border-line-subtle pt-3">
                        <div className="flex flex-wrap items-center gap-2">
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
                            <option value="">Fase declarada…</option>
                            {COMBAT_PHASES.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.shortLabel}
                              </option>
                            ))}
                          </select>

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
                            placeholder="Nota tática (alvo, zona, postura…)"
                            className="dossier-input min-w-[160px] flex-1 px-2.5 py-1 text-[13px]"
                          />
                        </div>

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
                                className={`font-ui rounded-[4px] border px-2 py-0.5 text-[13px] ${
                                  has
                                    ? 'border-brass-line bg-brass-wash text-brass'
                                    : 'border-line bg-transparent text-ink-secondary hover:border-line-strong hover:text-ink'
                                }`}
                              >
                                {ec.name}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex gap-2">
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
                            className="r3-tg"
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

      {/* ── Nível 3: Membrana & Contagem Regressiva (faixa limpa e respirada) ── */}
      <section
        aria-label="Membrana e contagem regressiva"
        className="grid gap-8 border-t border-line-subtle pt-6 lg:grid-cols-2"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="r3-ribbon">Membrana</h2>
            <div
              role="group"
              aria-label="Estado da Membrana"
              className="flex flex-wrap items-center gap-1.5"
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
                    className={`font-ui rounded-[4px] border px-2.5 py-1 text-[13px] font-semibold ${
                      active
                        ? getMembraneActiveClasses(ms.id)
                        : 'border-line bg-transparent text-ink-muted hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    {ms.label}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-[13px] leading-relaxed text-ink-muted">
            {currentMembraneObj.ruleSummary}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-[160px] flex-1 items-center gap-3">
              <h2 className="r3-ribbon shrink-0">Contagem</h2>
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
                className="w-full min-w-0 border-b border-transparent bg-transparent text-[14px] font-medium text-ink hover:border-line focus:border-ink"
              />
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateEncounter((prev) => ({
                    ...prev,
                    countdownCurrent: Math.max(0, (prev.countdownCurrent ?? 0) - 1),
                  }))
                }
                className="r3-tg !h-7 !w-7 !px-0"
                aria-label="Diminuir contagem"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="font-mono min-w-[42px] text-center text-[13px] font-semibold tabular-nums text-ink">
                {countdownCurrent}/{countdownMax}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateEncounter((prev) => ({
                    ...prev,
                    countdownCurrent: Math.min(countdownMax, (prev.countdownCurrent ?? 0) + 1),
                  }))
                }
                className="r3-tg !h-7 !w-7 !px-0"
                aria-label="Avançar contagem"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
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
                className="dossier-input h-7 px-2 text-[13px] tabular-nums"
              >
                {[3, 4, 5, 6, 8, 10].map((m) => (
                  <option key={m} value={m}>
                    máx {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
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
                  className={`h-3 flex-1 rounded-[1px] border transition-[background-color,border-color] duration-150 ${
                    filled
                      ? 'border-crimson-line bg-crimson'
                      : 'border-line bg-transparent hover:border-line-strong'
                  }`}
                  aria-label={`Marco ${i + 1} de ${countdownMax}`}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Acordeão discreto para Notas & Últimas Rolagens (zero ruído quando fechado) ── */}
      <section className="border-t border-line-subtle pt-2">
        <button
          type="button"
          onClick={() => setExtrasOpen((v) => !v)}
          aria-expanded={extrasOpen}
          className="r3-ah"
        >
          <span className="r3-bn r3-bn--plain">
            Notas do encontro e últimas rolagens ({recentRolls.length})
          </span>
          <span
            aria-hidden="true"
            className="inline-block text-ink-muted transition-transform duration-150"
            style={{ transform: extrasOpen ? 'rotate(90deg)' : 'none' }}
          >
            ▸
          </span>
        </button>

        {extrasOpen ? (
          <div className="r3-accordion-body mt-2 grid gap-6 pb-2 lg:grid-cols-2">
            <div>
              <label className="font-ui block text-[13px] font-semibold text-ink-muted">
                Notas da cena ({currentPhaseObj.shortLabel})
                <textarea
                  rows={3}
                  value={encounter.dmNotes}
                  onChange={(e) =>
                    onUpdateEncounter((prev) => ({ ...prev, dmNotes: e.target.value }))
                  }
                  placeholder="Zonas da cena, reforços na rodada 3, condições ambientais…"
                  className="dossier-input mt-2 w-full px-3 py-2 font-sans text-[14px] font-normal leading-relaxed"
                />
              </label>
            </div>

            <div>
              <div className="font-ui mb-2 text-[13px] font-semibold text-ink-muted">
                Últimas rolagens ({recentRolls.length})
              </div>
              {recentRolls.length === 0 ? (
                <p className="text-[13px] text-ink-muted">
                  Nenhuma rolagem registrada ainda.
                </p>
              ) : (
                <div className="max-h-36 divide-y divide-line-subtle overflow-y-auto">
                  {recentRolls.map((roll) => (
                    <div
                      key={roll.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13px]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        {roll.secret ? (
                          <span className="shrink-0 font-medium text-brass">Secreta ·</span>
                        ) : null}
                        <span className="truncate font-medium text-ink">{roll.actorName}</span>
                        <span className="truncate text-ink-muted">{roll.label}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                        <span className="text-ink-muted">
                          [{roll.dice.map((d) => `${d.value}`).join(', ')}]
                        </span>
                        <span
                          className={`font-semibold ${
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
        ) : null}
      </section>
    </div>
  );
};
