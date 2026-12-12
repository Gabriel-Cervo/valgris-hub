/** Geração central de ids curtos e legíveis (`prefixo-xxxxxxxx`). */
export function randomSuffix(length = 8): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, length);
  }
  let out = '';
  while (out.length < length) out += Math.random().toString(36).slice(2);
  return out.slice(0, length);
}

export function newId(prefix: string): string {
  return `${prefix}-${randomSuffix()}`;
}
