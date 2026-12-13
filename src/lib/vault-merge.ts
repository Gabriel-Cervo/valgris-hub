import type { CampaignState, CastleNode, CastleRequirement, VaultSnapshot } from '../types';
import type { RollTable, ThreatEntry } from '../types/dm';
import type { CaseSecret } from '../types/dm';
import { buildPublicRecap } from './obsidian/chronicle';
import { withRequirementCost } from './castle-requirements';

/**
 * O vault manda no que veio dele (tem `sourceFile`: atualiza ou remove). O que foi criado na tela não
 * tem arquivo de origem e fica, porque a gravação é automática e não teria volta.
 */
function keepAppCreated<T extends { id: string; sourceFile?: string }>(prev: readonly T[], next: T[]): T[] {
  const ids = new Set(next.map((x) => x.id));
  return [...next, ...prev.filter((x) => !x.sourceFile && !ids.has(x.id))];
}

/** Nó do Castelo que veio do vault (o app cria os seus como `ala-nova-…`). */
function isVaultCastleNode(id: string): boolean {
  return id === 'castelo-coracao' || (id.startsWith('ala-') && !id.startsWith('ala-nova'));
}

function requirementKey(r: CastleRequirement): string {
  return `${r.kind}:${r.label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()}`;
}

/**
 * Castelo: o vault manda no texto, nos requisitos e no desenho da árvore; a mesa manda no estado
 * da ala, nas marcas dos requisitos (casadas pelo nome) e em "parada". Ala do vault que saiu do
 * vault some (ex.: Horta e Galinheiro virou duas); ala criada no app fica.
 */
export function mergeCastleNodes(prev: readonly CastleNode[], next: readonly CastleNode[]): CastleNode[] {
  const prevById = new Map(prev.map((n) => [n.id, n]));
  const merged = next.map((fresh) => {
    const old = prevById.get(fresh.id);
    const node: CastleNode = structuredClone(fresh);
    if (!old) return node;
    node.status = old.status;
    if (old.stalled) node.stalled = true;
    if (node.requirements) {
      const doneKeys = new Set((old.requirements ?? []).filter((r) => r.done).map(requirementKey));
      node.requirements = node.requirements.map((r) =>
        doneKeys.has(requirementKey(r)) ? { ...r, done: true } : r
      );
    }
    return withRequirementCost(node);
  });
  const ids = new Set(next.map((n) => n.id));
  const appCreated = prev.filter((n) => !ids.has(n.id) && !isVaultCastleNode(n.id));
  return [...merged, ...structuredClone(appCreated)];
}

/**
 * Funde o snapshot do vault na campanha viva (usado pelo `push:vault`, sem clique do Mestre).
 *
 * Só toca no que o vault escreve do lado do Mestre: ameaças, pontos de interesse, NPCs, linha do tempo,
 * tabelas do vault, segredos soltos, o recap público e os textos das alas do Castelo (veja
 * `mergeCastleNodes`). Fichas, cartas, prata, recursos, encontro, diário e o que o Mestre criou na
 * tela ficam como estão.
 */
export function mergeVaultIntoCampaign(prev: CampaignState, snap: VaultSnapshot): CampaignState {
  if (!prev.dm) return prev;
  const prevThreats = new Map(prev.dm.threats.map((t) => [t.id, t]));
  const threats: ThreatEntry[] = snap.threats.map((t) => {
    const old = prevThreats.get(t.id);
    // A imagem é enviada pelo Mestre no app; o vault não a conhece.
    return old?.imageUrl && !t.imageUrl ? { ...structuredClone(t), imageUrl: old.imageUrl } : structuredClone(t);
  });

  const prevTables = prev.dm.tables ?? [];
  const keptTables: RollTable[] = prevTables.filter((t) => t.origin !== 'vault');
  const tables = [...keptTables, ...structuredClone(snap.tables ?? [])];

  // Segredos: o vault manda no texto, mas "revelado" é decidido na mesa e fica.
  const prevSecrets = new Map((prev.dm.secrets ?? []).map((s) => [s.id, s]));
  const secrets: CaseSecret[] = (snap.secrets ?? []).map((s) => {
    const old = prevSecrets.get(s.id);
    return old
      ? { ...structuredClone(s), revealed: old.revealed, revealedTo: old.revealedTo, revealedAt: old.revealedAt }
      : structuredClone(s);
  });

  return {
    ...prev,
    meta: {
      ...prev.meta,
      vaultSyncedAt: snap.generatedAt,
      vaultRecap: buildPublicRecap(snap.timeline ?? []),
    },
    castle: snap.castle?.nodes?.length
      ? { ...prev.castle, nodes: mergeCastleNodes(prev.castle.nodes, snap.castle.nodes) }
      : prev.castle,
    dm: {
      ...prev.dm,
      threats: keepAppCreated(prev.dm.threats, threats),
      challenges: keepAppCreated(prev.dm.challenges, structuredClone(snap.challenges)),
      npcs: keepAppCreated(prev.dm.npcs ?? [], structuredClone(snap.npcs ?? [])),
      timeline: keepAppCreated(prev.dm.timeline ?? [], structuredClone(snap.timeline ?? [])),
      tables,
      secrets: keepAppCreated(prev.dm.secrets ?? [], secrets),
    },
  };
}

/** Conteúdo que o vault controla, sem a data da sincronização; serve para não gravar quando nada mudou. */
export function vaultFingerprint(state: CampaignState): string {
  const { dm, meta } = state;
  // O Castelo entra inteiro: a fusão só mexe no que veio do vault, o resto fica igual dos dois lados.
  // O jsonb do Postgres devolve as chaves em outra ordem; ordena antes de comparar.
  return stableStringify([
    dm?.threats,
    dm?.challenges,
    dm?.npcs,
    dm?.timeline,
    (dm?.tables ?? []).filter((t) => t.origin === 'vault'),
    dm?.secrets,
    meta.vaultRecap,
    state.castle?.nodes,
  ]);
}

function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v
  );
}
