/** Notas de PJ (tipo: pj) -> fichas OP2. */
import type { NamedDescription } from '../../types/dm';
import type { AbilityEntry, AttackEntry, AttributeKey, CharacterSheet, DieStep, ProfileType, SkillId, SkillSpecialization, TierType } from '../../types/sheet';
import { ALL_SKILL_IDS, DIE_ORDER, SKILL_NAME_MAP, asInt, asNamedList, asString, asStringArray, cleanWikiLinks, extractCallout, extractStatblocks, normalizeDieStep, normalizeElement, parseBoolean, parseFrontmatter, sliceSection, slugify, stripAccents } from './shared';
import { extractCardsFromMarkdown } from './cards';
import { parseAbilityTrackMax } from '../ability-track';

export function splitOutsideParens(input: string): string[] {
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

export function inferTier(level: number): TierType {
  if (level <= 3) return 'iniciante';
  if (level <= 6) return 'veterano';
  if (level <= 9) return 'elite';
  return 'lenda';
}

export function normalizeProfile(raw: string): ProfileType {
  const norm = stripAccents(raw.trim().toLowerCase());
  if (norm === 'executor') return 'Executor';
  if (norm === 'analista') return 'Analista';
  return 'Vigilante';
}

export function parseAttackEntry(raw: NamedDescription, index: number): AttackEntry {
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

export function parseAbilityEntry(raw: NamedDescription, index: number): AbilityEntry {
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
    trackMax: parseAbilityTrackMax(raw.name),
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
