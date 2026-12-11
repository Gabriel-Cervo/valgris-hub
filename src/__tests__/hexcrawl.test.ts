import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import vosgesRaw from '../data/vosges-map.json';
import {
  BASE_TILES,
  getCatalogItem,
  POI_MODELS,
  SPECIAL_MODELS,
  TERRAIN_FEATURES,
} from '../features/hexcrawl/catalog';
import {
  generateHexDisk,
  HEIGHT_STEP_Y,
  heightLevelToY,
  HEX_WIDTH,
  hexDistance,
  hexKey,
  hexToLatLon,
  hexToWorld,
  parseHexKey,
} from '../features/hexcrawl/hexMath';
import { sanitizeHexForPlayer, sanitizeHexMapForPlayer } from '../lib/sanitize';
import type { HexMapData, HexTile } from '../types';

const vosgesMap = vosgesRaw as unknown as HexMapData;
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

describe('Matemática Hexagonal (KayKit Pointy-Top)', () => {
  it('gera a quantidade exata de hexágonos para discos de raio 0..6', () => {
    // Fórmula exata: 1 + 3 * R * (R + 1)
    for (let r = 0; r <= 6; r++) {
      const disk = generateHexDisk(r);
      const expected = 1 + 3 * r * (r + 1);
      expect(disk).toHaveLength(expected);
    }
  });

  it('mantém distância exata de 2.0 unidades entre todos os 6 vizinhos diretos (encaixe KayKit)', () => {
    const center = hexToWorld(0, 0);
    const neighbors = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, -1],
      [-1, 1],
    ];

    for (const [q, r] of neighbors) {
      const pos = hexToWorld(q, r);
      const dist = Math.hypot(pos.x - center.x, pos.z - center.z);
      expect(dist).toBeCloseTo(HEX_WIDTH, 6);
      expect(hexDistance({ q: 0, r: 0 }, { q, r })).toBe(1);
    }
  });

  it('converte ida e volta de hexKey/parseHexKey e calcula heightLevelToY corretamente', () => {
    expect(parseHexKey(hexKey(-3, 4))).toEqual({ q: -3, r: 4 });
    expect(heightLevelToY(0)).toBe(0);
    expect(heightLevelToY(-2)).toBe(0);
    expect(heightLevelToY(4)).toBeCloseTo(4 * HEIGHT_STEP_Y, 6);
  });

  it('mapeia deslocamentos axiais para lat/lon coerentes com a escala em km', () => {
    const centerLat = 49.0445;
    const centerLon = 7.772;
    const east = hexToLatLon(1, 0, centerLat, centerLon, 3);
    const north = hexToLatLon(1, -2, centerLat, centerLon, 3);

    expect(east.lon).toBeGreaterThan(centerLon);
    expect(Math.abs(east.lat - centerLat)).toBeLessThan(0.0001);
    expect(north.lat).toBeGreaterThan(centerLat);
    expect(Math.abs(north.lon - centerLon)).toBeLessThan(0.0001);
  });
});

describe('Sanitização Anti-Spoiler (4 estados de Fog of War + secretNotes)', () => {
  const secretHex: HexTile = {
    q: 1,
    r: -2,
    elevationMeters: 312,
    heightLevel: 2,
    baseTile: 'water',
    baseRotation: 2,
    terrainFeature: 'waterplant_a',
    terrainRotation: 1,
    poiModel: 'mine_blue',
    poiRotation: 3,
    poiScale: 0.85,
    visibility: 'hidden',
    title: 'Cachoeira e Lago',
    description: 'Gruta oculta e Cervo Branco.',
    rumorTitle: 'Águas ao Norte?',
    rumorDescription: 'Som de água caindo ao norte.',
    secretNotes: 'Segredo exclusivo do Mestre: armadilha de Energia na gruta.',
  };

  it('remove 100% dos segredos, notas e terreno real quando visibility = hidden', () => {
    const out = sanitizeHexForPlayer({ ...secretHex, visibility: 'hidden' });
    expect(out.visibility).toBe('hidden');
    expect(out.title).toBe('');
    expect(out.description).toBe('');
    expect(out.poiModel).toBeNull();
    expect(out.terrainFeature).toBeNull();
    expect(out.elevationMeters).toBe(0);
    expect(out.baseTile).toBe('grass');
    expect(out.secretNotes).toBeUndefined();
  });

  it('expõe apenas texto de rumor e terreno sombreado (sem POI nem notas secretas) quando visibility = rumored', () => {
    const out = sanitizeHexForPlayer({ ...secretHex, visibility: 'rumored' });
    expect(out.visibility).toBe('rumored');
    expect(out.title).toBe('Águas ao Norte?');
    expect(out.description).toBe('Som de água caindo ao norte.');
    expect(out.poiModel).toBeNull();
    expect(out.baseTile).toBe('water');
    expect(out.terrainFeature).toBe('waterplant_a');
    expect(out.secretNotes).toBeUndefined();
  });

  it('expõe relevo e natureza mas esconde POI, título e notas secretas quando visibility = terrain', () => {
    const out = sanitizeHexForPlayer({ ...secretHex, visibility: 'terrain' });
    expect(out.visibility).toBe('terrain');
    expect(out.title).toBe('');
    expect(out.description).toBe('');
    expect(out.poiModel).toBeNull();
    expect(out.baseTile).toBe('water');
    expect(out.terrainFeature).toBe('waterplant_a');
    expect(out.secretNotes).toBeUndefined();
  });

  it('expõe todos os dados públicos mas remove secretNotes quando visibility = populated', () => {
    const out = sanitizeHexForPlayer({ ...secretHex, visibility: 'populated' });
    expect(out.visibility).toBe('populated');
    expect(out.title).toBe('Cachoeira e Lago');
    expect(out.poiModel).toBe('mine_blue');
    expect(out.secretNotes).toBeUndefined();
  });

  it('sanitiza o mapa inteiro dos Vosges sem vazar POIs ocultos', () => {
    const playerMap = sanitizeHexMapForPlayer(vosgesMap);
    const byKey = new Map(playerMap.hexes.map((h) => [hexKey(h.q, h.r), h]));

    expect(byKey.get('0,0')?.title).toBe('Castelo de Valgris');
    expect(byKey.get('0,0')?.secretNotes).toBeUndefined();
    expect(byKey.get('-1,1')?.title).toBe('Bosque do Gautier');
    expect(byKey.get('-1,1')?.secretNotes).toBeUndefined();
    expect(byKey.get('0,1')?.visibility).toBe('terrain');
    expect(byKey.get('0,1')?.title).toBe('');
    expect(byKey.get('0,1')?.poiModel).toBeNull();
    expect(byKey.get('0,1')?.secretNotes).toBeUndefined();
    expect(byKey.get('1,-2')?.title).toBe('');
    expect(byKey.get('1,-2')?.poiModel).toBeNull();
    expect(byKey.get('-2,0')?.title).toBe('');
    expect(byKey.get('2,0')?.title).toBe('');
    expect(byKey.get('-1,2')?.title).toBe('');
    expect(byKey.get('-4,4')?.title).toBe('');
    expect(byKey.get('-4,4')?.poiModel).toBeNull();
    expect(byKey.get('4,-4')?.title).toBe('');
    expect(byKey.get('4,-4')?.poiModel).toBeNull();
    expect(byKey.get('-1,-3')?.title).toBe('');
    expect(byKey.get('-1,-3')?.poiModel).toBeNull();
    expect(byKey.get('-2,3')?.title).toBe('');
    expect(byKey.get('-2,3')?.poiModel).toBeNull();
    expect(byKey.get('1,3')?.visibility).toBe('rumored');
    expect(byKey.get('1,3')?.poiModel).toBeNull();
    expect(byKey.get('1,3')?.title).toContain('Ruínas de Monet');
  });
});

describe('Integridade do Catálogo KayKit e Arquivos Físicos em public/models/kaykit/', () => {
  const allCatalogPaths = [
    ...BASE_TILES.map((i) => i.path),
    ...TERRAIN_FEATURES.map((i) => i.path),
    ...POI_MODELS.map((i) => i.path),
    ...Object.values(SPECIAL_MODELS),
  ];

  it('todos os arquivos .gltf, .bin e texturas referenciados existem em public/', () => {
    expect(allCatalogPaths.length).toBeGreaterThan(50);

    for (const relPath of allCatalogPaths) {
      const fullGltf = path.join(PUBLIC_DIR, relPath.replace(/^\//, ''));
      expect(fs.existsSync(fullGltf), `Faltando glTF: ${relPath}`).toBe(true);

      const gltfJson = JSON.parse(fs.readFileSync(fullGltf, 'utf-8')) as {
        buffers?: Array<{ uri?: string }>;
        images?: Array<{ uri?: string }>;
      };
      const dir = path.dirname(fullGltf);

      for (const buf of gltfJson.buffers ?? []) {
        if (buf.uri) {
          expect(fs.existsSync(path.join(dir, buf.uri)), `Faltando .bin para ${relPath}`).toBe(
            true
          );
        }
      }
      for (const img of gltfJson.images ?? []) {
        if (img.uri) {
          expect(fs.existsSync(path.join(dir, img.uri)), `Faltando textura para ${relPath}`).toBe(
            true
          );
        }
      }
    }
  });
});

describe('Integridade do Mapa dos Vosges (src/data/vosges-map.json)', () => {
  it('contém 61 hexágonos (raio 4, 3 km/hex) com todas as peças válidas no catálogo', () => {
    expect(vosgesMap.radius).toBe(4);
    expect(vosgesMap.hexScaleKm).toBe(3);
    expect(vosgesMap.hexes).toHaveLength(61);

    for (const hex of vosgesMap.hexes) {
      expect(getCatalogItem(hex.baseTile), `baseTile inválido: ${hex.baseTile}`).toBeDefined();
      if (hex.terrainFeature) {
        expect(
          getCatalogItem(hex.terrainFeature),
          `terrainFeature inválido: ${hex.terrainFeature}`
        ).toBeDefined();
      }
      if (hex.poiModel) {
        expect(getCatalogItem(hex.poiModel), `poiModel inválido: ${hex.poiModel}`).toBeDefined();
      }
    }
  });

  it('possui os 12 locais da campanha (11 POIs + Encruzilhada) nos setores corretos', () => {
    const byKey = new Map(vosgesMap.hexes.map((h) => [hexKey(h.q, h.r), h]));
    expect(byKey.get('0,0')?.title).toBe('Castelo de Valgris');
    expect(byKey.get('-1,1')?.title).toBe('Bosque do Gautier');
    expect(byKey.get('0,1')?.title).toBe('Encruzilhada de Acesso');
    expect(byKey.get('1,-2')?.title).toBe('Cachoeira e Lago');
    expect(byKey.get('-2,0')?.title).toBe('Bosque do Visco');
    expect(byKey.get('2,0')?.title).toBe('Pomar Velho e Colmeias');
    expect(byKey.get('-1,2')?.title).toBe('Trilha da Caçada');
    expect(byKey.get('-4,4')?.title).toBe('Saint-Benoît-des-Bois');
    expect(byKey.get('4,-4')?.title).toBe('Priorado de Saint-Laurent');
    expect(byKey.get('-1,-3')?.title).toBe('Mina Velha de Ferro');
    expect(byKey.get('-2,3')?.title).toBe('Fazenda Queimada');
    expect(byKey.get('1,3')?.title).toBe('Ruínas de Monet');
  });

  it('aplica as boas práticas de World Design (zero hexes vazios e colinas em degraus >= 2)', () => {
    const byKey = new Map(vosgesMap.hexes.map((h) => [hexKey(h.q, h.r), h]));
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, -1],
      [-1, 1],
    ];

    for (const hex of vosgesMap.hexes) {
      if (!hex.poiModel && hex.baseTile === 'grass') {
        expect(hex.terrainFeature, `Hex (${hex.q},${hex.r}) vazio sem decoração`).toBeTruthy();

        const hasSteepUp = dirs.some(([dq, dr]) => {
          const nb = byKey.get(hexKey(hex.q + dq, hex.r + dr));
          return Boolean(nb && nb.heightLevel - hex.heightLevel >= 2);
        });
        if (hasSteepUp) {
          expect(
            hex.terrainFeature?.startsWith('hills_'),
            `Hex (${hex.q},${hex.r}) junto a degrau >= 2 sem padding hills_*`
          ).toBe(true);
        }
      }
    }
  });
});
