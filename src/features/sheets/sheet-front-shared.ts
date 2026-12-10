/** Constantes e utilitários comuns às seções da frente da ficha. */
import type { ProfileType, TierType } from '../../types';

export const PROFILES: ProfileType[] = ['Vigilante', 'Executor', 'Analista'];
export const TIERS: TierType[] = ['iniciante', 'veterano', 'elite', 'lenda'];

export const PHASE_LABELS: Record<string, string> = {
  geral: 'Fase Geral',
  distancia: 'À Distância',
  'corpo-a-corpo': 'Corpo a Corpo',
};

const ptPlural = new Intl.PluralRules('pt-BR');

export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${ptPlural.select(count) === 'one' ? singular : plural}`;
}
