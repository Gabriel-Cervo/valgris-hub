/** Detecta o tipo de uma nota do Obsidian e chama o leitor certo. */
import type { CardData } from '../../types/cards';
import type { PointOfInterestEntry, ThreatEntry } from '../../types/dm';
import type { CharacterSheet } from '../../types/sheet';
import { asString, parseFrontmatter, stripAccents } from './shared';
import { extractCardsFromMarkdown } from './cards';
import { parseCharacterMarkdown } from './characters';
import { parsePointOfInterestMarkdown, parseThreatMarkdown } from './dm-notes';

export type ParsedObsidianNote =
  | { kind: 'sheet'; sheet: CharacterSheet; cards: CardData[] }
  | { kind: 'threat'; threat: ThreatEntry }
  | { kind: 'poi'; poi: PointOfInterestEntry }
  | { kind: 'cards'; cards: CardData[] }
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

  return { kind: 'unknown' };
}
