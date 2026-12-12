/** Grafo simples de relações: campo `relações` de cada NPC mais a atitude para com o grupo. */
import { slugify, stripAccents } from '../../../lib/text';
import type { NpcEntry } from '../../../types';

export type RelationTone = 'boa' | 'tensa' | 'neutra';

export interface RelationNode {
  id: string;
  label: string;
  kind: 'grupo' | 'npc' | 'outro';
}

export interface RelationEdge {
  from: string;
  to: string;
  label: string;
  tone: RelationTone;
}

export const GROUP_ID = 'grupo';

/** Palpite pelo texto livre; a tensão vence (“não confia no amigo” é tenso). */
export function relationTone(text: string): RelationTone {
  const t = stripAccents(text.toLowerCase());
  if (/\b(hostil|inimig|tens|desconfi|medo|odi|rival|ameac|conflit|raiva|traiu|nao )/.test(t)) {
    return 'tensa';
  }
  if (/\b(aliad|amig|contato|cordial|leal|ajud|amor|ama\b|famil|paz|protege|grat)/.test(t)) {
    return 'boa';
  }
  return 'neutra';
}

export function buildRelationGraph(npcs: readonly NpcEntry[]): {
  nodes: RelationNode[];
  edges: RelationEdge[];
} {
  const nodes = new Map<string, RelationNode>([
    [GROUP_ID, { id: GROUP_ID, label: 'O grupo', kind: 'grupo' }],
  ]);
  for (const npc of npcs) nodes.set(npc.id, { id: npc.id, label: npc.name, kind: 'npc' });

  const edges: RelationEdge[] = [];
  for (const npc of npcs) {
    if (npc.attitude) {
      edges.push({
        from: npc.id,
        to: GROUP_ID,
        label: npc.attitude,
        tone: relationTone(npc.attitude),
      });
    }
    for (const relation of npc.relations) {
      const npcId = `npc-${slugify(relation.target)}`;
      const id = nodes.has(npcId) ? npcId : `outro-${slugify(relation.target)}`;
      if (!nodes.has(id)) nodes.set(id, { id, label: relation.target, kind: 'outro' });
      edges.push({ from: npc.id, to: id, label: relation.note, tone: relationTone(relation.note) });
    }
  }
  return { nodes: Array.from(nodes.values()), edges };
}
