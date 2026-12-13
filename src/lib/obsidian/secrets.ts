/**
 * Seção "Segredos e Pistas Flutuantes" das notas de caso/missão -> segredos soltos do Escudo.
 *
 * ## 5. Segredos e Pistas Flutuantes (10)
 * - [ ] Fato de uma linha, sem lugar fixo.
 * - [x] Fato já entregue.
 */
import type { CaseSecret } from '../../types/dm';
import { cleanWikiLinks, parseFrontmatter, slugify, stripAccents } from './shared';

/** Hash curto e estável do texto, para o id sobreviver a reordenações da lista. */
export function shortHash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export function caseNameFromNote(markdown: string, sourceFile?: string): string {
  const { frontmatter, body } = parseFrontmatter(markdown);
  const fm = frontmatter?.nome ?? frontmatter?.titulo ?? frontmatter?.name;
  if (typeof fm === 'string' && fm.trim()) return fm.trim();
  const h1 = body.match(/^#\s+(.+)$/m);
  if (h1) return h1[1].trim();
  if (sourceFile) {
    return (sourceFile.split('/').pop() ?? sourceFile).replace(/\.md$/i, '').trim();
  }
  return '';
}

export function secretId(caseName: string | undefined, text: string): string {
  return `segredo-${slugify(caseName || 'caso')}-${shortHash(text)}`;
}

/** Separa o rótulo opcional `**Título:**` do começo da linha. */
export function splitSecretLabel(line: string): { title?: string; text: string } {
  const m = line.match(/^\*\*([^*]+?):\*\*\s+(.+)$/) ?? line.match(/^\*\*([^*]+?)\*\*:\s+(.+)$/);
  return m ? { title: m[1].trim(), text: m[2].trim() } : { text: line };
}

export function extractSecretsFromMarkdown(markdown: string, sourceFile?: string): CaseSecret[] {
  const text = markdown.replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  const caseName = caseNameFromNote(markdown, sourceFile) || undefined;
  const secrets: CaseSecret[] = [];
  let inSection = false;
  let sectionLevel = 0;

  for (const line of lines) {
    const heading = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (heading) {
      const title = stripAccents(heading[2].toLowerCase());
      if (/segredos? e pistas?/.test(title)) {
        inSection = true;
        sectionLevel = heading[1].length;
      } else if (inSection && heading[1].length <= sectionLevel) {
        inSection = false;
      }
      continue;
    }
    if (!inSection) continue;
    const item = line.match(/^\s*[-*]\s+\[([ xX])\]\s+(.+?)\s*$/);
    if (!item) continue;
    const { title, text: body } = splitSecretLabel(item[2]);
    const cleaned = cleanWikiLinks(body);
    if (!cleaned || /^\*?\(.*\)\*?$/.test(cleaned)) continue; // linhas-modelo do template
    const revealed = item[1].toLowerCase() === 'x';
    secrets.push({
      id: secretId(caseName, cleaned),
      ...(title ? { title } : {}),
      text: cleaned,
      caseName,
      revealed,
      revealedTo: [],
      sourceFile,
    });
  }
  return secrets;
}
