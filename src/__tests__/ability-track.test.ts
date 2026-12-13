import { describe, expect, it } from 'vitest';
import {
  abilityDisplayName,
  abilityNameWithTrack,
  abilityTrackKey,
  getAbilityTrackFilled,
  isAbilityTrackKey,
  parseAbilityTrackMax,
  toggleAbilityTrackSlot,
} from '../lib/ability-track';
import { parseAbilityEntry } from '../lib/obsidian/characters';

describe('barra de espaços dos dons', () => {
  it('lê os espaços do nome no formato do vault', () => {
    expect(parseAbilityTrackMax('Ímpeto (Perfil — 5 espaços)')).toBe(5);
    expect(parseAbilityTrackMax('Fôlego (3 espacos)')).toBe(3);
    expect(parseAbilityTrackMax('Plano Estratégico')).toBeUndefined();
    expect(parseAbilityTrackMax('Absurdo (99 espaços)')).toBeUndefined();
  });

  it('o parser de PJ do vault preenche trackMax', () => {
    const ab = parseAbilityEntry({ name: 'Ímpeto (Perfil — 5 espaços)', desc: 'Preenche 1 espaço ao falhar.' }, 0);
    expect(ab.trackMax).toBe(5);
    expect(ab.source).toBe('perfil');
  });

  it('esconde o "N espaços" do nome exibido e devolve ao exportar', () => {
    expect(abilityDisplayName('Ímpeto (Perfil — 5 espaços)')).toBe('Ímpeto (Perfil)');
    expect(abilityDisplayName('Fôlego (3 espaços)')).toBe('Fôlego');
    expect(abilityNameWithTrack({ name: 'Fôlego', trackMax: 3 })).toBe('Fôlego (3 espaços)');
    expect(abilityNameWithTrack({ name: 'Ímpeto (Perfil — 5 espaços)', trackMax: 5 })).toBe(
      'Ímpeto (Perfil — 5 espaços)'
    );
    expect(abilityNameWithTrack({ name: 'Sorrateiro' })).toBe('Sorrateiro');
  });

  it('guarda o preenchimento em cardChargesUsed com chave dom:', () => {
    const key = abilityTrackKey('hab-1-impeto');
    expect(key).toBe('dom:hab-1-impeto');
    expect(isAbilityTrackKey(key)).toBe(true);
    expect(isAbilityTrackKey('carta-lanca')).toBe(false);
    const ab = { id: 'hab-1-impeto', trackMax: 5 };
    expect(getAbilityTrackFilled({ cardChargesUsed: { [key]: 2 } }, ab)).toBe(2);
    expect(getAbilityTrackFilled({ cardChargesUsed: { [key]: 9 } }, ab)).toBe(5);
    expect(getAbilityTrackFilled({ cardChargesUsed: {} }, ab)).toBe(0);
  });

  it('clicar num espaço preenche até ele; no último preenchido, apaga só ele', () => {
    expect(toggleAbilityTrackSlot(0, 2, 5)).toBe(3);
    expect(toggleAbilityTrackSlot(3, 2, 5)).toBe(2);
    expect(toggleAbilityTrackSlot(3, 0, 5)).toBe(1);
    expect(toggleAbilityTrackSlot(1, 0, 5)).toBe(0);
  });
});
