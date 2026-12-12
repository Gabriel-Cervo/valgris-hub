import { pluralizePt } from '../dm-utils';
import type { mergeImportedNotesIntoCampaign } from '../dm-utils';

type ImportSummary = ReturnType<typeof mergeImportedNotesIntoCampaign>['summary'];

/** Monta a mensagem de sucesso exibida após importar notas do Obsidian. */
export function buildImportSuccessMessage(summary: ImportSummary): string {
  const parts: string[] = [];
  const threatTotal = summary.threatsAdded + summary.threatsUpdated;
  const challengeTotal = summary.challengesAdded + summary.challengesUpdated;
  const sheetTotal = summary.sheetsAdded + summary.sheetsUpdated;
  const cardTotal = summary.cardsAdded + summary.cardsUpdated;
  const tableTotal = summary.tablesAdded + summary.tablesUpdated;
  const secretTotal = summary.secretsAdded + summary.secretsUpdated;
  if (threatTotal > 0) parts.push(pluralizePt(threatTotal, 'ameaça', 'ameaças'));
  if (challengeTotal > 0) parts.push(pluralizePt(challengeTotal, 'desafio', 'desafios'));
  if (sheetTotal > 0) parts.push(pluralizePt(sheetTotal, 'ficha de PJ', 'fichas de PJ'));
  if (cardTotal > 0) parts.push(pluralizePt(cardTotal, 'carta', 'cartas'));
  if (tableTotal > 0) parts.push(pluralizePt(tableTotal, 'tabela', 'tabelas'));
  if (secretTotal > 0) parts.push(pluralizePt(secretTotal, 'segredo', 'segredos'));
  const npcTotal = summary.npcsAdded + summary.npcsUpdated;
  const timelineTotal = summary.timelineAdded + summary.timelineUpdated;
  if (npcTotal > 0) parts.push(pluralizePt(npcTotal, 'NPC', 'NPCs'));
  if (timelineTotal > 0) parts.push(pluralizePt(timelineTotal, 'marco da linha do tempo', 'marcos da linha do tempo'));
  if (summary.attitudesUpdated > 0) {
    parts.push(pluralizePt(summary.attitudesUpdated, 'atitude de NPC', 'atitudes de NPC'));
  }
  return `Importado com sucesso: ${parts.join(', ')}.`;
}
