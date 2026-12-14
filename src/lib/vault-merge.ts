import { createHash } from 'node:crypto';
import vosges from '../data/vosges-map.json';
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

// Só no push privado. Identifica as descrições originais sem duplicar os textos antigos.
const originalDescriptions: Record<string, string> = {
  '-4,4': '0697eea9f3abbdf4be6805fab19fb3c8346e9fa073f02d60f8ff8956a5a3fe41',
  '-2,0': '15f91d7ccd54d9296adf1efaf89bcb624d768c5adee8d816acdbcb6835a642c3',
  '-2,3': 'a0a135f7c567982ac5b53fef579e04cd2d7c90cf3e66925ac2ffe79edc918f18',
  '-1,-3': 'd05eb9a58cd35587bbea3a380f270b5082423d5750384a60c8cb510e79760c26',
  '-1,1': '2f15870cd8fec861095337ebd178ed24029221835d2830328975f6c7700f4dec',
  '-1,2': '8aee9aa6e40162bb11ee8542a5e3776d4876255fbb11525a7c2f1d3ece374531',
  '0,0': 'e2f658d3fddb10a9c12ad61c66733bf330827bf2a0084142eb0b7984317ac6dc',
  '0,1': 'a215da9f6238f85c58053180932faa394993c671b79b82cce0e4b2a195bb5a0e',
  '1,-2': '70b9725ddb16d1cf66aab750a842fc72cb876321801d0abe31150eff178ed5ee',
  '1,3': '1e598d2e9f496bc7baa165639efad109a81026b95d10205d1c9ae54e27eefc5b',
  '2,0': '9319a1bd98d971e47b1c1df8a2f363b6a6d50f4a8b46a4f581d578630eef78d4',
  '4,-4': '7ead74b45cc5d728035dcdf7d0a67a7c419b84c7c124df0a02801affcd2e2b2f',
};

function refreshVosges(map: CampaignState['hexcrawl']) {
  if (map.slug !== vosges.slug) return map;
  const hexes = map.hexes.map((hex) => {
    const original = originalDescriptions[hex.q + ',' + hex.r];
    if (!original || !hex.description) return hex;
    const fresh = vosges.hexes.find((h) => h.q === hex.q && h.r === hex.r);
    if (!fresh || fresh.title !== hex.title || fresh.description === hex.description) return hex;
    if (createHash('sha256').update(hex.description).digest('hex') !== original) return hex;
    return { ...hex, description: fresh.description };
  });
  return { ...map, hexes };
}

/**
 * Funde o snapshot do vault na campanha viva (usado pelo `push:vault`, sem clique do Mestre).
 *
 * Só toca no que o vault escreve do lado do Mestre: ameaças, pontos de interesse, NPCs, linha do tempo,
 * tabelas do vault, segredos soltos, o recap público e as descrições originais dos Vosges e os textos das alas do Castelo (veja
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
    hexcrawl: refreshVosges(prev.hexcrawl),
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
    state.hexcrawl.hexes.map((hex) => hex.description),
  ]);
}

function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v
  );
}
