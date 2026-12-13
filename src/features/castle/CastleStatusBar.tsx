import React from 'react';
import { Coins, Minus, Plus, PlusCircle, Wheat } from 'lucide-react';
import type { DieStep } from '../../types';
import { DIE_STEPS } from './castleUtils';

export interface CastleStatusBarProps {
  castleName: string;
  silver: number;
  supplyDie: DieStep;
  activeCount: number;
  buildingCount: number;
  availableCount: number;
  lockedCount: number;
  unknownCount: number;
  isDm: boolean;
  onAdjustSilver?: (delta: number) => void;
  onStepSupplyDie?: (delta: -1 | 1) => void;
  onAddNode?: () => void;
}

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const CastleStatusBar: React.FC<CastleStatusBarProps> = ({
  castleName,
  silver,
  supplyDie,
  activeCount,
  buildingCount,
  availableCount,
  lockedCount,
  unknownCount,
  isDm,
  onAdjustSilver,
  onStepSupplyDie,
  onAddNode,
}) => {
  const supplyIndex = DIE_STEPS.indexOf(supplyDie);
  const canStepDown = supplyIndex > 0;
  const canStepUp = supplyIndex >= 0 && supplyIndex < DIE_STEPS.length - 1;

  return (
    <section
      aria-label="Estado da Base"
      className="castle-status-bar relative shrink-0 z-20 border-b-[3px] border-z-rule bg-z-black"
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
            {buildingCount > 0 ? (
              <span
                className="z-tag z-tag--outline text-[15px] tabular-nums"
                style={{ borderColor: 'var(--z-app)', color: 'var(--z-app)' }}
              >
                {buildingCount} em obra
              </span>
            ) : null}
            <span className="z-tag z-tag--outline text-[15px] tabular-nums">
              {pluralize(availableCount, 'disponível', 'disponíveis')}
            </span>
            <span className="z-tag z-tag--muted border-dashed text-[15px] tabular-nums">
              {pluralize(lockedCount, 'trancada', 'trancadas')}
            </span>
            {unknownCount > 0 ? (
              <span className="z-tag z-tag--muted border-dashed text-[15px] tabular-nums">
                {pluralize(unknownCount, 'desconhecida', 'desconhecidas')}
              </span>
            ) : null}
          </div>
        </div>

        {/* Métricas Zine: Prata do cofre, Suprimento e Novo nó (a Atenção fica no planejamento do Mestre) */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {/* Moedas de Prata */}
          <div
            data-testid="base-silver"
            className="inline-flex items-center gap-2"
          >
            <Coins className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
            <span className="text-[13px] text-z-ink3">prata no cofre do castelo</span>
            {onAdjustSilver ? (
              <button
                type="button"
                onClick={() => onAdjustSilver(-1)}
                disabled={silver <= 0}
                aria-label="Diminuir prata no cofre do castelo"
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
                aria-label="Aumentar prata no cofre do castelo"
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
            <Wheat className="h-4 w-4 shrink-0 text-z-app" aria-hidden="true" />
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
