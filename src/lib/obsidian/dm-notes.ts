/** Notas de criatura e de ponto de interesse -> ameaças e desafios do escudo do mestre. */
import type { NamedDescription, PoiInfoEntry, PoiResourceEntry, PointOfInterestEntry, ThreatEntry, ThreatRole } from '../../types/dm';
import { asInt, asNamedList, asString, asStringArray, cleanWikiLinks, extractCallout, extractStatblocks, normalizeDieStep, normalizeElement, parseBoolean, parseFrontmatter, parseMarkdownTableRows, sliceSection, slugify, stripAccents } from './shared';

export function normalizeThreatRole(rawRole: string, fmRole: string): ThreatRole {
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
    // `bloqueada_por` liga a pista a um desafio de acesso; o asNamedList descarta campos extras
    const lockedByList = (Array.isArray(sb.informacoes) ? sb.informacoes : [])
      .filter((item) => {
        if (typeof item === 'string') return Boolean(item.trim());
        if (!item || typeof item !== 'object') return false;
        const rec = item as Record<string, unknown>;
        return Boolean(
          asString(rec.name || rec.nome || rec.title) ||
            asString(rec.desc || rec.descricao || rec.description)
        );
      })
      .map((item) =>
        item && typeof item === 'object'
          ? asString((item as Record<string, unknown>).bloqueada_por)
          : ''
      );
    const information: PoiInfoEntry[] = asNamedList(sb.informacoes).map((e, i) => ({
      name: e.name,
      desc: cleanWikiLinks(e.desc),
      revealed: false,
      ...(lockedByList[i] ? { lockedBy: lockedByList[i] } : {}),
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
