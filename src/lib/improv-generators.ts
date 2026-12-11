/** Geradores compostos do Improviso: NPC na hora e lugar com nome e detalhes. */
import type { RollTable, SessionNpc } from '../types/dm';
import { rollSingleDie } from './op2-rules';
import { FACTORY_TABLES, TABLE_IDS, findTable } from './factory-tables';
import { rollDistinct, rollTable, type DieRoller } from './roll-tables';

export type NpcDraft = Omit<SessionNpc, 'id' | 'savedAt'>;

export type NpcField = 'name' | 'trade' | 'trait' | 'wants' | 'knows' | 'hides' | 'underPressure';

export const NPC_FIELD_LABELS: Record<NpcField, string> = {
  name: 'Nome',
  trade: 'Ofício',
  trait: 'Voz ou gesto',
  wants: 'O que quer',
  knows: 'O que sabe',
  hides: 'O que esconde',
  underPressure: 'O que faz sob pressão',
};

const FIELD_TABLE: Record<Exclude<NpcField, 'name'>, string> = {
  trade: TABLE_IDS.npcOficio,
  trait: TABLE_IDS.npcTraco,
  wants: TABLE_IDS.npcQuer,
  knows: TABLE_IDS.npcSabe,
  hides: TABLE_IDS.npcEsconde,
  underPressure: TABLE_IDS.npcPressao,
};

function pick(tables: readonly RollTable[], id: string, roller?: DieRoller): string {
  const table = findTable(tables, id) ?? FACTORY_TABLES.find((t) => t.id === id);
  if (!table) return '';
  return rollTable(table, roller).text;
}

export type NameGender = 'qualquer' | 'masculino' | 'feminino';

export function rollName(
  tables: readonly RollTable[],
  gender: NameGender = 'qualquer',
  roller?: DieRoller
): string {
  const male = gender === 'masculino' || (gender === 'qualquer' && (roller ?? rollSingleDie)(2) === 1);
  const given = pick(tables, male ? TABLE_IDS.nomesMasculinos : TABLE_IDS.nomesFemininos, roller);
  const family = pick(tables, TABLE_IDS.sobrenomes, roller);
  return [given, family].filter(Boolean).join(' ');
}

export function generateNpc(
  tables: readonly RollTable[],
  gender: NameGender = 'qualquer',
  roller?: DieRoller
): NpcDraft {
  return {
    name: rollName(tables, gender, roller),
    trade: pick(tables, FIELD_TABLE.trade, roller),
    trait: pick(tables, FIELD_TABLE.trait, roller),
    wants: pick(tables, FIELD_TABLE.wants, roller),
    knows: pick(tables, FIELD_TABLE.knows, roller),
    hides: pick(tables, FIELD_TABLE.hides, roller),
    underPressure: pick(tables, FIELD_TABLE.underPressure, roller),
  };
}

/** Rerrola só uma linha do NPC, sem repetir o texto atual quando a tabela tem outras opções. */
export function rerollNpcField(
  tables: readonly RollTable[],
  npc: NpcDraft,
  field: NpcField,
  roller?: DieRoller
): NpcDraft {
  if (field === 'name') return { ...npc, name: rollName(tables, 'qualquer', roller) };
  for (let i = 0; i < 8; i++) {
    const next = pick(tables, FIELD_TABLE[field], roller);
    if (next && next !== npc[field]) return { ...npc, [field]: next };
  }
  return npc;
}

export interface PlaceDraft {
  name: string;
  details: string[];
}

export function generatePlace(tables: readonly RollTable[], roller?: DieRoller): PlaceDraft {
  const kind = pick(tables, TABLE_IDS.lugarTipo, roller);
  const label = pick(tables, TABLE_IDS.lugarNome, roller);
  const detailsTable =
    findTable(tables, TABLE_IDS.lugarDetalhes) ?? FACTORY_TABLES.find((t) => t.id === TABLE_IDS.lugarDetalhes);
  const details = detailsTable ? rollDistinct(detailsTable, 3, roller).map((r) => r.text) : [];
  return { name: [kind, label].filter(Boolean).join(' '), details };
}

export function npcToMarkdown(npc: NpcDraft): string {
  return [
    `### ${npc.name}`,
    `- **Ofício:** ${npc.trade}`,
    `- **Voz ou gesto:** ${npc.trait}`,
    `- **O que quer:** ${npc.wants}`,
    `- **O que sabe:** ${npc.knows}`,
    `- **O que esconde:** ${npc.hides}`,
    `- **O que faz sob pressão:** ${npc.underPressure}`,
  ].join('\n');
}
