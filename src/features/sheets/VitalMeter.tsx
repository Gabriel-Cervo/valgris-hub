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
  /** `stack`: linha com número à direita (uso compacto). `medallion`: R3 (sigla em caixa + selo 56px borda dupla + marcas 16×12). */
  layout?: 'stack' | 'medallion';
}

const VARIANT_STYLES: Record<
  VitalVariant,
  {
    fill: string;
    pipActive: string;
    pipEmpty: string;
    accentText: string;
    sealBorder: string;
    damageClass: string;
    drainPulse: string;
    lossColor: string;
  }
> = {
  pv: {
    fill: 'bg-elem-sangue',
    pipActive: 'border-crimson-line bg-elem-sangue',
    pipEmpty: 'border-line bg-transparent [@media(hover:hover)]:hover:border-crimson-line',
    accentText: 'text-crimson-text',
    sealBorder: 'border-[rgba(233,228,218,0.6)]',
    damageClass: 'r3-seal-damage-pv',
    drainPulse: 'drain-pv',
    lossColor: 'text-crimson-text',
  },
  pd: {
    fill: 'bg-valgris',
    pipActive: 'border-valgris-line bg-valgris',
    pipEmpty: 'border-line bg-transparent [@media(hover:hover)]:hover:border-valgris-line',
    accentText: 'text-valgris-bright',
    sealBorder: 'border-[rgba(233,228,218,0.6)]',
    damageClass: 'r3-seal-damage-pd',
    drainPulse: 'drain-pd',
    lossColor: 'text-valgris-bright',
  },
  pa: {
    fill: 'bg-brass',
    pipActive: 'border-brass-line bg-brass',
    pipEmpty: 'border-line bg-transparent [@media(hover:hover)]:hover:border-brass-line',
    accentText: 'text-brass',
    sealBorder: 'border-brass-line',
    damageClass: 'r3-seal-damage-pa',
    drainPulse: 'drain-pa',
    lossColor: 'text-brass',
  },
};

interface VitalChangePulse {
  seq: number;
  delta: number;
  from: number;
  to: number;
}

/**
 * Medidor tátil R3 com feedback animado (selo, delta flutuante e cascata nos pips).
 */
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
  layout = 'stack',
}) => {
  const [editingNumbers, setEditingNumbers] = useState(false);
  const [draftCurrent, setDraftCurrent] = useState(String(current));
  const [draftMax, setDraftMax] = useState(String(max));
  const [pulse, setPulse] = useState<VitalChangePulse | null>(null);

  const styles = VARIANT_STYLES[variant];
  const safeMax = Math.max(0, max);
  const safeCurrent = Math.max(0, Math.min(safeMax > 0 ? safeMax + 20 : 20, current));
  const pct = safeMax > 0 ? Math.min(100, Math.max(0, (safeCurrent / safeMax) * 100)) : 0;
  const isCriticalLow = safeMax > 0 && safeCurrent <= Math.floor(safeMax / 2);

  // Detecta variação de valor para animar selo, delta flutuante e pips alterados
  const prevRef = useRef<{ current: number; max: number }>({ current: safeCurrent, max: safeMax });
  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { current: safeCurrent, max: safeMax };
    // Se max mudou junto (ex.: trocou de personagem), não dispara animação falsa
    if (prev.max !== safeMax || prev.current === safeCurrent) return;
    const delta = safeCurrent - prev.current;
    const nextSeq = Date.now();
    setPulse({ seq: nextSeq, delta, from: prev.current, to: safeCurrent });
    const timer = window.setTimeout(() => {
      setPulse((cur) => (cur?.seq === nextSeq ? null : cur));
    }, 680);
    return () => window.clearTimeout(timer);
  }, [safeCurrent, safeMax]);

  const commitDelta = (delta: number) => {
    if (!editable) return;
    const nextCurrent = Math.max(0, Math.min(safeMax > 0 ? safeMax : 99, safeCurrent + delta));
    onChange({ current: nextCurrent, max: safeMax, nonLethal });
  };

  const handlePipClick = (pipNumber: number) => {
    if (!editable) return;
    const nextCurrent = safeCurrent === pipNumber ? pipNumber - 1 : pipNumber;
    onChange({ current: Math.max(0, nextCurrent), max: safeMax, nonLethal });
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editable) return;
    const pips = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-pip]'));
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const pip of pips) {
      const r = pip.getBoundingClientRect();
      const dist = Math.hypot(
        e.clientX - (r.left + r.width / 2),
        e.clientY - (r.top + r.height / 2)
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = Number(pip.dataset.pip);
      }
    }
    if (best > 0) handlePipClick(best);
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
    const parsedCur = Math.max(0, Number.parseInt(draftCurrent, 10) || 0);
    const finalMax = canEditMax ? parsedMax : safeMax;
    const finalCur = finalMax > 0 ? Math.min(finalMax, parsedCur) : parsedCur;
    onChange({ current: finalCur, max: finalMax, nonLethal });
    setEditingNumbers(false);
  };

  const showIndividualPips = safeMax > 0 && safeMax <= 24;

  const zeroAlert = (
    <>
      {(nonLethal && nonLethal > 0) || (safeMax > 0 && safeCurrent === 0 && onTriggerZero) ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px]">
          {nonLethal && nonLethal > 0 ? (
            <span className="tabular-nums text-brass">Não-letal: {nonLethal}</span>
          ) : (
            <span className="text-crimson-text">
              {variant === 'pv' ? '0 PV — Teste de lesão' : '0 PD — Teste de trauma'}
            </span>
          )}

          {safeMax > 0 && safeCurrent === 0 && onTriggerZero && zeroActionLabel ? (
            <button
              type="button"
              onClick={onTriggerZero}
              className="btn-secondary ctl-sm border-crimson-line bg-crimson-wash text-crimson-text"
            >
              {zeroActionLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );

  const inlineEditForm = (
    <form onSubmit={saveInlineEdit} className="flex items-center gap-1.5">
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={99}
        value={draftCurrent}
        onChange={(e) => setDraftCurrent(e.target.value)}
        aria-label={`${label} atual`}
        className="dossier-input tabular-nums w-14 px-1.5 py-0.5 text-center text-[14px] font-medium"
        autoFocus
      />
      <span className="text-ink-muted">/</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={99}
        value={draftMax}
        disabled={!canEditMax}
        onChange={(e) => setDraftMax(e.target.value)}
        aria-label={`${label} máximo`}
        className="dossier-input tabular-nums w-14 px-1.5 py-0.5 text-center text-[14px] text-ink-secondary disabled:opacity-50"
      />
      <button type="submit" className="r3-tg">
        OK
      </button>
      <button
        type="button"
        onClick={() => setEditingNumbers(false)}
        className="btn-ghost ctl-sm"
      >
        Cancelar
      </button>
    </form>
  );

  /* ── Layout R3 (medallion): sigla em caixa + selo redondo 56px borda dupla + marcas 16×12 (8/linha) ── */
  if (layout === 'medallion') {
    const isZero = safeCurrent === 0 && safeMax > 0;
    const sealBorderClass = isZero
      ? 'border-crimson-line'
      : isCriticalLow && variant === 'pv'
        ? 'border-brass-line'
        : styles.sealBorder;

    const sealAnimClass = pulse
      ? pulse.delta < 0
        ? styles.damageClass
        : 'r3-seal-heal'
      : isZero
        ? 'r3-seal-zero'
        : '';

    return (
      <div>
        <div className="flex flex-wrap items-center gap-3.5">
          {/* Sigla em caixa com fio */}
          <span
            className="font-display inline-flex min-w-[48px] items-center justify-center border border-[rgba(233,228,218,0.55)] px-2 text-[22px] font-bold leading-[1.3] text-ink"
            aria-hidden="true"
          >
            {shortLabel}
          </span>

          {/* Selo redondo 56px com borda dupla + delta flutuante */}
          <div className="relative shrink-0">
            <button
              key={pulse ? `seal-${pulse.seq}` : 'seal-idle'}
              type="button"
              onClick={openInlineEdit}
              disabled={!editable}
              title={
                editable
                  ? `${label}: ${safeCurrent}/${safeMax} — clique para editar`
                  : `${label}: ${safeCurrent}/${safeMax}`
              }
              aria-label={`${label}: ${safeCurrent} de ${safeMax}${editable ? ' (editar)' : ''}`}
              className={`font-display tabular-nums grid h-[56px] w-[56px] place-items-center rounded-full border-[3px] border-double transition-[border-color,color,box-shadow] duration-200 ${sealBorderClass} ${sealAnimClass} text-[28px] font-bold leading-none ${
                isZero
                  ? 'text-crimson-text'
                  : isCriticalLow && variant === 'pv'
                    ? 'text-brass'
                    : 'text-ink'
              } ${editable ? 'cursor-pointer [@media(hover:hover)]:hover:bg-[rgba(233,228,218,0.08)]' : 'cursor-default'}`}
            >
              <span key={pulse ? `num-${pulse.seq}` : 'num-idle'} className={pulse ? 'r3-num-tick' : ''}>
                {safeCurrent}
              </span>
            </button>

            {pulse ? (
              <span
                key={`delta-${pulse.seq}`}
                aria-hidden="true"
                className={`r3-delta-float tabular-nums ${
                  pulse.delta < 0 ? styles.lossColor : 'text-[#7FD39F]'
                }`}
              >
                {pulse.delta > 0 ? `+${pulse.delta}` : `−${Math.abs(pulse.delta)}`}
              </span>
            ) : null}
          </div>

          {/* Marcas retangulares 16×12 (8 por linha) ou edição inline */}
          {editingNumbers ? (
            inlineEditForm
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              {showIndividualPips ? (
                <div
                  role="slider"
                  tabIndex={editable ? 0 : -1}
                  aria-label={label}
                  aria-valuemin={0}
                  aria-valuemax={safeMax}
                  aria-valuenow={safeCurrent}
                  aria-valuetext={`${safeCurrent} de ${safeMax}`}
                  aria-readonly={!editable || undefined}
                  onClick={handleTrackClick}
                  onKeyDown={handleTrackKey}
                  className={`r3-pips-grid rounded-[2px] py-1 ${editable ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  {Array.from({ length: safeMax }, (_, idx) => {
                    const pipNum = idx + 1;
                    const filled = pipNum <= safeCurrent;
                    let pipPulse: string | undefined;
                    let delayMs = 0;

                    if (pulse) {
                      if (pulse.delta > 0 && pipNum > pulse.from && pipNum <= pulse.to) {
                        pipPulse = 'fill';
                        delayMs = Math.min(140, (pipNum - pulse.from - 1) * 22);
                      } else if (pulse.delta < 0 && pipNum > pulse.to && pipNum <= pulse.from) {
                        pipPulse = styles.drainPulse;
                        delayMs = Math.min(140, (pulse.from - pipNum) * 22);
                      }
                    }

                    return (
                      <span
                        key={pipPulse ? `${pipNum}-${pulse?.seq}` : pipNum}
                        data-pip={pipNum}
                        title={editable ? `Definir ${shortLabel} em ${pipNum}/${safeMax}` : undefined}
                        data-filled={filled ? 'true' : 'false'}
                        data-pulse={pipPulse}
                        style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
                        className="r3-pip"
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="h-2.5 w-36 overflow-hidden rounded-[1px] border border-line bg-input">
                  <div
                    className={`h-full transition-[width] duration-200 ${styles.fill}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}

              {editable ? (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => commitDelta(-1)}
                    disabled={safeCurrent <= 0}
                    aria-label={`Reduzir ${label} em 1`}
                    className="r3-tg !h-7 !w-7 !px-0"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => commitDelta(1)}
                    disabled={safeMax > 0 && safeCurrent >= safeMax}
                    aria-label={`Aumentar ${label} em 1`}
                    className="r3-tg !h-7 !w-7 !px-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>
        {zeroAlert}
      </div>
    );
  }

  /* ── Layout compacto (stack) ── */
  const stackTrack = (
    <div className="mt-2.5">
      {showIndividualPips ? (
        <div
          role="slider"
          tabIndex={editable ? 0 : -1}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={safeMax}
          aria-valuenow={safeCurrent}
          aria-valuetext={`${safeCurrent} de ${safeMax}`}
          aria-readonly={!editable || undefined}
          onClick={handleTrackClick}
          onKeyDown={handleTrackKey}
          className={`-my-1.5 flex flex-wrap gap-1 rounded-[2px] py-1.5 [@media(pointer:coarse)]:grid [@media(pointer:coarse)]:grid-cols-[repeat(auto-fill,minmax(28px,1fr))] [@media(pointer:coarse)]:gap-y-2 ${
            editable ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          {Array.from({ length: safeMax }, (_, idx) => {
            const pipNum = idx + 1;
            const filled = pipNum <= safeCurrent;
            return (
              <span
                key={pipNum}
                data-pip={pipNum}
                title={editable ? `Definir ${shortLabel} em ${pipNum}/${safeMax}` : undefined}
                data-filled={filled ? 'true' : 'false'}
                className={`vital-pip block h-3 min-w-[12px] flex-1 rounded-[1px] border transition-[background-color,border-color] duration-150 ${
                  filled ? styles.pipActive : styles.pipEmpty
                }`}
              />
            );
          })}
        </div>
      ) : (
        <div className="h-2 w-full overflow-hidden rounded-[1px] border border-line bg-input">
          <div
            className={`h-full transition-[width] duration-200 ${styles.fill}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );

  return (
    <div className="border-b border-line-subtle py-3.5 last:border-b-0 last:pb-0">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className={`font-ui text-[13px] font-semibold tracking-[0.06em] ${styles.accentText}`}>
              {shortLabel}
            </span>
            <span className="truncate text-[13px] text-ink-muted">{label}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {editable ? (
            <button
              type="button"
              onClick={() => commitDelta(-1)}
              disabled={safeCurrent <= 0}
              aria-label={`Reduzir ${label} em 1`}
              className="btn-secondary flex h-9 w-9 items-center justify-center text-ink sm:h-7 sm:w-7"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}

          {editingNumbers ? (
            inlineEditForm
          ) : (
            <button
              type="button"
              onClick={openInlineEdit}
              disabled={!editable}
              title={editable ? 'Clique para editar valor atual e máximo' : undefined}
              className={`tabular-nums rounded-[4px] px-1.5 py-0.5 text-right ${
                editable ? '[@media(hover:hover)]:hover:bg-[rgba(233,228,218,0.06)]' : 'cursor-default'
              }`}
            >
              <span
                className={`font-display text-[26px] font-semibold leading-none ${
                  safeCurrent === 0 && safeMax > 0
                    ? 'text-crimson-text'
                    : isCriticalLow && variant === 'pv'
                      ? 'text-brass'
                      : 'text-ink'
                }`}
              >
                {safeCurrent}
              </span>
              <span className="text-[13px] text-ink-muted"> / {safeMax}</span>
            </button>
          )}

          {editable ? (
            <button
              type="button"
              onClick={() => commitDelta(1)}
              disabled={safeMax > 0 && safeCurrent >= safeMax}
              aria-label={`Aumentar ${label} em 1`}
              className="btn-secondary flex h-9 w-9 items-center justify-center text-ink sm:h-7 sm:w-7"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}

          {editable && safeMax > 0 && safeCurrent < safeMax && variant === 'pa' ? (
            <button
              type="button"
              onClick={() => onChange({ current: safeMax, max: safeMax, nonLethal })}
              title="Restaurar PA ao máximo"
              aria-label="Restaurar PA ao máximo"
              className="btn-ghost flex h-9 w-9 items-center justify-center text-ink-muted sm:h-7 sm:w-7"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {stackTrack}
      {zeroAlert}
    </div>
  );
};
