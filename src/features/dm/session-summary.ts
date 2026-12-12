import { buildImprovSections } from '../../lib/session-summary';
import type { CampaignState } from '../../types';

/** Data local AAAA-MM-DD (mesmo padrão das notas de sessão do vault). */
export function localDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function conditionNames(list: { name: string }[]): string {
  return list.map((c) => c.name).filter(Boolean).join(', ');
}

/**
 * Resumo em Markdown para colar no bloco `## 2. Ao Vivo` da nota da sessão no Obsidian.
 * Só registra estado e rolagens do app; o que aconteceu na história quem escreve é o mestre.
 */
export function buildSessionSummaryMarkdown(state: CampaignState, now: Date = new Date()): string {
  const today = localDateKey(now);
  const lines: string[] = [];
  lines.push(`### Registro do Valgris Hub (${today})`, '');

  lines.push('**Personagens ao fim da sessão**', '');
  lines.push('| PJ | PV | PD | Condições | Lesões | Traumas |');
  lines.push('| --- | ---: | ---: | --- | --- | --- |');
  for (const sheet of state.sheets) {
    const name = sheet.alias ? `${sheet.name} (${sheet.alias})` : sheet.name;
    lines.push(
      `| ${name} | ${sheet.pv.current}/${sheet.pv.max} | ${sheet.pd.current}/${sheet.pd.max} | ${
        conditionNames(sheet.conditions) || '—'
      } | ${conditionNames(sheet.lesions) || '—'} | ${conditionNames(sheet.traumas) || '—'} |`
    );
  }
  lines.push('');

  const r = state.resources;
  lines.push(
    // Bálsamos não têm contador: contam pelas cartas de item (Bálsamo de Ervas Secas etc.)
    `**Recursos do grupo:** ${r.silver} moedas de prata${r.medals ? ` · ${r.medals}` : ''}`,
    ''
  );

  const encounter = state.dm?.encounter;
  if (encounter && (encounter.active || encounter.combatants.length > 0)) {
    lines.push(`**Encontro:** ${encounter.name || 'sem nome'} · rodada ${encounter.round}`);
    if (encounter.countdownName) {
      lines.push(
        `- Contagem regressiva: ${encounter.countdownName} ${encounter.countdownCurrent ?? 0}/${encounter.countdownMax ?? 0}`
      );
    }
    for (const c of encounter.combatants.filter((c) => c.kind === 'threat')) {
      const conds = c.conditions.length ? ` · ${c.conditions.join(', ')}` : '';
      lines.push(`- ${c.name}: ${c.pvCurrent}/${c.pvMax} PV${conds}`);
    }
    lines.push('');
  }

  const todayEntries = state.rollHistory.filter((entry) => localDateKey(new Date(entry.timestamp)) === today);
  const rests = todayEntries.filter((entry) => entry.kind === 'rest');
  if (rests.length > 0) {
    lines.push(`**Descansos de hoje (${rests.length})**`, '');
    for (const rest of [...rests].reverse()) {
      const time = new Date(rest.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      lines.push(`- ${time} ${rest.actorName}: ${rest.label}`);
    }
    lines.push('');
  }

  const rolls = todayEntries.filter((entry) => entry.kind !== 'rest');
  if (rolls.length > 0) {
    lines.push(`**Rolagens de hoje (${rolls.length})**`, '');
    for (const roll of [...rolls].reverse()) {
      const time = new Date(roll.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const outcome = roll.isCritSuccess
        ? ' · crítico'
        : roll.isCritFailure
          ? ' · falha crítica'
          : roll.success === true
            ? ' · sucesso'
            : roll.success === false
              ? ' · falha'
              : '';
      const dt = roll.dt ? ` (DT ${roll.dt})` : '';
      const secret = roll.secret ? ' · secreta' : '';
      lines.push(`- ${time} ${roll.actorName}: ${roll.label} = ${roll.total}${dt}${outcome}${secret}`);
    }
    lines.push('');
  }

  for (const section of buildImprovSections(state, now)) {
    lines.push(section, '');
  }

  const notes = state.dm?.sessionNotes?.trim();
  if (notes) {
    lines.push('**Notas do escudo**', '', notes, '');
  }

  return lines.join('\n').trimEnd() + '\n';
}
