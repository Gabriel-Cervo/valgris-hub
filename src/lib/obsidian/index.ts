/** Detecta o tipo de uma nota do Obsidian e chama o leitor certo. */
import type { CardData } from '../../types/cards';
import type {
  CaseSecret,
  NpcEntry,
  PointOfInterestEntry,
  RollTable,
  ThreatEntry,
  TimelineEntry,
} from '../../types/dm';
import type { CharacterSheet } from '../../types/sheet';
import { asString, parseFrontmatter, stripAccents } from './shared';
import { extractCardsFromMarkdown } from './cards';
import {
  parseNpcMarkdown,
  parseReputationRows,
  parseTimelineMarkdown,
  type ReputationRow,
} from './chronicle';
import { parseCharacterMarkdown } from './characters';
import { parsePointOfInterestMarkdown, parseThreatMarkdown } from './dm-notes';
import { extractSecretsFromMarkdown } from './secrets';
import { extractTablesFromMarkdown } from './tables';

export type ParsedObsidianNote =
  | { kind: 'sheet'; sheet: CharacterSheet; cards: CardData[] }
  | { kind: 'threat'; threat: ThreatEntry }
  | { kind: 'poi'; poi: PointOfInterestEntry }
  | { kind: 'cards'; cards: CardData[] }
  | { kind: 'prep'; tables: RollTable[]; secrets: CaseSecret[] }
  | { kind: 'npc'; npc: NpcEntry; cards: CardData[]; tables: RollTable[]; secrets: CaseSecret[] }
  | { kind: 'timeline'; entry: TimelineEntry; cards: CardData[]; tables: RollTable[]; secrets: CaseSecret[] }
  | { kind: 'reputation'; rows: ReputationRow[] }
  | { kind: 'unknown' };

/**
 * Auto-detects the type of an Obsidian Markdown note (for browser import / paste UX).
 */
export function parseObsidianMarkdown(
  markdown: string,
  sourceFile?: string
): ParsedObsidianNote {
  const { frontmatter } = parseFrontmatter(markdown);
  const tipo = stripAccents(asString(frontmatter.tipo).toLowerCase());

  // Antes das tentativas por statblock: um NPC com ficha embutida continua sendo NPC
  const extras = () => ({
    cards: extractCardsFromMarkdown(markdown, sourceFile),
    tables: extractTablesFromMarkdown(markdown, sourceFile),
    secrets: extractSecretsFromMarkdown(markdown, sourceFile),
  });
  const npc = parseNpcMarkdown(markdown, sourceFile);
  if (npc) return { kind: 'npc', npc, ...extras() };
  const entry = parseTimelineMarkdown(markdown, sourceFile);
  if (entry) return { kind: 'timeline', entry, ...extras() };
  if (tipo === 'grupo') {
    const rows = parseReputationRows(markdown);
    if (rows.length > 0 && !markdown.includes('```card')) return { kind: 'reputation', rows };
  }

  if (tipo === 'pj') {
    const sheet = parseCharacterMarkdown(markdown, sourceFile);
    if (sheet) {
      return {
        kind: 'sheet',
        sheet,
        cards: extractCardsFromMarkdown(markdown, sourceFile),
      };
    }
  }

  if (tipo === 'criatura') {
    const threat = parseThreatMarkdown(markdown, sourceFile);
    if (threat) return { kind: 'threat', threat };
  }

  if (tipo === 'ponto de interesse') {
    const poi = parsePointOfInterestMarkdown(markdown, sourceFile);
    if (poi) return { kind: 'poi', poi };
  }

  // Fallback by statblock / card block inspection
  const sheet = parseCharacterMarkdown(markdown, sourceFile);
  if (sheet) {
    return {
      kind: 'sheet',
      sheet,
      cards: extractCardsFromMarkdown(markdown, sourceFile),
    };
  }

  const threat = parseThreatMarkdown(markdown, sourceFile);
  if (threat) return { kind: 'threat', threat };

  const poi = parsePointOfInterestMarkdown(markdown, sourceFile);
  if (poi) return { kind: 'poi', poi };

  const cards = extractCardsFromMarkdown(markdown, sourceFile);
  if (cards.length > 0) return { kind: 'cards', cards };

  const tables = extractTablesFromMarkdown(markdown, sourceFile);
  const secrets = extractSecretsFromMarkdown(markdown, sourceFile);
  if (tables.length > 0 || secrets.length > 0) return { kind: 'prep', tables, secrets };

  return { kind: 'unknown' };
}
