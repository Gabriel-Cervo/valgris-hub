import { clamp } from '../../lib/math';
import { parseRelativeVitalInput } from '../../lib/vital-log';
import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';

export type VitalVariant = 'pv' | 'pd' | 'pa';

interface VitalMeterProps {
  label: string;
  shortLabel: string;
  variant: VitalVariant;
  current: number;
  max: number;
  nonLethal?: number;
  editable: boolean;
  canEditMax?: boolean;
  onChange: (next: { current: number; max: number; nonLethal?: number }) => void;
  onTriggerZero?: () => void;
  zeroActionLabel?: string;
  /** `zine`: barras de quadrados Zine do Fim. `stack`: linha compacta para tabelas/barras. */
  layout?: 'stack' | 'medallion' | 'zine';
}

interface VitalChangePulse {
  seq: number;
  delta: number;
}

const ZINE_META: Record<
  VitalVariant,
  {
    desktopTag: string;
    mobileTag: string;
    tagClass: string;
    fillColor: string;
    numColor: string;
    lostWord: string;
  }
> = {
  pv: {
    desktopTag: 'vida · risque ao sangrar',
    mobileTag: 'vida',
    tagClass: 'z-tag',
    fillColor: 'var(--main)',
    numColor: 'var(--main)',
    lostWord: 'perdidos',
  },
  pd: {
    desktopTag: 'determinação',
    mobileTag: 'determinação',
    tagClass: 'z-tag z-tag--mind',
    fillColor: 'var(--z-mind)',
    numColor: 'var(--z-mind)',
    lostWord: 'gastos',
  },
  pa: {
    desktopTag: 'armadura',
    mobileTag: 'armadura',
    tagClass: 'z-tag z-tag--outline',
    fillColor: 'var(--main)',
    numColor: 'var(--main)',
    lostWord: 'gastos',
  },
};

export const VitalMeter: React.FC<VitalMeterProps> = ({
  label,
  shortLabel,
  variant,
  current,
  max,
  nonLethal,
  editable,
  canEditMax = true,
  onChange,
  onTriggerZero,
  zeroActionLabel,
  layout = 'zine',
}) => {
  const [editingNumbers, setEditingNumbers] = useState(false);
  const [draftCurrent, setDraftCurrent] = useState(String(current));
  const [draftMax, setDraftMax] = useState(String(max));
  const [pulse, setPulse] = useState<VitalChangePulse | null>(null);
  const [hitIdx, setHitIdx] = useState<number | null>(null);
  const [hitToggle, setHitToggle] = useState(false);

  const safeMax = Math.max(0, max);
  const safeCurrent = clamp(current, 0, safeMax > 0 ? safeMax + 20 : 20);
  const lost = Math.max(0, safeMax - safeCurrent);
  const meta = ZINE_META[variant];

  const prevRef = useRef<{ current: number; max: number }>({ current: safeCurrent, max: safeMax });
  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { current: safeCurrent, max: safeMax };
    if (prev.max !== safeMax || prev.current === safeCurrent) return;
    const delta = safeCurrent - prev.current;
    const nextSeq = Date.now();
    setPulse({ seq: nextSeq, delta });
    const timer = window.setTimeout(() => {
      setPulse((cur) => (cur?.seq === nextSeq ? null : cur));
    }, 680);
    return () => window.clearTimeout(timer);
  }, [safeCurrent, safeMax]);

  const commitDelta = (delta: number) => {
    if (!editable) return;
    const nextCurrent = clamp(safeCurrent + delta, 0, safeMax > 0 ? safeMax : 99);
    onChange({ current: nextCurrent, max: safeMax, nonLethal });
  };

  /**
   * Clique no quadrado `idx` (0..safeMax-1):
   * - se preenchido (idx < safeCurrent) → gasta daquele em diante (novo valor = idx)
   * - se vazio (idx >= safeCurrent) → recupera até ali (novo valor = idx + 1)
   */
  const handleSquareClick = (idx: number) => {
    if (!editable) return;
    const isFilled = idx < safeCurrent;
    const nextCurrent = isFilled ? idx : idx + 1;
    setHitIdx(idx);
    setHitToggle((t) => !t);
    onChange({ current: clamp(nextCurrent, 0, safeMax), max: safeMax, nonLethal });
  };

  const handleTrackKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!editable) return;
    const keyDelta: Record<string, number> = {
      ArrowRight: 1,
      ArrowUp: 1,
      ArrowLeft: -1,
      ArrowDown: -1,
    };
    if (e.key in keyDelta) {
      e.preventDefault();
      commitDelta(keyDelta[e.key]);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      onChange({ current: e.key === 'Home' ? 0 : safeMax, max: safeMax, nonLethal });
    }
  };

  const openInlineEdit = () => {
    if (!editable) return;
    setDraftCurrent(String(safeCurrent));
    setDraftMax(String(safeMax));
    setEditingNumbers(true);
  };

  const saveInlineEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMax = Math.max(0, Number.parseInt(draftMax, 10) || 0);
    const finalMax = canEditMax ? parsedMax : safeMax;
    const finalCur = parseRelativeVitalInput(draftCurrent, safeCurrent, finalMax);
    onChange({ current: finalCur, max: finalMax, nonLethal });
    setEditingNumbers(false);
  };

  const applyQuickStep = (delta: number) => {
    const nextCurrent = clamp(safeCurrent + delta, 0, safeMax > 0 ? safeMax : 99);
    onChange({ current: nextCurrent, max: safeMax, nonLethal });
    setDraftCurrent(String(nextCurrent));
  };

  const inlineEditForm = (
    <form onSubmit={saveInlineEdit} className="mt-2 space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {([-5, -1, 1, 5] as const).map((delta) => (
          <button
            key={delta}
            type="button"
            onClick={() => applyQuickStep(delta)}
            className="z-btn ctl-sm tabular-nums"
            aria-label={`${delta > 0 ? `+${delta}` : delta} em ${label}`}
          >
            {delta > 0 ? `+${delta}` : delta}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          type="text"
          inputMode="text"
          value={draftCurrent}
          onChange={(e) => setDraftCurrent(e.target.value)}
          placeholder="-4, +2 ou valor"
          aria-label={`${label} atual (aceita -N ou +N)`}
          className="z-input tabular-nums w-24 px-2 py-1 text-center text-[16px]"
          autoFocus
        />
        <span className="font-anton text-[18px] text-z-ink3">/</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={99}
          value={draftMax}
          disabled={!canEditMax}
          onChange={(e) => setDraftMax(e.target.value)}
          aria-label={`${label} máximo`}
          className="z-input tabular-nums w-16 px-2 py-1 text-center text-[16px] text-z-ink2 disabled:opacity-50"
        />
        <button type="submit" className="z-btn ctl-sm">
          OK
        </button>
        <button type="button" onClick={() => setEditingNumbers(false)} className="z-btn-ghost ctl-sm">
          Cancelar
        </button>
      </div>
    </form>
  );

  const zeroAlert =
    (nonLethal && nonLethal > 0) || (safeMax > 0 && safeCurrent === 0 && onTriggerZero) ? (
      <div className="mt-1.5 flex flex-wrap items-center gap-2 font-typewriter text-[13px]">
        {nonLethal && nonLethal > 0 ? (
          <span className="tabular-nums text-z-ink2">não-letal: {nonLethal}</span>
        ) : (
          <span style={{ color: 'var(--main)' }}>
            {variant === 'pv' ? '0 PV — teste de lesão' : '0 PD — teste de trauma'}
          </span>
        )}
        {safeMax > 0 && safeCurrent === 0 && onTriggerZero && zeroActionLabel ? (
          <button type="button" onClick={onTriggerZero} className="z-btn ctl-sm">
            {zeroActionLabel}
          </button>
        ) : null}
      </div>
    ) : null;

  /* ── Layout Zine (padrão da ficha, também usado quando layout === 'medallion') ── */
  if (layout === 'zine' || layout === 'medallion') {
    const showSquares = safeMax > 0 && safeMax <= 40;
    const nonLethalCount = variant === 'pv' ? Math.max(0, nonLethal ?? 0) : 0;
    const nonLethalStart = Math.max(0, safeCurrent - nonLethalCount);

    const numberDisplay = (
      <div className="relative inline-flex shrink-0 items-baseline">
        {pulse ? (
          <span
            key={pulse.seq}
            aria-hidden="true"
            className="zine-delta-float tabular-nums"
            style={{ color: meta.numColor }}
          >
            {pulse.delta > 0 ? `+${pulse.delta}` : pulse.delta}
          </span>
        ) : null}
        <button
          type="button"
          onClick={openInlineEdit}
          disabled={!editable}
          title={editable ? `Clique para editar ${label} manualmente` : `${label}: ${safeCurrent}/${safeMax}`}
          className="font-anton tabular-nums inline-flex items-baseline bg-transparent p-0 leading-none disabled:cursor-default"
          style={{ color: meta.numColor }}
        >
          <span className="text-[34px] lg:text-[40px]">{safeCurrent}</span>
          <span className="text-[18px] text-z-ink3 lg:text-[20px]">/{safeMax}</span>
          <span className="sr-only"> {label}</span>
        </button>
      </div>
    );

    return (
      <div className="min-w-0">
        {/* Linha do título (no celular traz o número à direita; no desktop o número vai ao lado dos quadrados) */}
        <div className="flex items-end justify-between gap-2">
          <span className={meta.tagClass}>
            <span className="hidden lg:inline">{meta.desktopTag}</span>
            <span className="lg:hidden">{meta.mobileTag}</span>
          </span>
          <div className="lg:hidden">{numberDisplay}</div>
        </div>

        {/* Barra de quadrados + número à direita no desktop */}
        {editingNumbers ? (
          inlineEditForm
        ) : (
          <div className="mt-2 flex items-center gap-3">
            {showSquares ? (
              <div
                role="slider"
                tabIndex={editable ? 0 : undefined}
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={safeMax}
                aria-valuenow={safeCurrent}
                aria-valuetext={`${safeCurrent} de ${safeMax}`}
                onKeyDown={handleTrackKey}
                className="flex min-w-0 flex-1 flex-wrap items-center gap-[4px] lg:flex-initial lg:gap-[5px]"
                style={{ maxWidth: safeMax > 20 ? '495px' : undefined }}
              >
                {Array.from({ length: safeMax }, (_, i) => {
                  const isFilled = i < safeCurrent;
                  const isNonLethal = isFilled && nonLethalCount > 0 && i >= nonLethalStart;
                  const isHit = hitIdx === i;
                  const popClass = isHit ? (hitToggle ? 'zine-pop-a' : 'zine-pop-b') : '';
                  return (
                    <span
                      key={i}
                      data-pip={i}
                      onClick={() => handleSquareClick(i)}
                      className={`zine-tal block h-[30px] min-w-[12px] flex-1 lg:h-[34px] lg:w-[20px] lg:flex-none ${
                        editable ? 'cursor-pointer' : 'cursor-default'
                      } ${popClass}`}
                      style={{
                        backgroundColor: isFilled ? meta.fillColor : 'transparent',
                        borderWidth: '2px',
                        borderStyle: isNonLethal ? 'dashed' : 'solid',
                        borderColor: isFilled
                          ? isNonLethal
                            ? 'var(--z-black)'
                            : meta.fillColor
                          : 'var(--z-empty)',
                      }}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {editable ? (
                  <>
                    <button
                      type="button"
                      onClick={() => commitDelta(-1)}
                      aria-label={`Diminuir ${label}`}
                      className="z-btn ctl-sm"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => commitDelta(1)}
                      aria-label={`Aumentar ${label}`}
                      className="z-btn ctl-sm"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {safeCurrent < safeMax ? (
                      <button
                        type="button"
                        onClick={() => onChange({ current: safeMax, max: safeMax, nonLethal: 0 })}
                        aria-label={`Restaurar ${label}`}
                        className="z-btn-ghost ctl-sm"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </>
                ) : null}
              </div>
            )}

            <div className="hidden lg:block">{numberDisplay}</div>
          </div>
        )}

        {/* Rodapé discreto: só "{lost} perdidos" / "{lost} gastos" */}
        <div
          className="mt-1 font-typewriter text-[14px] tabular-nums"
          style={{ color: meta.numColor }}
        >
          {lost} {meta.lostWord}
        </div>

        {zeroAlert}
      </div>
    );
  }

  /* ── Layout compacto (`stack`) para telas auxiliares ── */
  const pct = safeMax > 0 ? Math.min(100, Math.max(0, (safeCurrent / safeMax) * 100)) : 0;

  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="font-anton text-[15px] text-z-paper">{shortLabel}</span>
        {editingNumbers ? (
          inlineEditForm
        ) : (
          <div className="flex items-center gap-1.5">
            {editable ? (
              <button
                type="button"
                onClick={() => commitDelta(-1)}
                aria-label={`Reduzir ${label}`}
                className="z-btn h-7 w-7 p-0"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={openInlineEdit}
              disabled={!editable}
              className="font-anton tabular-nums bg-transparent px-1 text-[18px] leading-none"
              style={{ color: meta.numColor }}
            >
              {safeCurrent}
              <span className="text-[14px] text-z-ink3">/{safeMax}</span>
            </button>
            {editable ? (
              <button
                type="button"
                onClick={() => commitDelta(1)}
                aria-label={`Aumentar ${label}`}
                className="z-btn h-7 w-7 p-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        )}
      </div>
      <div className="mt-1.5 h-2.5 w-full border-2 border-z-empty bg-z-black">
        <div
          className="h-full"
          style={{ width: `${pct}%`, backgroundColor: meta.fillColor }}
        />
      </div>
      {zeroAlert}
    </div>
  );
};
