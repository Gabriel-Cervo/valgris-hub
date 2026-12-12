import { describe, expect, it } from 'vitest';
// @ts-expect-error plugin PostCSS em .mjs, sem tipos
import { scaleFontSize } from '../../scripts/postcss-text-scale.mjs';
import { DEFAULT_LEGIBILITY, applyLegibility, parseLegibility } from '../lib/legibility';

describe('lib/legibility', () => {
  it('cai no padrão quando o armazenamento tem lixo', () => {
    expect(parseLegibility(null)).toEqual(DEFAULT_LEGIBILITY);
    expect(parseLegibility({ texto: 'gigante', contraste: 3 })).toEqual(DEFAULT_LEGIBILITY);
  });

  it('mantém escolhas válidas e as aplica no elemento raiz', () => {
    const value = parseLegibility({ texto: 'maior', contraste: 'alto' });
    const root = { dataset: {} as Record<string, string> };
    applyLegibility(value, root as unknown as HTMLElement);
    expect(root.dataset).toEqual({ texto: 'maior', contraste: 'alto' });
  });
});

describe('postcss-text-scale', () => {
  it('escala tamanhos absolutos', () => {
    expect(scaleFontSize('13px')).toBe('calc(13px * var(--text-scale, 1))');
    expect(scaleFontSize('clamp(48px,10vw,120px)')).toBe('calc(clamp(48px,10vw,120px) * var(--text-scale, 1))');
    // O piso de 16px dos campos no celular também cresce
    expect(scaleFontSize('max(16px, 1em)')).toBe('calc(max(16px, 1em) * var(--text-scale, 1))');
  });

  it('não mexe no que já é relativo ou calculado', () => {
    for (const value of ['1em', '100%', 'inherit', 'var(--x)', 'calc(13px * var(--text-scale, 1))']) {
      expect(scaleFontSize(value)).toBe(value);
    }
  });
});
