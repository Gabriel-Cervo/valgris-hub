import { isRequirementMet } from './castle-requirements';
import type { CardData, ElementType } from '../types/cards';
import type { CastleState } from '../types/castle';
import type { CaseSecret, PointOfInterestEntry, RollTable, SessionNpc, ThreatEntry } from '../types/dm';
import type { CharacterSheet, SkillId } from '../types/sheet';
import { ALL_SKILL_IDS, SKILL_LABELS } from './obsidian-parser';
import { abilityNameWithTrack } from './ability-track';

function escapeYamlString(value: string): string {
  const cleaned = value.replace(/\r\n/g, '\n');
  if (
    cleaned === '' ||
    /[:#"\n[\]{}&*!|>'"%@`]/.test(cleaned) ||
    cleaned.startsWith(' ') ||
    cleaned.endsWith(' ')
  ) {
    return `"${cleaned.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
  }
  return cleaned;
}

function quoteYaml(value: string): string {
  const cleaned = value.replace(/\r\n/g, '\n').replace(/\n+/g, ' ').trim();
  return `"${cleaned.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function elementDisplayName(el: ElementType): string {
  switch (el) {
    case 'sangue':
      return 'Sangue';
    case 'morte':
      return 'Morte';
    case 'conhecimento':
      return 'Conhecimento';
    case 'energia':
      return 'Energia';
    case 'medo':
      return 'Medo';
    default:
      return 'Mundano';
  }
}

function statblockLayoutForElement(el: ElementType): string {
  switch (el) {
    case 'sangue':
      return 'OP2 - Criatura Sangue';
    case 'morte':
      return 'OP2 - Criatura Morte';
    case 'conhecimento':
      return 'OP2 - Criatura Conhecimento';
    case 'energia':
      return 'OP2 - Criatura Energia';
    case 'medo':
      return 'OP2 - Criatura Medo';
    default:
      return 'OP2 - Criatura';
  }
}

/**
 * Strips parentheses from Fantasy Statblocks `name` (per AGENTS.md: parentheses break
 * Fantasy Statblocks CSS `insertRule` selectors).
 */
function sanitizeStatblockName(name: string): string {
  return name.replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
}

function formatSkillsForStatblock(sheet: CharacterSheet): string {
  const parts: string[] = [];

  for (const id of ALL_SKILL_IDS) {
    if (id === 'aptidao') {
      if (sheet.aptitudes.length > 0) {
        const inner = sheet.aptitudes.map((a) => `${a.name} ${a.die}`).join(', ');
        parts.push(`Aptidão (${inner})`);
      }
      continue;
    }
    if (id === 'oficio') {
      if (sheet.crafts.length > 0) {
        const inner = sheet.crafts.map((c) => `${c.name} ${c.die}`).join(', ');
        parts.push(`Ofício (${inner})`);
      }
      continue;
    }
    const die = sheet.skills[id as SkillId];
    if (die && die !== 'd4') {
      parts.push(`${SKILL_LABELS[id]} ${die}`);
    }
  }

  return parts.join(', ');
}

function formatBlockScalar(key: string, text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const lines = trimmed.split(/\r?\n/);
  return [`${key}: >`, ...lines.map((l) => `  ${l.trim()}`)];
}

/**
 * Exports a single CardData as an Obsidian-ready ```card block (Valgris Press format).
 */
export function exportCardToMarkdown(card: CardData): string {
  const lines: string[] = [
    '```card',
    `tipo: ${card.tipo}`,
    `titulo: ${escapeYamlString(card.titulo)}`,
  ];

  if (card.subtitulo) lines.push(`subtitulo: ${escapeYamlString(card.subtitulo)}`);
  lines.push(`elemento: ${card.elemento}`);
  lines.push(`icone: ${card.icone}`);
  if (card.custo) lines.push(`custo: ${escapeYamlString(card.custo)}`);
  if (card.cargas !== undefined) lines.push(`cargas: ${card.cargas}`);
  if (card.cargasUsadas && card.cargasUsadas > 0) {
    lines.push(`cargas_usadas: ${card.cargasUsadas}`);
  }
  if (card.circulo) lines.push(`circulo: ${escapeYamlString(card.circulo)}`);
  if (card.dt) lines.push(`dt: ${escapeYamlString(card.dt)}`);
  if (card.execucao) lines.push(`execucao: ${escapeYamlString(card.execucao)}`);
  if (card.alcance) lines.push(`alcance: ${escapeYamlString(card.alcance)}`);
  if (card.duracao) lines.push(`duracao: ${escapeYamlString(card.duracao)}`);
  if (card.ativa !== undefined) lines.push(`ativa: ${card.ativa}`);
  if (card.beneficio) lines.push(`beneficio: ${escapeYamlString(card.beneficio)}`);
  if (card.preparo) lines.push(`preparo: ${escapeYamlString(card.preparo)}`);
  if (card.relogio !== undefined) lines.push(`relogio: ${card.relogio}`);
  if (card.codigo) lines.push(`codigo: ${escapeYamlString(card.codigo)}`);
  if (card.categoriaCondicao) lines.push(`categoria_condicao: ${card.categoriaCondicao}`);
  if (card.visibility === 'dm_only') lines.push(`visibilidade: dm_only`);
  if (card.hidden) lines.push(`oculto: true`);
  if (card.ownerSheetId) lines.push(`portador: ${escapeYamlString(card.ownerSheetId)}`);
  if (card.efeito) lines.push(`efeito: ${escapeYamlString(card.efeito)}`);
  if (card.flavor) lines.push(`flavor: ${escapeYamlString(card.flavor)}`);
  lines.push(`tamanho: ${card.tamanho}`);
  lines.push('```');

  return lines.join('\n');
}

/**
 * Exports a CardData as a complete Obsidian note following `Template - Item.md` / vault conventions.
 */
export function exportCardNoteToMarkdown(card: CardData, caseName = ''): string {
  const noteType = card.tipo === 'ritual' ? 'ritual' : 'item';
  const lines: string[] = [
    '---',
    `tipo: ${noteType}`,
    'campanha: França Medieval',
    `caso:${caseName ? ` ${caseName}` : ''}`,
    `elemento: ${elementDisplayName(card.elemento)}`,
    `portador:${card.ownerSheetId ? ` ${card.ownerSheetId}` : ''}`,
    'status: ativo',
    '---',
    '',
    `# ${card.titulo}`,
    '',
  ];

  if (card.flavor) {
    lines.push('> [!quote] Aparência', `> ${card.flavor}`, '');
  }

  lines.push('## Efeito mecânico', '');
  if (card.custo) lines.push(`- **Uso / custo:** ${card.custo}`);
  if (card.cargas !== undefined) {
    lines.push(`- **Cargas:** ${card.cargas === 'unico' ? 'Uso único' : card.cargas}`);
  }
  lines.push(`- **Regra:** ${card.efeito}`, '');

  lines.push('## Card imprimível (Valgris Press)', '', exportCardToMarkdown(card));

  return lines.join('\n');
}

/**
 * Exports a CharacterSheet to a complete Obsidian PJ note matching `01 - O Grupo/*.md`.
 */
export function exportSheetToMarkdown(
  sheet: CharacterSheet,
  assignedCards: CardData[] = []
): string {
  const safeName = sanitizeStatblockName(sheet.name);
  const lines: string[] = [
    '---',
    'tipo: pj',
    'campanha: França Medieval',
    `jogador:${sheet.playerName ? ` ${sheet.playerName}` : ''}`,
    `vocação: ${sheet.vocation}`,
    `perfil: ${sheet.profile}`,
    `nível: ${sheet.level}`,
    `pv: ${sheet.pv.max}`,
    `pd: ${sheet.pd.max}`,
    `pa: ${sheet.pa.max}`,
    `status: ${sheet.status}`,
  ];

  if (sheet.rpgpediaUrl) {
    lines.push(`ficha rpgpedia: ${sheet.rpgpediaUrl}`);
  }

  lines.push(
    'statblock: inline',
    `name: ${safeName}`,
    `hp: ${sheet.pv.max}`,
    `ac: ${sheet.pa.max}`,
    `level: ${sheet.level}`,
    'modifier: 0',
    'statblock-link: "#Ficha"'
  );

  if (sheet.alias) {
    lines.push('aliases:', `  - ${sheet.alias}`);
  }

  lines.push('---', '', `# ${sheet.name}`, '');

  const metaParts: string[] = [];
  if (sheet.alias) metaParts.push(`**Também conhecida como:** ${sheet.alias}`);
  metaParts.push(`**Perfil:** ${sheet.profile}`);
  metaParts.push(`**Vocação:** ${sheet.vocation}`);
  metaParts.push(`**Nível:** ${sheet.level}`);
  if (sheet.rpgpediaUrl) {
    metaParts.push(`[Ficha no RPGpedia](${sheet.rpgpediaUrl})`);
  }
  lines.push(metaParts.join(' · '), '', '## Ficha', '', '```statblock');

  lines.push(
    'layout: OP2 - Criatura',
    `name: ${safeName}`,
    'player: true',
    `hp: ${sheet.pv.max}`,
    `ac: ${sheet.pa.max}`,
    `level: ${sheet.level}`,
    'modifier: 0',
    'statblock-link: "#Ficha"',
    `elemento: ${sheet.profile}`,
    `papel: ${sheet.vocation}`,
    `nivel: Nível ${sheet.level}`,
    `rd: "${sheet.pa.max} PA · PD ${sheet.pd.max}"`,
    'atributos:',
    `  - ${sheet.attributes.fisico}`,
    `  - ${sheet.attributes.mente}`,
    `  - ${sheet.attributes.emocao}`,
    `pericias: ${quoteYaml(formatSkillsForStatblock(sheet))}`
  );

  if (sheet.attacks.length > 0) {
    lines.push('ataques:');
    for (const atk of sheet.attacks) {
      lines.push(`  - name: ${quoteYaml(atk.name)}`);
      lines.push(`    desc: ${quoteYaml(atk.desc)}`);
    }
  }

  if (sheet.abilities.length > 0) {
    lines.push('habilidades:');
    for (const hab of sheet.abilities) {
      lines.push(`  - name: ${quoteYaml(abilityNameWithTrack(hab))}`);
      lines.push(`    desc: ${quoteYaml(hab.desc)}`);
    }
  }

  lines.push('```', '', '## Referência rápida de mesa', '');
  if (sheet.equipmentNotes) {
    lines.push(`- **Equipamento de combate:** ${sheet.equipmentNotes}`);
  }
  lines.push(
    `- **Estado atual:** PV \`${sheet.pv.current}/${sheet.pv.max}\` · PD \`${sheet.pd.current}/${sheet.pd.max}\` · PA \`${sheet.pa.current}/${sheet.pa.max}\``
  );
  if (sheet.dreadDie) {
    lines.push(`- **Dado de pavor:** \`${sheet.dreadDie}\``);
  }
  if (sheet.prepAdvantage) {
    lines.push(`- **Vantagem de Preparação:** ${sheet.prepAdvantage}`);
  }

  if (
    sheet.conditions.length > 0 ||
    sheet.lesions.length > 0 ||
    sheet.traumas.length > 0
  ) {
    lines.push('', '## Lesões, traumas e marcas', '');
    for (const c of [...sheet.conditions, ...sheet.lesions, ...sheet.traumas]) {
      lines.push(`- **${c.name}** *(${c.category})*: ${c.effect}`);
    }
  }

  lines.push('', '## História e notas do mestre', '');
  if (sheet.publicNotes) {
    lines.push(sheet.publicNotes);
  } else {
    lines.push('*Lore e vínculos a preencher.*');
  }

  const secretBody = [sheet.secretNotes, sheet.dmNotes].filter(Boolean).join('\n\n');
  if (secretBody) {
    lines.push('', '> [!danger]- Segredo e notas do mestre (somente mestre)');
    for (const secretLine of secretBody.split('\n')) {
      lines.push(`> ${secretLine}`);
    }
  }

  if (assignedCards.length > 0) {
    lines.push('', '## Cards imprimíveis (Valgris Press)');
    for (const card of assignedCards) {
      lines.push('', exportCardToMarkdown(card));
    }
  }

  return lines.join('\n');
}

/**
 * Exports a ThreatEntry to an Obsidian creature note matching `Template - Criatura.md`.
 */
export function exportThreatToMarkdown(threat: ThreatEntry): string {
  const safeName = sanitizeStatblockName(threat.name);
  const elLabel = elementDisplayName(threat.element);
  const layout = statblockLayoutForElement(threat.element);
  const roleLabel =
    threat.role === 'chefe'
      ? 'Chefe'
      : threat.role === 'forca-invencivel'
        ? 'Força Invencível'
        : threat.role === 'npc'
          ? 'NPC'
          : 'Lacaio';

  const lines: string[] = [
    '---',
    'tipo: criatura',
    `elemento: ${elLabel}`,
    `papel: ${threat.role}`,
    `pv: ${threat.pv}`,
    'campanha: França Medieval',
    `caso:${threat.caseName ? ` ${threat.caseName}` : ''}`,
    `status: ${threat.status || 'em preparação'}`,
    '---',
    '',
    `# ${threat.name}`,
    '',
  ];

  if (threat.description) {
    lines.push('> [!quote] Descrição');
    for (const descLine of threat.description.toUpperCase().split('\n')) {
      lines.push(`> ${descLine}`);
    }
    lines.push('');
  }

  lines.push(
    '```statblock',
    `layout: ${layout}`,
    `name: ${safeName}`,
    `elemento: ${elLabel}`,
    `papel: ${roleLabel}`,
    `nivel: Nível ${threat.level}`,
    `hp: ${threat.pv}`,
    `rd: ${quoteYaml(threat.rd || '—')}`,
    `presenca: ${quoteYaml(threat.presence || '—')}`,
    'atributos:',
    `  - ${threat.attributes.fisico}`,
    `  - ${threat.attributes.mente}`,
    `  - ${threat.attributes.emocao}`,
    `pericias: ${quoteYaml(threat.skillsText || '—')}`,
    `imunidades: ${quoteYaml(threat.immunities || '—')}`,
    `opressao: ${quoteYaml(threat.oppression || '—')}`
  );

  if (threat.attacks.length > 0) {
    lines.push('ataques:');
    for (const atk of threat.attacks) {
      lines.push(`  - name: ${quoteYaml(atk.name)}`);
      lines.push(`    desc: ${quoteYaml(atk.desc)}`);
    }
  }

  if (threat.abilities.length > 0) {
    lines.push('habilidades:');
    for (const hab of threat.abilities) {
      lines.push(`  - name: ${quoteYaml(hab.name)}`);
      lines.push(`    desc: ${quoteYaml(hab.desc)}`);
    }
  }

  if (threat.strategy.length > 0) {
    lines.push('estrategia:');
    for (const st of threat.strategy) {
      lines.push(`  - name: ${quoteYaml(st.name)}`);
      lines.push(`    desc: ${quoteYaml(st.desc)}`);
    }
  }

  if (threat.legend) {
    lines.push(`lenda: ${quoteYaml(threat.legend)}`);
  }

  if (threat.anchors.length > 0) {
    lines.push('ancoras:');
    for (const anc of threat.anchors) {
      lines.push(`  - name: ${quoteYaml(anc.name)}`);
      lines.push(`    desc: ${quoteYaml(anc.desc)}`);
    }
  }

  lines.push('```');

  if (threat.dmNotes) {
    lines.push('', '## Notas do mestre', '', threat.dmNotes);
  }

  return lines.join('\n');
}

/**
 * Exports a PointOfInterestEntry to an Obsidian note matching `Template - Ponto de Interesse.md`.
 */
export function exportPoiToMarkdown(poi: PointOfInterestEntry): string {
  const safeName = sanitizeStatblockName(poi.name);
  const lines: string[] = [
    '---',
    'tipo: ponto de interesse',
    'campanha: França Medieval',
    `caso:${poi.caseName ? ` ${poi.caseName}` : ''}`,
    `cena:${poi.scene ? ` ${poi.scene}` : ''}`,
    `ordem:${poi.order ? ` ${poi.order}` : ''}`,
    `estado: ${poi.state || 'intacto'}`,
    `peça da solução:${poi.solutionPiece ? ` ${poi.solutionPiece}` : ''}`,
    '---',
    '',
    `# ${poi.name}`,
    '',
    '```statblock',
    'layout: OP2 - Ponto de Interesse',
    `nome: ${safeName}`,
  ];

  if (poi.scene) lines.push(`cena: ${poi.scene}`);
  if (poi.order) lines.push(`ordem: ${poi.order}`);
  lines.push(`estado: ${poi.state || 'Intacto'}`);
  lines.push(...formatBlockScalar('descricao', poi.description));
  lines.push(`relacionados: ${quoteYaml(poi.related || '—')}`);
  lines.push(`pericias: ${quoteYaml(poi.skills || '—')}`);
  if (poi.solutionPiece) {
    lines.push(`peca_solucao: ${quoteYaml(poi.solutionPiece)}`);
  }

  if (poi.challenges.length > 0) {
    lines.push('desafios:');
    for (const ch of poi.challenges) {
      lines.push(`  - name: ${quoteYaml(ch.name)}`);
      lines.push(`    desc: ${quoteYaml(ch.desc)}`);
    }
  }

  if (poi.information.length > 0) {
    lines.push('informacoes:');
    for (const info of poi.information) {
      lines.push(`  - name: ${quoteYaml(info.name)}`);
      lines.push(`    desc: ${quoteYaml(info.desc)}`);
      if (info.lockedBy) lines.push(`    bloqueada_por: ${quoteYaml(info.lockedBy)}`);
    }
  }

  if (poi.interactions.length > 0) {
    lines.push('interacoes:');
    for (const it of poi.interactions) {
      lines.push(`  - name: ${quoteYaml(it.name)}`);
      lines.push(`    desc: ${quoteYaml(it.desc)}`);
    }
  }

  if (poi.resources.length > 0) {
    lines.push('recursos:');
    for (const res of poi.resources) {
      lines.push(`  - name: ${quoteYaml(res.name)}`);
      lines.push(`    desc: ${quoteYaml(res.desc)}`);
    }
  }

  if (poi.context) {
    lines.push(...formatBlockScalar('contexto', poi.context));
  }
  if (poi.persistentState) {
    lines.push(`estado_persistente: ${quoteYaml(poi.persistentState)}`);
  }

  lines.push('```');
  return lines.join('\n');
}

/**
 * Exports the current CastleState as a clean Obsidian Markdown summary.
 */
export function exportCastleStateToMarkdown(castle: CastleState): string {
  const activeNodes = castle.nodes.filter((n) => n.status === 'active');
  const buildingNodes = castle.nodes.filter((n) => n.status === 'building');
  const availableNodes = castle.nodes.filter((n) => n.status === 'available');
  const lockedNodes = castle.nodes.filter((n) => n.status === 'locked');
  const unknownNodes = castle.nodes.filter((n) => n.status === 'unknown');

  const lines: string[] = [
    '---',
    'tipo: local',
    'campanha: França Medieval',
    'categoria: base',
    'situação: ativo',
    '---',
    '',
    `# ${castle.name}`,
    '',
    `- **Moedas de prata:** ${castle.silver}`,
    `- **Nível de Atenção:** ${castle.attention}`,
    `- **Dado de Suprimento:** \`${castle.supplyDie}\``,
    `- **Membrana:** ${castle.membraneState}`,
    '',
    '## Instalações ativas',
    '',
    '| Ala | Benefício permanente | Vantagem de Preparação |',
    '|---|---|---|',
    ...activeNodes.map(
      (n) =>
        `| **${n.title}**${n.stalled ? ' *(parada: falta repor)*' : ''} | ${n.benefit || n.description} | ${n.prepAdvantage || '—'} |`
    ),
    '',
    '## Instalações disponíveis para restauração',
    '',
    '| Ala | Custo | Benefício |',
    '|---|---|---|',
    ...availableNodes.map((n) => `| **${n.title}** | ${n.costText} | ${n.benefit} |`),
  ];

  if (buildingNodes.length > 0) {
    lines.push(
      '',
      '## Instalações em obra',
      '',
      '| Ala | Falta | Benefício ao concluir |',
      '|---|---|---|',
      ...buildingNodes.map((n) => {
        const missing = (n.requirements ?? [])
          .filter((r) => !isRequirementMet(r, castle.nodes))
          .map((r) => r.label);
        return `| **${n.title}** | ${missing.join(', ') || '—'} | ${n.benefit} |`;
      })
    );
  }

  if (lockedNodes.length > 0) {
    lines.push(
      '',
      '> [!danger]- Alas ainda bloqueadas (somente mestre)',
      ...lockedNodes.map((n) => `> - **${n.title}** (${n.costText}): ${n.benefit}`)
    );
  }

  if (unknownNodes.length > 0) {
    lines.push(
      '',
      '> [!danger]- Melhorias desconhecidas, reveladas por NPCs (somente mestre)',
      ...unknownNodes.map((n) => `> - **${n.title}**${n.resident ? ` (com ${n.resident})` : ''}: ${n.benefit}`)
    );
  }

  return lines.join('\n');
}

/** Bloco ```tabela``` que o `sync:vault` e a importação do Escudo leem de volta. */
export function exportTableToMarkdown(table: RollTable): string {
  const lines = ['```tabela', `nome: ${table.name}`];
  if (table.dice !== 'lista') lines.push(`dado: ${table.dice}`);
  if (table.category) lines.push(`categoria: ${table.category}`);
  if (table.element) lines.push(`elemento: ${table.element}`);
  if (table.region) lines.push(`regiao: ${table.region}`);
  for (const entry of table.entries) {
    const text = entry.text.replace(/\s*\n+\s*/g, ' ');
    if (table.dice === 'lista') {
      lines.push(`- ${text}`);
    } else {
      const range = entry.min === entry.max ? `${entry.min}` : `${entry.min}-${entry.max}`;
      lines.push(`${range}: ${text}`);
    }
  }
  lines.push('```');
  return lines.join('\n');
}

/** Seção de segredos soltos de um caso, no formato lido pelo `sync:vault`. */
export function exportSecretsToMarkdown(secrets: readonly CaseSecret[], caseName?: string): string {
  const lines = ['## Segredos e Pistas Flutuantes', ''];
  if (caseName) lines.splice(1, 0, `<!-- Caso: ${caseName} -->`);
  for (const secret of secrets) {
    const who = secret.revealedTo.length > 0 ? ` *(revelado a ${secret.revealedTo.join(', ')})*` : '';
    const label = secret.title ? `**${secret.title}:** ` : '';
    lines.push(`- [${secret.revealed ? 'x' : ' '}] ${label}${secret.text.replace(/\n+/g, ' ')}${who}`);
  }
  return lines.join('\n');
}

/** NPC guardado na sessão, no formato do `Template - NPC` (vai para `04 - Mundo/Pessoas/`). */
export function exportNpcToMarkdown(npc: SessionNpc): string {
  const lines = [
    '---',
    'tipo: npc',
    'campanha: França Medieval',
    'caso:',
    'local:',
    `papel: ${npc.trade}`,
    'status: vivo',
    '---',
    '',
    `# ${npc.name}`,
    '',
    `**Maneirismo / voz:** ${npc.trait}`,
    '',
    '## Papel na campanha',
    '',
    `- **O que quer:** ${npc.wants}`,
    `- **O que faz sob pressão:** ${npc.underPressure}`,
    '',
    '## O que sabe e o que esconde',
    '',
    '| Assunto | O que diz | O que esconde |',
    '|---|---|---|',
    `| Geral | ${npc.knows} | ${npc.hides} |`,
    '',
    '## Estado persistente',
    '',
    `- ${npc.relationNote?.trim() || 'Criado em mesa; ainda sem mudanças.'}`,
  ];
  return lines.join('\n');
}
