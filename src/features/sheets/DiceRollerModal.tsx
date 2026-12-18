import React, { useEffect, useMemo, useState } from 'react';
import { useEscapeKey } from '../../lib/useEscapeKey';
import {
  AlertTriangle,
  Check,
  Copy,
  Dices,
  EyeOff,
  Minus,
  Plus,
  RotateCcw,
  Skull,
  Sparkles,
  X,
} from 'lucide-react';
import { DIE_STEPS, executeOp2Roll } from '../../lib/op2-rules';
import type { CharacterSheet, DieStep, RollResult } from '../../types';
import { DieGlyph } from './DieGlyph';
import {
  applyStepModifierToPool,
  evaluateAttackDamagePreview,
  formatRollForClipboard,
  getSheetConditionReminders,
  sidesToStep,
  type DiceRollDraft,
} from './sheet-utils';

interface DiceRollerModalProps {
  open: boolean;
  sheet: CharacterSheet;
  draft: DiceRollDraft | null;
  isDm: boolean;
  onClose: () => void;
  onRollCommitted: (result: RollResult) => void;
  onClearDreadDie?: () => void;
}

const DT_PRESETS = [7, 10, 13, 15] as const;

export const DiceRollerModal: React.FC<DiceRollerModalProps> = ({
  open,
  sheet,
  draft,
  isDm,
  onClose,
  onRollCommitted,
  onClearDreadDie,
}) => {
  const [label, setLabel] = useState('Teste livre');
  const [baseDice, setBaseDice] = useState<DieStep[]>(['d6', 'd6']);
  const [stepDelta, setStepDelta] = useState(0);
  const [allowParanormal, setAllowParanormal] = useState(false);
  const [dtInput, setDtInput] = useState('');
  const [critThreshold, setCritThreshold] = useState(6);
  const [useDreadDie, setUseDreadDie] = useState(false);
  const [dreadDieStep, setDreadDieStep] = useState<DieStep>('d6');
  const [secretRoll, setSecretRoll] = useState(false);
  const [sourceNote, setSourceNote] = useState<string | undefined>(undefined);

  const [isRolling, setIsRolling] = useState(false);
  const [result, setResult] = useState<RollResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (draft) {
      setLabel(draft.label);
      setBaseDice(draft.dice.length > 0 ? draft.dice.slice(0, 4) : ['d6', 'd6']);
      setDtInput(draft.dt !== undefined ? String(draft.dt) : '');
      setCritThreshold(draft.critThreshold ?? 6);
      setUseDreadDie(draft.useDreadDie ?? Boolean(sheet.dreadDie));
      setSourceNote(draft.sourceNote);
    } else {
      setLabel('Teste livre');
      setBaseDice([sheet.attributes.fisico, 'd6']);
      setDtInput('');
      setCritThreshold(6);
      setUseDreadDie(Boolean(sheet.dreadDie));
      setSourceNote(undefined);
    }
    setDreadDieStep(sheet.dreadDie ?? 'd6');
    setStepDelta(0);
    setAllowParanormal(false);
    setSecretRoll(false);
    setResult(null);
    setCopied(false);
  }, [open, draft, sheet.id, sheet.dreadDie, sheet.attributes.fisico]);

  useEscapeKey(onClose, open);

  const effectivePool = useMemo(
    () => applyStepModifierToPool(baseDice, stepDelta, allowParanormal),
    [baseDice, stepDelta, allowParanormal]
  );

  const conditionReminders = useMemo(
    () => getSheetConditionReminders(sheet),
    [sheet]
  );

  if (!open) return null;

  const updateDieAt = (index: number, nextStep: DieStep) => {
    setBaseDice((prev) => prev.map((d, i) => (i === index ? nextStep : d)));
  };

  const addDie = (step: DieStep = 'd6') => {
    setBaseDice((prev) => (prev.length < 4 ? [...prev, step] : prev));
  };

  const removeDieAt = (index: number) => {
    setBaseDice((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const handleRoll = () => {
    if (effectivePool.length === 0) return;

    const parsedDt = dtInput.trim() !== '' ? Number.parseInt(dtInput, 10) : undefined;
    const validDt = parsedDt !== undefined && Number.isFinite(parsedDt) ? parsedDt : undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const finalize = () => {
      const rolled = executeOp2Roll({
        actorName: sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name,
        sheetId: sheet.id,
        label: label.trim() || 'Teste',
        dice: effectivePool,
        dreadDie: useDreadDie ? dreadDieStep : null,
        dt: validDt,
        secret: isDm ? secretRoll : false,
        critThreshold,
      });
      setResult(rolled);
      setIsRolling(false);
      setCopied(false);
      onRollCommitted(rolled);
    };

    if (prefersReducedMotion) {
      finalize();
    } else {
      setIsRolling(true);
      window.setTimeout(finalize, 180);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const text = formatRollForClipboard(result);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Sem permissão de clipboard
    }
  };

  const rollLabelText = `Rolar ${effectivePool.join(' + ')}${useDreadDie ? ` · Pavor ${dreadDieStep}` : ''}`;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dice-roller-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="z-panel z-panel--shadow flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b-[3px] border-z-rule px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Dices className="h-5 w-5 shrink-0 text-z-main" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="dice-roller-title"
                className="z-title text-[30px] leading-none"
              >
                rolador op2
              </h2>
              <p className="mt-1 truncate text-[13px] text-z-ink3">
                {sheet.name}
                {sourceNote ? ` · ${sourceNote}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar rolador"
            className="z-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center p-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Corpo */}
        <div className="space-y-5 overflow-y-auto px-5 py-4">
          {/* Lembrete compacto de condições, lesões e traumas ativos */}
          {conditionReminders.totalCount > 0 ? (
            <div
              role="region"
              aria-label="Lembrete de condições e sequelas ativas"
              className="border-l-[4px] border-l-z-app2 bg-z-black px-3.5 py-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-anton text-[15px] text-z-app2">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">
                    {conditionReminders.totalCount === 1
                      ? '1 condição/sequela ativa'
                      : `${conditionReminders.totalCount} condições/sequelas ativas`}
                  </span>
                </div>

                <div
                  className="inline-flex border-[2px] border-z-rule"
                  role="group"
                  aria-label="Ajuste rápido de passo por condições"
                >
                  {(
                    [
                      { value: -1, label: '-1 passo' },
                      { value: 0, label: 'Normal' },
                      { value: 1, label: '+1 passo' },
                    ] as const
                  ).map((pill) => {
                    const active = stepDelta === pill.value;
                    return (
                      <button
                        key={pill.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setStepDelta(pill.value)}
                        className={`h-7 px-2.5 font-anton text-[13px] transition-colors duration-[120ms] ${
                          active
                            ? pill.value === -1
                              ? 'bg-z-app2 text-z-black'
                              : pill.value === 1
                                ? 'bg-z-main text-z-black'
                                : 'bg-z-paper text-z-black'
                            : 'bg-z-black text-z-ink3 [@media(hover:hover)]:hover:text-z-paper'
                        }`}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <ul className="mt-2 space-y-1">
                {conditionReminders.items.map((item) => {
                  const nameClass =
                    item.kind === 'lesion'
                      ? 'text-z-app2'
                      : item.kind === 'trauma'
                        ? 'text-z-paper'
                        : 'text-z-main';
                  return (
                    <li
                      key={`${item.kind}-${item.id}`}
                      className="text-[13px] leading-snug text-z-ink2"
                    >
                      <span className={`font-anton ${nameClass}`}>{item.name}:</span>{' '}
                      <span>{item.effect}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {/* Teste e DT */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                className="mb-1.5 block text-[13px] text-z-ink2"
                htmlFor="roll-label"
              >
                Teste ou ação
              </label>
              <input
                id="roll-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="z-input w-full px-3 py-2 text-[14px]"
                placeholder="Ex.: Físico + Luta…"
              />
            </div>

            <div>
              <label
                className="mb-1.5 block text-[13px] text-z-ink2"
                htmlFor="roll-dt"
              >
                DT (opcional)
              </label>
              <div className="flex items-center gap-1">
                <input
                  id="roll-dt"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={40}
                  value={dtInput}
                  onChange={(e) => setDtInput(e.target.value)}
                  placeholder="—"
                  className="z-input tabular-nums w-full px-2.5 py-2 text-[14px]"
                />
                {dtInput ? (
                  <button
                    type="button"
                    onClick={() => setDtInput('')}
                    aria-label="Limpar DT"
                    className="z-btn-ghost flex h-9 w-9 shrink-0 items-center justify-center p-0"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <div className="mt-1.5 flex divide-x-[2px] divide-z-rule border-[2px] border-z-rule">
                {DT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDtInput(String(preset))}
                    className={`tabular-nums flex-1 py-1 font-anton text-[13px] ${
                      dtInput === String(preset)
                        ? 'bg-z-main text-z-black'
                        : 'bg-z-black text-z-ink3 [@media(hover:hover)]:hover:text-z-paper'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Parada de Dados */}
          <div className="border-y-[3px] border-z-rule py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] text-z-ink2">
                Parada ({effectivePool.length}/4 · soma os 3 maiores)
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStepDelta((d) => Math.max(-4, d - 1))}
                  className="z-btn ctl-sm gap-1"
                  title="Reduzir 1 passo"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" /> 1 passo
                </button>
                {stepDelta !== 0 ? (
                  <span
                    className={`tabular-nums px-1.5 font-anton text-[14px] ${
                      stepDelta > 0 ? 'text-z-main' : 'text-z-app2'
                    }`}
                  >
                    {stepDelta > 0 ? `+${stepDelta}` : stepDelta}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => setStepDelta((d) => Math.min(4, d + 1))}
                  className="z-btn ctl-sm gap-1"
                  title="Aumentar 1 passo"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> 1 passo
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {baseDice.map((die, idx) => {
                const effective = effectivePool[idx] ?? die;
                const modified = effective !== die;
                return (
                  <div
                    key={`${idx}-${die}`}
                    className="flex items-center gap-1.5 border-[2px] border-z-rule bg-z-black px-2.5 py-1.5"
                  >
                    <DieGlyph step={effective} size={20} className="text-z-main" />
                    <select
                      value={die}
                      onChange={(e) => updateDieAt(idx, e.target.value as DieStep)}
                      aria-label={`Dado ${idx + 1}`}
                      className="tabular-nums bg-z-black font-anton text-[15px] text-z-paper"
                    >
                      {DIE_STEPS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    {modified ? (
                      <span className="tabular-nums font-anton text-[13px] text-z-app2">
                        → {effective}
                      </span>
                    ) : null}
                    {baseDice.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeDieAt(idx)}
                        aria-label={`Remover dado ${idx + 1}`}
                        className="no-hit ml-0.5 flex h-6 w-6 items-center justify-center text-z-ink3 [@media(hover:hover)]:hover:text-z-app2"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                );
              })}

              {baseDice.length < 4 ? (
                <div className="flex items-center gap-1">
                  {(['d4', 'd6', 'd8'] as DieStep[]).map((extra) => (
                    <button
                      key={extra}
                      type="button"
                      onClick={() => addDie(extra)}
                      className="z-btn ctl-md tabular-nums"
                      title={`Adicionar dado extra ${extra}`}
                    >
                      +{extra}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Opções OP2 */}
            <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t-[2px] border-z-rule pt-3 text-[13px]">
              <label className="inline-flex cursor-pointer items-center gap-2 text-z-ink2">
                <input
                  type="checkbox"
                  checked={useDreadDie}
                  onChange={(e) => setUseDreadDie(e.target.checked)}
                  className="h-4 w-4 accent-z-app2"
                />
                <Skull className="h-3.5 w-3.5 text-z-app2" aria-hidden="true" />
                <span>Dado de Pavor</span>
              </label>

              {useDreadDie ? (
                <select
                  value={dreadDieStep}
                  onChange={(e) => setDreadDieStep(e.target.value as DieStep)}
                  aria-label="Passo do Dado de Pavor"
                  className="z-input tabular-nums px-2 py-0.5 text-[13px] text-z-app2"
                >
                  {(['d6', 'd8', 'd10', 'd12'] as DieStep[]).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : null}

              <label className="inline-flex cursor-pointer items-center gap-2 text-z-ink2">
                <input
                  type="checkbox"
                  checked={critThreshold === 5}
                  onChange={(e) => setCritThreshold(e.target.checked ? 5 : 6)}
                  className="h-4 w-4 accent-z-app"
                />
                <span>Crítico 5+</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-z-ink2">
                <input
                  type="checkbox"
                  checked={allowParanormal}
                  onChange={(e) => setAllowParanormal(e.target.checked)}
                  className="h-4 w-4 accent-z-app"
                />
                <span>Limiar d20</span>
              </label>

              {isDm ? (
                <label className="inline-flex cursor-pointer items-center gap-2 text-z-app2">
                  <input
                    type="checkbox"
                    checked={secretRoll}
                    onChange={(e) => setSecretRoll(e.target.checked)}
                    className="h-4 w-4 accent-z-app2"
                  />
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Secreta (DM)</span>
                </label>
              ) : null}
            </div>
          </div>

          {/* Ação principal única (.z-btn-primary) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRoll}
              disabled={isRolling}
              className="z-btn-primary ctl-lg flex min-h-[44px] flex-1 gap-2"
            >
              <Dices className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="btn-swap-label">
                <span className={isRolling ? 'invisible' : ''}>{rollLabelText}</span>
                <span className={isRolling ? '' : 'invisible'}>Rolando…</span>
              </span>
            </button>
            {result ? (
              <button
                type="button"
                onClick={handleRoll}
                title="Rolar novamente"
                aria-label="Rolar novamente"
                className="z-btn flex h-[44px] w-[44px] shrink-0 items-center justify-center p-0"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Resultado ao vivo (aria-live="polite") */}
          <div aria-live="polite">
            {result ? (
              <div
                className={`border-t-[3px] bg-z-black p-4 ${
                  result.isCritSuccess
                    ? 'border-z-main'
                    : result.isCritFailure
                      ? 'border-z-app2'
                      : 'border-z-paper'
                }`}
              >
                {/* Dados 2D individuais */}
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {result.dice.map((die, idx) => {
                    const isOne = die.value === 1 && die.kind !== 'dread';
                    const isMax = die.value === die.sides && die.kind !== 'dread';
                    const step = sidesToStep(die.sides);

                    let boxClass = 'border-z-rule bg-surface text-z-paper';
                    if (die.kind === 'dread') {
                      boxClass = 'border-z-app2 bg-surface text-z-app2';
                    } else if (die.cancelled) {
                      boxClass = 'border-z-app2 bg-z-black text-z-ink3 line-through';
                    } else if (die.dropped) {
                      boxClass = 'border-z-rule bg-z-black text-z-ink3 line-through';
                    } else if (isOne) {
                      boxClass = 'border-z-app2 bg-surface text-z-app2';
                    } else if (isMax) {
                      boxClass = 'border-z-main bg-surface text-z-main';
                    }

                    return (
                      <div
                        key={`${idx}-${die.sides}-${die.value}`}
                        className={`flex min-w-[68px] flex-col items-center border-[2px] px-3 py-2 ${boxClass}`}
                      >
                        <DieGlyph
                          step={step}
                          size={20}
                          className={
                            die.kind === 'dread' || isOne
                              ? 'text-z-app2'
                              : isMax
                                ? 'text-z-main'
                                : 'text-z-ink3'
                          }
                        />
                        <span className="font-anton tabular-nums mt-1 text-[28px] leading-none">
                          {die.value}
                        </span>
                        <span className="tabular-nums mt-1 text-[13px] text-z-ink3">
                          {die.kind === 'dread' ? `Pavor d${die.sides}` : `d${die.sides}`}
                        </span>
                        {die.cancelled ? (
                          <span className="text-[13px] text-z-app2">anulado</span>
                        ) : null}
                        {die.dropped ? (
                          <span className="text-[13px] text-z-ink3">menor</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {/* Total, RA e RB */}
                <div className="mt-4 grid grid-cols-3 divide-x-[2px] divide-z-rule border-y-[2px] border-z-rule py-3 text-center">
                  <div>
                    <div className="text-[13px] text-z-ink3">Total</div>
                    <div className="font-anton tabular-nums mt-0.5 text-[42px] leading-none text-z-main">
                      {result.total}
                    </div>
                  </div>
                  <div>
                    <div className="text-[13px] text-z-ink3">RA (Alto)</div>
                    <div className="font-anton tabular-nums mt-0.5 text-[32px] leading-none text-z-paper">
                      {result.ra}
                    </div>
                  </div>
                  <div>
                    <div className="text-[13px] text-z-ink3">RB (Baixo)</div>
                    <div className="font-anton tabular-nums mt-0.5 text-[32px] leading-none text-z-ink2">
                      {result.rb}
                    </div>
                  </div>
                </div>

                {/* Encadeamento Ataque → Dano */}
                {draft?.damageFormula && !result.isCritFailure ? (() => {
                  const dmg = evaluateAttackDamagePreview(
                    draft.damageFormula,
                    result.ra,
                    result.rb,
                    Boolean(result.isCritSuccess)
                  );
                  return (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 bg-z-paper px-3 py-2 text-z-black">
                      <div>
                        <span className="font-anton text-[13px] uppercase">Dano do ataque</span>
                        <span className="ml-2 font-typewriter text-[14px]">({dmg.formula})</span>
                        {dmg.critHint ? (
                          <p className="font-typewriter text-[13px]">{dmg.critHint}</p>
                        ) : null}
                      </div>
                      {dmg.computed !== null ? (
                        <span className="font-anton text-[28px] leading-none tabular-nums">
                          {dmg.computed}
                        </span>
                      ) : null}
                    </div>
                  );
                })() : null}

                {/* Status da DT, Críticos e Copiar */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <div className="flex flex-wrap items-center gap-3">
                    {result.dt !== undefined ? (
                      <span
                        className={`tabular-nums font-anton text-[15px] ${
                          result.success ? 'text-z-main' : 'text-z-app2'
                        }`}
                      >
                        DT {result.dt}: {result.success ? 'Sucesso' : 'Falha'}
                      </span>
                    ) : null}

                    {result.isCritSuccess ? (
                      <span className="z-tag text-[14px]">
                        <Sparkles className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                        Sucesso crítico
                      </span>
                    ) : null}

                    {result.isCritFailure ? (
                      <span className="z-tag z-tag--pink text-[14px]">
                        <AlertTriangle className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                        Falha crítica
                      </span>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="z-btn ctl-md gap-1.5"
                  >
                    <span className="btn-swap-label">
                      <span className={`inline-flex items-center gap-1.5 ${copied ? 'invisible' : ''}`}>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copiar
                      </span>
                      <span className={`inline-flex items-center gap-1.5 ${copied ? '' : 'invisible'}`}>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Copiado
                      </span>
                    </span>
                  </button>
                </div>

                {result.dreadCleared ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-[2px] border-z-app2 pt-3 text-[13px] text-z-app2">
                    <span>Dado de Pavor rolou 1 — o efeito de Pavor se dissipa.</span>
                    {onClearDreadDie && sheet.dreadDie ? (
                      <button
                        type="button"
                        onClick={onClearDreadDie}
                        className="z-btn ctl-sm border-z-app2 text-z-app2"
                      >
                        Remover Pavor da ficha
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
