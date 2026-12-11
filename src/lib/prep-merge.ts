/** Mescla tabelas e segredos vindos do vault (ou de colagem) sem perder o que o Mestre marcou. */
import type { CaseSecret, RollTable } from '../types/dm';

export function mergeTables(
  existing: readonly RollTable[],
  incoming: readonly RollTable[]
): { list: RollTable[]; added: number; updated: number } {
  const list = [...existing];
  let added = 0;
  let updated = 0;
  for (const table of incoming) {
    const idx = list.findIndex((t) => t.id === table.id);
    if (idx === -1) {
      list.push(table);
      added++;
    } else {
      list[idx] = table;
      updated++;
    }
  }
  return { list, added, updated };
}

export function mergeSecrets(
  existing: readonly CaseSecret[],
  incoming: readonly CaseSecret[]
): { list: CaseSecret[]; added: number; updated: number } {
  const list = [...existing];
  let added = 0;
  let updated = 0;
  for (const secret of incoming) {
    const idx = list.findIndex((s) => s.id === secret.id);
    if (idx === -1) {
      list.push(secret);
      added++;
    } else {
      const prev = list[idx];
      // O que o Mestre já revelou no app prevalece sobre a caixinha do vault
      list[idx] = {
        ...secret,
        revealed: prev.revealed || secret.revealed,
        revealedTo: prev.revealedTo,
        revealedAt: prev.revealedAt,
      };
      updated++;
    }
  }
  return { list, added, updated };
}
