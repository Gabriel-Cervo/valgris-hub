import { describe, expect, it } from 'vitest';
import { normalizeSearchText, normalizeText, slugify, stripAccents } from '../lib/text';

describe('lib/text', () => {
  it('remove acentos', () => expect(stripAccents('Ação Vigília Ç')).toBe('Acao Vigilia C'));
  it('normalizeText: minúsculas e trim', () => expect(normalizeText('  Sobrevivência ')).toBe('sobrevivencia'));
  it('normalizeSearchText colapsa espaços', () =>
    expect(normalizeSearchText('  Sala   Dos  Espelhos ')).toBe('sala dos espelhos'));
  it('slugify', () => expect(slugify('Ritual: Sangue & Fé!')).toBe('ritual-sangue-fe'));
});

import { newId } from '../lib/id';

describe('lib/id', () => {
  it('prefixo + sufixo, sem colisão em lote', () => {
    const ids = new Set(Array.from({ length: 2000 }, () => newId('x')));
    expect(ids.size).toBe(2000);
    expect([...ids][0]).toMatch(/^x-[a-z0-9]{8}$/);
  });
});

import { clamp } from '../lib/math';

describe('lib/math', () => {
  it('clamp', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
  });
});
