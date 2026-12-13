/**
 * NPCs recorrentes (`tipo: npc`), linha do tempo (`tipo: sessão` / `tipo: evento`) e a tabela
 * "Reputação e vínculos" do grupo. Convenção em `docs/vault-npcs-e-linha-do-tempo.md`.
 */
import type { NpcEntry, NpcKnowledge, NpcRelation, TimelineEntry } from '../../types/dm';
import {
  asString,
  asStringArray,
  cleanWikiLinks,
  extractCallout,
  parseFrontmatter,
  parseMarkdownTableRows,
  slugify,
  stripAccents,
} from './shared';

/** Tira os comentários `%% … %%` do Obsidian (instruções do template), como no modo leitura. */
function stripComments(body: string): string {
  return body.replace(/%%[\s\S]*?(%%|$)/g, '');
}

/** Divide o corpo em seções `## Título` (e níveis abaixo), na ordem em que aparecem. */
function sections(body: string): Array<{ title: string; text: string }> {
  const out: Array<{ title: string; text: string[] }> = [];
  for (const line of body.split('\n')) {
    const heading = line.match(/^#{2,6}\s+(.+?)\s*$/);
    if (heading) out.push({ title: stripAccents(heading[1].toLowerCase()), text: [] });
    else out[out.length - 1]?.text.push(line);
  }
  return out.map((s) => ({ title: s.title, text: s.text.join('\n') }));
}

function sectionText(body: string, title: RegExp): string {
  return sections(body)
    .filter((s) => title.test(s.title))
    .map((s) => s.text)
    .join('\n');
}

/** Texto limpo de uma linha; vazio quando é só marcador de modelo (`—`, `""`, `*(preencher)*`). */
function clean(text: string): string {
  const out = cleanWikiLinks(text);
  if (/^[-—"“”\s]*$/.test(out)) return '';
  if (/^\*+\(.*\)\*+$/.test(out) || /^\*[^*]*a preencher[^*]*\*$/i.test(out)) return '';
  return out;
}

/** Itens `- ...` de um trecho, sem os callouts. Rótulos sem conteúdo (`**X:**`) ficam de fora. */
function bullets(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.match(/^\s*[-*]\s+(?:\[[ xX]\]\s+)?(.+)$/)?.[1] ?? '')
    .map(clean)
    .filter((item) => item && !/^\*\*[^*]+:\*\*$/.test(item));
}

function boldField(body: string, label: RegExp): string | undefined {
  for (const line of body.split('\n')) {
    const m = line.match(/^\s*(?:[-*]\s+)?\*\*([^*]+?):\*\*\s*(.*)$/);
    if (m && label.test(stripAccents(m[1].toLowerCase()))) return clean(m[2]) || undefined;
  }
  return undefined;
}

function fileTitle(sourceFile: string | undefined): string {
  return (sourceFile?.split('/').pop() ?? '').replace(/\.md$/i, '').trim();
}

/** Nota do vault: o nome do arquivo é o título. Texto colado no app não tem arquivo, usa o `# H1`. */
function noteTitle(body: string, sourceFile?: string): string {
  const file = fileTitle(sourceFile);
  if (file && file !== 'colado-manual') return file;
  return cleanWikiLinks(body.match(/^#\s+(.+)$/m)?.[1] ?? '') || file;
}

function noteType(frontmatter: Record<string, unknown>): string {
  return stripAccents(asString(frontmatter.tipo).toLowerCase());
}

/**
 * Texto do callout `> [!quote] Na última sessão`, o único que pode chegar aos jogadores.
 * Nada mais da nota é público: comentários, blocos de código, callouts aninhados ou colados
 * logo abaixo ficam de fora.
 */
export function extractPublicText(body: string): string {
  const lines = body
    .replace(/%%[\s\S]*?(%%|$)/g, '')
    .replace(/<!--[\s\S]*?(-->|$)/g, '')
    .replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, '')
    .split('\n');
  const out: string[] = [];
  let inside = false;
  for (const line of lines) {
    const header = stripAccents(line.toLowerCase());
    if (/^>\s*\[!quote\][+-]?\s*na ultima sessao\s*(…|\.+|:)?\s*$/.test(header)) {
      inside = true;
      out.push('');
    } else if (!line.startsWith('>') || /^>\s*\[!/.test(line)) {
      inside = false;
    } else if (inside && !/^>\s*>/.test(line)) {
      const content = line.replace(/^>\s?/, '').replace(/!\[\[[^\]]*\]\]/g, '');
      out.push(content.trim() ? clean(content) : '');
    }
  }
  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * "Na última sessão…" vindo do vault: a última sessão concluída com trecho marcado, mais os eventos
 * marcados desde então. Sem sessão marcada, o último evento marcado. Sem marca, nada.
 */
export function buildPublicRecap(
  timeline: readonly TimelineEntry[]
): { text: string; date: string } | undefined {
  const marked = sortTimeline(timeline).filter(
    (e) =>
      e.publicText &&
      e.date &&
      (e.kind === 'evento' || stripAccents((e.status ?? '').toLowerCase()) === 'concluida')
  );
  const session = marked.filter((e) => e.kind === 'sessao').pop();
  const picked = session
    ? [session, ...marked.filter((e) => e.kind === 'evento' && e.date! >= session.date!)]
    : marked.slice(-1);
  if (picked.length === 0) return undefined;
  return {
    text: picked.map((e) => e.publicText).join('\n\n'),
    date: picked[picked.length - 1].date!,
  };
}

/** `"[[Louis]]: amigo"` ou `"[[Louis]] — amigo"` -> alvo e observação. */
function parseRelation(raw: string): NpcRelation | null {
  // O alvo do wikilink (nome do arquivo), não o apelido: é ele que casa com a nota do NPC
  const text = cleanWikiLinks(raw.replace(/\[\[([^\]|#\\]+)[^\]]*\]\]/, '$1'));
  const m = text.match(/^(.+?)\s*(?::| — | – | - )\s*(.*)$/);
  const target = (m ? m[1] : text).trim();
  return target ? { target, note: m ? m[2].trim() : '' } : null;
}

function parseKnowledge(body: string): NpcKnowledge[] {
  const text = sectionText(body, /^o que (sabe|sabia)/);
  const rows = parseMarkdownTableRows(text)
    .map((row) => ({
      subject: clean(row[0] ?? ''),
      says: clean(row[1] ?? ''),
      hides: clean(row[2] ?? '') || undefined,
    }))
    .filter((k) => k.says || k.hides);
  if (rows.length > 0) return rows;
  return bullets(text).map((says) => ({ subject: '', says }));
}

export function parseNpcMarkdown(markdown: string, sourceFile?: string): NpcEntry | null {
  const { frontmatter, body: rawBody } = parseFrontmatter(markdown);
  const body = stripComments(rawBody);
  if (noteType(frontmatter) !== 'npc') return null;
  const name = noteTitle(body, sourceFile);
  if (!name) return null;

  const field = (...keys: string[]) => {
    for (const key of keys) {
      const value = clean(asString(frontmatter[key]));
      if (value) return value;
    }
    return undefined;
  };
  const rawRelations = frontmatter['relações'] ?? frontmatter.relacoes;
  const relationList = Array.isArray(rawRelations)
    ? asStringArray(rawRelations)
    : asString(rawRelations)
      ? [asString(rawRelations)]
      : [];
  const roleSection = sectionText(body, /^papel (na|no) /);

  return {
    id: `npc-${slugify(name)}`,
    name,
    role: field('papel'),
    location: field('local'),
    status: field('status'),
    caseName: field('caso'),
    attitude: field('atitude'),
    relations: relationList.map(parseRelation).filter((r): r is NpcRelation => r !== null),
    description: clean(extractCallout(body, 'quote', /descri/i)) || undefined,
    voice: boldField(body, /^(maneirismo|voz)/),
    wants: boldField(body, /^o que (quer|queria)/),
    underPressure: boldField(body, /^o que (faz|fazia) sob pressao/),
    notes: bullets(roleSection).filter((item) => !/^\*\*O que (quer|queria|faz|fazia)/i.test(item)),
    knows: parseKnowledge(body),
    quotes: bullets(sectionText(body, /^falas/)),
    secret: extractCallout(body, 'danger').trim() || undefined,
    history: bullets(sectionText(body, /^estado persistente/)),
    sourceFile,
  };
}

/** Parágrafos de um trecho, sem callouts, tabelas, títulos e marcadores de modelo. */
function paragraphs(text: string): string {
  return text
    .split(/\n\s*\n/)
    .map((block) =>
      clean(
        block
          .split('\n')
          .filter((line) => !/^\s*(>|\||#|```)/.test(line))
          .join(' ')
      )
    )
    .filter(Boolean)
    .join('\n\n');
}

export function parseTimelineMarkdown(markdown: string, sourceFile?: string): TimelineEntry | null {
  const { frontmatter, body: rawBody } = parseFrontmatter(markdown);
  const body = stripComments(rawBody);
  const type = noteType(frontmatter);
  if (type !== 'sessao' && type !== 'evento') return null;
  const rawTitle = noteTitle(body, sourceFile);
  const title = rawTitle.replace(/^\d{4}-\d{2}-\d{2}\s*-\s*/, '');
  if (!title) return null;

  const date = (asString(frontmatter.data) || rawTitle).match(/\d{4}-\d{2}-\d{2}/)?.[0];
  const sessionNumber = Number.parseInt(asString(frontmatter['sessão'] ?? frontmatter.sessao), 10);

  let summary = paragraphs(sectionText(body, /^(\d+\.\s*)?resumo/));
  // Evento sem seção "Resumo": o próprio texto da nota
  if (!summary && type === 'evento') summary = paragraphs(body.replace(/\n#{2,6}\s[\s\S]*$/, ''));

  return {
    id: `${type}-${slugify(rawTitle)}`,
    kind: type,
    title,
    date,
    session: Number.isNaN(sessionNumber) ? undefined : sessionNumber,
    when: clean(asString(frontmatter.quando)) || undefined,
    caseName: clean(asString(frontmatter.caso)) || undefined,
    status: clean(asString(frontmatter.status)) || undefined,
    summary: summary || undefined,
    publicText: extractPublicText(body) || undefined,
    changes: bullets(sectionText(body, /(^mudancas)|(relacoes alterad)/)),
    sourceFile,
  };
}

export interface ReputationRow {
  name: string;
  attitude: string;
  note: string;
}

/** Tabela `## Reputação e vínculos` da nota do grupo. */
export function parseReputationRows(markdown: string): ReputationRow[] {
  const { body } = parseFrontmatter(markdown);
  return parseMarkdownTableRows(sectionText(body, /^reputacao e vinculos/))
    .map((row) => ({
      // O alvo do wikilink (nome do arquivo), não o apelido exibido
      name: (row[0]?.match(/\[\[([^\]|\\]+)/)?.[1] ?? clean(row[0] ?? '')).trim(),
      attitude: clean(row[1] ?? ''),
      note: clean(row[2] ?? ''),
    }))
    .filter((r) => r.name && r.attitude);
}

/** Atitude para com o grupo: o `atitude` da nota vence; sem ele, vale a tabela de reputação. */
export function applyReputation(npcs: NpcEntry[], rows: readonly ReputationRow[]): NpcEntry[] {
  const byId = new Map(rows.map((r) => [`npc-${slugify(r.name)}`, r]));
  return npcs.map((npc) => {
    const row = byId.get(npc.id);
    if (!row) return npc;
    return { ...npc, attitude: npc.attitude ?? row.attitude, attitudeNote: row.note || undefined };
  });
}

export function sortNpcs(npcs: readonly NpcEntry[]): NpcEntry[] {
  return [...npcs].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/** Ordem cronológica; sem data vai para o fim. */
export function sortTimeline(entries: readonly TimelineEntry[]): TimelineEntry[] {
  return [...entries].sort(
    (a, b) =>
      (a.date ?? '9999').localeCompare(b.date ?? '9999') ||
      (a.session ?? 999) - (b.session ?? 999) ||
      a.title.localeCompare(b.title, 'pt-BR')
  );
}
