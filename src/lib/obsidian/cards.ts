/** Blocos ```card do Obsidian -> cartas do app. */
import type { CardData, CardVisibility, ConditionCategory } from '../../types/cards';
import { CARD_KEY_ALIASES, defaultIconForCard, normalizeCardSize, normalizeCardType, normalizeElement, parseBoolean, parseCargas, slugify, stripAccents, unquote } from './shared';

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
