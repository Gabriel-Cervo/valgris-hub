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
  toggleCombatantCondition,
} from './dm-utils';
import { profileAccent } from '../sheets/sheet-utils';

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

function SquarePipBar({
  current,
  max,
  fillColor,
}: {
  current: number;
  max: number;
  fillColor: string;
}) {
  const safeMax = Math.max(0, max);
  // Se máximo for muito grande (> 24), renderiza barra proporcional chapada Zine para manter a linha limpa
  if (safeMax > 24) {
    const pct = safeMax > 0 ? Math.max(0, Math.min(100, Math.round((current / safeMax) * 100))) : 0;
    return (
      <div className="h-3 w-full border-2 border-[#444444] bg-z-black" aria-hidden="true">
        <div className="h-full" style={{ width: `${pct}%`, backgroundColor: fillColor }} />
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-1" aria-hidden="true">
      {Array.from({ length: safeMax }).map((_, i) => {
        const filled = i < current;
        return (
          <span
            key={i}
            className="h-3 w-3 border-2"
            style={{
              backgroundColor: filled ? fillColor : '#0b0b0b',
              borderColor: filled ? fillColor : '#444444',
            }}
          />
        );
      })}
    </div>
  );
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
      {/* ── Nível 1: Faixa focal de combate (Cena · Rodada · 3 Fases · Avançar) ── */}
      <section aria-label="Controle da rodada e fases" className="space-y-3 border-b-[3px] border-z-paper pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-[200px] flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`inline-block h-2.5 w-2.5 shrink-0 ${
                  encounter.active ? 'bg-z-app2' : 'bg-z-empty'
                }`}
                title={encounter.active ? 'Encontro ativo' : 'Preparando cena'}
                aria-hidden="true"
              />
              <span className="font-gothic text-[18px] leading-none text-z-ink3">cena atual</span>
            </div>
            <input
              type="text"
              aria-label="Nome do encontro"
              value={encounter.name}
              onChange={(e) =>
                onUpdateEncounter((prev) => ({ ...prev, name: e.target.value }))
              }
              className="mt-1 w-full min-w-[180px] border-b-2 border-z-rule bg-transparent pb-0.5 font-anton text-[26px] uppercase leading-tight tracking-[0.03em] text-z-paper hover:border-z-paper focus:border-z-app focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Rodada */}
            <div className="inline-flex items-center gap-2">
              <span className="font-typewriter text-[12px] uppercase tracking-[0.06em] text-z-ink3">
                Rodada
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEncounter((prev) => ({
                      ...prev,
                      round: Math.max(1, prev.round - 1),
                    }))
                  }
                  className="z-btn flex h-9 w-9 items-center justify-center p-0"
                  aria-label="Diminuir rodada"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[44px] px-1 text-center font-anton text-[40px] leading-none tabular-nums text-z-app">
                  {encounter.round}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEncounter((prev) => ({ ...prev, round: prev.round + 1 }))
                  }
                  className="z-btn flex h-9 w-9 items-center justify-center p-0"
                  aria-label="Aumentar rodada"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* 3 Fases em grupo Zine */}
            <div
              role="group"
              aria-label="Fases de combate OP2 Beta 1.2"
              className="inline-flex flex-wrap items-center gap-1"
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
                    className={`z-btn ctl-md ${active ? 'is-active' : ''}`}
                  >
                    {phase.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Único botão primário */}
            <button
              type="button"
              onClick={() => onUpdateEncounter((prev) => advanceEncounterPhase(prev))}
              className="z-btn-primary ctl-md gap-1.5"
            >
              <span>Avançar fase</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleResetEncounter}
              className="z-btn-ghost ctl-sm gap-1"
              title="Reiniciar rodada e limpar oponentes"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Limpar</span>
            </button>
          </div>
        </div>

        {/* Resumo discreto só da fase ativa */}
        <p className="font-typewriter text-[13px] text-z-ink3">
          <span className="text-z-paper">{currentPhaseObj.label}:</span>{' '}
          {currentPhaseObj.desc}
        </p>
      </section>

      {/* ── Nível 2: Palco Principal — Grupo à esquerda · Oponentes à direita ── */}
      <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* Esquerda: Grupo (PJs sincronizados ao vivo) */}
        <section aria-labelledby="enc-party-heading">
          <div className="mb-4 flex min-h-9 items-center justify-between gap-2">
            <h2 id="enc-party-heading" className="z-tag text-[14px]">
              Grupo ({sheets.length})
            </h2>
            <span className="font-typewriter text-[12px] text-z-ink3">Ao vivo com Fichas</span>
          </div>

          <div className="divide-y-2 divide-z-rule border-y-2 border-z-rule">
            {sheets.map((sheet) => {
              const allMarks = [...sheet.conditions, ...sheet.lesions, ...sheet.traumas];
              const accent = profileAccent(sheet.profile);

              return (
                <div key={sheet.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="inline-block h-3.5 w-3.5 shrink-0 rotate-45 border-2 border-z-black"
                        style={{ backgroundColor: accent }}
                        aria-hidden="true"
                      />
                      <span className="font-anton text-[20px] uppercase leading-none tracking-[0.04em] text-z-paper">
                        {sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name}
                      </span>
                      <span className="font-typewriter text-[12px] text-z-ink3">
                        {sheet.vocation}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 text-[13px]">
                      {sheet.dreadDie ? (
                        <span className="z-tag--pink">Pavor {sheet.dreadDie}</span>
                      ) : null}

                      {sheet.pa.max > 0 ? (
                        <div className="inline-flex items-center gap-1.5 font-mono tabular-nums text-z-ink2">
                          <span>
                            PA {sheet.pa.current}/{sheet.pa.max}
                          </span>
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => adjustSheetStat(sheet, 'pa', -1)}
                              className="z-btn flex h-7 w-7 items-center justify-center p-0"
                              aria-label={`Diminuir PA de ${sheet.name}`}
                            >
                              −
                            </button>
                            <button
                              type="button"
                              onClick={() => adjustSheetStat(sheet, 'pa', 1)}
                              className="z-btn flex h-7 w-7 items-center justify-center p-0"
                              aria-label={`Aumentar PA de ${sheet.name}`}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* PV (rosa) e PD (branco) lado a lado */}
                  <div className="mt-3 grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between">
                        <span className="font-anton text-[13px] uppercase tracking-[0.06em] text-z-app2">
                          PV
                        </span>
                        <span className="font-mono text-[13px] tabular-nums text-z-paper">
                          {sheet.pv.current}/{sheet.pv.max}
                        </span>
                      </div>
                      <SquarePipBar
                        current={sheet.pv.current}
                        max={sheet.pv.max}
                        fillColor="#ff2fa0"
                      />
                      <div className="grid grid-cols-4 divide-x-2 divide-z-rule border-2 border-z-rule bg-z-black">
                        {[-5, -1, +1, +5].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => adjustSheetStat(sheet, 'pv', d)}
                            className={`py-1 font-anton text-[13px] tabular-nums ${
                              d < 0
                                ? 'text-z-app2 hover:bg-z-app2 hover:text-z-black'
                                : 'text-z-paper hover:bg-z-paper hover:text-z-black'
                            }`}
                          >
                            {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between">
                        <span className="font-anton text-[13px] uppercase tracking-[0.06em] text-z-paper">
                          PD
                        </span>
                        <span className="font-mono text-[13px] tabular-nums text-z-paper">
                          {sheet.pd.current}/{sheet.pd.max}
                        </span>
                      </div>
                      <SquarePipBar
                        current={sheet.pd.current}
                        max={sheet.pd.max}
                        fillColor="#f2f2f2"
                      />
                      <div className="grid grid-cols-4 divide-x-2 divide-z-rule border-2 border-z-rule bg-z-black">
                        {[-2, -1, +1, +2].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => adjustSheetStat(sheet, 'pd', d)}
                            className={`py-1 font-anton text-[13px] tabular-nums ${
                              d < 0
                                ? 'text-z-ink2 hover:bg-z-paper hover:text-z-black'
                                : 'text-z-paper hover:bg-z-paper hover:text-z-black'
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
                          className="z-tag--outline"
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
            <h2 id="enc-foes-heading" className="z-tag--pink text-[14px]">
              Oponentes ({encounter.combatants.length})
            </h2>

            <button
              type="button"
              onClick={() => setSecretRolls((v) => !v)}
              aria-pressed={secretRolls}
              className={`z-btn ctl-sm gap-1.5 ${secretRolls ? 'is-active' : ''}`}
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
              className="z-input min-w-[180px] flex-1 px-2.5 py-1.5 text-[13px]"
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
              className="z-input w-20 px-2 py-1.5 text-[13px] tabular-nums"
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
              className="z-btn ctl-md gap-1.5"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Adicionar</span>
            </button>
          </div>

          {encounter.combatants.length === 0 ? (
            <div className="border-[3px] border-dashed border-z-rule px-6 py-12 text-center">
              <p className="font-gothic text-[26px] leading-tight text-z-ink2">
                ninguém em cena.
              </p>
              <p className="mt-2 font-typewriter text-[13px] text-z-ink3">
                Selecione uma ameaça acima ou adicione direto na aba Ameaças.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {encounter.combatants.map((cmb) => {
                const threat = threatById.get(cmb.refId);
                const defeated = cmb.pvCurrent <= 0;
                const customCond = customConditionByCmb[cmb.id] ?? '';
                const detailsOpen = expandedCmbId === cmb.id;

                return (
                  <div
                    key={cmb.id}
                    className={`border-y-2 border-r-2 border-l-[6px] border-z-rule border-l-z-app2 bg-[#111111] p-4 ${
                      defeated ? 'opacity-50' : ''
                    }`}
                  >
                    {/* Linha principal do oponente: Agiu · Nome · RD · Ações */}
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
                          className="flex h-6 w-6 shrink-0 items-center justify-center text-z-ink3 hover:text-z-paper"
                        >
                          {cmb.actedThisRound ? (
                            <CheckSquare className="h-4 w-4 text-[#35e06a]" aria-hidden="true" />
                          ) : (
                            <Square className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                        <span
                          className={`truncate font-anton text-[19px] uppercase tracking-[0.04em] ${
                            defeated ? 'line-through text-z-ink3' : 'text-z-paper'
                          }`}
                        >
                          {cmb.name}
                        </span>
                        {cmb.rd && cmb.rd !== '—' ? (
                          <span className="font-mono text-[12px] tabular-nums text-z-ink3">
                            · RD {cmb.rd}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setExpandedCmbId(detailsOpen ? null : cmb.id)}
                          aria-expanded={detailsOpen}
                          className={`z-btn ctl-sm gap-1.5 ${detailsOpen ? 'is-active' : ''}`}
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
                          className="z-btn-ghost flex h-7 w-7 items-center justify-center p-0 hover:text-z-app2"
                          aria-label={`Remover ${cmb.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* PV + Controles -5 / -1 / +1 / +5 */}
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <div className="min-w-[140px] flex-1 space-y-1.5">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-anton uppercase tracking-[0.06em] text-z-app2">
                            {defeated ? 'Derrotado' : 'PV'}
                          </span>
                          <span className="font-mono tabular-nums text-z-paper">
                            {cmb.pvCurrent}/{cmb.pvMax}
                          </span>
                        </div>
                        <SquarePipBar
                          current={cmb.pvCurrent}
                          max={cmb.pvMax}
                          fillColor="#ff2fa0"
                        />
                      </div>

                      <div className="inline-flex divide-x-2 divide-z-rule border-2 border-z-rule bg-z-black">
                        {[-5, -1, +1, +5].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() =>
                              onUpdateEncounter((prev) => adjustCombatantHp(prev, cmb.id, d))
                            }
                            className={`px-2.5 py-1 font-anton text-[13px] tabular-nums ${
                              d < 0
                                ? 'text-z-app2 hover:bg-z-app2 hover:text-z-black'
                                : 'text-z-paper hover:bg-z-paper hover:text-z-black'
                            }`}
                          >
                            {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Ataques rápidos + condições ativas */}
                    {(threat && threat.attacks.length > 0) || cmb.conditions.length > 0 ? (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {threat?.attacks.map((atk, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onRollAttack(threat, atk, secretRolls, cmb.name)}
                            className="z-btn ctl-sm gap-1.5"
                            title={atk.desc}
                          >
                            <Dices className="h-3.5 w-3.5 shrink-0 text-z-app2" aria-hidden="true" />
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
                            className="z-tag--pink cursor-pointer"
                            title="Clique para remover condição"
                          >
                            {cond} ×
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {/* Gaveta compacta de opções secundárias (Fase, Condições, Nota) */}
                    {detailsOpen ? (
                      <div className="mt-3 space-y-2.5 border-t-2 border-z-rule pt-3">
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
                            className="z-input px-2 py-1 text-[13px]"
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
                            className="z-input min-w-[160px] flex-1 px-2.5 py-1 text-[13px]"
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
                                className={`z-btn ctl-sm ${has ? 'is-active' : ''}`}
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
                            className="z-input flex-1 px-2.5 py-1 text-[13px]"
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
                            className="z-btn ctl-sm"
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

      {/* ── Nível 3: Membrana & Contagem Regressiva ── */}
      <section
        aria-label="Membrana e contagem regressiva"
        className="grid gap-8 border-t-[3px] border-z-paper pt-6 lg:grid-cols-2"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="z-title text-[24px] leading-none text-z-paper">Membrana</h2>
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
                    className={`z-btn ctl-sm ${active ? 'is-active -rotate-1' : ''}`}
                  >
                    {ms.label}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="font-typewriter text-[13px] leading-relaxed text-z-ink2">
            {currentMembraneObj.ruleSummary}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-[160px] flex-1 items-center gap-3">
              <h2 className="z-title shrink-0 text-[24px] leading-none text-z-paper">Contagem</h2>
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
                className="w-full min-w-0 border-b-2 border-z-rule bg-transparent font-typewriter text-[14px] text-z-paper hover:border-z-paper focus:border-z-app focus:outline-none"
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
                className="z-btn flex h-7 w-7 items-center justify-center p-0"
                aria-label="Diminuir contagem"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="min-w-[44px] text-center font-anton text-[20px] leading-none tabular-nums text-z-app2">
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
                className="z-btn flex h-7 w-7 items-center justify-center p-0"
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
                className="z-input h-7 px-2 text-[13px] tabular-nums"
              >
                {[3, 4, 5, 6, 8, 10].map((m) => (
                  <option key={m} value={m}>
                    máx {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
                  className={`h-9 flex-1 border-[3px] ${
                    filled
                      ? 'border-z-app2 bg-z-app2'
                      : 'border-z-rule bg-z-black hover:border-z-paper'
                  }`}
                  aria-label={`Marco ${i + 1} de ${countdownMax}`}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Acordeão discreto para Notas & Últimas Rolagens ── */}
      <section className="border-t-2 border-z-rule pt-3">
        <button
          type="button"
          onClick={() => setExtrasOpen((v) => !v)}
          aria-expanded={extrasOpen}
          className="z-btn-ghost flex w-full items-center justify-between px-1 py-2 text-left"
        >
          <span className="font-anton text-[15px] uppercase tracking-[0.06em] text-z-paper">
            Notas do encontro e últimas rolagens ({recentRolls.length})
          </span>
          <span
            aria-hidden="true"
            className="inline-block text-z-ink3"
            style={{ transform: extrasOpen ? 'rotate(90deg)' : 'none' }}
          >
            ▸
          </span>
        </button>

        {extrasOpen ? (
          <div className="mt-3 grid gap-6 pb-2 lg:grid-cols-2">
            <div>
              <label className="block font-typewriter text-[13px] text-z-ink2">
                Notas da cena ({currentPhaseObj.shortLabel})
                <textarea
                  rows={3}
                  value={encounter.dmNotes}
                  onChange={(e) =>
                    onUpdateEncounter((prev) => ({ ...prev, dmNotes: e.target.value }))
                  }
                  placeholder="Zonas da cena, reforços na rodada 3, condições ambientais…"
                  className="z-input mt-2 w-full px-3 py-2 font-typewriter text-[14px] leading-relaxed"
                />
              </label>
            </div>

            <div>
              <div className="mb-2 font-typewriter text-[13px] text-z-ink2">
                Últimas rolagens ({recentRolls.length})
              </div>
              {recentRolls.length === 0 ? (
                <p className="text-[13px] text-z-ink3">
                  Nenhuma rolagem registrada ainda.
                </p>
              ) : (
                <div className="max-h-36 divide-y divide-z-rule overflow-y-auto border-y-2 border-z-rule">
                  {recentRolls.map((roll) => (
                    <div
                      key={roll.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13px]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        {roll.secret ? (
                          <span className="z-tag shrink-0">Secreta</span>
                        ) : null}
                        <span className="truncate font-anton uppercase tracking-[0.03em] text-z-paper">
                          {roll.actorName}
                        </span>
                        <span className="truncate text-z-ink3">{roll.label}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                        <span className="text-z-ink3">
                          [{roll.dice.map((d) => `${d.value}`).join(', ')}]
                        </span>
                        <span
                          className={
                            roll.isCritSuccess
                              ? 'text-[#35e06a]'
                              : roll.isCritFailure
                                ? 'text-z-app2'
                                : 'text-z-paper'
                          }
                        >
                          {roll.total}
                        </span>
                        <span className="text-z-ink2">RA {roll.ra}</span>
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
