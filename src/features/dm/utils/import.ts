import {
  applyReputation,
  buildPublicRecap,
  parseObsidianMarkdown,
  sortNpcs,
  sortTimeline,
  type ParsedObsidianNote,
  type ReputationRow,
} from '../../../lib/obsidian-parser';
import { mergeSecrets, mergeTables } from '../../../lib/prep-merge';
import type { CampaignState, CardData, CharacterSheet } from '../../../types';

export interface ImportSummary {
  threatsAdded: number;
  threatsUpdated: number;
  challengesAdded: number;
  challengesUpdated: number;
  sheetsAdded: number;
  sheetsUpdated: number;
  cardsAdded: number;
  cardsUpdated: number;
  tablesAdded: number;
  tablesUpdated: number;
  secretsAdded: number;
  secretsUpdated: number;
  npcsAdded: number;
  npcsUpdated: number;
  timelineAdded: number;
  timelineUpdated: number;
  attitudesUpdated: number;
  totalImported: number;
}

/**
 * Parses either a full Obsidian Markdown note or a raw pasted `statblock` / `card` YAML block.
 */
export function parseObsidianInput(rawText: string, sourceFile?: string): ParsedObsidianNote {
  const trimmed = rawText.trim();
  if (!trimmed) return { kind: 'unknown' };

  const direct = parseObsidianMarkdown(trimmed, sourceFile);
  if (direct.kind !== 'unknown') return direct;

  // Allow pasting raw statblock YAML without ```statblock fences
  if (/^layout:\s*OP2\s*-/im.test(trimmed)) {
    const wrapped = `\`\`\`statblock\n${trimmed}\n\`\`\``;
    const retried = parseObsidianMarkdown(wrapped, sourceFile);
    if (retried.kind !== 'unknown') return retried;
  }

  // Allow pasting raw card YAML without ```card fences
  if (/^tipo:\s*(item|condicao|ritual|ala|boato)\b/im.test(trimmed) && /^titulo:/im.test(trimmed)) {
    const wrapped = `\`\`\`card\n${trimmed}\n\`\`\``;
    const retried = parseObsidianMarkdown(wrapped, sourceFile);
    if (retried.kind !== 'unknown') return retried;
  }

  return { kind: 'unknown' };
}

function upsertById<T extends { id: string }>(
  list: T[],
  item: T
): { nextList: T[]; updated: boolean } {
  const idx = list.findIndex((existing) => existing.id === item.id);
  if (idx === -1) {
    return { nextList: [...list, item], updated: false };
  }
  const copy = [...list];
  copy[idx] = item;
  return { nextList: copy, updated: true };
}

/**
 * Merges a batch of parsed Obsidian notes into CampaignState (upserting by ID).
 */
export function mergeImportedNotesIntoCampaign(
  prev: CampaignState,
  parsedItems: ParsedObsidianNote[]
): { nextState: CampaignState; summary: ImportSummary } {
  let threats = prev.dm ? [...prev.dm.threats] : [];
  let challenges = prev.dm ? [...prev.dm.challenges] : [];
  let sheets = [...prev.sheets];
  let cards = [...prev.cards];
  let tables = prev.dm?.tables ?? [];
  let secrets = prev.dm?.secrets ?? [];
  let npcs = prev.dm?.npcs ?? [];
  let timeline = prev.dm?.timeline ?? [];
  const reputation: ReputationRow[] = [];

  const summary: ImportSummary = {
    threatsAdded: 0,
    threatsUpdated: 0,
    challengesAdded: 0,
    challengesUpdated: 0,
    sheetsAdded: 0,
    sheetsUpdated: 0,
    cardsAdded: 0,
    cardsUpdated: 0,
    tablesAdded: 0,
    tablesUpdated: 0,
    secretsAdded: 0,
    secretsUpdated: 0,
    npcsAdded: 0,
    npcsUpdated: 0,
    timelineAdded: 0,
    timelineUpdated: 0,
    attitudesUpdated: 0,
    totalImported: 0,
  };

  const addCards = (incoming: CardData[]) => {
    for (const card of incoming) {
      const cardRes = upsertById(cards, card);
      cards = cardRes.nextList;
      if (cardRes.updated) summary.cardsUpdated++;
      else summary.cardsAdded++;
    }
  };

  for (const item of parsedItems) {
    if (item.kind === 'reputation') {
      reputation.push(...item.rows);
      continue;
    }
    if (item.kind === 'npc' || item.kind === 'timeline') {
      const t = mergeTables(tables, item.tables);
      tables = t.list;
      summary.tablesAdded += t.added;
      summary.tablesUpdated += t.updated;
      const sec = mergeSecrets(secrets, item.secrets);
      secrets = sec.list;
      summary.secretsAdded += sec.added;
      summary.secretsUpdated += sec.updated;
      addCards(item.cards);
      if (item.kind === 'npc') {
        // A atitude pode vir da tabela de reputação: uma nota sem `atitude` não a apaga
        const previous = npcs.find((n) => n.id === item.npc.id);
        const res = upsertById(npcs, {
          ...item.npc,
          attitude: item.npc.attitude ?? previous?.attitude,
          attitudeNote: item.npc.attitudeNote ?? previous?.attitudeNote,
        });
        npcs = res.nextList;
        if (res.updated) summary.npcsUpdated++;
        else summary.npcsAdded++;
      } else {
        const res = upsertById(timeline, item.entry);
        timeline = res.nextList;
        if (res.updated) summary.timelineUpdated++;
        else summary.timelineAdded++;
      }
      summary.totalImported++;
      continue;
    }
    if (item.kind === 'prep') {
      const t = mergeTables(tables, item.tables);
      tables = t.list;
      summary.tablesAdded += t.added;
      summary.tablesUpdated += t.updated;
      const sec = mergeSecrets(secrets, item.secrets);
      secrets = sec.list;
      summary.secretsAdded += sec.added;
      summary.secretsUpdated += sec.updated;
      summary.totalImported += item.tables.length + item.secrets.length;
      continue;
    }
    if (item.kind === 'threat') {
      // A imagem é enviada no app, não vem do vault: preserva a que já existia
      const previousImage = threats.find((t) => t.id === item.threat.id)?.imageUrl;
      const res = upsertById(
        threats,
        previousImage && !item.threat.imageUrl ? { ...item.threat, imageUrl: previousImage } : item.threat
      );
      threats = res.nextList;
      if (res.updated) summary.threatsUpdated++;
      else summary.threatsAdded++;
      summary.totalImported++;
    } else if (item.kind === 'poi') {
      const res = upsertById(challenges, item.poi);
      challenges = res.nextList;
      if (res.updated) summary.challengesUpdated++;
      else summary.challengesAdded++;
      summary.totalImported++;
    } else if (item.kind === 'sheet') {
      const existing = sheets.find((s) => s.id === item.sheet.id);
      const mergedSheet: CharacterSheet = existing
        ? {
            ...item.sheet,
            assignedCardIds: Array.from(
              new Set([...existing.assignedCardIds, ...item.sheet.assignedCardIds])
            ),
            cardChargesUsed: { ...existing.cardChargesUsed, ...item.sheet.cardChargesUsed },
            avatarUrl: item.sheet.avatarUrl ?? existing.avatarUrl,
          }
        : item.sheet;
      const res = upsertById(sheets, mergedSheet);
      sheets = res.nextList;
      if (res.updated) summary.sheetsUpdated++;
      else summary.sheetsAdded++;
      summary.totalImported++;

      for (const card of item.cards) {
        const cardWithOwner: CardData = { ...card, ownerSheetId: card.ownerSheetId ?? item.sheet.id };
        const cardRes = upsertById(cards, cardWithOwner);
        cards = cardRes.nextList;
        if (cardRes.updated) summary.cardsUpdated++;
        else summary.cardsAdded++;
      }
    } else if (item.kind === 'cards') {
      for (const card of item.cards) {
        const cardRes = upsertById(cards, card);
        cards = cardRes.nextList;
        if (cardRes.updated) summary.cardsUpdated++;
        else summary.cardsAdded++;
        summary.totalImported++;
      }
    }
  }

  if (reputation.length > 0) {
    const next = applyReputation(npcs, reputation);
    summary.attitudesUpdated = next.filter((n, i) => n !== npcs[i]).length;
    summary.totalImported += summary.attitudesUpdated;
    npcs = next;
  }

  return {
    nextState: {
      ...prev,
      // Só as marcas `Na última sessão` chegam ao recap público
      meta: parsedItems.some((i) => i.kind === 'timeline')
        ? { ...prev.meta, vaultRecap: buildPublicRecap(timeline) }
        : prev.meta,
      sheets,
      cards,
      dm: prev.dm
        ? {
            ...prev.dm,
            threats,
            challenges,
            tables,
            secrets,
            npcs: sortNpcs(npcs),
            timeline: sortTimeline(timeline),
          }
        : null,
    },
    summary,
  };
}
