import { describe, expect, it } from 'vitest';
import { normalizeSearchText, normalizeText, slugify, stripAccents } from '../lib/text';

describe('lib/text', () => {
  it('remove acentos', () => expect(stripAccents('Ação Vigília Ç')).toBe('Acao Vigilia C'));
  it('normalizeText: minúsculas e trim', () => expect(normalizeText('  Sobrevivência ')).toBe('sobrevivencia'));
  it('normalizeSearchText colapsa espaços', () =>
    expect(normalizeSearchText('  Sala   Dos  Espelhos ')).toBe('sala dos espelhos'));
  it('slugify', () => expect(slugify('Ritual: Sangue & Fé!')).toBe('ritual-sangue-fe'));
});
