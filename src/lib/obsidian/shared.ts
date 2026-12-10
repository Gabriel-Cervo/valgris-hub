/** Utilitários comuns do leitor de notas do Obsidian: YAML, frontmatter, statblocks, tabelas e seções. */
import type { CardSize, CardType, ElementType } from '../../types/cards';
import type { NamedDescription } from '../../types/dm';
import type { DieStep, SkillId } from '../../types/sheet';

export const ALL_SKILL_IDS: readonly SkillId[] = [
  'acrobacia',
  'animais',
  'aptidao',
  'atletismo',
  'bruxaria',
  'crime',
  'disciplina',
  'enganacao',
  'furtividade',
  'inspecionar',
  'intimidar',
  'intuicao',
  'luta',
  'medicina',
  'oficio',
  'percepcao',
  'persuasao',
  'pontaria',
  'sobrevivencia',
  'vigor',
] as const;

export const SKILL_LABELS: Record<SkillId, string> = {
  acrobacia: 'Acrobacia',
  animais: 'Animais',
  aptidao: 'Aptidão',
  atletismo: 'Atletismo',
  bruxaria: 'Bruxaria',
  crime: 'Crime',
  disciplina: 'Disciplina',
  enganacao: 'Enganação',
  furtividade: 'Furtividade',
  inspecionar: 'Inspecionar',
  intimidar: 'Intimidar',
  intuicao: 'Intuição',
  luta: 'Luta',
  medicina: 'Medicina',
  oficio: 'Ofício',
  percepcao: 'Percepção',
  persuasao: 'Persuasão',
  pontaria: 'Pontaria',
  sobrevivencia: 'Sobrevivência',
  vigor: 'Vigor',
};

export const VALID_DIE_STEPS: readonly DieStep[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'];
export const DIE_ORDER: Record<DieStep, number> = {
  d4: 1,
  d6: 2,
  d8: 3,
  d10: 4,
  d12: 5,
  d20: 6,
};

export const VALID_CARD_TYPES = new Set<CardType>(['item', 'condicao', 'ritual', 'ala', 'boato']);
export const VALID_ELEMENTS = new Set<ElementType>([
  'mundano',
  'sangue',
  'morte',
  'conhecimento',
  'energia',
  'medo',
]);
export const VALID_CARD_SIZES = new Set<CardSize>(['poker', 'tarot', 'mini']);

export const DEFAULT_SIZE_BY_TYPE: Record<CardType, CardSize> = {
  item: 'poker',
  condicao: 'poker',
  ritual: 'tarot',
  ala: 'tarot',
  boato: 'mini',
};

export const CARD_KEY_ALIASES: Record<string, string> = {
  tipo: 'tipo',
  type: 'tipo',
  titulo: 'titulo',
  title: 'titulo',
  nome: 'titulo',
  subtitulo: 'subtitulo',
  subtitle: 'subtitulo',
  categoria: 'subtitulo',
  elemento: 'elemento',
  element: 'elemento',
  icone: 'icone',
  icon: 'icone',
  custo: 'custo',
  cost: 'custo',
  cargas: 'cargas',
  usos: 'cargas',
  uses: 'cargas',
  cargas_usadas: 'cargasUsadas',
  cargasusadas: 'cargasUsadas',
  efeito: 'efeito',
  regra: 'efeito',
  effect: 'efeito',
  flavor: 'flavor',
  citacao: 'flavor',
  sabor: 'flavor',
  tamanho: 'tamanho',
  size: 'tamanho',
  circulo: 'circulo',
  execucao: 'execucao',
  alcance: 'alcance',
  duracao: 'duracao',
  dt: 'dt',
  ativa: 'ativa',
  beneficio: 'beneficio',
  preparo: 'preparo',
  relogio: 'relogio',
  codigo: 'codigo',
  categoria_condicao: 'categoriaCondicao',
  categoriacondicao: 'categoriaCondicao',
  visibilidade: 'visibility',
  visibility: 'visibility',
  oculto: 'hidden',
  hidden: 'hidden',
  portador: 'ownerSheetId',
  owner: 'ownerSheetId',
  ownersheetid: 'ownerSheetId',
  exemplo: 'exemplo',
  origem: 'origem',
  id: 'id',
};

export const SKILL_NAME_MAP: Record<string, SkillId> = {
  acrobacia: 'acrobacia',
  animais: 'animais',
  aptidao: 'aptidao',
  atletismo: 'atletismo',
  bruxaria: 'bruxaria',
  ocultismo: 'bruxaria',
  crime: 'crime',
  disciplina: 'disciplina',
  enganacao: 'enganacao',
  furtividade: 'furtividade',
  inspecionar: 'inspecionar',
  investigacao: 'inspecionar',
  intimidar: 'intimidar',
  intimidacao: 'intimidar',
  intuicao: 'intuicao',
  luta: 'luta',
  medicina: 'medicina',
  oficio: 'oficio',
  percepcao: 'percepcao',
  persuasao: 'persuasao',
  pontaria: 'pontaria',
  sobrevivencia: 'sobrevivencia',
  vigor: 'vigor',
};

export function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function slugify(value: string): string {
  return stripAccents(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function cleanWikiLinks(text: string): string {
  return text
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\\\|/g, '|')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeDieStep(raw: string | undefined, fallback: DieStep = 'd4'): DieStep {
  if (!raw) return fallback;
  const cleaned = raw.trim().toLowerCase();
  if ((VALID_DIE_STEPS as readonly string[]).includes(cleaned)) {
    return cleaned as DieStep;
  }
  const match = cleaned.match(/d(20|12|10|8|6|4)\b/);
  if (match) {
    return `d${match[1]}` as DieStep;
  }
  return fallback;
}

export function normalizeElement(raw: string | undefined): ElementType {
  if (!raw) return 'mundano';
  const norm = stripAccents(raw.trim().toLowerCase());
  if (VALID_ELEMENTS.has(norm as ElementType)) {
    return norm as ElementType;
  }
  if (norm.includes('sangue')) return 'sangue';
  if (norm.includes('morte')) return 'morte';
  if (norm.includes('conhecimento')) return 'conhecimento';
  if (norm.includes('energia')) return 'energia';
  if (norm.includes('medo')) return 'medo';
  return 'mundano';
}

export function unquote(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed
      .slice(1, -1)
      .replace(/\\"/g, '"')
      .replace(/\\n/g, '\n');
  }
  return trimmed;
}

export function parseBoolean(raw: string): boolean | undefined {
  const v = stripAccents(raw.trim().toLowerCase());
  if (v === 'true' || v === 'sim' || v === 'yes' || v === '1') return true;
  if (v === 'false' || v === 'nao' || v === 'no' || v === '0') return false;
  return undefined;
}

export function parseCargas(raw: string | undefined): number | 'unico' | undefined {
  if (!raw) return undefined;
  const norm = stripAccents(raw.trim().toLowerCase());
  if (!norm || norm === '-' || norm === '—' || norm === 'nenhum') return undefined;
  if (
    norm === 'unico' ||
    norm === 'uso unico' ||
    norm === 'consumivel' ||
    norm === 'single'
  ) {
    return 'unico';
  }
  const num = Number.parseInt(norm, 10);
  if (!Number.isNaN(num) && num > 0) {
    return Math.min(num, 10);
  }
  return undefined;
}

export function normalizeCardType(raw: string | undefined): CardType {
  if (!raw) return 'item';
  const norm = stripAccents(raw.trim().toLowerCase());
  if (VALID_CARD_TYPES.has(norm as CardType)) return norm as CardType;
  if (norm === 'consumivel' || norm === 'equipamento' || norm === 'ferramenta') {
    return 'item';
  }
  if (norm === 'lesao' || norm === 'trauma' || norm === 'estado') return 'condicao';
  if (norm === 'instalacao' || norm === 'base' || norm === 'castelo') return 'ala';
  if (norm === 'rumor' || norm === 'pista') return 'boato';
  return 'item';
}

export function normalizeCardSize(raw: string | undefined, tipo: CardType): CardSize {
  if (!raw) return DEFAULT_SIZE_BY_TYPE[tipo];
  const norm = stripAccents(raw.trim().toLowerCase());
  if (VALID_CARD_SIZES.has(norm as CardSize)) return norm as CardSize;
  if (norm === 'mini-euro' || norm === 'minieuro') return 'mini';
  return DEFAULT_SIZE_BY_TYPE[tipo];
}

export function defaultIconForCard(tipo: CardType, elemento: ElementType): string {
  if (tipo === 'ritual') {
    switch (elemento) {
      case 'sangue':
        return 'droplet';
      case 'morte':
        return 'hourglass';
      case 'conhecimento':
        return 'eye';
      case 'energia':
        return 'zap';
      case 'medo':
        return 'ghost';
      default:
        return 'sparkles';
    }
  }
  switch (tipo) {
    case 'item':
      return 'flask';
    case 'condicao':
      return 'alert';
    case 'ala':
      return 'castle';
    case 'boato':
      return 'scroll';
  }
}

/**
 * Parses YAML subset used across Obsidian frontmatter and Fantasy Statblocks blocks:
 * - scalars (`key: value`, quoted strings)
 * - block scalars (`|` and `>`)
 * - string arrays (`- d6`)
 * - object arrays (`- name: "..."` / `  desc: "..."`)
 */
export function parseSimpleYaml(yamlText: string): Record<string, unknown> {
  const lines = yamlText.replace(/\r\n/g, '\n').split('\n');
  const result: Record<string, unknown> = {};

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      i++;
      continue;
    }

    // Must be a top-level key (no leading spaces)
    if (/^\s/.test(line)) {
      i++;
      continue;
    }

    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) {
      i++;
      continue;
    }

    const key = line.slice(0, colonIdx).trim();
    const rawVal = line.slice(colonIdx + 1).trim();

    if (rawVal === '|' || rawVal === '>') {
      const mode = rawVal;
      const blockLines: string[] = [];
      i++;
      while (i < lines.length) {
        const nextLine = lines[i];
        if (nextLine.trim() === '') {
          blockLines.push('');
          i++;
          continue;
        }
        if (/^\s+/.test(nextLine)) {
          blockLines.push(nextLine.replace(/^\s{2}/, ''));
          i++;
          continue;
        }
        break;
      }
      result[key] =
        mode === '>'
          ? blockLines
              .map((l) => l.trim())
              .filter(Boolean)
              .join(' ')
              .trim()
          : blockLines.join('\n').trim();
      continue;
    }

    if (rawVal === '') {
      // Could be empty value, list of strings, or list of objects
      const listItems: unknown[] = [];
      let j = i + 1;
      let sawList = false;

      while (j < lines.length) {
        const subLine = lines[j];
        const subTrimmed = subLine.trim();
        if (!subTrimmed) {
          j++;
          continue;
        }
        if (!/^\s+/.test(subLine)) {
          break;
        }
        if (/^\s+-\s+/.test(subLine)) {
          sawList = true;
          const itemContent = subLine.replace(/^\s+-\s+/, '');
          const objMatch = itemContent.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
          if (objMatch) {
            const obj: Record<string, string> = {};
            obj[objMatch[1].trim()] = unquote(objMatch[2]);
            j++;
            while (j < lines.length) {
              const propLine = lines[j];
              if (!propLine.trim()) {
                j++;
                continue;
              }
              if (/^\s+-\s+/.test(propLine) || !/^\s+/.test(propLine)) {
                break;
              }
              const propMatch = propLine.trim().match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
              if (propMatch) {
                obj[propMatch[1].trim()] = unquote(propMatch[2]);
              }
              j++;
            }
            listItems.push(obj);
            continue;
          } else {
            listItems.push(unquote(itemContent));
            j++;
            continue;
          }
        } else {
          // Indented scalar continuation or unknown nested map
          break;
        }
      }

      if (sawList) {
        result[key] = listItems;
        i = j;
      } else {
        result[key] = '';
        i++;
      }
      continue;
    }

    result[key] = unquote(rawVal);
    i++;
  }

  return result;
}

export function parseFrontmatter(markdown: string): {
  frontmatter: Record<string, unknown>;
  body: string;
} {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { frontmatter: {}, body: normalized };
  }
  return {
    frontmatter: parseSimpleYaml(match[1]),
    body: match[2],
  };
}

export function extractStatblocks(markdown: string): Array<Record<string, unknown>> {
  const results: Array<Record<string, unknown>> = [];
  const regex = /```statblock[ \t]*\r?\n([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(markdown)) !== null) {
    results.push(parseSimpleYaml(match[1]));
  }
  return results;
}

export function asString(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return fallback;
}

export function asInt(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && !Number.isNaN(val)) return Math.trunc(val);
  if (typeof val === 'string') {
    const m = val.match(/-?\d+/);
    if (m) return Number.parseInt(m[0], 10);
  }
  return fallback;
}

export function asNamedList(val: unknown): NamedDescription[] {
  if (!Array.isArray(val)) return [];
  const out: NamedDescription[] = [];
  for (const item of val) {
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      const name = asString(rec.name || rec.nome || rec.title);
      const desc = asString(rec.desc || rec.descricao || rec.description);
      if (name || desc) {
        out.push({ name: name || '—', desc });
      }
    } else if (typeof item === 'string' && item.trim()) {
      out.push({ name: item.trim(), desc: '' });
    }
  }
  return out;
}

export function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.map((v) => asString(v)).filter(Boolean);
}

export function parseMarkdownTableRows(sectionText: string): string[][] {
  const rows: string[][] = [];
  for (const line of sectionText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const rawCells = trimmed
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split(/(?<!\\)\|/)
      .map((c) => c.trim());
    if (rawCells.every((c) => /^:?-+:?$/.test(c) || c === '')) continue;
    rows.push(rawCells);
  }
  return rows.slice(1);
}

export function sliceSection(
  md: string,
  headingRegex: RegExp,
  nextHeadingRegex: RegExp
): string {
  const startMatch = headingRegex.exec(md);
  if (!startMatch) return '';
  const after = md.slice(startMatch.index + startMatch[0].length);
  const nextMatch = nextHeadingRegex.exec(after);
  return nextMatch ? after.slice(0, nextMatch.index) : after;
}

export function extractCallout(markdown: string, calloutType: string, titlePattern?: RegExp): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const collected: string[] = [];
  const headerRe = new RegExp(`^>\\s*\\[!${calloutType}\\][-+]?\\s*(.*)$`, 'i');

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(headerRe);
    if (!m) continue;
    const title = m[1].trim();
    if (titlePattern && !titlePattern.test(title)) continue;

    const block: string[] = [];
    let j = i + 1;
    while (j < lines.length && lines[j].startsWith('>')) {
      block.push(lines[j].replace(/^>\s?/, ''));
      j++;
    }
    const joined = block.join('\n').trim();
    if (joined) collected.push(joined);
    i = j - 1;
  }

  return collected.join('\n\n').trim();
}

/**
 * Parses a single ```card block into CardData.
 */
