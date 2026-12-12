/** Utilitários de texto compartilhados (pt-BR): acentos, normalização e slug. */

const COMBINING_MARKS = /[̀-ͯ]/g;

/** Remove diacríticos (á → a, ç → c). */
export function stripAccents(value: string): string {
  return value.normalize('NFD').replace(COMBINING_MARKS, '');
}

/** Sem acento, minúsculas e sem espaços nas pontas. Para comparar rótulos. */
export function normalizeText(value: string): string {
  return stripAccents(value).toLowerCase().trim();
}

/** Como `normalizeText`, mas colapsa espaços internos (busca instantânea). */
export function normalizeSearchText(value: string): string {
  return stripAccents(value).toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Slug seguro: minúsculas, números e hífens. */
export function slugify(value: string): string {
  return stripAccents(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
