import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight, HelpCircle, Lock, Minus, Plus } from 'lucide-react';
import { CastleEngravedIcon } from './CastleIcons';
import { CastleNodeTooltip } from './CastleNodeTooltip';
import type { CastleRadialTreeProps } from './CastleRadialTree';
import {
  BRANCH_LABELS,
  STATUS_LABELS,
  isHiddenStatus,
  type DisplayCastleNode,
} from './castleUtils';

const sectors = ['sustento', 'abrigo', 'arcano', 'guerra', 'contatos', 'nucleo'] as const;

function requires(node: DisplayCastleNode, parent: DisplayCastleNode) {
  return node.requirements?.some((r) => r.kind === 'ala' && r.nodeId === parent.id);
}

export function CastleSectors({
  nodes,
  selectedNodeId,
  onSelectNode,
  onOpenDmEditor,
  ...actions
}: CastleRadialTreeProps) {
  const visible = nodes.filter((n) => !n.isHiddenFromViewer);
  const [open, setOpen] = useState<Set<string>>(() => new Set(['sustento']));
  const selected = nodes.find((n) => n.id === selectedNodeId);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (!selectedNodeId || !panel.current) return;
    panel.current.focus({ preventScroll: true });
    panel.current.scrollIntoView({ block: 'start' });
  }, [selectedNodeId, selected?.branch]);

  function close() {
    if (selected) setOpen(new Set(open).add(selected.branch));
    trigger.current?.focus();
    onSelectNode(null);
  }

  function links(label: string, targets: DisplayCastleNode[]) {
    if (!targets.length) return null;
    return (
      <div className="border-t-2 border-z-rule py-2">
        <h3 className="font-anton uppercase text-z-app">{label}</h3>
        {targets.map((target) => (
          <button
            key={target.id}
            type="button"
            onClick={() => onSelectNode(target)}
            className="flex min-h-11 w-full items-center gap-2 py-2 text-left"
          >
            <span className="flex-1">
              {target.title}
              <span className="block text-[13px] text-z-ink2">
                {BRANCH_LABELS[target.branch]} · {STATUS_LABELS[target.status]}
              </span>
            </span>
            <ChevronRight aria-hidden="true" size={18} />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 [overflow-wrap:anywhere]"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && selected) close();
      }}
    >
      {sectors.map((branch) => {
        const group = nodes.filter((n) => n.branch === branch);
        const hidden = group.filter((n) => isHiddenStatus(n.status)).length;
        if (!group.length) return null;
        const expanded = open.has(branch) || selected?.branch === branch;
        const Sign = expanded ? Minus : Plus;
        return (
          <section key={branch} className="border-t border-z-ink2">
            <h2>
              <button
                type="button"
                className="flex min-h-14 w-full items-center justify-between gap-2 text-left font-anton text-xl uppercase text-z-app"
                aria-expanded={expanded}
                onClick={() => {
                  if (selected?.branch === branch) onSelectNode(null);
                  const next = new Set(open);
                  if (expanded) next.delete(branch);
                  else next.add(branch);
                  setOpen(next);
                }}
              >
                <span>
                  {BRANCH_LABELS[branch]} · {group.length}
                  {hidden > 0 && (
                    <span className="ml-2 inline-block font-sans text-sm normal-case text-z-ink2">
                      {hidden} {hidden === 1 ? 'oculta' : 'ocultas'}
                    </span>
                  )}
                </span>
                <Sign aria-hidden="true" size={20} />
              </button>
            </h2>
            {expanded &&
              group.map((node) => {
                const active = node.status === 'active';
                const building = node.status === 'building';
                const req = node.requirementView;
                const parents = visible.filter((n) => requires(node, n));
                const children = node.isHiddenFromViewer
                  ? []
                  : visible.filter((n) => requires(n, node));
                const related = visible.filter(
                  (n) =>
                    !parents.includes(n) &&
                    !children.includes(n) &&
                    ((n.branch !== 'nucleo' && node.parentIds.includes(n.id)) ||
                      n.parentIds.includes(node.id))
                );
                const selectedHere = selected === node;
                const style = isHiddenStatus(node.status)
                  ? 'border-dashed border-z-empty text-z-paper'
                  : node.isResidentNode
                    ? 'border-z-app2 text-z-app2'
                    : active
                      ? 'border-z-app bg-z-app text-z-black'
                      : building
                        ? 'border-[3px] border-z-app text-z-paper'
                        : 'border-z-paper text-z-paper';
                return (
                  <div className="mb-3" key={node.id}>
                    <button
                      type="button"
                      data-node-id={node.isHiddenFromViewer ? undefined : node.id}
                      data-node-status={node.status}
                      ref={selectedHere ? trigger : null}
                      aria-expanded={selectedHere}
                      onClick={() => (selectedHere ? close() : onSelectNode(node))}
                      className={`flex min-h-20 w-full items-center gap-3 border-2 p-2 text-left ${style}`}
                    >
                      {node.isHiddenFromViewer ? (
                        node.status === 'unknown' ? (
                          <HelpCircle aria-hidden="true" className="h-9 w-11 shrink-0" />
                        ) : (
                          <Lock aria-hidden="true" className="h-9 w-11 shrink-0" />
                        )
                      ) : (
                        <svg
                          aria-hidden="true"
                          viewBox="-26 -26 52 52"
                          className="h-11 w-11 shrink-0"
                        >
                          <CastleEngravedIcon icon={node.resolvedIcon} status={node.status} zine />
                        </svg>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block font-anton text-xl uppercase">
                          {node.isHiddenFromViewer
                            ? node.status === 'unknown'
                              ? 'Melhoria desconhecida'
                              : 'Melhoria trancada'
                            : node.title}
                        </span>
                        <span
                          className={`block text-sm tabular-nums ${building ? 'text-z-app' : ''}`}
                        >
                          {node.isHiddenFromViewer
                            ? node.status === 'unknown'
                              ? 'Como descobrir'
                              : 'Necessário desbloquear'
                            : active && node.stalled
                              ? 'Parada'
                              : STATUS_LABELS[node.status]}
                          {!active && req && ` · ${req.met}/${req.total}`}
                          {!active &&
                            !!node.costSilver &&
                            ` · ${node.costSilver} ${node.costSilver === 1 ? 'prata' : 'pratas'}`}
                        </span>
                        {building && req && (
                          <span className="mt-1 block h-1 bg-z-rule">
                            <span
                              className="block h-full bg-z-app"
                              style={{ width: `${(100 * req.met) / req.total}%` }}
                            />
                          </span>
                        )}
                        {!!children.length && (
                          <span className="block text-sm">
                            Libera {children.length}{' '}
                            {children.length === 1 ? 'melhoria' : 'melhorias'}
                          </span>
                        )}
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className={selectedHere ? 'rotate-90' : ''}
                        size={18}
                      />
                    </button>
                    {!selectedHere && parents.length > 0 && (
                      <div className="border-x border-b border-z-rule px-3 py-1 text-sm">
                        {parents.length > 1 && (
                          <p>
                            Dependências · {parents.filter((n) => n.status === 'active').length}/
                            {parents.length}
                          </p>
                        )}
                        {parents.map((n) => (
                          <button
                            type="button"
                            key={n.id}
                            className={`block min-h-11 w-full text-left ${n.status === 'active' ? 'text-z-app' : 'text-z-paper'}`}
                            onClick={() => onSelectNode(n)}
                          >
                            {n.status === 'active' ? '✓ Atendida' : '↳ Requer'} · {n.title}
                          </button>
                        ))}
                      </div>
                    )}
                    {selectedHere && (
                      <div ref={panel} tabIndex={-1} className="mt-2 [&>aside]:w-full">
                        <CastleNodeTooltip
                          {...actions}
                          node={node}
                          pinned
                          onClose={close}
                          onEditNode={onOpenDmEditor}
                          relations={
                            <>
                              {links('Requer', parents)}
                              {links('Libera', children)}
                              {links('Ligações', related)}
                            </>
                          }
                        />
                      </div>
                    )}
                  </div>
                );
              })}
          </section>
        );
      })}
    </div>
  );
}
