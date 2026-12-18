import { describe, expect, it } from 'vitest';
import { buildQrSvgPath, encodeQrMatrix } from '../lib/qr-svg';

describe('qr-svg', () => {
  it('gera matriz QR válida com padrões localizadores nos 3 cantos', () => {
    const matrix = encodeQrMatrix('https://valgris-hub.vercel.app/?view=player&sheet=pj-louis');
    expect(matrix.version).toBeGreaterThanOrEqual(3);
    expect(matrix.size).toBe(17 + matrix.version * 4);
    expect(matrix.modules.length).toBe(matrix.size * matrix.size);

    const at = (r: number, c: number) => matrix.modules[r * matrix.size + c];
    // Cantos dos 3 finder patterns (7x7: borda externa escura, centro 3x3 escuro)
    for (const [top, left] of [
      [0, 0],
      [0, matrix.size - 7],
      [matrix.size - 7, 0],
    ]) {
      expect(at(top, left)).toBe(true);
      expect(at(top + 3, left + 3)).toBe(true);
      expect(at(top + 1, left + 1)).toBe(false);
    }
    // Módulo escuro fixo (size - 8, 8)
    expect(at(matrix.size - 8, 8)).toBe(true);
  });

  it('gera path SVG com quiet zone e suporta URLs longas com PIN', () => {
    const url = 'https://valgris-hub.vercel.app/c/franca-medieval?view=player&sheet=pj-louis-de-valgris#pin=123456';
    const matrix = encodeQrMatrix(url);
    const svg = buildQrSvgPath(matrix, 2);
    expect(svg.viewBoxSize).toBe(matrix.size + 4);
    expect(svg.path).toMatch(/^M\d+ \d+h1v1h-1z/);
  });
});
