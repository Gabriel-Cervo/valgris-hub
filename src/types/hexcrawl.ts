export type VisibilityState = 'hidden' | 'rumored' | 'terrain' | 'populated';

export type AtmospherePreset = 'sunny' | 'yule' | 'twilight';

export interface AxialCoord {
  q: number;
  r: number;
}

export interface HexTile {
  q: number;
  r: number;
  /** Elevação real em metros (vinda do DEM) */
  elevationMeters: number;
  /** Degrau visual normalizado (0..6) usado na altura 3D */
  heightLevel: number;
  /** ID do tile base no catálogo (ex: grass, water, river_straight, road_straight) */
  baseTile: string;
  /** Rotação do tile base em passos de 60° (0..5) */
  baseRotation: number;
  /** ID da vegetação/relevo natural no catálogo (visível a partir de 'terrain') */
  terrainFeature: string | null;
  /** Rotação da feature de terreno (0..5) */
  terrainRotation: number;
  /** ID da miniatura 3D de POI (visível para jogadores apenas em 'populated') */
  poiModel: string | null;
  /** Rotação da miniatura de POI (0..5) */
  poiRotation: number;
  /** Escala opcional da miniatura de POI */
  poiScale?: number;
  /** Estado atual de Fog of War para os jogadores */
  visibility: VisibilityState;
  /** Nome do local (exibido em 'populated') */
  title: string;
  /** Descrição curta do local (exibida em 'populated') */
  description: string;
  /** Nome opcional exibido quando o hex está em 'rumored' */
  rumorTitle?: string;
  /** Descrição opcional exibida quando o hex está em 'rumored' */
  rumorDescription?: string;
  /** Notas secretas do mestre para este hexágono (removidas na visão pública) */
  secretNotes?: string;
  /** Coordenadas reais opcionais (geradas pelo script de relevo) */
  lat?: number;
  lon?: number;
}

export interface RegionMeta {
  centerLat: number;
  centerLon: number;
  regionName: string;
  elevationSource: string;
  minElevationMeters: number;
  maxElevationMeters: number;
  generatedAt: string;
}

export interface HexMapData {
  version: 1;
  slug: string;
  title: string;
  subtitle: string;
  hexScaleKm: number;
  radius: number;
  atmosphere: AtmospherePreset;
  partyHex: AxialCoord;
  /** Últimos hexes percorridos pelo grupo (rastro visual da jornada no mapa 3D) */
  trail?: AxialCoord[];
  regionMeta?: RegionMeta;
  hexes: HexTile[];
}

export type SyncMode = 'supabase' | 'local';
