import { exportSheetToMarkdown } from '../../../lib/obsidian-exporter';
import type { CardData, CharacterSheet } from '../../../types';

/**
 * Gera o arquivo Markdown Obsidian da ficha usando `obsidian-exporter` e inicia download no browser.
 */
export function downloadSheetAsMarkdown(sheet: CharacterSheet, assignedCards: CardData[]): string {
  const markdown = exportSheetToMarkdown(sheet, assignedCards);
  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sheet.name}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  return markdown;
}
