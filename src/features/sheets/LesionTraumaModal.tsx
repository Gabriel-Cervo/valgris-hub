import React, { useEffect, useState } from 'react';
import { Activity, Brain, Check, Dices, Flame, Plus, RotateCcw, ShieldAlert, X } from 'lucide-react';
import {
  ESSENTIAL_CONDITIONS,
  LESION_TABLE,
  TIER_BONUS,
  TRAUMA_TABLE,
  type TableOutcome,
} from '../../lib/op2-rules';
import type { CharacterSheet, ConditionEntry, PlayerSheetPatch } from '../../types';
import { buildLesionOrTraumaPatch, rollLesionOrTraumaTable } from './sheet-utils';

export type Op2ModalMode = 'lesion' | 'trauma' | 'condition';

interface LesionTraumaModalProps {
  open: boolean;
  mode: Op2ModalMode;
  sheet: CharacterSheet;
  editable: boolean;
  onClose: () => void;
  onApplyPatch: (patch: PlayerSheetPatch) => void;
}

const SEVERITY_TEXT: Record<TableOutcome['severity'], string> = {
  fatal: 'text-crimson-text',
  permanent: 'text-brass',
  temporary: 'text-ink-secondary',
  relief: 'text-ink',
};

const SEVERITY_LABEL: Record<TableOutcome['severity'], string> = {
  fatal: 'Fatal',
  permanent: 'Permanente',
  temporary: 'Temporário',
  relief: 'Alívio',
};

export const LesionTraumaModal: React.FC<LesionTraumaModalProps> = ({
  open,
  mode,
  sheet,
  editable,
  onClose,
  onApplyPatch,
}) => {
  const [rolledResult, setRolledResult] = useState<{
    d20: number;
    tierBonus: number;
    total: number;
    outcome: TableOutcome;
  } | null>(null);
  const [customName, setCustomName] = useState('');
  const [customEffect, setCustomEffect] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRolledResult(null);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isTableMode = mode === 'lesion' || mode === 'trauma';
  const table = mode === 'lesion' ? LESION_TABLE : TRAUMA_TABLE;
  const sceneCount = mode === 'lesion' ? sheet.lesionTestsInScene : sheet.traumaTestsInScene;
  const currentDt = 7 + sceneCount * 3;
  const tierInfo = TIER_BONUS[sheet.tier] ?? TIER_BONUS.iniciante;

  const handleDigitalRoll = () => {
    if (!isTableMode) return;
    setRolledResult(rollLesionOrTraumaTable(mode, sheet.tier));
  };

  const handleApplyOutcome = (outcome: TableOutcome) => {
    if (!editable || !isTableMode) return;
    const patch = buildLesionOrTraumaPatch(sheet, mode, outcome, true);
    onApplyPatch(patch);
    setRolledResult(null);
    onClose();
  };

  const handleResetSceneCounter = () => {
    if (!editable || !isTableMode) return;
    onApplyPatch(mode === 'lesion' ? { lesionTestsInScene: 0 } : { traumaTestsInScene: 0 });
  };

  const handleToggleEssentialCondition = (cond: (typeof ESSENTIAL_CONDITIONS)[number]) => {
    if (!editable) return;
    const exists = sheet.conditions.some((c) => c.name.toLowerCase() === cond.name.toLowerCase());
    const nextConditions: ConditionEntry[] = exists
      ? sheet.conditions.filter((c) => c.name.toLowerCase() !== cond.name.toLowerCase())
      : [
          ...sheet.conditions,
          {
            id: `cond-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
            name: cond.name,
            category: cond.category,
            effect: cond.effect,
          },
        ];
    onApplyPatch({ conditions: nextConditions });
  };

  const handleAddCustomCondition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editable || !customName.trim()) return;
    const next: ConditionEntry = {
      id: `cond-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: customName.trim(),
      category: 'outro',
      effect: customEffect.trim() || 'Efeito de cena.',
    };
    onApplyPatch({ conditions: [...sheet.conditions, next] });
    setCustomName('');
    setCustomEffect('');
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-void/85 p-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesion-trauma-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setRolledResult(null);
          onClose();
        }
      }}
    >
      <div className="dossier-frame dossier-modal-surface animate-dossier-in flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[3px]">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            {mode === 'lesion' ? (
              <Activity className="h-4 w-4 shrink-0 text-crimson-text" aria-hidden="true" />
            ) : mode === 'trauma' ? (
              <Brain className="h-4 w-4 shrink-0 text-valgris-bright" aria-hidden="true" />
            ) : (
              <Flame className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <h2
                id="lesion-trauma-title"
                className="font-display text-[22px] font-semibold leading-tight text-ink"
              >
                {mode === 'lesion'
                  ? 'Tabela de lesões (0 PV)'
                  : mode === 'trauma'
                    ? 'Tabela de traumas (0 PD)'
                    : 'Condições de combate e essenciais'}
              </h2>
              <p className="text-[13px] text-ink-muted">
                {mode === 'lesion'
                  ? `Vigor + Físico DT ${currentDt} · Em falha, role 1d20 + ${tierInfo.label}`
                  : mode === 'trauma'
                    ? `Disciplina + Emoção DT ${currentDt} · Em falha, role 1d20 + ${tierInfo.label}`
                    : 'Regras oficiais OP2 Beta 1.2 e homebrews essenciais'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setRolledResult(null);
              onClose();
            }}
            aria-label="Fechar janela"
            className="btn-ghost flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Conteúdo */}
        <div className="space-y-4 overflow-y-auto px-5 py-4">
          {isTableMode ? (
            <>
              {/* Faixa de DT crescente + Rolagem 1d20 */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex items-center gap-4 text-[13px]">
                  <div>
                    <div className="text-ink-muted">Testes na cena</div>
                    <div className="tabular-nums font-display text-[26px] font-semibold leading-tight text-ink">
                      {sceneCount}{' '}
                      <span className="font-sans text-[13px] font-normal text-ink-muted">
                        (DT {currentDt})
                      </span>
                    </div>
                  </div>
                  {editable && sceneCount > 0 ? (
                    <button
                      type="button"
                      onClick={handleResetSceneCounter}
                      className="btn-secondary inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[13px]"
                      title="Zerar contador de testes na cena"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Zerar cena
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={handleDigitalRoll}
                  className="btn-primary inline-flex min-h-[40px] items-center gap-2 rounded-[2px] px-4 py-2 text-[14px] font-medium"
                >
                  <Dices className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Rolar 1d20{tierInfo.tableBonus > 0 ? ` + ${tierInfo.tableBonus}` : ''}
                  </span>
                </button>
              </div>

              {/* Resultado rolado */}
              <div aria-live="polite">
                {rolledResult ? (
                  <div className="border-l-2 border-crimson bg-canvas p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="tabular-nums text-[13px] text-ink-muted">
                          1d20 ({rolledResult.d20})
                          {rolledResult.tierBonus > 0
                            ? ` + Patamar (${rolledResult.tierBonus})`
                            : ''}{' '}
                          ={' '}
                          <span className="font-display text-[24px] font-semibold text-ink">
                            {rolledResult.total}
                          </span>
                        </div>
                        <h3 className="font-display mt-0.5 text-[22px] font-semibold text-ink">
                          {rolledResult.outcome.name}
                        </h3>
                        <p className="mt-1 text-[14px] text-ink-secondary">
                          {rolledResult.outcome.effect}
                        </p>
                      </div>
                      {editable ? (
                        <button
                          type="button"
                          onClick={() => handleApplyOutcome(rolledResult.outcome)}
                          className="btn-secondary inline-flex items-center gap-1.5 rounded-[2px] border-crimson-line bg-crimson-wash px-3.5 py-2 text-[13px] font-medium text-crimson-text"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Aplicar na ficha</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Tabela editorial seca */}
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line text-ink-muted">
                    <th className="w-16 py-2 pr-3 font-medium">1d20</th>
                    <th className="py-2 pr-3 font-medium">Resultado</th>
                    <th className="w-24 py-2 text-right font-medium">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {table.map((row) => {
                    const rangeLabel =
                      row.max >= 99
                        ? `${row.min}+`
                        : row.min === row.max
                          ? `${row.min}`
                          : `${row.min}–${row.max}`;
                    const isHighlighted = rolledResult?.outcome.name === row.name;
                    return (
                      <tr
                        key={row.name}
                        className={
                          isHighlighted
                            ? 'bg-crimson-wash'
                            : '[@media(hover:hover)]:hover:bg-surface-hover'
                        }
                      >
                        <td className="tabular-nums py-2.5 pr-3 font-medium text-ink">
                          {rangeLabel}
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-medium text-ink">{row.name}</span>
                            <span className={`text-[13px] ${SEVERITY_TEXT[row.severity]}`}>
                              · {SEVERITY_LABEL[row.severity]}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[14px] text-ink-secondary">{row.effect}</p>
                        </td>
                        <td className="py-2.5 text-right">
                          {editable ? (
                            <button
                              type="button"
                              onClick={() => handleApplyOutcome(row)}
                              className="btn-secondary rounded-[2px] px-2.5 py-1 text-[13px] font-medium"
                            >
                              Aplicar
                            </button>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          ) : (
            /* Modo Condições */
            <div className="space-y-5">
              <div className="divide-y divide-line-subtle border-y border-line">
                {ESSENTIAL_CONDITIONS.map((cond) => {
                  const active = sheet.conditions.some(
                    (c) => c.name.toLowerCase() === cond.name.toLowerCase()
                  );
                  return (
                    <button
                      key={cond.name}
                      type="button"
                      disabled={!editable}
                      onClick={() => handleToggleEssentialCondition(cond)}
                      className={`flex w-full items-start justify-between gap-3 py-3 text-left ${
                        active
                          ? 'border-l-2 border-l-brass bg-brass-wash px-3'
                          : 'px-1 [@media(hover:hover)]:hover:bg-surface-hover'
                      } disabled:cursor-default`}
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-ink">{cond.name}</div>
                        <p className="mt-0.5 text-[13px] text-ink-secondary">{cond.effect}</p>
                      </div>
                      {active ? (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {editable ? (
                <form onSubmit={handleAddCustomCondition} className="space-y-2.5 pt-1">
                  <div className="text-[13px] font-medium text-ink-secondary">
                    Adicionar condição personalizada
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Ex.: Hipotermia…"
                      aria-label="Nome da condição personalizada"
                      className="dossier-input rounded-[2px] px-2.5 py-2 text-[14px]"
                    />
                    <input
                      type="text"
                      value={customEffect}
                      onChange={(e) => setCustomEffect(e.target.value)}
                      placeholder="Efeito mecânico…"
                      aria-label="Efeito mecânico da condição"
                      className="dossier-input rounded-[2px] px-2.5 py-2 text-[14px] sm:col-span-2"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!customName.trim()}
                      className="btn-primary inline-flex items-center gap-1.5 rounded-[2px] px-3.5 py-2 text-[13px] font-medium"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Adicionar condição
                    </button>
                  </div>
                </form>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
