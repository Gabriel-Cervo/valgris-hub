import { normalizeText } from '../../../lib/text';

export function pluralizePt(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const POI_STATES = ['Intacto', 'Investigado', 'Esgotado'] as const;

export { normalizeText };

export function normalizePoiState(raw: string): string {
  const norm = normalizeText(raw);
  if (norm.includes('esgot')) return 'Esgotado';
  if (norm.includes('investig')) return 'Investigado';
  return 'Intacto';
}
