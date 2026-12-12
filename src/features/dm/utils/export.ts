import { exportCastleStateToMarkdown, exportPoiToMarkdown, exportSecretsToMarkdown, exportSheetToMarkdown, exportTableToMarkdown, exportThreatToMarkdown } from '../../../lib/obsidian-exporter';
import type { CampaignState } from '../../../types';

export function buildCampaignMarkdownBundle(state: CampaignState): string {
  const sections: string[] = [
    `# Pacote Obsidian — ${state.meta.title}`,
    `Exportado em ${new Date().toLocaleString('pt-BR')}.`,
    '',
  ];

  sections.push('---', '## Fichas dos Personagens', '');
  for (const sheet of state.sheets) {
    const assigned = state.cards.filter(
      (c) => c.ownerSheetId === sheet.id || sheet.assignedCardIds.includes(c.id)
    );
    sections.push(`<!-- Arquivo sugerido: 01 - O Grupo/${sheet.name}.md -->`);
    sections.push(exportSheetToMarkdown(sheet, assigned));
    sections.push('', '---', '');
  }

  if (state.dm) {
    sections.push('## Ameaças', '');
    for (const threat of state.dm.threats) {
      sections.push(`<!-- Arquivo sugerido: ${threat.name}.md -->`);
      sections.push(exportThreatToMarkdown(threat));
      sections.push('', '---', '');
    }

    sections.push('## Pontos de Interesse e Desafios', '');
    for (const poi of state.dm.challenges) {
      sections.push(`<!-- Arquivo sugerido: ${poi.name}.md -->`);
      sections.push(exportPoiToMarkdown(poi));
      sections.push('', '---', '');
    }

    const customTables = (state.dm.tables ?? []).filter((t) => t.origin !== 'fabrica');
    if (customTables.length > 0) {
      sections.push('## Tabelas de Improviso', '');
      for (const table of customTables) {
        sections.push(`### ${table.name}`, '', exportTableToMarkdown(table), '');
      }
      sections.push('---', '');
    }

    const secrets = state.dm.secrets ?? [];
    if (secrets.length > 0) {
      const byCase = new Map<string, typeof secrets>();
      for (const secret of secrets) {
        const key = secret.caseName ?? '';
        byCase.set(key, [...(byCase.get(key) ?? []), secret]);
      }
      for (const [caseName, list] of byCase) {
        sections.push(`<!-- Arquivo sugerido: ${caseName || 'Caso'}.md (seção) -->`);
        sections.push(exportSecretsToMarkdown(list, caseName));
        sections.push('', '---', '');
      }
    }
  }

  sections.push('## Castelo de Valgris', '');
  sections.push(exportCastleStateToMarkdown(state.castle));

  return sections.join('\n');
}

export function downloadMarkdownFile(filename: string, content: string): void {
  const safeFilename = filename.endsWith('.md') ? filename : `${filename}.md`;
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
