import React from 'react';
import { Coins, Minus, Plus, PlusCircle, Target, Wheat, X } from 'lucide-react';
import type { DieStep } from '../../types';
import { DIE_STEPS } from './castleUtils';

export type CastleFilterKey = 'all' | 'building' | 'available' | 'stalled';

export interface CastleGoalSummary {
  id: string;
  title: string;
  remainingReqs: number;
  missingSilver?: number;
}

export interface CastleStatusBarProps {
  castleName: string;
  silver: number;
  supplyDie: DieStep;
  activeCount: number;
  buildingCount: number;
  availableCount: number;
  lockedCount: number;
  unknownCount: number;
  stalledCount?: number;
  isDm: boolean;
  filter?: CastleFilterKey;
  onChangeFilter?: (next: CastleFilterKey) => void;
  goal?: CastleGoalSummary | null;
  selectedCanBeGoal?: { id: string; title: string; isCurrentGoal: boolean } | null;
  onSelectGoal?: (nodeId: string | null) => void;
  onFocusNode?: (nodeId: string) => void;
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
  stalledCount = 0,
  isDm,
  filter = 'all',
  onChangeFilter,
  goal,
  selectedCanBeGoal,
  onSelectGoal,
  onFocusNode,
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

      {/* Linha secundária: Meta da Base + filtros rápidos */}
      {(onChangeFilter || goal || selectedCanBeGoal) ? (
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 border-t-2 border-z-rule px-4 py-2 sm:px-6">
          {onChangeFilter ? (
            <div role="group" aria-label="Filtrar alas do Castelo" className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['all', 'Todas'],
                  ['building', `Em obra (${buildingCount})`],
                  ['available', `Disponíveis (${availableCount})`],
                  ...(stalledCount > 0 ? ([['stalled', `Paradas (${stalledCount})`]] as const) : []),
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={filter === id}
                  onClick={() => onChangeFilter(id)}
                  className={`z-btn ctl-sm tabular-nums ${filter === id ? 'is-active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : <span />}

          <div className="flex flex-wrap items-center gap-2 font-typewriter text-[13px]">
            {goal ? (
              <div className="inline-flex items-center gap-2 border-2 border-z-app bg-surface px-2.5 py-1">
                <Target className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onFocusNode?.(goal.id)}
                  className="bg-transparent p-0 text-left text-z-paper hover:text-z-app"
                >
                  <span className="font-anton uppercase text-z-app">Meta:</span> {goal.title}
                  {goal.remainingReqs > 0 ? ` · faltam ${goal.remainingReqs} req.` : ''}
                  {goal.missingSilver && goal.missingSilver > 0 ? ` · ${goal.missingSilver} pratas` : ''}
                </button>
                {onSelectGoal ? (
                  <button
                    type="button"
                    onClick={() => onSelectGoal(null)}
                    aria-label="Limpar meta da base"
                    className="z-btn-ghost flex h-6 w-6 items-center justify-center p-0"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}

            {selectedCanBeGoal && onSelectGoal && !selectedCanBeGoal.isCurrentGoal ? (
              <button
                type="button"
                onClick={() => onSelectGoal(selectedCanBeGoal.id)}
                className="z-btn ctl-sm gap-1"
                title={`Definir ${selectedCanBeGoal.title} como próxima meta do grupo`}
              >
                <Target className="h-3.5 w-3.5 shrink-0 text-z-app" aria-hidden="true" />
                <span>Fixar meta: {selectedCanBeGoal.title}</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
};
