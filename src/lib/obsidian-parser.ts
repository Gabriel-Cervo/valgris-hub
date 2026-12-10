import type {
  CardData,
  CardSize,
  CardType,
  CardVisibility,
  ConditionCategory,
  ElementType,
} from '../types/cards';
import type {
  NamedDescription,
  PoiInfoEntry,
  PoiResourceEntry,
  PointOfInterestEntry,
  ThreatEntry,
  ThreatRole,
} from '../types/dm';
import type {
  AbilityEntry,
  AttackEntry,
  AttributeKey,
  CharacterSheet,
  DieStep,
  ProfileType,
  SkillId,
  SkillSpecialization,
  TierType,
} from '../types/sheet';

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

const VALID_DIE_STEPS: readonly DieStep[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'];
const DIE_ORDER: Record<DieStep, number> = {
  d4: 1,
  d6: 2,
  d8: 3,
  d10: 4,
  d12: 5,
  d20: 6,
};

const VALID_CARD_TYPES = new Set<CardType>(['item', 'condicao', 'ritual', 'ala', 'boato']);
const VALID_ELEMENTS = new Set<ElementType>([
  'mundano',
  'sangue',
  'morte',
  'conhecimento',
  'energia',
  'medo',
]);
const VALID_CARD_SIZES = new Set<CardSize>(['poker', 'tarot', 'mini']);

const DEFAULT_SIZE_BY_TYPE: Record<CardType, CardSize> = {
  item: 'poker',
  condicao: 'poker',
  ritual: 'tarot',
  ala: 'tarot',
  boato: 'mini',
};

const CARD_KEY_ALIASES: Record<string, string> = {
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

const SKILL_NAME_MAP: Record<string, SkillId> = {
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

function unquote(raw: string): string {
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

function parseBoolean(raw: string): boolean | undefined {
  const v = stripAccents(raw.trim().toLowerCase());
  if (v === 'true' || v === 'sim' || v === 'yes' || v === '1') return true;
  if (v === 'false' || v === 'nao' || v === 'no' || v === '0') return false;
  return undefined;
}

function parseCargas(raw: string | undefined): number | 'unico' | undefined {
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

function normalizeCardType(raw: string | undefined): CardType {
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

function normalizeCardSize(raw: string | undefined, tipo: CardType): CardSize {
  if (!raw) return DEFAULT_SIZE_BY_TYPE[tipo];
  const norm = stripAccents(raw.trim().toLowerCase());
  if (VALID_CARD_SIZES.has(norm as CardSize)) return norm as CardSize;
  if (norm === 'mini-euro' || norm === 'minieuro') return 'mini';
  return DEFAULT_SIZE_BY_TYPE[tipo];
}

function defaultIconForCard(tipo: CardType, elemento: ElementType): string {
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

function asString(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return fallback;
}

function asInt(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && !Number.isNaN(val)) return Math.trunc(val);
  if (typeof val === 'string') {
    const m = val.match(/-?\d+/);
    if (m) return Number.parseInt(m[0], 10);
  }
  return fallback;
}

function asNamedList(val: unknown): NamedDescription[] {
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

function asStringArray(val: unknown): string[] {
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

function extractCallout(markdown: string, calloutType: string, titlePattern?: RegExp): string {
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
export function parseCardYamlBlock(
  blockContent: string,
  sourceOrigin?: string
): CardData | null {
  const lines = blockContent.replace(/\r\n/g, '\n').split('\n');
  const fields: Record<string, string> = {};

  let currentKey: string | null = null;
  let blockMode: '|' | '>' | null = null;
  let blockLines: string[] = [];

  const flushBlock = () => {
    if (currentKey && blockLines.length > 0) {
      fields[currentKey] =
        blockMode === '>'
          ? blockLines.map((l) => l.trim()).filter(Boolean).join(' ').trim()
          : blockLines.join('\n').trim();
    }
    currentKey = null;
    blockMode = null;
    blockLines = [];
  };

  for (const line of lines) {
    if (currentKey && blockMode) {
      if (/^\s+/.test(line) || line.trim() === '') {
        blockLines.push(line.replace(/^\s{2}/, ''));
        continue;
      }
      flushBlock();
    }

    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (/^\s{2,}/.test(line) && currentKey && !blockMode) {
      fields[currentKey] = `${fields[currentKey] ?? ''} ${trimmed}`.trim();
      continue;
    }

    const colonIndex = line.indexOf(':');
    if (colonIndex <= 0) continue;

    const rawKey = line.slice(0, colonIndex);
    const rawValue = line.slice(colonIndex + 1).trim();
    const cleanKey = stripAccents(rawKey.trim().toLowerCase()).replace(/\s+/g, '_');
    const key = CARD_KEY_ALIASES[cleanKey] ?? cleanKey;

    if (rawValue === '|' || rawValue === '>') {
      currentKey = key;
      blockMode = rawValue;
      blockLines = [];
    } else {
      fields[key] = unquote(rawValue);
      currentKey = key;
      blockMode = null;
    }
  }

  flushBlock();

  const titulo = fields.titulo?.trim();
  if (!titulo) return null;

  const tipo = normalizeCardType(fields.tipo);
  const elemento = normalizeElement(fields.elemento);
  const tamanho = normalizeCardSize(fields.tamanho, tipo);
  const icone = fields.icone?.trim().toLowerCase() || defaultIconForCard(tipo, elemento);

  let categoriaCondicao: ConditionCategory | undefined;
  if (fields.categoriaCondicao) {
    const normCat = stripAccents(fields.categoriaCondicao.toLowerCase());
    if (normCat === 'lesao' || normCat === 'trauma' || normCat === 'essencial') {
      categoriaCondicao = normCat;
    }
  }

  let visibility: CardVisibility | undefined;
  if (fields.visibility) {
    const normVis = stripAccents(fields.visibility.trim().toLowerCase());
    if (normVis === 'dm_only' || normVis === 'dm' || normVis === 'mestre' || normVis === 'privado') {
      visibility = 'dm_only';
    } else if (normVis === 'public' || normVis === 'publico') {
      visibility = 'public';
    }
  }

  const hidden = fields.hidden !== undefined ? parseBoolean(fields.hidden) : undefined;
  const relogioParsed = fields.relogio ? Number.parseInt(fields.relogio, 10) : undefined;
  const cargasUsadasParsed = fields.cargasUsadas
    ? Number.parseInt(fields.cargasUsadas, 10)
    : undefined;

  const card: CardData = {
    id: fields.id?.trim() || `${tipo}-${slugify(titulo)}`,
    tipo,
    titulo,
    subtitulo: fields.subtitulo || undefined,
    elemento,
    icone,
    custo: fields.custo || undefined,
    cargas: parseCargas(fields.cargas),
    cargasUsadas:
      cargasUsadasParsed !== undefined && !Number.isNaN(cargasUsadasParsed)
        ? Math.max(0, cargasUsadasParsed)
        : undefined,
    efeito: fields.efeito || fields.beneficio || '',
    flavor: fields.flavor || undefined,
    tamanho,
    circulo: fields.circulo || undefined,
    execucao: fields.execucao || undefined,
    alcance: fields.alcance || undefined,
    duracao: fields.duracao || undefined,
    dt: fields.dt || undefined,
    ativa: fields.ativa !== undefined ? parseBoolean(fields.ativa) : undefined,
    beneficio: fields.beneficio || undefined,
    preparo: fields.preparo || undefined,
    relogio:
      relogioParsed && !Number.isNaN(relogioParsed)
        ? Math.min(Math.max(relogioParsed, 1), 8)
        : undefined,
    codigo: fields.codigo || undefined,
    categoriaCondicao,
    visibility: visibility ?? 'public',
    hidden,
    ownerSheetId: fields.ownerSheetId || undefined,
    exemplo: fields.exemplo !== undefined ? parseBoolean(fields.exemplo) : undefined,
    origem: fields.origem || sourceOrigin,
    sourceFile: sourceOrigin,
  };

  return card;
}

export function extractCardsFromMarkdown(
  markdown: string,
  sourceOrigin?: string
): CardData[] {
  const results: CardData[] = [];
  const regex = /```card[ \t]*\r?\n([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(markdown)) !== null) {
    const parsed = parseCardYamlBlock(match[1], sourceOrigin);
    if (parsed) {
      results.push(parsed);
    }
  }

  return results;
}

/**
 * Splits a comma-separated string while ignoring commas inside parentheses.
 */
function splitOutsideParens(input: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  for (const ch of input) {
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;

    if (ch === ',' && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

export function createDefaultSkills(): Record<SkillId, DieStep> {
  const skills = {} as Record<SkillId, DieStep>;
  for (const id of ALL_SKILL_IDS) {
    skills[id] = 'd4';
  }
  return skills;
}

export function parseSkillsString(periciasText: string): {
  skills: Record<SkillId, DieStep>;
  aptitudes: SkillSpecialization[];
  crafts: SkillSpecialization[];
} {
  const skills = createDefaultSkills();
  const aptitudes: SkillSpecialization[] = [];
  const crafts: SkillSpecialization[] = [];

  if (!periciasText.trim()) {
    return { skills, aptitudes, crafts };
  }

  const tokens = splitOutsideParens(periciasText);
  for (const token of tokens) {
    const parenMatch = token.match(/^([^(]+)\(([^)]+)\)\s*(d\d+)?$/i);
    if (parenMatch) {
      const baseName = stripAccents(parenMatch[1].trim().toLowerCase());
      const inner = parenMatch[2].trim();
      const trailingDie = parenMatch[3] ? normalizeDieStep(parenMatch[3]) : null;

      const isApt = baseName.includes('aptidao');
      const isCraft = baseName.includes('oficio');

      const specs = inner.split(',').map((s) => s.trim()).filter(Boolean);
      let maxDie: DieStep = 'd4';

      for (const spec of specs) {
        const sm = spec.match(/^(.+?)\s+(d(?:20|12|10|8|6|4))$/i);
        const specName = sm ? sm[1].trim() : spec;
        const specDie = sm
          ? normalizeDieStep(sm[2])
          : trailingDie ?? 'd6';

        if (DIE_ORDER[specDie] > DIE_ORDER[maxDie]) {
          maxDie = specDie;
        }

        if (isApt) {
          aptitudes.push({ name: specName, die: specDie });
        } else if (isCraft) {
          crafts.push({ name: specName, die: specDie });
        }
      }

      if (isApt && DIE_ORDER[maxDie] > DIE_ORDER[skills.aptidao]) {
        skills.aptidao = maxDie;
      } else if (isCraft && DIE_ORDER[maxDie] > DIE_ORDER[skills.oficio]) {
        skills.oficio = maxDie;
      }
      continue;
    }

    const simpleMatch = token.match(/^(.+?)\s+(d(?:20|12|10|8|6|4))$/i);
    if (!simpleMatch) continue;

    const rawSkill = stripAccents(simpleMatch[1].trim().toLowerCase());
    const die = normalizeDieStep(simpleMatch[2]);
    const skillId = SKILL_NAME_MAP[rawSkill];
    if (skillId) {
      skills[skillId] = die;
    }
  }

  return { skills, aptitudes, crafts };
}

function inferTier(level: number): TierType {
  if (level <= 3) return 'iniciante';
  if (level <= 6) return 'veterano';
  if (level <= 9) return 'elite';
  return 'lenda';
}

function normalizeProfile(raw: string): ProfileType {
  const norm = stripAccents(raw.trim().toLowerCase());
  if (norm === 'executor') return 'Executor';
  if (norm === 'analista') return 'Analista';
  return 'Vigilante';
}

function parseAttackEntry(raw: NamedDescription, index: number): AttackEntry {
  const combined = `${raw.name} ${raw.desc}`;
  const lower = stripAccents(combined.toLowerCase());
  const testLine = raw.desc.split('·')[0] ?? raw.desc;
  const lowerTest = stripAccents(`${raw.name} ${testLine}`.toLowerCase());

  let attribute: AttributeKey = 'fisico';
  if (/\(\s*mente\s*\+/.test(lowerTest) || /\bmente\s*\+/.test(lowerTest)) {
    attribute = 'mente';
  } else if (/\(\s*emocao\s*\+/.test(lowerTest) || /\bemocao\s*\+/.test(lowerTest)) {
    attribute = 'emocao';
  }

  let skill: SkillId | string = 'luta';
  if (lowerTest.includes('pontaria')) skill = 'pontaria';
  else if (lowerTest.includes('sobrevivencia')) skill = 'sobrevivencia';
  else if (lowerTest.includes('bruxaria') || lowerTest.includes('ocultismo')) skill = 'bruxaria';
  else if (lowerTest.includes('luta')) skill = 'luta';

  // Detect extra dice like "Teste d6 + d4 + d6"
  const testDice = [...testLine.matchAll(/\bd(?:20|12|10|8|6|4)\b/gi)].map((m) =>
    normalizeDieStep(m[0])
  );
  const extraDice = testDice.length > 2 ? testDice.slice(2) : undefined;

  const dmgMatch = raw.desc.match(/Dano\s+([^·.(]+)/i);
  const damageFormula = dmgMatch ? dmgMatch[1].trim() : 'RA + 1';

  const isRanged =
    lower.includes('distancia') ||
    lower.includes('arco') ||
    lower.includes('besta') ||
    lower.includes('pote de vespa');
  const range: AttackEntry['range'] = isRanged ? 'curto' : 'corpo-a-corpo';
  const phase: AttackEntry['phase'] = isRanged ? 'distancia' : 'corpo-a-corpo';

  const element = normalizeElement(
    lower.includes('sangue')
      ? 'sangue'
      : lower.includes('morte')
        ? 'morte'
        : lower.includes('conhecimento')
          ? 'conhecimento'
          : lower.includes('energia')
            ? 'energia'
            : lower.includes('medo')
              ? 'medo'
              : 'mundano'
  );

  return {
    id: `atk-${index + 1}-${slugify(raw.name) || 'ataque'}`,
    name: raw.name,
    attribute,
    skill,
    extraDice,
    damageFormula,
    range,
    phase,
    element,
    desc: raw.desc,
  };
}

function parseAbilityEntry(raw: NamedDescription, index: number): AbilityEntry {
  const lowerName = stripAccents(raw.name.toLowerCase());
  const lowerDesc = stripAccents(raw.desc.toLowerCase());

  let source: AbilityEntry['source'] = 'vocacao';
  if (lowerName.includes('perfil')) source = 'perfil';
  else if (lowerName.includes('lobo') || lowerDesc.includes('parceiro')) source = 'parceiro';
  else if (lowerName.includes('ritual')) source = 'ritual';

  const pdMatch = raw.desc.match(/(?:gasta|gastar|custa|custam|paga|pagar)\s+(?:[^.]*?\s+)?(\d+)\s*PD\b/i);
  const costPd = pdMatch ? Number.parseInt(pdMatch[1], 10) : undefined;

  return {
    id: `hab-${index + 1}-${slugify(raw.name) || 'habilidade'}`,
    name: raw.name,
    source,
    costPd,
    desc: raw.desc,
  };
}

/**
 * Parses an Obsidian PJ note (`tipo: pj`) into a canonical CharacterSheet.
 */
export function parseCharacterMarkdown(
  markdown: string,
  sourceFile?: string
): CharacterSheet | null {
  const { frontmatter, body } = parseFrontmatter(markdown);
  const tipo = stripAccents(asString(frontmatter.tipo).toLowerCase());

  const statblocks = extractStatblocks(body);
  const sb = statblocks.find(
    (b) => parseBoolean(asString(b.player)) === true || tipo === 'pj'
  );

  if (tipo !== 'pj' && !sb) {
    return null;
  }

  const h1Match = body.match(/^#\s+(.+)$/m);
  const name =
    asString(frontmatter.name) ||
    asString(sb?.name) ||
    (h1Match ? h1Match[1].trim() : '');

  if (!name) return null;

  const akaMatch = body.match(/\*\*Também conhecida? como:\*\*\s*([^·\n]+)/i);
  const fmAliases = asStringArray(frontmatter.aliases);
  const alias =
    akaMatch?.[1]?.trim() ||
    fmAliases.find((a) => a.toLowerCase() !== name.toLowerCase() && !a.includes('(')) ||
    undefined;

  const playerName = asString(frontmatter.jogador) || undefined;
  const vocation = asString(frontmatter['vocação'] ?? frontmatter.vocacao) || asString(sb?.papel) || 'Viajante';
  const profile = normalizeProfile(
    asString(frontmatter.perfil) || asString(sb?.elemento) || 'Vigilante'
  );
  const level = asInt(frontmatter['nível'] ?? frontmatter.nivel ?? frontmatter.level ?? sb?.level, 3);
  const pvMax = asInt(frontmatter.pv ?? frontmatter.hp ?? sb?.hp, 14);
  const pdMax = asInt(frontmatter.pd, 14);
  const paMax = asInt(frontmatter.pa ?? frontmatter.ac ?? sb?.ac, 0);

  // Check if an explicit "Estado atual:" line exists (for lossless round-trip export)
  let pvCurrent = pvMax;
  let pdCurrent = pdMax;
  let paCurrent = paMax;
  const liveStateMatch = body.match(
    /\*\*Estado atual:\*\*\s*PV\s*`?(\d+)\/(\d+)`?\s*·\s*PD\s*`?(\d+)\/(\d+)`?\s*·\s*PA\s*`?(\d+)(?:\/(\d+))?`?/i
  );
  if (liveStateMatch) {
    pvCurrent = Number.parseInt(liveStateMatch[1], 10);
    pdCurrent = Number.parseInt(liveStateMatch[3], 10);
    paCurrent = Number.parseInt(liveStateMatch[5], 10);
  }

  const dreadMatch = body.match(/\*\*Dado de pavor:\*\*\s*`?(d(?:20|12|10|8|6|4))`?/i);
  const dreadDie = dreadMatch ? normalizeDieStep(dreadMatch[1]) : null;

  const rawStatus = stripAccents(asString(frontmatter.status, 'ativo').toLowerCase());
  const status: CharacterSheet['status'] =
    rawStatus === 'ferido' || rawStatus === 'moribundo' || rawStatus === 'inativo'
      ? rawStatus
      : 'ativo';

  const rpgpediaUrl =
    asString(frontmatter['ficha rpgpedia'] ?? frontmatter.rpgpedia) || undefined;

  // Attributes
  const rawAttrs = asStringArray(sb?.atributos);
  const attributes: Record<AttributeKey, DieStep> = {
    fisico: normalizeDieStep(rawAttrs[0], 'd6'),
    mente: normalizeDieStep(rawAttrs[1], 'd6'),
    emocao: normalizeDieStep(rawAttrs[2], 'd6'),
  };

  // Skills
  const { skills, aptitudes, crafts } = parseSkillsString(asString(sb?.pericias));

  // Attacks & Abilities
  const attacks = asNamedList(sb?.ataques).map(parseAttackEntry);
  const abilities = asNamedList(sb?.habilidades).map(parseAbilityEntry);

  // Equipment notes from "## Referência rápida de mesa"
  const quickRefSec = sliceSection(body, /## Referência rápida de mesa\n/, /\n## /);
  const equipMatch = quickRefSec.match(/\*\*Equipamento de combate:\*\*\s*(.+)/i);
  const equipmentNotes = equipMatch ? cleanWikiLinks(equipMatch[1]) : '';

  const prepMatch = quickRefSec.match(/\*\*Vantagem de Preparação:\*\*\s*(.+)/i);
  const prepAdvantage = prepMatch ? cleanWikiLinks(prepMatch[1]) : undefined;

  // History / public notes vs secret callouts
  const historySec = sliceSection(body, /## História e notas do mestre\n/, /\n## /);
  const secretCallout = extractCallout(body, 'danger');

  // Remove callout lines from historySec to get publicNotes
  const publicHistoryLines = historySec
    .split('\n')
    .filter((line) => !line.trim().startsWith('>'))
    .join('\n')
    .trim();

  const publicNotes =
    publicHistoryLines && !/^\*Lore e vínculos a preencher\.\*$/i.test(publicHistoryLines)
      ? cleanWikiLinks(publicHistoryLines)
      : '';

  // Embedded cards in the PJ file
  const embeddedCards = extractCardsFromMarkdown(body, sourceFile);
  const assignedCardIds = embeddedCards.map((c) => c.id);

  return {
    id: `pj-${slugify(name)}`,
    name,
    alias,
    playerName,
    profile,
    vocation,
    level,
    tier: inferTier(level),
    status,
    rpgpediaUrl,
    pv: { current: pvCurrent, max: pvMax },
    pd: { current: pdCurrent, max: pdMax },
    pa: { current: paCurrent, max: paMax },
    dreadDie,
    lesionTestsInScene: 0,
    traumaTestsInScene: 0,
    attributes,
    skills,
    aptitudes,
    crafts,
    attacks,
    abilities,
    conditions: [],
    lesions: [],
    traumas: [],
    relations: [],
    clocks: [],
    assignedCardIds,
    cardChargesUsed: {},
    prepAdvantage,
    equipmentNotes,
    publicNotes,
    dmNotes: secretCallout ? undefined : undefined,
    secretNotes: secretCallout ? cleanWikiLinks(secretCallout) : undefined,
    sourceFile,
  };
}

function normalizeThreatRole(rawRole: string, fmRole: string): ThreatRole {
  const combined = stripAccents(`${fmRole} ${rawRole}`.toLowerCase());
  if (combined.includes('invencivel') || combined.includes('forca')) return 'forca-invencivel';
  if (combined.includes('chefe') || combined.includes('boss') || combined.includes('fera')) {
    return 'chefe';
  }
  if (combined.includes('npc')) return 'npc';
  return 'lacaio';
}

/**
 * Parses an Obsidian creature note (`tipo: criatura`) in either modern `statblock`
 * or legacy Caso 1 (`> [!example]`) format.
 */
export function parseThreatMarkdown(
  markdown: string,
  sourceFile?: string
): ThreatEntry | null {
  const { frontmatter, body } = parseFrontmatter(markdown);
  const tipo = stripAccents(asString(frontmatter.tipo).toLowerCase());

  const statblocks = extractStatblocks(body);
  const sb = statblocks.find((b) => {
    const layout = stripAccents(asString(b.layout).toLowerCase());
    return layout.startsWith('op2 - criatura') && parseBoolean(asString(b.player)) !== true;
  });

  if (tipo !== 'criatura' && !sb) {
    return null;
  }

  const h1Match = body.match(/^#\s+(.+)$/m);
  const name = asString(sb?.name) || (h1Match ? h1Match[1].trim() : '');
  if (!name) return null;

  const description = extractCallout(body, 'quote', /descri[çc][ãa]o/i) || undefined;
  const caseName = asString(frontmatter.caso) || undefined;
  const status = asString(frontmatter.status) || undefined;

  const dmNotesParts: string[] = [];
  const scaleSec = sliceSection(body, /## Escala\n/, /\n## /).trim();
  const notesSec = sliceSection(body, /## Notas do mestre\n/, /\n## /).trim();
  if (scaleSec) dmNotesParts.push(`Escala:\n${cleanWikiLinks(scaleSec)}`);
  if (notesSec) dmNotesParts.push(`Notas:\n${cleanWikiLinks(notesSec)}`);
  const dmNotes = dmNotesParts.length > 0 ? dmNotesParts.join('\n\n') : undefined;

  if (sb) {
    const rawAttrs = asStringArray(sb.atributos);
    const element = normalizeElement(asString(sb.elemento) || asString(frontmatter.elemento));
    const role = normalizeThreatRole(asString(sb.papel), asString(frontmatter.papel));
    const level = asInt(sb.nivel, 1);
    const pv = asInt(sb.hp ?? frontmatter.pv, 10);

    return {
      id: `threat-${slugify(name)}`,
      name,
      element,
      role,
      level,
      pv,
      rd: asString(sb.rd, '—'),
      presence: asString(sb.presenca, '—'),
      attributes: {
        fisico: normalizeDieStep(rawAttrs[0], 'd6'),
        mente: normalizeDieStep(rawAttrs[1], 'd4'),
        emocao: normalizeDieStep(rawAttrs[2], 'd4'),
      },
      skillsText: asString(sb.pericias, '—'),
      immunities: asString(sb.imunidades) || undefined,
      oppression: asString(sb.opressao) || undefined,
      description,
      attacks: asNamedList(sb.ataques),
      abilities: asNamedList(sb.habilidades),
      strategy: asNamedList(sb.estrategia),
      legend: asString(sb.lenda) || undefined,
      anchors: asNamedList(sb.ancoras),
      caseName,
      status,
      sourceFile,
      dmNotes,
    };
  }

  // Legacy Caso 1 format (`> [!example] Nome`)
  const exampleBlock = extractCallout(body, 'example');
  const fisico = normalizeDieStep(exampleBlock.match(/\*\*Físico\*\*\s*(d\d+)/i)?.[1], 'd6');
  const mente = normalizeDieStep(exampleBlock.match(/\*\*Mente\*\*\s*(d\d+)/i)?.[1], 'd4');
  const emocao = normalizeDieStep(exampleBlock.match(/\*\*Emoção\*\*\s*(d\d+)/i)?.[1], 'd4');
  const pv = asInt(
    exampleBlock.match(/\*\*PV\*\*\s*(\d+)/i)?.[1] ?? frontmatter.pv,
    10
  );
  const skillsText =
    exampleBlock.match(/\*\*Perícias:\*\*\s*(.+)/i)?.[1]?.trim() || '—';
  const rd =
    exampleBlock.match(/\*\*Redução de dano:\*\*\s*(.+)/i)?.[1]?.trim() || '—';

  const attacks: NamedDescription[] = [];
  for (const m of exampleBlock.matchAll(/^\*\*([^*]+?)\.?\*\*\s*(.+)$/gm)) {
    const label = m[1].trim();
    if (/ataque/i.test(label)) {
      attacks.push({ name: label, desc: cleanWikiLinks(m[2]) });
    }
  }

  const habSec = sliceSection(body, /## Habilidades\n/, /\n## /);
  const abilities: NamedDescription[] = [];
  let presence = '—';
  for (const m of habSec.matchAll(/^- \*\*([^*]+?)\.?\*\*\s*(.+)$/gm)) {
    const abName = m[1].replace(/\.$/, '').trim();
    const abDesc = cleanWikiLinks(m[2]);
    if (/presen[çc]a/i.test(abName)) {
      presence = abDesc;
    }
    abilities.push({ name: abName, desc: abDesc });
  }

  const stratSec = sliceSection(body, /## Estratégia\n/, /\n## /);
  const strategy: NamedDescription[] = [];
  const stratRows = parseMarkdownTableRows(stratSec);
  if (stratRows.length > 0) {
    for (const row of stratRows) {
      if (row.length >= 2) {
        strategy.push({
          name: `Rodada ${row[0]}`,
          desc: cleanWikiLinks(row[1]),
        });
      }
    }
  } else if (stratSec.trim()) {
    strategy.push({ name: 'Tática', desc: cleanWikiLinks(stratSec) });
  }

  const enigmaSec = sliceSection(body, /## Enigma de Medo\n/, /\n## /);
  const legendMatch = enigmaSec.match(/\*\*Lenda[^:]*:\*\*\s*(.+)/i);
  const legend = legendMatch ? cleanWikiLinks(legendMatch[1]) : undefined;
  const anchors: NamedDescription[] = [];
  for (const row of parseMarkdownTableRows(enigmaSec)) {
    if (row.length >= 2) {
      anchors.push({
        name: cleanWikiLinks(row[0]),
        desc: row.slice(1).map(cleanWikiLinks).filter(Boolean).join(' · '),
      });
    }
  }

  const element = normalizeElement(asString(frontmatter.elemento));
  const role = normalizeThreatRole('', asString(frontmatter.papel));

  return {
    id: `threat-${slugify(name)}`,
    name,
    element,
    role,
    level: role === 'chefe' ? 3 : 1,
    pv,
    rd,
    presence,
    attributes: { fisico, mente, emocao },
    skillsText,
    description,
    attacks,
    abilities,
    strategy,
    legend,
    anchors,
    caseName,
    status,
    sourceFile,
    dmNotes,
  };
}

/**
 * Parses an Obsidian Point of Interest note (`tipo: ponto de interesse`) in either
 * modern `statblock` (`OP2 - Ponto de Interesse`) or legacy Caso 1 table format.
 */
export function parsePointOfInterestMarkdown(
  markdown: string,
  sourceFile?: string
): PointOfInterestEntry | null {
  const { frontmatter, body } = parseFrontmatter(markdown);
  const tipo = stripAccents(asString(frontmatter.tipo).toLowerCase());

  const statblocks = extractStatblocks(body);
  const sb = statblocks.find((b) => {
    const layout = stripAccents(asString(b.layout).toLowerCase());
    return layout.includes('ponto de interesse');
  });

  if (tipo !== 'ponto de interesse' && !sb) {
    return null;
  }

  const h1Match = body.match(/^#\s+(.+)$/m);
  const name =
    asString(sb?.nome ?? sb?.name) || (h1Match ? h1Match[1].trim() : '');
  if (!name) return null;

  const caseName = asString(frontmatter.caso) || undefined;

  if (sb) {
    const information: PoiInfoEntry[] = asNamedList(sb.informacoes).map((e) => ({
      name: e.name,
      desc: cleanWikiLinks(e.desc),
      revealed: false,
    }));
    const resources: PoiResourceEntry[] = asNamedList(sb.recursos).map((e) => ({
      name: e.name,
      desc: cleanWikiLinks(e.desc),
      taken: false,
    }));

    return {
      id: `poi-${slugify(caseName ? `${caseName}-${name}` : name)}`,
      name,
      type: 'ponto-de-interesse',
      caseName,
      scene: asString(sb.cena) || asString(frontmatter.cena) || undefined,
      order: asString(sb.ordem) || asString(frontmatter.ordem) || undefined,
      state: asString(sb.estado) || asString(frontmatter.estado) || 'Intacto',
      description: cleanWikiLinks(asString(sb.descricao)),
      related: cleanWikiLinks(asString(sb.relacionados)) || undefined,
      skills: cleanWikiLinks(asString(sb.pericias)),
      solutionPiece:
        cleanWikiLinks(asString(sb.peca_solucao)) ||
        asString(frontmatter['peça da solução']) ||
        undefined,
      challenges: asNamedList(sb.desafios).map((c) => ({
        name: c.name,
        desc: cleanWikiLinks(c.desc),
      })),
      information,
      interactions: asNamedList(sb.interacoes).map((it) => ({
        name: it.name,
        desc: cleanWikiLinks(it.desc),
      })),
      resources,
      context: cleanWikiLinks(asString(sb.contexto)),
      persistentState: cleanWikiLinks(asString(sb.estado_persistente)) || undefined,
      sourceFile,
    };
  }

  // Legacy Caso 1 format
  const headerCallout = extractCallout(body, 'quote', /cabe[çc]alho/i);
  const headerLines = headerCallout.split('\n').filter((l) => l.trim());
  let related: string | undefined;
  const descLines: string[] = [];
  for (const line of headerLines) {
    const relMatch = line.match(/\*\*Pontos visíveis relacionados:\*\*\s*(.+)/i);
    if (relMatch) {
      related = cleanWikiLinks(relMatch[1]);
    } else if (!/^\*\*[^*]+\*\*$/.test(line.trim())) {
      descLines.push(cleanWikiLinks(line));
    }
  }

  const desafiosSec = sliceSection(body, /## Desafios de acesso\n/, /\n## /);
  const challenges: NamedDescription[] = parseMarkdownTableRows(desafiosSec)
    .filter((r) => r.length >= 2)
    .map((r) => ({
      name: `${cleanWikiLinks(r[0])} — ${cleanWikiLinks(r[1])}`,
      desc: r.slice(2).map(cleanWikiLinks).filter((c) => c && c !== '—').join(' · '),
    }));

  const infoSec = sliceSection(body, /## Quadro de informações\n/, /\n## /);
  const skillSet = new Set<string>();
  const information: PoiInfoEntry[] = parseMarkdownTableRows(infoSec)
    .filter((r) => r.length >= 3)
    .map((r) => {
      const skill = cleanWikiLinks(r[0]);
      const dt = cleanWikiLinks(r[1]);
      if (skill) skillSet.add(skill);
      const cond = r[3] ? cleanWikiLinks(r[3]) : '';
      return {
        name: `${skill} ${dt}`.trim(),
        desc: cond ? `${cleanWikiLinks(r[2])} (${cond})` : cleanWikiLinks(r[2]),
        revealed: false,
      };
    });

  const interSec = sliceSection(body, /## Interagir\n/, /\n## /);
  const interactions: NamedDescription[] = parseMarkdownTableRows(interSec)
    .filter((r) => r.length >= 2)
    .map((r) => ({
      name: `Interagir — ${cleanWikiLinks(r[0])}`,
      desc: r.slice(1).map(cleanWikiLinks).filter(Boolean).join(' · '),
    }));

  const resSec = sliceSection(body, /## Recursos e itens\n/, /\n## /);
  const resources: PoiResourceEntry[] = parseMarkdownTableRows(resSec)
    .filter((r) => r.length >= 2)
    .map((r) => ({
      name: cleanWikiLinks(r[0]),
      desc: r.slice(1, 3).map(cleanWikiLinks).filter(Boolean).join(' · '),
      taken: false,
    }));

  const context = cleanWikiLinks(extractCallout(body, 'danger'));
  const persistSec = sliceSection(body, /## Estado persistente\n/, /\n## /);
  const persistentState = persistSec
    ? cleanWikiLinks(persistSec.replace(/^- /gm, '').trim())
    : undefined;

  return {
    id: `poi-${slugify(caseName ? `${caseName}-${name}` : name)}`,
    name,
    type: 'ponto-de-interesse',
    caseName,
    scene: asString(frontmatter.cena) || undefined,
    order: asString(frontmatter.ordem) || undefined,
    state: asString(frontmatter.estado, 'intacto'),
    description: descLines.join(' ').trim(),
    related,
    skills: Array.from(skillSet).join(' · '),
    solutionPiece: asString(frontmatter['peça da solução']) || undefined,
    challenges,
    information,
    interactions,
    resources,
    context,
    persistentState,
    sourceFile,
  };
}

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
