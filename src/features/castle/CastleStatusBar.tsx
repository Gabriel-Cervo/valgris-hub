import { clamp } from '../../lib/math';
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
  const safeAttention = clamp(attention, 0, MAX_ATTENTION_LEVEL);
  const supplyIndex = DIE_STEPS.indexOf(supplyDie);
  const canStepDown = supplyIndex > 0;
  const canStepUp = supplyIndex >= 0 && supplyIndex < DIE_STEPS.length - 1;

  return (
    <section
      aria-label="Estado da Base"
      className="castle-status-bar relative z-20 border-b-[3px] border-z-rule bg-z-black"
    >
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-5 gap-y-2.5 px-4 py-3 sm:px-6">
        {/* Identidade Zine + etiquetas de contagem */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="z-title text-[30px] sm:text-[34px] leading-none">
            {castleName.toLowerCase()}
          </h1>

          <div
            className="hidden items-center gap-2 lg:flex"
            aria-label="Resumo dos estados da árvore"
          >
            <span className="z-tag text-[15px] tabular-nums">
              {pluralize(activeCount, 'ativa', 'ativas')}
            </span>
            <span className="z-tag z-tag--outline text-[15px] tabular-nums">
              {pluralize(availableCount, 'disponível', 'disponíveis')}
            </span>
            <span className="z-tag z-tag--muted border-dashed text-[15px] tabular-nums">
              {pluralize(lockedCount, 'trancada', 'trancadas')}
            </span>
          </div>
        </div>

        {/* Métricas Zine: Prata, Atenção (6 quadrados rosa), Suprimento e Novo nó */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {/* Moedas de Prata */}
          <div
            data-testid="base-silver"
            className="inline-flex items-center gap-2"
          >
            <Coins className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
            <span className="text-[13px] text-z-ink3">prata</span>
            {onAdjustSilver ? (
              <button
                type="button"
                onClick={() => onAdjustSilver(-1)}
                disabled={silver <= 0}
                aria-label="Diminuir moedas de prata"
                className="z-btn h-8 w-8 p-0"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            <span className="tabular-nums min-w-[2.2rem] text-center font-anton text-[28px] leading-none text-z-app">
              {silver}
            </span>
            {onAdjustSilver ? (
              <button
                type="button"
                onClick={() => onAdjustSilver(1)}
                aria-label="Aumentar moedas de prata"
                className="z-btn h-8 w-8 p-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Nível de Atenção (0/6 com 6 quadrados rosa) */}
          <div
            data-testid="base-attention"
            className="inline-flex items-center gap-2"
            title="Sobe +1 a cada 2 instalações restauradas; rolagem de 1d12 ao fim da Fase de Abrigo."
          >
            <Eye className="h-4 w-4 shrink-0 text-z-app2" aria-hidden="true" />
            <span className="text-[13px] text-z-ink3">atenção</span>
            {isDm && onAdjustAttention ? (
              <button
                type="button"
                onClick={() => onAdjustAttention(-1)}
                disabled={safeAttention <= 0}
                aria-label="Diminuir nível de atenção"
                className="z-btn h-8 w-8 p-0"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            <div className="flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: MAX_ATTENTION_LEVEL }, (_, index) => {
                const filled = index < safeAttention;
                return (
                  <span
                    key={index}
                    className={`h-6 w-3.5 border-[2px] ${
                      filled
                        ? 'border-z-app2 bg-z-app2'
                        : 'border-z-empty bg-transparent'
                    }`}
                  />
                );
              })}
            </div>
            <span className="tabular-nums font-anton text-[18px] leading-none text-z-paper">
              {safeAttention}/{MAX_ATTENTION_LEVEL}
            </span>
            {isDm && onAdjustAttention ? (
              <button
                type="button"
                onClick={() => onAdjustAttention(1)}
                disabled={safeAttention >= MAX_ATTENTION_LEVEL}
                aria-label="Aumentar nível de atenção"
                className="z-btn h-8 w-8 p-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Dado de Suprimento */}
          <div
            data-testid="base-supply-die"
            className="inline-flex items-center gap-2"
          >
            <Dices className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
            <span className="text-[13px] text-z-ink3">suprimento</span>
            {isDm && onStepSupplyDie ? (
              <button
                type="button"
                onClick={() => onStepSupplyDie(-1)}
                disabled={!canStepDown}
                aria-label="Reduzir passo do dado de suprimento"
                className="z-btn h-8 w-8 p-0"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            <span className="inline-flex h-8 min-w-[2.4rem] items-center justify-center border-[2px] border-z-app bg-z-app px-2 font-anton text-[17px] leading-none tabular-nums text-z-black">
              {supplyDie}
            </span>
            {isDm && onStepSupplyDie ? (
              <button
                type="button"
                onClick={() => onStepSupplyDie(1)}
                disabled={!canStepUp}
                aria-label="Aumentar passo do dado de suprimento"
                className="z-btn h-8 w-8 p-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* 1 único botão primário (somente DM) */}
          {isDm && onAddNode ? (
            <button
              type="button"
              onClick={onAddNode}
              data-testid="dm-add-castle-node"
              className="z-btn-primary ctl-md gap-1.5"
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
