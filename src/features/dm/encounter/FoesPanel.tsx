import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Dices,
  Eye,
  EyeOff,
  Flame,
  Plus,
  SlidersHorizontal,
  Square,
  Trash2,
} from 'lucide-react';
import { COMBAT_PHASES, ELEMENTS, ESSENTIAL_CONDITIONS } from '../../../lib/op2-rules';
import type { CombatPhase, EncounterState, NamedDescription, ThreatEntry } from '../../../types';
import {
  NARRATIVE_RANGE_BANDS,
  addThreatToEncounter,
  adjustCombatantHp,
  applyBatchCombatantHp,
  cycleCombatantRangeBand,
  toggleCombatantCondition,
  type BatchHpMode,
} from '../dm-utils';
import { SquarePipBar } from './SquarePipBar';

interface FoesPanelProps {
  encounter: EncounterState;
  threats: ThreatEntry[];
  onUpdateEncounter: (updater: (prev: EncounterState) => EncounterState) => void;
  onRollAttack: (
    threat: ThreatEntry,
    attack: NamedDescription,
    secret: boolean,
    actorName?: string
  ) => void;
}

export const FoesPanel: React.FC<FoesPanelProps> = ({
  encounter,
  threats,
  onUpdateEncounter,
  onRollAttack,
}) => {
  const [selectedThreatId, setSelectedThreatId] = useState<string>(threats[0]?.id ?? '');
  const [addQty, setAddQty] = useState<number>(1);
  const [secretRolls, setSecretRolls] = useState<boolean>(true);
  const [customConditionByCmb, setCustomConditionByCmb] = useState<Record<string, string>>({});
  const [expandedCmbId, setExpandedCmbId] = useState<string | null>(null);
  const [condDuration, setCondDuration] = useState<number>(0);
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchAmount, setBatchAmount] = useState('6');
  const [batchModes, setBatchModes] = useState<Record<string, BatchHpMode>>({});

  const toggleBatchTarget = (id: string) => {
    setBatchModes((prev) => {
      if (id in prev) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: 'full' };
    });
  };

  const cycleBatchMode = (id: string) => {
    setBatchModes((prev) => {
      const cur = prev[id] ?? 'full';
      const next: BatchHpMode = cur === 'full' ? 'half' : cur === 'half' ? 'heal' : 'full';
      return { ...prev, [id]: next };
    });
  };

  const selectAllLiving = () => {
    const next: Record<string, BatchHpMode> = {};
    for (const c of encounter.combatants) {
      if (c.pvCurrent > 0) next[c.id] = 'full';
    }
    setBatchModes(next);
  };

  const applyBatch = () => {
    const amount = Number.parseInt(batchAmount, 10);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const targets = Object.entries(batchModes)
      .filter(([id]) => encounter.combatants.some((c) => c.id === id))
      .map(([id, mode]) => ({ id, mode }));
    if (targets.length === 0) return;
    onUpdateEncounter((prev) => applyBatchCombatantHp(prev, targets, amount));
    setBatchModes({});
    setBatchOpen(false);
  };

  const threatById = useMemo(() => new Map(threats.map((t) => [t.id, t])), [threats]);

  const handleQuickAddThreat = () => {
    const threat = threatById.get(selectedThreatId) ?? threats[0];
    if (!threat) return;
    onUpdateEncounter((prev) => addThreatToEncounter(prev, threat, addQty));
  };

  return (
    <section aria-labelledby="enc-foes-heading" className="flex flex-col">
      <div className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-2">
        <h2 id="enc-foes-heading" className="z-tag--pink text-[14px]">
          Oponentes ({encounter.combatants.length})
        </h2>

        <div className="flex flex-wrap items-center gap-1.5">
          {encounter.combatants.length >= 2 ? (
            <button
              type="button"
              onClick={() => {
                setBatchOpen((v) => {
                  const next = !v;
                  if (next && Object.keys(batchModes).length === 0) selectAllLiving();
                  return next;
                });
              }}
              aria-pressed={batchOpen}
              className={`z-btn ctl-sm gap-1.5 ${batchOpen ? 'is-active' : ''}`}
              title="Aplicar dano em área ou cura em vários oponentes ao mesmo tempo"
            >
              <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Em lote</span>
            </button>
          ) : null}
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
      </div>

      {batchOpen && encounter.combatants.length > 0 ? (
        <div className="mb-4 space-y-2.5 border-[2px] border-z-app2 bg-surface p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-anton text-[14px] uppercase text-z-app2">
              Dano em área / lote ({Object.keys(batchModes).length} alvos)
            </span>
            <button type="button" onClick={selectAllLiving} className="z-btn-ghost ctl-sm">
              Todos vivos
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {encounter.combatants.map((c) => {
              const mode = batchModes[c.id];
              const selected = Boolean(mode);
              const modeLabel = mode === 'half' ? '½' : mode === 'heal' ? '+Cura' : 'Cheio';
              return (
                <div key={c.id} className="inline-flex items-stretch border-2 border-z-rule bg-z-black">
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleBatchTarget(c.id)}
                    className={`px-2 py-1 font-anton text-[13px] uppercase ${
                      selected ? 'bg-z-app2 text-z-black' : 'text-z-ink3 hover:text-z-paper'
                    }`}
                  >
                    {c.name}
                  </button>
                  {selected ? (
                    <button
                      type="button"
                      onClick={() => cycleBatchMode(c.id)}
                      title="Alternar Cheio / Metade / Cura"
                      className="border-l-2 border-z-rule px-2 py-1 font-typewriter text-[13px] text-z-paper hover:bg-surface-hover"
                    >
                      {modeLabel}
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              value={batchAmount}
              onChange={(e) => setBatchAmount(e.target.value)}
              aria-label="Valor de dano ou cura em lote"
              className="z-input w-24 px-2.5 py-1 text-[16px] tabular-nums"
            />
            <button
              type="button"
              onClick={applyBatch}
              disabled={Object.keys(batchModes).length === 0}
              className="z-btn ctl-md border-z-app2 bg-z-app2 text-z-black"
            >
              Aplicar em lote
            </button>
            <button
              type="button"
              onClick={() => setBatchOpen(false)}
              className="z-btn-ghost ctl-sm"
            >
              Fechar
            </button>
          </div>
        </div>
      ) : null}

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
                className={`border-y-2 border-r-2 border-l-[6px] border-z-rule border-l-z-app2 bg-surface p-4 ${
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
                        <CheckSquare className="h-4 w-4 text-z-ok" aria-hidden="true" />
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
                      onClick={() =>
                        onUpdateEncounter((prev) => cycleCombatantRangeBand(prev, cmb.id))
                      }
                      title="Alternar faixa de distância narrativa (Teatro da Mente)"
                      className={`z-btn ctl-sm ${cmb.rangeBand ? 'is-active' : ''}`}
                    >
                      {NARRATIVE_RANGE_BANDS.find((b) => b.id === cmb.rangeBand)?.label ?? 'Zona'}
                    </button>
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
                      fillColor="#d65a6e"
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
                    {cmb.conditions.map((cond) => {
                      const rem = cmb.conditionDurations?.[cond];
                      const durSuffix =
                        rem === undefined ? '' : rem === 0 ? ' · expira!' : ` · ${rem}r`;
                      return (
                        <button
                          key={cond}
                          type="button"
                          onClick={() =>
                            onUpdateEncounter((prev) =>
                              toggleCombatantCondition(prev, cmb.id, cond)
                            )
                          }
                          className={`cursor-pointer ${
                            rem === 0
                              ? 'z-tag z-tag--pink border-2 border-z-paper'
                              : 'z-tag--pink'
                          }`}
                          title={
                            rem === 0
                              ? 'Condição expira/pede teste nesta rodada — clique para remover'
                              : 'Clique para remover condição'
                          }
                        >
                          {cond}
                          {durSuffix} ×
                        </button>
                      );
                    })}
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

                    <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
                      <span className="font-typewriter text-z-ink3">Duração ao aplicar:</span>
                      {[
                        { val: 0, label: 'Cena' },
                        { val: 1, label: '1 rod' },
                        { val: 2, label: '2 rod' },
                        { val: 3, label: '3 rod' },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          aria-pressed={condDuration === opt.val}
                          onClick={() => setCondDuration(opt.val)}
                          className={`z-btn ctl-sm ${condDuration === opt.val ? 'is-active' : ''}`}
                        >
                          {opt.label}
                        </button>
                      ))}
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
                                toggleCombatantCondition(
                                  prev,
                                  cmb.id,
                                  ec.name,
                                  condDuration > 0 ? condDuration : null
                                )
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
                            toggleCombatantCondition(
                              prev,
                              cmb.id,
                              customCond,
                              condDuration > 0 ? condDuration : null
                            )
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
  );
};
