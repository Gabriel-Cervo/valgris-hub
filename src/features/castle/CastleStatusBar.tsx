import React from 'react';
import { Coins, Dices, Eye, Minus, Plus, PlusCircle } from 'lucide-react';
import type { DieStep } from '../../types';
import { DIE_STEPS, MAX_ATTENTION_LEVEL } from './castleUtils';

export interface CastleStatusBarProps {
  castleName: string;
  silver: number;
  attention: number;
  supplyDie: DieStep;
  activeCount: number;
  availableCount: number;
  lockedCount: number;
  isDm: boolean;
  onAdjustSilver?: (delta: number) => void;
  onAdjustAttention?: (delta: number) => void;
  onStepSupplyDie?: (delta: -1 | 1) => void;
  onAddNode?: () => void;
}

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const CastleStatusBar: React.FC<CastleStatusBarProps> = ({
  castleName,
  silver,
  attention,
  supplyDie,
  activeCount,
  availableCount,
  lockedCount,
  isDm,
  onAdjustSilver,
  onAdjustAttention,
  onStepSupplyDie,
  onAddNode,
}) => {
  const safeAttention = Math.max(0, Math.min(MAX_ATTENTION_LEVEL, attention));
  const supplyIndex = DIE_STEPS.indexOf(supplyDie);
  const canStepDown = supplyIndex > 0;
  const canStepUp = supplyIndex >= 0 && supplyIndex < DIE_STEPS.length - 1;

  return (
    <section
      aria-label="Estado da Base"
      className="castle-status-bar relative z-20 border-b border-line bg-void"
    >
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-4 py-2.5">
        {/* Identidade editorial + contagem seca sem pílulas */}
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-display text-[21px] font-semibold leading-none tracking-[-0.015em] text-ink">
            {castleName}
          </h1>

          <div
            className="hidden items-center gap-2 text-[13px] tabular-nums text-ink-muted lg:flex"
            aria-label="Resumo dos estados da árvore"
          >
            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-valgris-bright"
              />
              {pluralize(activeCount, 'ativa', 'ativas')}
            </span>
            <span aria-hidden="true" className="text-ink-faint">
              ·
            </span>
            <span>{pluralize(availableCount, 'disponível', 'disponíveis')}</span>
            <span aria-hidden="true" className="text-ink-faint">
              ·
            </span>
            <span>{pluralize(lockedCount, 'bloqueada', 'bloqueadas')}</span>
          </div>
        </div>

        {/* Métricas planas separadas por divisórias verticais 1px */}
        <div className="flex flex-wrap items-center gap-y-2">
          <div className="flex flex-wrap items-center divide-x divide-line">
            {/* Moedas de Prata */}
            <div
              data-testid="base-silver"
              className="inline-flex items-center gap-2 pr-3.5 sm:pr-4"
            >
              <Coins className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
              <span className="text-[13px] text-ink-muted">Prata</span>
              {isDm && onAdjustSilver ? (
                <button
                  type="button"
                  onClick={() => onAdjustSilver(-1)}
                  disabled={silver <= 0}
                  aria-label="Diminuir moedas de prata"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-transparent text-ink-secondary hover:border-line hover:bg-surface-hover hover:text-ink disabled:opacity-35"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <span className="tabular-nums min-w-[1.5rem] text-center text-[15px] font-medium text-ink">
                {silver}
              </span>
              {isDm && onAdjustSilver ? (
                <button
                  type="button"
                  onClick={() => onAdjustSilver(1)}
                  aria-label="Aumentar moedas de prata"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-transparent text-ink-secondary hover:border-line hover:bg-surface-hover hover:text-ink"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            {/* Nível de Atenção (0/6 com 6 losangos gravados) */}
            <div
              data-testid="base-attention"
              className="inline-flex items-center gap-2 px-3.5 sm:px-4"
              title="Sobe +1 a cada 2 instalações restauradas; rolagem de 1d12 ao fim da Fase de Abrigo."
            >
              <Eye className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="text-[13px] text-ink-muted">Atenção</span>
              {isDm && onAdjustAttention ? (
                <button
                  type="button"
                  onClick={() => onAdjustAttention(-1)}
                  disabled={safeAttention <= 0}
                  aria-label="Diminuir nível de atenção"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-transparent text-ink-secondary hover:border-line hover:bg-surface-hover hover:text-ink disabled:opacity-35"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {Array.from({ length: MAX_ATTENTION_LEVEL }, (_, index) => {
                  const filled = index < safeAttention;
                  const pipTone = !filled
                    ? 'border-line-strong bg-transparent'
                    : safeAttention >= 5
                      ? 'border-crimson-text bg-crimson'
                      : safeAttention >= 3
                        ? 'border-brass bg-brass'
                        : 'border-valgris-bright bg-valgris';
                  return (
                    <span
                      key={index}
                      className={`h-2 w-2 rotate-45 border ${pipTone}`}
                    />
                  );
                })}
              </div>
              <span className="tabular-nums text-[13px] font-medium text-ink-secondary">
                {safeAttention}/{MAX_ATTENTION_LEVEL}
              </span>
              {isDm && onAdjustAttention ? (
                <button
                  type="button"
                  onClick={() => onAdjustAttention(1)}
                  disabled={safeAttention >= MAX_ATTENTION_LEVEL}
                  aria-label="Aumentar nível de atenção"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-transparent text-ink-secondary hover:border-line hover:bg-surface-hover hover:text-ink disabled:opacity-35"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            {/* Dado de Suprimento */}
            <div
              data-testid="base-supply-die"
              className="inline-flex items-center gap-2 pl-3.5 sm:pl-4"
            >
              <Dices className="h-4 w-4 shrink-0 text-valgris-bright" aria-hidden="true" />
              <span className="text-[13px] text-ink-muted">Suprimento</span>
              {isDm && onStepSupplyDie ? (
                <button
                  type="button"
                  onClick={() => onStepSupplyDie(-1)}
                  disabled={!canStepDown}
                  aria-label="Reduzir passo do dado de suprimento"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-transparent text-ink-secondary hover:border-line hover:bg-surface-hover hover:text-ink disabled:opacity-35"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <span className="tabular-nums min-w-[2.1rem] text-center font-display text-[18px] font-semibold leading-none text-valgris-bright">
                {supplyDie}
              </span>
              {isDm && onStepSupplyDie ? (
                <button
                  type="button"
                  onClick={() => onStepSupplyDie(1)}
                  disabled={!canStepUp}
                  aria-label="Aumentar passo do dado de suprimento"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-transparent text-ink-secondary hover:border-line hover:bg-surface-hover hover:text-ink disabled:opacity-35"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* 1 único botão primário Lacre Carmesim (somente DM) */}
          {isDm && onAddNode ? (
            <button
              type="button"
              onClick={onAddNode}
              data-testid="dm-add-castle-node"
              className="btn-primary ml-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium"
            >
              <PlusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Novo nó</span>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
};
