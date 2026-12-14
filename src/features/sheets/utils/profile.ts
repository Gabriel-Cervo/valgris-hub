import { clamp } from '../../../lib/math';
import type { AttributeKey, CharacterSheet, ProfileType } from '../../../types';

/** Cor única de destaque (`--main`) por atribuição no design Zine do Fim (v5). */
export const PROFILE_ACCENTS: Record<ProfileType, string> = {
  Vigilante: '#6bbd7a',
  Executor: '#d65a6e',
  Analista: '#5a9ec4',
};

export const ATTR_COLOR: Record<AttributeKey, string> = {
  fisico: 'var(--z-app-2)',
  mente: 'var(--z-mind)',
  emocao: 'var(--status-ok)',
};

export function screenAccent(profile: ProfileType | string | undefined): string {
  if (profile === 'Executor') return 'var(--z-app-2)';
  if (profile === 'Analista') return 'var(--z-mind)';
  return 'var(--status-ok)';
}

export function profileAccent(profile: ProfileType | string | undefined): string {
  if (!profile) return PROFILE_ACCENTS.Vigilante;
  const key = profile as ProfileType;
  return PROFILE_ACCENTS[key] ?? PROFILE_ACCENTS.Vigilante;
}

/** Converte nível (1..20) para algarismo romano em minúsculas (ex.: 3 → "iii"). */
export function toRoman(n: number): string {
  const num = clamp(Math.floor(n), 1, 39);
  const table: ReadonlyArray<readonly [number, string]> = [
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let rest = num;
  let out = '';
  for (const [val, sym] of table) {
    while (rest >= val) {
      out += sym;
      rest -= val;
    }
  }
  return out;
}

/**
 * Iniciais gravadas para o selo/monograma do personagem.
 */
export function getCharacterMonogram(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !['de', 'da', 'do', 'dos', 'das'].includes(w.toLowerCase()));
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

/* ==========================================================================
   RETRATO REATIVO, DESCANSO OP2, LEMBRETE DE CONDIÇÕES E CONJURAÇÃO
   ========================================================================== */

export type PortraitVitalState = 'morrendo' | 'machucado' | 'perturbado' | 'estavel';

export const VITAL_STATE_LABELS: Record<PortraitVitalState, string> = {
  morrendo: 'Morrendo',
  machucado: 'Machucado',
  perturbado: 'Perturbado',
  estavel: 'Estável',
};

/**
 * Classifica o estado visual reativo do retrato a partir de PV e PD atuais.
 * Prioridade: Morrendo (PV <= 0) > Machucado (PV <= 50%) > Perturbado (PD <= 35%) > Estável.
 */
export function getSheetVitalState(sheet: Pick<CharacterSheet, 'pv' | 'pd'>): PortraitVitalState {
  if (sheet.pv.current <= 0) return 'morrendo';
  if (sheet.pv.max > 0 && sheet.pv.current <= sheet.pv.max * 0.5) return 'machucado';
  if (sheet.pd.max > 0 && sheet.pd.current <= sheet.pd.max * 0.35) return 'perturbado';
  return 'estavel';
}

/**
 * Total de marcas ativas (condições + lesões + traumas) para a Barra de Grupo.
 */
export function getSheetActiveMarksCount(
  sheet: Pick<CharacterSheet, 'conditions' | 'lesions' | 'traumas'>
): number {
  return sheet.conditions.length + sheet.lesions.length + sheet.traumas.length;
}
