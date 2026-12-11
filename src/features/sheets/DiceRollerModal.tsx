import React, { useEffect, useMemo, useState } from 'react';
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

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-void/85 p-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dice-roller-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dossier-frame dossier-modal-surface animate-dossier-in flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-[3px]">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Dices className="h-4 w-4 shrink-0 text-crimson-text" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="dice-roller-title"
                className="font-display text-[22px] font-semibold leading-tight text-ink"
              >
                Rolador OP2
              </h2>
              <p className="truncate text-[13px] text-ink-muted">
                {sheet.name}
                {sourceNote ? ` · ${sourceNote}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar rolador"
            className="btn-ghost flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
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
              className="border-l-2 border-l-brass bg-canvas px-3.5 py-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-ui flex items-center gap-1.5 text-[13px] font-semibold text-brass">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">
                    {conditionReminders.totalCount === 1
                      ? '1 condição/sequela ativa'
                      : `${conditionReminders.totalCount} condições/sequelas ativas`}
                  </span>
                </div>

                <div
                  className="inline-flex divide-x divide-line rounded-[4px] border border-line font-ui text-[13px]"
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
                        className={`h-7 px-2.5 font-semibold transition-colors duration-[120ms] ${
                          active
                            ? pill.value === -1
                              ? 'bg-crimson-wash text-crimson-text'
                              : pill.value === 1
                                ? 'bg-valgris-wash text-valgris-bright'
                                : 'bg-[rgba(233,228,218,0.1)] text-ink'
                            : 'text-ink-muted [@media(hover:hover)]:hover:text-ink'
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
                      ? 'text-crimson-text'
                      : item.kind === 'trauma'
                        ? 'text-valgris-bright'
                        : 'text-brass';
                  return (
                    <li
                      key={`${item.kind}-${item.id}`}
                      className="text-[13px] leading-snug text-ink-secondary"
                    >
                      <span className={`font-medium ${nameClass}`}>{item.name}:</span>{' '}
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
                className="mb-1.5 block text-[13px] font-medium text-ink-secondary"
                htmlFor="roll-label"
              >
                Teste ou ação
              </label>
              <input
                id="roll-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="dossier-input w-full rounded-[2px] px-3 py-2 text-[14px]"
                placeholder="Ex.: Físico + Luta…"
              />
            </div>

            <div>
              <label
                className="mb-1.5 block text-[13px] font-medium text-ink-secondary"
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
                  className="dossier-input tabular-nums w-full rounded-[2px] px-2.5 py-2 text-[14px]"
                />
                {dtInput ? (
                  <button
                    type="button"
                    onClick={() => setDtInput('')}
                    aria-label="Limpar DT"
                    className="btn-ghost flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] text-ink-muted"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <div className="mt-1.5 flex divide-x divide-line border border-line rounded-[2px]">
                {DT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDtInput(String(preset))}
                    className={`tabular-nums flex-1 py-1 text-[13px] font-medium ${
                      dtInput === String(preset)
                        ? 'bg-crimson-wash text-ink'
                        : 'bg-canvas text-ink-muted [@media(hover:hover)]:hover:bg-surface-hover [@media(hover:hover)]:hover:text-ink'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Parada de Dados (dividida por fios 1px, sem caixa aninhada pesada) */}
          <div className="border-y border-line py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-ink-secondary">
                Parada ({effectivePool.length}/4 · soma os 3 maiores)
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStepDelta((d) => Math.max(-4, d - 1))}
                  className="btn-secondary ctl-sm gap-1"
                  title="Reduzir 1 passo"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" /> 1 passo
                </button>
                {stepDelta !== 0 ? (
                  <span
                    className={`tabular-nums px-1.5 text-[13px] font-medium ${
                      stepDelta > 0 ? 'text-ink' : 'text-brass'
                    }`}
                  >
                    {stepDelta > 0 ? `+${stepDelta}` : stepDelta}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => setStepDelta((d) => Math.min(4, d + 1))}
                  className="btn-secondary ctl-sm gap-1"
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
                    className="flex items-center gap-1.5 rounded-[2px] border border-line bg-canvas px-2.5 py-1.5"
                  >
                    <DieGlyph step={effective} size={20} className="text-ink-muted" />
                    <select
                      value={die}
                      onChange={(e) => updateDieAt(idx, e.target.value as DieStep)}
                      aria-label={`Dado ${idx + 1}`}
                      className="tabular-nums bg-input text-[14px] font-medium text-ink"
                    >
                      {DIE_STEPS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    {modified ? (
                      <span className="tabular-nums text-[13px] font-medium text-crimson-text">
                        → {effective}
                      </span>
                    ) : null}
                    {baseDice.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeDieAt(idx)}
                        aria-label={`Remover dado ${idx + 1}`}
                        className="ml-0.5 text-ink-muted [@media(hover:hover)]:hover:text-crimson-text"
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
                      className="btn-secondary ctl-md tabular-nums"
                      title={`Adicionar dado extra ${extra}`}
                    >
                      +{extra}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Opções OP2 */}
            <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line-subtle pt-3 text-[13px]">
              <label className="inline-flex cursor-pointer items-center gap-2 text-ink-secondary">
                <input
                  type="checkbox"
                  checked={useDreadDie}
                  onChange={(e) => setUseDreadDie(e.target.checked)}
                  className="h-4 w-4 accent-[#C49B48]"
                />
                <Skull className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
                <span>Dado de Pavor</span>
              </label>

              {useDreadDie ? (
                <select
                  value={dreadDieStep}
                  onChange={(e) => setDreadDieStep(e.target.value as DieStep)}
                  aria-label="Passo do Dado de Pavor"
                  className="dossier-input tabular-nums rounded-[2px] px-2 py-0.5 text-[13px] text-brass"
                >
                  {(['d6', 'd8', 'd10', 'd12'] as DieStep[]).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : null}

              <label className="inline-flex cursor-pointer items-center gap-2 text-ink-secondary">
                <input
                  type="checkbox"
                  checked={critThreshold === 5}
                  onChange={(e) => setCritThreshold(e.target.checked ? 5 : 6)}
                  className="h-4 w-4 accent-[#B5262E]"
                />
                <span>Crítico 5+</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-ink-secondary">
                <input
                  type="checkbox"
                  checked={allowParanormal}
                  onChange={(e) => setAllowParanormal(e.target.checked)}
                  className="h-4 w-4 accent-[#B5262E]"
                />
                <span>Limiar d20</span>
              </label>

              {isDm ? (
                <label className="inline-flex cursor-pointer items-center gap-2 text-brass">
                  <input
                    type="checkbox"
                    checked={secretRoll}
                    onChange={(e) => setSecretRoll(e.target.checked)}
                    className="h-4 w-4 accent-[#C49B48]"
                  />
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Secreta (DM)</span>
                </label>
              ) : null}
            </div>
          </div>

          {/* Ação principal única (.btn-primary Lacre Carmesim) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRoll}
              disabled={isRolling}
              className="btn-primary ctl-lg flex min-h-[44px] flex-1 gap-2"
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
                className="btn-secondary flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[2px]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Resultado ao vivo (aria-live="polite") */}
          <div aria-live="polite">
            {result ? (
              <div
                className={`border-t-2 bg-canvas p-4 ${
                  result.isCritSuccess
                    ? 'border-crimson'
                    : result.isCritFailure
                      ? 'border-crimson-line'
                      : 'border-line-strong'
                }`}
              >
                {/* Dados 2D individuais */}
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {result.dice.map((die, idx) => {
                    const isOne = die.value === 1 && die.kind !== 'dread';
                    const isMax = die.value === die.sides && die.kind !== 'dread';
                    const step = sidesToStep(die.sides);

                    let boxClass = 'border-line bg-surface text-ink';
                    if (die.kind === 'dread') {
                      boxClass = 'border-brass-line bg-brass-wash text-brass';
                    } else if (die.cancelled) {
                      boxClass = 'border-crimson-line bg-canvas text-ink-muted line-through';
                    } else if (die.dropped) {
                      boxClass = 'border-line-subtle bg-canvas text-ink-muted line-through';
                    } else if (isOne) {
                      boxClass = 'border-crimson-line bg-crimson-wash text-crimson-text';
                    } else if (isMax) {
                      boxClass = 'border-line-strong bg-surface text-ink';
                    }

                    return (
                      <div
                        key={`${idx}-${die.sides}-${die.value}`}
                        className={`flex min-w-[68px] flex-col items-center rounded-[2px] border px-3 py-2 ${boxClass}`}
                      >
                        <DieGlyph
                          step={step}
                          size={20}
                          className={
                            die.kind === 'dread'
                              ? 'text-brass'
                              : isOne
                                ? 'text-crimson-text'
                                : 'text-ink-muted'
                          }
                        />
                        <span className="font-display tabular-nums mt-1 text-[28px] font-semibold leading-none">
                          {die.value}
                        </span>
                        <span className="tabular-nums mt-1 text-[13px] text-ink-muted">
                          {die.kind === 'dread' ? `Pavor d${die.sides}` : `d${die.sides}`}
                        </span>
                        {die.cancelled ? (
                          <span className="text-[13px] text-crimson-text">anulado</span>
                        ) : null}
                        {die.dropped ? (
                          <span className="text-[13px] text-ink-muted">menor</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {/* Total, RA e RB em grade contínua 1px */}
                <div className="mt-4 grid grid-cols-3 divide-x divide-line border-y border-line py-3 text-center">
                  <div>
                    <div className="text-[13px] text-ink-muted">Total</div>
                    <div className="font-display tabular-nums mt-0.5 text-[40px] font-semibold leading-none tracking-[-0.02em] text-ink">
                      {result.total}
                    </div>
                  </div>
                  <div>
                    <div className="text-[13px] text-ink-muted">RA (Alto)</div>
                    <div className="font-display tabular-nums mt-0.5 text-[32px] font-semibold leading-none tracking-[-0.02em] text-crimson-text">
                      {result.ra}
                    </div>
                  </div>
                  <div>
                    <div className="text-[13px] text-ink-muted">RB (Baixo)</div>
                    <div className="font-display tabular-nums mt-0.5 text-[32px] font-semibold leading-none tracking-[-0.02em] text-ink-secondary">
                      {result.rb}
                    </div>
                  </div>
                </div>

                {/* Status da DT, Críticos e Copiar (largura congelada) */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <div className="flex flex-wrap items-center gap-3">
                    {result.dt !== undefined ? (
                      <span
                        className={`tabular-nums font-medium ${
                          result.success ? 'text-ink' : 'text-crimson-text'
                        }`}
                      >
                        DT {result.dt}: {result.success ? 'Sucesso' : 'Falha'}
                      </span>
                    ) : null}

                    {result.isCritSuccess ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-crimson-text">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Sucesso crítico
                      </span>
                    ) : null}

                    {result.isCritFailure ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-crimson-text">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        Falha crítica
                      </span>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="btn-secondary ctl-md gap-1.5"
                  >
                    <span className="btn-swap-label">
                      <span className={`inline-flex items-center gap-1.5 ${copied ? 'invisible' : ''}`}>
                        <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                        Copiar
                      </span>
                      <span className={`inline-flex items-center gap-1.5 ${copied ? '' : 'invisible'}`}>
                        <Check className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
                        Copiado
                      </span>
                    </span>
                  </button>
                </div>

                {result.dreadCleared ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-brass-line pt-3 text-[13px] text-brass">
                    <span>Dado de Pavor rolou 1 — o efeito de Pavor se dissipa.</span>
                    {onClearDreadDie && sheet.dreadDie ? (
                      <button
                        type="button"
                        onClick={onClearDreadDie}
                        className="btn-secondary ctl-sm border-brass-line bg-brass-wash text-brass"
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
