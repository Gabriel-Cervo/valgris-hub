import React, { useMemo } from 'react';
import type { NpcEntry } from '../../../types';
import { buildRelationGraph, GROUP_ID, type RelationTone } from './relations';

const WIDTH = 960;
const HEIGHT = 560;

const STROKE: Record<RelationTone, string> = {
  boa: 'stroke-z-app',
  tensa: 'stroke-z-app2',
  neutra: 'stroke-z-ink3',
};

const BORDER: Record<RelationTone, string> = {
  boa: 'border-l-z-app',
  tensa: 'border-l-z-app2',
  neutra: 'border-l-z-rule',
};

/** Divide o nome em até duas linhas para caber na caixa. */
function lines(label: string): string[] {
  if (label.length <= 18) return [label];
  const cut = label.lastIndexOf(' ', 18);
  if (cut <= 0) return [label.slice(0, 17) + '…'];
  const rest = label.slice(cut + 1);
  return [label.slice(0, cut), rest.length > 18 ? rest.slice(0, 17) + '…' : rest];
}

/** Desenho (telas largas) e lista (sempre) das relações. O grupo fica no centro. */
export const RelationMap: React.FC<{ npcs: NpcEntry[] }> = ({ npcs }) => {
  const { nodes, edges } = useMemo(() => buildRelationGraph(npcs), [npcs]);

  const position = useMemo(() => {
    const ring = nodes.filter((n) => n.id !== GROUP_ID);
    const map = new Map([[GROUP_ID, { x: WIDTH / 2, y: HEIGHT / 2 }]]);
    ring.forEach((node, i) => {
      const angle = (i / Math.max(ring.length, 1)) * Math.PI * 2 - Math.PI / 2;
      map.set(node.id, {
        x: WIDTH / 2 + Math.cos(angle) * (WIDTH / 2 - 90),
        y: HEIGHT / 2 + Math.sin(angle) * (HEIGHT / 2 - 40),
      });
    });
    return map;
  }, [nodes]);

  const name = (id: string) => nodes.find((n) => n.id === id)?.label ?? id;

  return (
    <div className="space-y-4">
      <div className="z-panel p-3 max-sm:hidden">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="mx-auto block w-full max-w-[1100px]"
          role="img"
          aria-label="Mapa de relações entre NPCs e o grupo; a mesma informação está na lista abaixo"
        >
          {edges.map((edge, i) => {
            const a = position.get(edge.from)!;
            const b = position.get(edge.to)!;
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={STROKE[edge.tone]}
                strokeWidth={3}
                strokeDasharray={edge.tone === 'tensa' ? '10 6' : undefined}
              >
                <title>{`${name(edge.from)} e ${name(edge.to)}: ${edge.label}`}</title>
              </line>
            );
          })}
          {nodes.map((node) => {
            const { x, y } = position.get(node.id)!;
            const text = lines(node.label);
            const group = node.kind === 'grupo';
            return (
              <g key={node.id}>
                <rect
                  x={x - 80}
                  y={y - 24}
                  width={160}
                  height={48}
                  strokeWidth={2}
                  strokeDasharray={node.kind === 'outro' ? '4 4' : undefined}
                  className={group ? 'fill-z-app stroke-z-app' : 'fill-z-black stroke-z-paper'}
                />
                {text.map((line, i) => (
                  <text
                    key={i}
                    x={x}
                    y={y + 5 + (i - (text.length - 1) / 2) * 17}
                    textAnchor="middle"
                    className={`font-typewriter text-[15px] ${group ? 'fill-z-black' : 'fill-z-paper'}`}
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
        <p className="font-typewriter text-[13px] text-z-ink3">
          Âmbar: boa relação · Rosa tracejado: tensão · Cinza: neutra ou indefinida.
        </p>
      </div>

      <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {npcs.map((npc) => {
          const own = edges.filter((e) => e.from === npc.id);
          return (
            <li key={npc.id} className="z-panel p-3 text-[14px] leading-relaxed text-z-paper">
              <p className="font-anton uppercase tracking-[0.04em]">{npc.name}</p>
              {own.length === 0 ? (
                <p className="text-z-ink3">Sem relações anotadas.</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {own.map((edge, i) => (
                    <li key={i} className={`border-l-[3px] pl-2 ${BORDER[edge.tone]}`}>
                      <span className="text-z-ink3">{name(edge.to)}: </span>
                      {edge.label || 'vínculo'}
                      {edge.tone === 'tensa' && <span className="sr-only"> (tensão)</span>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
