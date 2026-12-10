/** Tipos e utilitários comuns ao Ateliê de impressão. */
export type StudioTabId = 'itens' | 'condicoes' | 'rituais' | 'castelo' | 'mesa';
export type CastleViewMode = 'alas' | 'prancha' | 'ambos';
export type MesaSubTab = 'pocketmod' | 'boatos' | 'tents';

export const STUDIO_TABS: Array<{ id: StudioTabId; label: string; short: string }> = [
  { id: 'itens', label: 'Itens e Consumíveis', short: 'Itens' },
  { id: 'condicoes', label: 'Condições e Traumas', short: 'Condições' },
  { id: 'rituais', label: 'Rituais', short: 'Rituais' },
  { id: 'castelo', label: 'Castelo de Valgris', short: 'Castelo' },
  { id: 'mesa', label: 'Mesa e Bolso', short: 'Mesa' },
];

const pluralRules = new Intl.PluralRules('pt-BR');

export function formatSheetCount(count: number): string {
  return pluralRules.select(count) === 'one'
    ? `${count} folha A4`
    : `${count} folhas A4`;
}
