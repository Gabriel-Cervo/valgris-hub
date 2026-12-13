import type { AbilityEntry, CharacterSheet } from '../types';

/**
 * Barra de dons com espaços (ex.: Ímpeto, 5 espaços).
 *
 * O tamanho mora no dom (`AbilityEntry.trackMax`, estrutural, do Mestre). O preenchimento mora em
 * `sheet.cardChargesUsed` com a chave `dom:<id>`: o jogador já pode gravar esse mapa pelo RPC
 * `update_player_sheet_state` (aceita qualquer chave com número >= 0), então não precisa mudar o schema.
 */
export const ABILITY_TRACK_PREFIX = 'dom:';
export const ABILITY_TRACK_MAX = 20;

const SPACES_RE = /(\d{1,2})\s*espa[çc]os?\b/i;

export function abilityTrackKey(abilityId: string): string {
  return `${ABILITY_TRACK_PREFIX}${abilityId}`;
}

export function isAbilityTrackKey(key: string): boolean {
  return key.startsWith(ABILITY_TRACK_PREFIX);
}

/** Lê "5 espaços" do nome do dom (convenção do vault: `Ímpeto (Perfil — 5 espaços)`). */
export function parseAbilityTrackMax(name: string): number | undefined {
  const match = name.match(SPACES_RE);
  if (!match) return undefined;
  const value = Number.parseInt(match[1], 10);
  return value >= 1 && value <= ABILITY_TRACK_MAX ? value : undefined;
}

/** Nome sem o trecho "— N espaços" (a barra já mostra isso). */
export function abilityDisplayName(name: string): string {
  return name
    .replace(/\s*[—–-]\s*\d{1,2}\s*espa[çc]os?\b/i, '')
    .replace(/\s*\(\s*\d{1,2}\s*espa[çc]os?\s*\)/i, '')
    .replace(/\(\s*\)/, '')
    .trim();
}

/** Nome para gravar no vault: garante o "N espaços" para a barra voltar na próxima leitura. */
export function abilityNameWithTrack(ability: Pick<AbilityEntry, 'name' | 'trackMax'>): string {
  if (!ability.trackMax || SPACES_RE.test(ability.name)) return ability.name;
  return `${ability.name} (${ability.trackMax} espaços)`;
}

export function getAbilityTrackFilled(
  sheet: Pick<CharacterSheet, 'cardChargesUsed'>,
  ability: Pick<AbilityEntry, 'id' | 'trackMax'>
): number {
  const max = ability.trackMax ?? 0;
  const raw = sheet.cardChargesUsed?.[abilityTrackKey(ability.id)] ?? 0;
  return Math.max(0, Math.min(max, Math.floor(raw)));
}

/** Clicar no espaço `index` preenche até ele; clicar no último preenchido apaga só ele. */
export function toggleAbilityTrackSlot(filled: number, index: number, max: number): number {
  const target = index + 1;
  const next = filled === target ? index : target;
  return Math.max(0, Math.min(max, next));
}
