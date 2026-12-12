import { newId } from '../../../lib/id';
import { normalizeText } from '../../../lib/text';
import { executeOp2Roll, parseDieStep } from '../../../lib/op2-rules';
import type { CombatPhase, DieStep, ElementType, NamedDescription, RollResult, ThreatEntry, ThreatRole } from '../../../types';

export interface ThreatFilters {
  query: string;
  element: ElementType | 'all';
  role: ThreatRole | 'all';
  caseName: string;
}

export interface ParsedAttackDice {
  dice: DieStep[];
  dt?: number;
  damageFormula?: string;
  phase: CombatPhase;
}

export const THREAT_ROLE_LABELS: Record<ThreatRole, string> = {
  lacaio: 'Lacaio',
  chefe: 'Chefe',
  'forca-invencivel': 'Força Invencível',
  npc: 'NPC',
};

export const ELEMENT_STYLE_MAP: Record<
  ElementType,
  { badge: string; border: string; accent: string; text: string }
> = {
  mundano: {
    badge: 'border-line bg-canvas text-ink-secondary',
    border: 'border-line',
    accent: '#968F84',
    text: 'text-ink-secondary',
  },
  sangue: {
    badge: 'border-crimson-line bg-crimson-wash text-crimson-text',
    border: 'border-crimson-line',
    accent: '#d65a6e',
    text: 'text-crimson-text',
  },
  morte: {
    badge: 'border-line-strong bg-canvas text-ink-secondary',
    border: 'border-line-strong',
    accent: '#bfb3a0',
    text: 'text-ink-secondary',
  },
  conhecimento: {
    badge: 'border-brass-line bg-brass-wash text-brass',
    border: 'border-brass-line',
    accent: '#e8b83c',
    text: 'text-brass',
  },
  energia: {
    badge: 'border-valgris-line bg-valgris-wash text-valgris-bright',
    border: 'border-valgris-line',
    accent: '#5a9ec4',
    text: 'text-valgris-bright',
  },
  medo: {
    badge: 'border-line-strong bg-canvas text-ink',
    border: 'border-line-strong',
    accent: '#eee4d2',
    text: 'text-ink',
  },
};

export function filterThreats(threats: ThreatEntry[], filters: ThreatFilters): ThreatEntry[] {
  const q = normalizeText(filters.query);
  return threats.filter((t) => {
    if (filters.element !== 'all' && t.element !== filters.element) return false;
    if (filters.role !== 'all' && t.role !== filters.role) return false;
    if (filters.caseName !== 'all' && (t.caseName || '') !== filters.caseName) return false;
    if (q) {
      const hay = normalizeText(
        `${t.name} ${t.caseName ?? ''} ${t.skillsText} ${t.description ?? ''} ${t.legend ?? ''}`
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Extracts dice pool, DT, damage formula and combat phase from a threat attack entry.
 * Recognizes formats like:
 * - "Teste d6 + d6 · Dano RA + 1."
 * - "Toque que Envelhece (teste d8 + d8 + d4, dano RA + 2)."
 */
export function parseThreatAttackDice(
  attack: NamedDescription,
  threat?: ThreatEntry
): ParsedAttackDice {
  const full = `${attack.name} ${attack.desc}`;
  const lower = normalizeText(full);

  const phase: CombatPhase =
    lower.includes('distancia') ||
    lower.includes('arco') ||
    lower.includes('besta') ||
    lower.includes('disparo') ||
    lower.includes('arremesso')
      ? 'distancia'
      : lower.includes('fase geral')
        ? 'geral'
        : 'corpo-a-corpo';

  // Prefer dice right after "teste" so we don't accidentally grab damage dice like "d4 de absorção"
  const testClauseMatch = attack.desc.match(/teste\s+([^·,.;)]+)/i);
  const searchSource = testClauseMatch ? testClauseMatch[1] : attack.desc.split('·')[0] ?? attack.desc;
  const rawDiceMatches = [...searchSource.matchAll(/\bd(20|12|10|8|6|4)\b/gi)];

  let dice: DieStep[] = rawDiceMatches
    .map((m) => parseDieStep(`d${m[1]}`))
    .slice(0, 4);

  if (dice.length === 0) {
    dice = threat ? [threat.attributes.fisico, 'd6'] : ['d6', 'd6'];
  } else if (dice.length === 1) {
    dice = [dice[0], threat ? threat.attributes.fisico : 'd6'];
  }

  const dtMatch = full.match(/\bDT\s*(\d+)/i);
  const dt = dtMatch ? Number.parseInt(dtMatch[1], 10) : 7;

  const dmgMatch = attack.desc.match(/dano\s+([^·.;)]+)/i);
  const damageFormula = dmgMatch ? dmgMatch[1].trim() : undefined;

  return { dice, dt, damageFormula, phase };
}

export function rollThreatAttack(
  threat: ThreatEntry,
  attack: NamedDescription,
  options?: {
    actorName?: string;
    secret?: boolean;
    dt?: number;
    extraDice?: DieStep[];
  }
): RollResult {
  const parsed = parseThreatAttackDice(attack, threat);
  const dicePool = [...parsed.dice, ...(options?.extraDice ?? [])].slice(0, 4);
  const actorName = options?.actorName || threat.name;
  const label = parsed.damageFormula
    ? `${attack.name} · Dano ${parsed.damageFormula}`
    : attack.name;

  return executeOp2Roll({
    actorName,
    label,
    dice: dicePool,
    dt: options?.dt ?? parsed.dt,
    secret: options?.secret ?? true,
  });
}

export function createEmptyThreat(): ThreatEntry {
  return {
    id: newId('threat-nova'),
    name: '',
    element: 'mundano',
    role: 'lacaio',
    level: 1,
    pv: 10,
    rd: '—',
    presence: '—',
    attributes: { fisico: 'd6', mente: 'd4', emocao: 'd4' },
    skillsText: 'Luta d6, Percepção d6',
    immunities: '—',
    oppression: '—',
    description: '',
    attacks: [
      {
        name: 'Ataque corpo a corpo — Golpe',
        desc: 'Teste d6 + d6 · Dano RA + 1.',
      },
    ],
    abilities: [],
    strategy: [{ name: 'Tática', desc: '' }],
    legend: '',
    anchors: [],
    caseName: '',
    status: 'em preparação',
    dmNotes: '',
  };
}
