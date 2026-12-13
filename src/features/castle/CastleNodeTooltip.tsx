import React, { useEffect, useState } from 'react';
import { EyeOff, HelpCircle, Lock, Pencil, UserRound, X } from 'lucide-react';
import type { CastleNodeStatus } from '../../types';
import { REQUIREMENT_KIND_LABELS } from '../../lib/castle-requirements';
import {
  BRANCH_LABELS,
  LOCKED_TOOLTIP_TEXT,
  STATUS_LABELS,
  STATUS_ORDER,
  UNKNOWN_TOOLTIP_HINT,
  UNKNOWN_TOOLTIP_TEXT,
  isHiddenStatus,
  type DisplayCastleNode,
} from './castleUtils';

export interface CastleNodeTooltipProps {
  node: DisplayCastleNode | null;
  isDm: boolean;
  pinned?: boolean;
  /** Prata guardada no cofre do castelo (mostrada na visão de jogador, em nós disponíveis) */
  partySilver?: number;
  /** Anima entrada apenas quando a lâmina abre do nada (skip-delay ao trocar de nó) */
  animateEntrance?: boolean;
  onClose?: () => void;
  onEditNode?: (node: DisplayCastleNode) => void;
  onQuickStatusChange?: (node: DisplayCastleNode, status: CastleNodeStatus) => void;
  /** Restaura o nó gastando prata do cofre (Mestre e jogadores com ficha vinculada) */
  onRestoreNode?: (node: DisplayCastleNode) => void;
  /** Só o Mestre: marca ou desmarca um requisito da obra */
  onToggleRequirement?: (node: DisplayCastleNode, requirementId: string) => void;
  /** Só o Mestre: ala ativa parada (ou não) por falta de reposição */
  onToggleStalled?: (node: DisplayCastleNode) => void;
}

const INLINE_TOKEN_RE = /`([^`]+)`|\*\*([\s\S]+?)\*\*|\*([^*]+)\*|\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

/**
 * Renderiza inline markdown do Obsidian (`**negrito**`, `*itálico*`, `` `código` `` e `[[wikilinks]]`)
 * como JSX seguro (sem dangerouslySetInnerHTML), suportando aninhamentos como
 * `**Dado de Suprimento `d6`**` e `*(ou recupera `+1d4 PV`)*`.
 */
export function renderInlineMarkdown(text: string, depth = 0): React.ReactNode {
  if (!text) return null;
  if (depth > 4) return text;

  const nodes: React.ReactNode[] = [];
  const regex = new RegExp(INLINE_TOKEN_RE.source, 'g');
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const [full, codeContent, boldContent, italicContent, wikiTarget, wikiAlias] = match;
    const key = `md-${depth}-${keyIdx++}`;

    if (codeContent !== undefined) {
      nodes.push(
        <code
          key={key}
          className="border border-z-rule bg-z-black px-1 py-0.5 text-[13px] text-z-app"
        >
          {codeContent}
        </code>
      );
    } else if (boldContent !== undefined) {
      nodes.push(
        <strong key={key} className="font-anton text-z-paper">
          {renderInlineMarkdown(boldContent, depth + 1)}
        </strong>
      );
    } else if (italicContent !== undefined) {
      nodes.push(
        <em key={key} className="italic text-z-ink2">
          {renderInlineMarkdown(italicContent, depth + 1)}
        </em>
      );
    } else if (wikiTarget !== undefined) {
      nodes.push(
        <span key={key} className="font-anton text-z-paper">
          {wikiAlias ?? wikiTarget}
        </span>
      );
    } else {
      nodes.push(full);
    }

    lastIndex = match.index + full.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length === 1 ? nodes[0] : nodes;
}

/**
 * Lâmina Zine (`.z-panel`) para detalhes do nó do Castelo.
 * Zero subcards aninhados, zero pílulas decorativas — apenas divisórias secas de 1px.
 *
 * REGRA ANTI-SPOILER RÍGIDA:
 * - Para jogadores, se o nó está `locked`/`unknown` ou `node.isHiddenFromViewer`,
 *   exibe EXCLUSIVAMENTE a lâmina minimalista ("Necessário desbloquear" ou "Melhoria desconhecida").
 * - Notas secretas (`secretNotes`) só existem na renderização do Mestre.
 */
/**
 * Ação explícita de restaurar um nó: "Restaurar (N pratas)" → confirmação → desconta do cofre.
 * Sem pressionar e segurar; o segundo passo é um botão "Confirmar" separado.
 */
const RestoreAction: React.FC<{ cost: number; vault: number; onRestore?: () => void }> = ({
  cost,
  vault,
  onRestore,
}) => {
  const [confirming, setConfirming] = useState(false);
  const missing = Math.max(0, cost - vault);
  const priceLabel = `${cost} ${cost === 1 ? 'prata' : 'pratas'}`;

  // Se o cofre mudar enquanto o jogador decide, cancela a confirmação
  useEffect(() => {
    setConfirming(false);
  }, [vault, cost]);

  return (
    <div data-testid="castle-restore" className="mt-2.5 flex flex-col gap-2">
      <p
        data-testid="castle-vault-hint"
        className="m-0 border-[2px] border-dashed border-z-rule px-2 py-1.5 text-[13px] text-z-ink2"
      >
        Cofre do castelo: <strong className="font-anton text-z-paper">{vault}</strong>{' '}
        {vault === 1 ? 'prata' : 'pratas'}
        {missing > 0 ? ` · faltam ${missing}` : ''}
        {onRestore ? '' : '. A restauração é feita pelo Mestre.'}
      </p>
      {onRestore ? (
        confirming ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="castle-restore-confirm"
              onClick={() => {
                setConfirming(false);
                onRestore();
              }}
              className="z-btn z-btn-primary ctl-sm"
            >
              Confirmar: gastar {priceLabel}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="z-btn-ghost ctl-sm px-2">
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            data-testid="castle-restore-button"
            disabled={missing > 0}
            onClick={() => setConfirming(true)}
            className="z-btn z-btn-primary ctl-sm self-start disabled:cursor-not-allowed disabled:opacity-50"
          >
            Restaurar ({priceLabel})
          </button>
        )
      ) : null}
    </div>
  );
};

export const CastleNodeTooltip: React.FC<CastleNodeTooltipProps> = ({
  node,
  isDm,
  pinned = false,
  partySilver,
  animateEntrance = true,
  onClose,
  onEditNode,
  onQuickStatusChange,
  onRestoreNode,
  onToggleRequirement,
  onToggleStalled,
}) => {
  if (!node) return null;

  const entranceClass = animateEntrance ? 'zine-drop' : '';

  // Barreira absoluta anti-spoiler para jogadores em nós bloqueados
  if (!isDm && (isHiddenStatus(node.status) || node.isHiddenFromViewer)) {
    const isUnknown = node.status === 'unknown';
    return (
      <div
        role="tooltip"
        data-testid={isUnknown ? 'castle-node-tooltip-unknown' : 'castle-node-tooltip-locked'}
        className={`${entranceClass} z-panel z-panel--shadow ${pinned ? 'pointer-events-auto' : 'pointer-events-none'} inline-flex max-w-[min(92vw,356px)] items-center gap-2.5 border-dashed border-z-empty px-4 py-2.5`}
      >
        {isUnknown ? (
          <HelpCircle className="h-4 w-4 shrink-0 text-z-ink3" aria-hidden="true" />
        ) : (
          <Lock className="h-4 w-4 shrink-0 text-z-ink3" aria-hidden="true" />
        )}
        <span className="min-w-0">
          <span className="block font-anton text-[15px] text-z-ink2">
            {isUnknown ? UNKNOWN_TOOLTIP_TEXT : LOCKED_TOOLTIP_TEXT}
          </span>
          {isUnknown ? (
            <span className="block text-[13px] text-z-ink3">{UNKNOWN_TOOLTIP_HINT}</span>
          ) : null}
        </span>
        {pinned && onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="no-hit z-btn-ghost ml-1 inline-flex h-6 w-6 items-center justify-center p-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    );
  }

  const isActive = node.status === 'active';
  const isAvailable = node.status === 'available';
  const isBuilding = node.status === 'building';
  const isLockedDm = isDm && isHiddenStatus(node.status);
  const isMorador = node.isResidentNode;
  const reqView = node.requirementView;
  const pendingAla = reqView?.pendingAla ?? [];
  const isStalled = isActive && Boolean(node.stalled);

  const panelBorderClass = isActive
    ? isMorador
      ? 'border-z-app2'
      : 'border-z-app'
    : isBuilding
      ? 'border-z-app'
      : isAvailable
        ? 'border-z-paper'
        : 'border-z-rule';

  const stateTagClass = isActive
    ? isMorador
      ? 'z-tag z-tag--pink text-[14px]'
      : 'z-tag text-[14px]'
    : isAvailable || isBuilding
      ? 'z-tag z-tag--outline text-[14px]'
      : 'z-tag z-tag--muted border-dashed text-[14px]';

  const stateText = isLockedDm
    ? node.status === 'unknown'
      ? 'Desconhecida para jogadores'
      : 'Bloqueada para jogadores'
    : isActive
      ? isMorador
        ? 'Contato ativo'
        : 'Construída · Ativa'
      : isBuilding
        ? 'Em obra'
        : 'Disponível';

  return (
    <aside
      aria-label={`Detalhes de ${node.title}`}
      data-testid="castle-node-tooltip"
      className={`${entranceClass} z-panel z-panel--shadow ${panelBorderClass} ${pinned ? 'pointer-events-auto' : 'pointer-events-none'} min-h-0 w-[min(92vw,356px)] overflow-y-auto overscroll-contain`}
    >
      {/* Cabeçalho Zine */}
      <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={stateTagClass}>
              {isLockedDm ? <EyeOff className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" /> : null}
              {stateText}
            </span>
            <span className="border-[2px] border-z-rule px-2 py-0.5 font-anton text-[13px] text-z-ink2">
              {BRANCH_LABELS[node.branch]}
            </span>
          </div>

          <h2 className="mt-2.5 font-gothic text-[32px] leading-[1.02] text-z-paper">
            {node.title}
          </h2>
          {node.subtitle ? (
            <p className="mt-1 text-[13px] text-z-ink3">{node.subtitle}</p>
          ) : null}
        </div>

        {pinned && onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="z-btn-ghost -mr-1 -mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center p-0"
          >
            <X className="h-4 w-4" />
          </button>
        ) : onClose ? (
          // Reserva o lugar do X: ao passar de "prévia" para "fixado" o cabeçalho não muda de posição
          <span aria-hidden="true" className="-mr-1 -mt-0.5 inline-flex h-8 w-8 shrink-0" />
        ) : null}
      </div>

      {/* Corpo com divisórias duras 3px */}
      <div className="px-4 pb-4 text-[14px] leading-[1.55]">
        {node.description ? (
          <p className="border-t-[3px] border-z-rule py-2.5 text-z-ink2">
            {renderInlineMarkdown(node.description)}
          </p>
        ) : null}

        {/* Custo de Restauração */}
        {(isAvailable || isBuilding || isDm) &&
        (node.costText || node.costSilver !== undefined) &&
        !(isActive && reqView) ? (
          <div className="border-t-[3px] border-z-rule py-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-anton text-[16px] text-z-app">
                {reqView && isBuilding ? 'Falta comprar' : 'Custo de Restauração'}
              </span>
              {typeof node.costSilver === 'number' && node.costSilver > 0 ? (
                <span className="tabular-nums font-anton text-[20px] text-z-app">
                  {node.costSilver} {node.costSilver === 1 ? 'prata' : 'pratas'}
                </span>
              ) : null}
            </div>
            {node.costText && !(reqView && isBuilding) ? (
              <p className="mt-1 text-z-ink2">{renderInlineMarkdown(node.costText)}</p>
            ) : null}
            {pendingAla.length > 0 && (isAvailable || isBuilding) ? (
              <p data-testid="castle-pending-ala" className="mt-1.5 text-[13px] text-z-ink3">
                Antes, {pendingAla.length === 1 ? 'a ala' : 'as alas'} {pendingAla.join(', ')}{' '}
                {pendingAla.length === 1 ? 'precisa' : 'precisam'} estar ativa
                {pendingAla.length === 1 ? '' : 's'}.
              </p>
            ) : null}
            {(isAvailable || (isDm && isBuilding)) &&
            pendingAla.length === 0 &&
            typeof node.costSilver === 'number' &&
            node.costSilver > 0 &&
            typeof partySilver === 'number' ? (
              <RestoreAction
                key={node.id}
                cost={Math.floor(node.costSilver)}
                vault={partySilver}
                onRestore={onRestoreNode ? () => onRestoreNode(node) : undefined}
              />
            ) : null}
          </div>
        ) : null}

        {/* Requisitos da obra (checklist; o Mestre marca) */}
        {reqView && (!isActive || isDm) ? (
          <div data-testid="castle-requirements" className="border-t-[3px] border-z-rule py-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-anton text-[16px] text-z-app">Requisitos</span>
              <span className="tabular-nums font-anton text-[15px] text-z-paper">
                {reqView.met} / {reqView.total}
              </span>
            </div>
            <ul className="mt-1.5 space-y-1.5">
              {reqView.items.map((req) => {
                const canToggle = isDm && Boolean(onToggleRequirement) && req.kind !== 'ala' && !isActive;
                const box = (
                  <span
                    aria-hidden="true"
                    className={`mt-[3px] inline-block h-3.5 w-3.5 shrink-0 border-[2px] ${
                      req.met ? 'border-z-app bg-z-app' : 'border-z-ink2 bg-z-black'
                    }`}
                  />
                );
                const body = (
                  <span className="min-w-0">
                    <span className={req.met ? 'text-z-ink2' : 'text-z-paper'}>{req.label}</span>
                    <span className="text-z-ink3"> · {REQUIREMENT_KIND_LABELS[req.kind]}</span>
                    {req.kind === 'ala' ? (
                      <span className="block text-[13px] text-z-ink3">
                        {req.met ? 'Ativa.' : 'Fica pronto quando a ala estiver ativa.'}
                      </span>
                    ) : req.ways ? (
                      <span className="block text-[13px] text-z-ink3">{renderInlineMarkdown(req.ways)}</span>
                    ) : null}
                  </span>
                );
                return (
                  <li key={req.id}>
                    {canToggle ? (
                      <button
                        type="button"
                        aria-pressed={req.met}
                        data-testid={`castle-req-${req.id}`}
                        onClick={() => onToggleRequirement?.(node, req.id)}
                        className="flex w-full items-start gap-2 text-left hover:bg-z-rule/30"
                      >
                        {box}
                        {body}
                      </button>
                    ) : (
                      <div className="flex items-start gap-2">
                        <span className="sr-only">{req.met ? 'Pronto: ' : 'Falta: '}</span>
                        {box}
                        {body}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {/* Parada por falta de reposição */}
        {isStalled ? (
          <p
            data-testid="castle-stalled"
            className="border-t-[3px] border-z-rule py-2.5 text-[13px] text-z-paper"
          >
            <span className="font-anton text-z-app2">Parada.</span> Falta repor: sem benefício nem Preparo
            até chegar o material.
          </p>
        ) : null}

        {/* Benefício Permanente */}
        {(isActive || isDm) && node.benefit ? (
          <div className="border-t-[3px] border-z-rule py-2.5">
            <div className="font-anton text-[16px] text-z-app">
              Benefício Permanente no Castelo
            </div>
            <p className="mt-1 text-z-ink2">{renderInlineMarkdown(node.benefit)}</p>
          </div>
        ) : null}

        {/* Vantagem de Preparação (rosa) */}
        {(isActive || isDm) && node.prepAdvantage ? (
          <div className="border-t-[3px] border-z-rule py-2.5">
            <div className="font-anton text-[16px] text-z-app2">
              Vantagem de Preparação (1x/jornada)
            </div>
            <p className="mt-1 text-z-ink2">{renderInlineMarkdown(node.prepAdvantage)}</p>
          </div>
        ) : null}

        {/* Reposição */}
        {node.upkeep ? (
          <div className="border-t-[3px] border-z-rule py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-anton text-[15px] text-z-paper">Reposição</span>
              {isDm && isActive && onToggleStalled ? (
                <button
                  type="button"
                  aria-pressed={isStalled}
                  data-testid="castle-stalled-toggle"
                  onClick={() => onToggleStalled(node)}
                  className="z-btn-ghost ctl-sm px-2"
                >
                  {isStalled ? 'Reposta' : 'Marcar parada'}
                </button>
              ) : null}
            </div>
            <p className="mt-1 text-z-ink2">{renderInlineMarkdown(node.upkeep)}</p>
          </div>
        ) : null}

        {/* Em obra: o benefício ainda não vale */}
        {isBuilding && !isDm ? (
          <p
            data-testid="castle-building-hint"
            className="border-t-[3px] border-z-rule py-2.5 text-[13px] text-z-ink2"
          >
            Em obra: o benefício vale quando o Mestre marcar a ala como pronta.
          </p>
        ) : null}

        {/* Breve prévia do que libera quando Available/Em obra (visão de jogador) */}
        {(isAvailable || isBuilding) && !isDm && node.benefit ? (
          <div className="border-t-[3px] border-z-rule py-2.5">
            <div className="font-anton text-[15px] text-z-paper">O que libera ao concluir</div>
            <p className="mt-1 text-z-ink2">{renderInlineMarkdown(node.benefit)}</p>
          </div>
        ) : null}

        {/* Morador / Contato */}
        {(isActive || isDm) && node.resident ? (
          <div className="flex items-start gap-2 border-t-[3px] border-z-rule py-2.5 text-[13px]">
            <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-z-app2" aria-hidden="true" />
            <div className="min-w-0">
              <span className="text-z-ink3">morador · </span>
              <span className="text-z-paper">{renderInlineMarkdown(node.resident)}</span>
            </div>
          </div>
        ) : null}

        {/* Notas secretas — SOMENTE DM */}
        {isDm && node.secretNotes ? (
          <div
            data-testid="castle-dm-secret-notes"
            className="border-t-[3px] border-z-rule py-2.5"
          >
            <div className="border-[2px] border-dashed border-z-app2 bg-z-black p-2.5">
              <div className="font-anton text-[13px] text-z-app2">Só o mestre vê</div>
              <p className="mt-1 text-[13px] leading-[1.5] text-z-ink2">
                {renderInlineMarkdown(node.secretNotes)}
              </p>
            </div>
          </div>
        ) : null}

        {/* Controles rápidos do DM */}
        {isDm ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-z-rule pt-3">
            {onQuickStatusChange ? (
              <div className="flex flex-wrap gap-1" role="group" aria-label="Estado da ala">
                {STATUS_ORDER.map((status) => {
                  const selected = node.status === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => onQuickStatusChange(node, status)}
                      aria-pressed={selected}
                      className={`border-[2px] px-2 py-1 font-anton text-[13px] ${
                        selected
                          ? 'border-z-app bg-z-app text-z-black'
                          : 'border-z-rule bg-z-black text-z-ink3 hover:text-z-paper'
                      }`}
                    >
                      {STATUS_LABELS[status]}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {onEditNode ? (
              <button
                type="button"
                onClick={() => onEditNode(node)}
                className="z-btn ctl-sm gap-1.5"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Editar</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </aside>
  );
};
