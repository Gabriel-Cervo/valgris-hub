import type { AxialCoord } from '../../types';

/**
 * Geometria exata do KayKit Medieval Hexagon Pack:
 * - Orientação: Pointy-top (vértices apontando para +Z e -Z)
 * - Largura horizontal (flat-to-flat em X): 2.0 unidades (min -1, max +1)
 * - Raio externo (center-to-corner em Z): 2 / sqrt(3) ≈ 1.154700538
 * - Topo do tile: y = 0.0; base do tile: y = -1.0
 */
export const HEX_WIDTH = 2.0;
export const HEX_OUTER_RADIUS = 2.0 / Math.sqrt(3);
export const HEX_ROW_SPACING = Math.sqrt(3); // 1.5 * HEX_OUTER_RADIUS
export const HEIGHT_STEP_Y = 0.28;

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function parseHexKey(key: string): AxialCoord {
  const [q, r] = key.split(',').map(Number);
  return { q, r };
}

/**
 * Converte coordenadas axiais (q, r) para posição 3D no plano XZ (Norte = -Z, Leste = +X).
 */
export function hexToWorld(q: number, r: number): { x: number; z: number } {
  const x = HEX_WIDTH * (q + r / 2);
  const z = HEX_ROW_SPACING * r;
  return { x, z };
}

/**
 * Distância em hexágonos entre duas coordenadas axiais.
 */
export function hexDistance(a: AxialCoord, b: AxialCoord): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  const ds = -a.q - a.r - (-b.q - b.r);
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(ds));
}

/**
 * Gera todos os hexágonos de um disco hexagonal de raio R centrado em (0, 0).
 */
export function generateHexDisk(radius: number): AxialCoord[] {
  const coords: AxialCoord[] = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      coords.push({ q, r });
    }
  }
  return coords;
}

/**
 * Converte deslocamento em hexágonos para (lat, lon) aproximados ao redor de um ponto central.
 * Cada unidade de distância entre centros de hexágonos (2.0 em mundo 3D) equivale a `hexScaleKm`.
 */
export function hexToLatLon(
  q: number,
  r: number,
  centerLat: number,
  centerLon: number,
  hexScaleKm: number
): { lat: number; lon: number } {
  const { x, z } = hexToWorld(q, r);
  const eastKm = (x / HEX_WIDTH) * hexScaleKm;
  const northKm = (-z / HEX_WIDTH) * hexScaleKm;

  const latDelta = northKm / 111.32;
  const lonDelta = eastKm / (111.32 * Math.cos((centerLat * Math.PI) / 180));

  return {
    lat: centerLat + latDelta,
    lon: centerLon + lonDelta,
  };
}

export function heightLevelToY(heightLevel: number): number {
  return Math.max(0, heightLevel) * HEIGHT_STEP_Y;
}
