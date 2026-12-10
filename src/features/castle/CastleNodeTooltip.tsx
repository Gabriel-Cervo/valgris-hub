import React from 'react';
import { EyeOff, Lock, Pencil, UserRound, X } from 'lucide-react';
import type { CastleNodeStatus } from '../../types';
import {
  BRANCH_LABELS,
  LOCKED_TOOLTIP_TEXT,
  STATUS_LABELS,
  type DisplayCastleNode,
} from './castleUtils';

export interface CastleNodeTooltipProps {
  node: DisplayCastleNode | null;
  isDm: boolean;
  pinned?: boolean;
  /** Anima entrada apenas quando a lâmina abre do nada (skip-delay ao trocar de nó) */
  animateEntrance?: boolean;
  onClose?: () => void;
  onEditNode?: (node: DisplayCastleNode) => void;
  onQuickStatusChange?: (node: DisplayCastleNode, status: CastleNodeStatus) => void;
}

const STATUS_ORDER: readonly CastleNodeStatus[] = ['locked', 'available', 'active'] as const;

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
          className="rounded-[2px] border border-line bg-void px-1 py-0.5 font-mono text-[13px] font-medium text-valgris-bright"
        >
          {codeContent}
        </code>
      );
    } else if (boldContent !== undefined) {
      nodes.push(
        <strong key={key} className="font-medium text-ink">
          {renderInlineMarkdown(boldContent, depth + 1)}
        </strong>
      );
    } else if (italicContent !== undefined) {
      nodes.push(
        <em key={key} className="italic text-ink-secondary">
          {renderInlineMarkdown(italicContent, depth + 1)}
        </em>
      );
    } else if (wikiTarget !== undefined) {
      nodes.push(
        <span key={key} className="font-medium text-ink">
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
 * Lâmina editorial gravada (`.dossier-frame`) para detalhes do nó do Castelo.
 * Zero subcards aninhados, zero pílulas decorativas — apenas divisórias secas de 1px.
 *
 * REGRA ANTI-SPOILER RÍGIDA:
 * - Para jogadores, se `node.status === 'locked'` ou `node.isHiddenFromViewer`,
 *   exibe EXCLUSIVAMENTE a lâmina minimalista "Necessário desbloquear".
 * - Notas secretas (`secretNotes`) só existem na renderização do Mestre.
 */
export const CastleNodeTooltip: React.FC<CastleNodeTooltipProps> = ({
  node,
  isDm,
  pinned = false,
  animateEntrance = true,
  onClose,
  onEditNode,
  onQuickStatusChange,
}) => {
  if (!node) return null;

  const entranceClass = animateEntrance ? 'animate-dossier-in' : '';

  // Barreira absoluta anti-spoiler para jogadores em nós bloqueados
  if (!isDm && (node.status === 'locked' || node.isHiddenFromViewer)) {
    return (
      <div
        role="tooltip"
        data-testid="castle-node-tooltip-locked"
        style={{ transformOrigin: 'bottom left' }}
        className={`${entranceClass} dossier-frame pointer-events-auto inline-flex items-center gap-2.5 border-line-strong bg-[#100F13]/95 px-4 py-2.5 shadow-[0_20px_40px_-16px_rgba(0,0,0,0.85)]`}
      >
        <Lock className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        <span className="text-[13px] font-medium text-ink-secondary">
          {LOCKED_TOOLTIP_TEXT}
        </span>
        {pinned && onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="btn-ghost ml-1 inline-flex h-6 w-6 items-center justify-center p-0 text-ink-muted"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    );
  }

  const isActive = node.status === 'active';
  const isAvailable = node.status === 'available';
  const isLockedDm = isDm && node.status === 'locked';

  const topRuleClass = isActive
    ? 'border-t-2 border-t-valgris'
    : isLockedDm
      ? 'border-t-2 border-t-brass'
      : 'border-t-2 border-t-ink-muted';

  const stateText = isLockedDm
    ? 'Bloqueada para jogadores'
    : isActive
      ? 'Construída / Ativa'
      : 'Disponível / Em Obra';

  const stateTextTone = isActive
    ? 'text-valgris-bright'
    : isLockedDm
      ? 'text-brass'
      : 'text-ink-muted';

  return (
    <aside
      aria-label={`Detalhes de ${node.title}`}
      data-testid="castle-node-tooltip"
      style={{ transformOrigin: 'bottom left' }}
      className={`${entranceClass} dossier-frame ${topRuleClass} pointer-events-auto w-[min(92vw,352px)] border-line-strong bg-[#100F13]/95 shadow-[0_24px_48px_-20px_rgba(0,0,0,0.88)]`}
    >
      {/* Cabeçalho editorial seco (sem pílulas) */}
      <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-[13px] leading-tight">
            <span className={`inline-flex items-center gap-1.5 font-medium ${stateTextTone}`}>
              {isLockedDm ? <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
              <span>{stateText}</span>
            </span>
            <span aria-hidden="true" className="text-ink-faint">
              ·
            </span>
            <span className="text-ink-muted">{BRANCH_LABELS[node.branch]}</span>
          </div>

          <h2 className="mt-1 font-display text-[24px] font-semibold leading-[1.12] tracking-[-0.015em] text-ink">
            {node.title}
          </h2>
          {node.subtitle ? (
            <p className="mt-0.5 text-[13px] text-ink-muted">{node.subtitle}</p>
          ) : null}
        </div>

        {pinned && onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="btn-ghost -mr-1 -mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center p-0 text-ink-muted"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Corpo com divisórias horizontais 1px (ZERO subcards aninhados) */}
      <div className="px-4 pb-3.5 text-[14px] leading-[1.55]">
        {node.description ? (
          <p className="border-t border-line-subtle py-2.5 text-ink-secondary">
            {renderInlineMarkdown(node.description)}
          </p>
        ) : null}

        {/* Custo de Restauração (Available ou DM) */}
        {(isAvailable || isDm) && (node.costText || node.costSilver !== undefined) ? (
          <div className="border-t border-line-subtle py-2.5">
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="font-medium text-ink-muted">Custo de Restauração</span>
              {typeof node.costSilver === 'number' && node.costSilver > 0 ? (
                <span className="tabular-nums font-medium text-brass">
                  {node.costSilver} {node.costSilver === 1 ? 'prata' : 'pratas'}
                </span>
              ) : null}
            </div>
            {node.costText ? (
              <p className="mt-1 text-ink">{renderInlineMarkdown(node.costText)}</p>
            ) : null}
          </div>
        ) : null}

        {/* Benefício Permanente (Active ou DM) */}
        {(isActive || isDm) && node.benefit ? (
          <div className="border-t border-line-subtle py-2.5">
            <div className="text-[13px] font-medium text-valgris-bright">
              Benefício Permanente no Castelo
            </div>
            <p className="mt-1 text-ink">{renderInlineMarkdown(node.benefit)}</p>
          </div>
        ) : null}

        {/* Vantagem de Preparação (Active ou DM) */}
        {(isActive || isDm) && node.prepAdvantage ? (
          <div className="border-t border-line-subtle py-2.5">
            <div className="text-[13px] font-medium text-ink-muted">
              Vantagem de Preparação (1x/jornada)
            </div>
            <p className="mt-1 text-ink">{renderInlineMarkdown(node.prepAdvantage)}</p>
          </div>
        ) : null}

        {/* Breve prévia do que libera quando Available (visão de jogador) */}
        {isAvailable && !isDm && node.benefit ? (
          <div className="border-t border-line-subtle py-2.5">
            <div className="text-[13px] font-medium text-ink-muted">O que libera ao concluir</div>
            <p className="mt-1 text-ink-secondary">{renderInlineMarkdown(node.benefit)}</p>
          </div>
        ) : null}

        {/* Morador / Contato (Active ou DM) */}
        {(isActive || isDm) && node.resident ? (
          <div className="flex items-start gap-2 border-t border-line-subtle py-2.5 text-[13px]">
            <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
            <div className="min-w-0">
              <span className="text-ink-muted">Morador / Contato: </span>
              <span className="font-medium text-ink">{renderInlineMarkdown(node.resident)}</span>
            </div>
          </div>
        ) : null}

        {/* Notas secretas — SOMENTE DM (fio lateral latão 2px, sem caixa) */}
        {isDm && node.secretNotes ? (
          <div
            data-testid="castle-dm-secret-notes"
            className="border-t border-line-subtle py-2.5"
          >
            <div className="border-l-2 border-brass pl-3">
              <div className="text-[13px] font-medium text-brass">Notas Secretas do Mestre</div>
              <p className="mt-1 text-[13px] leading-[1.5] text-ink-secondary">
                {renderInlineMarkdown(node.secretNotes)}
              </p>
            </div>
          </div>
        ) : null}

        {/* Controles rápidos do DM (completamente ocultos para jogadores) */}
        {isDm ? (
          <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
            {onQuickStatusChange ? (
              <div className="inline-flex divide-x divide-line rounded-[2px] border border-line bg-void">
                {STATUS_ORDER.map((status) => {
                  const selected = node.status === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => onQuickStatusChange(node, status)}
                      className={`px-2.5 py-1 text-[13px] font-medium ${
                        selected
                          ? status === 'active'
                            ? 'bg-valgris text-ink'
                            : status === 'available'
                              ? 'bg-surface-hover text-ink'
                              : 'bg-brass-wash text-brass'
                          : 'text-ink-muted hover:bg-surface hover:text-ink'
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
                className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                <span>Editar</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </aside>
  );
};
