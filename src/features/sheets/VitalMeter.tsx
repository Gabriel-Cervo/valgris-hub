import React, { useState } from 'react';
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
  /** `stack` (padrão): linha com número à direita. `medallion`: medalhão redondo à esquerda (faixa do topo da ficha) */
  layout?: 'stack' | 'medallion';
}

const VARIANT_STYLES: Record<
  VitalVariant,
  {
    fill: string;
    pipActive: string;
    pipEmpty: string;
    accentText: string;
    ring: string;
  }
> = {
  pv: {
    fill: 'bg-elem-sangue',
    pipActive: 'border-crimson-line bg-elem-sangue',
    pipEmpty: 'border-line bg-transparent [@media(hover:hover)]:hover:border-crimson-line',
    accentText: 'text-crimson-text',
    ring: 'border-crimson-line',
  },
  pd: {
    fill: 'bg-valgris',
    pipActive: 'border-valgris-line bg-valgris',
    pipEmpty: 'border-line bg-transparent [@media(hover:hover)]:hover:border-valgris-line',
    accentText: 'text-valgris-bright',
    ring: 'border-valgris-line',
  },
  pa: {
    fill: 'bg-brass',
    pipActive: 'border-brass-line bg-brass',
    pipEmpty: 'border-line bg-transparent [@media(hover:hover)]:hover:border-brass-line',
    accentText: 'text-brass',
    ring: 'border-brass-line',
  },
};

/**
 * Medidor tátil seco (0ms em ações de alta frequência 100+/sessão, sem caixas aninhadas nem glow).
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

  const styles = VARIANT_STYLES[variant];
  const safeMax = Math.max(0, max);
  const safeCurrent = Math.max(0, Math.min(safeMax > 0 ? safeMax + 20 : 20, current));
  const pct = safeMax > 0 ? Math.min(100, Math.max(0, (safeCurrent / safeMax) * 100)) : 0;
  const isCriticalLow = safeMax > 0 && safeCurrent <= Math.floor(safeMax / 2);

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

  /** Toque/clique na trilha: vale o traço mais próximo do ponto tocado (inclui os vãos entre traços). */
  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editable) return;
    const pips = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-pip]'));
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const pip of pips) {
      const r = pip.getBoundingClientRect();
      const dist = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      if (dist < bestDist) {
        bestDist = dist;
        best = Number(pip.dataset.pip);
      }
    }
    if (best > 0) handlePipClick(best);
  };

  const handleTrackKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!editable) return;
    const keyDelta: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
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

  const track = (
    <div className="mt-2.5">
        {showIndividualPips ? (
          // Um controle só (slider) em vez de 18 botões: o alvo é a trilha inteira, que tem
          // 24px de altura sem mudar o leiaute (margem negativa), e o teclado ajusta com as setas.
          // No toque, colunas de 28px (quebra em 2 linhas se preciso). O traço segue fino.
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
                  className={`vital-pip block h-3 min-w-[12px] flex-1 rounded-[1px] border ${
                    filled ? styles.pipActive : styles.pipEmpty
                  }`}
                />
              );
            })}
          </div>
        ) : (
          <div className="h-2 w-full overflow-hidden rounded-[1px] border border-line bg-input">
            <div className={`h-full ${styles.fill}`} style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
  );

  const zeroAlert = (
    <>
      {(nonLethal && nonLethal > 0) || (safeMax > 0 && safeCurrent === 0 && onTriggerZero) ? (
        <div className="mt-2 flex items-center justify-between gap-2 text-[13px]">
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
              className="btn-secondary rounded-[2px] border-crimson-line bg-crimson-wash px-2.5 py-1 text-[13px] font-medium text-crimson-text"
            >
              {zeroActionLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );

  const numberControl = (
    <>
      {editingNumbers ? (
            <form onSubmit={saveInlineEdit} className="flex items-center gap-1">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={99}
                value={draftCurrent}
                onChange={(e) => setDraftCurrent(e.target.value)}
                aria-label={`${label} atual`}
                className="dossier-input tabular-nums w-14 rounded-[2px] px-1.5 py-0.5 text-center text-[14px] font-medium"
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
                className="dossier-input tabular-nums w-14 rounded-[2px] px-1.5 py-0.5 text-center text-[14px] text-ink-secondary disabled:opacity-50"
              />
              <button
                type="submit"
                className="btn-secondary rounded-[2px] px-2 py-1 text-[13px] font-medium"
              >
                OK
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={openInlineEdit}
              disabled={!editable}
              title={editable ? 'Clique para editar valor atual e máximo' : undefined}
              className={`tabular-nums rounded-[2px] px-1.5 py-0.5 text-right ${
                editable ? '[@media(hover:hover)]:hover:bg-surface-hover' : 'cursor-default'
              }`}
            >
              <span
                className={`font-display text-[28px] font-semibold leading-none tracking-[-0.02em] ${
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
    </>
  );

  if (layout === 'medallion') {
    // Faixa do topo da ficha: medalhão com o número grande à esquerda, trilha e −/+ à direita
    return (
      <div className="flex items-center gap-4 py-2">
        {/* Faixa com a sigla e o número num selo redondo (layout de dossiê) */}
        <div className="vital-ribbon flex shrink-0 items-center gap-2 py-1 pl-3 pr-0">
          <span className="sheet-caps text-[22px] leading-none text-ink sm:w-[2.6em] sm:text-[28px]" aria-hidden="true">
            {shortLabel}
          </span>
          <div
            className={`vital-seal relative flex h-[64px] w-[64px] sm:h-[76px] sm:w-[76px] flex-col items-center justify-center rounded-full border ${styles.ring}`}
          >
            {editingNumbers ? null : (
              <button
                type="button"
                onClick={openInlineEdit}
                disabled={!editable}
                title={editable ? 'Clique para editar valor atual e máximo' : undefined}
                aria-label={`${label}: ${safeCurrent} de ${safeMax}${editable ? ' (editar)' : ''}`}
                className={`sheet-caps tabular-nums text-[28px] leading-none sm:text-[34px] ${
                  safeCurrent === 0 && safeMax > 0
                    ? 'text-crimson-text'
                    : isCriticalLow && variant === 'pv'
                      ? 'text-brass'
                      : 'text-ink'
                } ${editable ? '' : 'cursor-default'}`}
              >
                {safeCurrent}
              </button>
            )}
            <span aria-hidden="true" className="tabular-nums mt-0.5 text-[13px] leading-none text-ink-muted">
              /{safeMax}
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[13px] text-ink-muted">{label}</span>
            <div className="flex shrink-0 items-center gap-1.5">
              {editingNumbers ? numberControl : null}
              {editable && !editingNumbers ? (
                <>
                  <button
                    type="button"
                    onClick={() => commitDelta(-1)}
                    disabled={safeCurrent <= 0}
                    aria-label={`Reduzir ${label} em 1`}
                    className="btn-secondary flex h-9 w-9 items-center justify-center rounded-[2px] text-ink sm:h-7 sm:w-7"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => commitDelta(1)}
                    disabled={safeMax > 0 && safeCurrent >= safeMax}
                    aria-label={`Aumentar ${label} em 1`}
                    className="btn-secondary flex h-9 w-9 items-center justify-center rounded-[2px] text-ink sm:h-7 sm:w-7"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>
          </div>
          {track}
          {zeroAlert}
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-line-subtle py-3.5 last:border-b-0 last:pb-0">
      {/* Cabeçalho: sigla + leitura monumental + botões secos (-/+) */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className={`text-[13px] font-medium tracking-[0.06em] ${styles.accentText}`}>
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
              className="btn-secondary flex h-9 w-9 items-center justify-center rounded-[2px] text-ink sm:h-7 sm:w-7"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}

          {numberControl}

          {editable ? (
            <button
              type="button"
              onClick={() => commitDelta(1)}
              disabled={safeMax > 0 && safeCurrent >= safeMax}
              aria-label={`Aumentar ${label} em 1`}
              className="btn-secondary flex h-9 w-9 items-center justify-center rounded-[2px] text-ink sm:h-7 sm:w-7"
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
              className="btn-ghost flex h-9 w-9 items-center justify-center rounded-[2px] text-ink-muted sm:h-7 sm:w-7"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {track}

      {zeroAlert}
    </div>
  );
};
