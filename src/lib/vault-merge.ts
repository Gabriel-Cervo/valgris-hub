import type { CampaignState, VaultSnapshot } from '../types';
import type { RollTable, ThreatEntry } from '../types/dm';
import type { CaseSecret } from '../types/dm';
import { buildPublicRecap } from './obsidian/chronicle';

/**
 * Funde o snapshot do vault na campanha viva (usado pelo `push:vault`, sem clique do Mestre).
 *
 * Só toca no que o vault escreve do lado do Mestre: ameaças, pontos de interesse, NPCs, linha do tempo,
 * tabelas do vault, segredos soltos e o recap público. Fichas, cartas, Castelo, recursos, encontro,
 * diário e o que o Mestre criou na tela ficam como estão.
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
    dm: {
      ...prev.dm,
      threats,
      challenges: structuredClone(snap.challenges),
      npcs: structuredClone(snap.npcs ?? []),
      timeline: structuredClone(snap.timeline ?? []),
      tables,
      secrets,
    },
  };
}

/** Conteúdo que o vault controla, sem a data da sincronização; serve para não gravar quando nada mudou. */
export function vaultFingerprint(state: CampaignState): string {
  const { dm, meta } = state;
  return JSON.stringify([
    dm?.threats,
    dm?.challenges,
    dm?.npcs,
    dm?.timeline,
    (dm?.tables ?? []).filter((t) => t.origin === 'vault'),
    dm?.secrets,
    meta.vaultRecap,
  ]);
}
