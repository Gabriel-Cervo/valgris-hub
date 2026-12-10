export interface AssetCatalogItem {
  id: string;
  label: string;
  category: 'base' | 'terrain' | 'poi';
  group: string;
  path: string;
  yOffset?: number;
  defaultScale?: number;
}

const K = '/models/kaykit';

export const BASE_TILES: AssetCatalogItem[] = [
  // Base
  { id: 'grass', label: 'Campo / Grama', category: 'base', group: 'Terreno', path: `${K}/tiles/base/hex_grass.gltf` },
  { id: 'water', label: 'Lago / Água', category: 'base', group: 'Água', path: `${K}/tiles/base/hex_water.gltf` },

  // Rios (Índice oficial A–L + cruzamentos)
  { id: 'river_a', label: 'Rio Reto (A)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_A.gltf` },
  { id: 'river_a_curvy', label: 'Rio Sinuoso (A)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_A_curvy.gltf` },
  { id: 'river_b', label: 'Rio Curva Aberta 120° (B)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_B.gltf` },
  { id: 'river_c', label: 'Rio Curva Fechada 60° (C)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_C.gltf` },
  { id: 'river_d', label: 'Rio Confluência em Y (D)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_D.gltf` },
  { id: 'river_e', label: 'Rio + Afluente Esq. (E)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_E.gltf` },
  { id: 'river_f', label: 'Rio + Afluente Dir. (F)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_F.gltf` },
  { id: 'river_g', label: 'Rio Enseada / Curva Larga (G)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_G.gltf` },
  { id: 'river_h', label: 'Rio Cruzamento Largo (H)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_H.gltf` },
  { id: 'river_i', label: 'Rio Canal Duplo (I)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_I.gltf` },
  { id: 'river_j', label: 'Baía / Margem Reta (J)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_J.gltf` },
  { id: 'river_k', label: 'Ponta de Terra na Água (K)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_K.gltf` },
  { id: 'river_l', label: 'Lago com Cantos Verdes (L)', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_L.gltf` },
  { id: 'river_crossing_a', label: 'Rio com Estrada A', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_crossing_A.gltf` },
  { id: 'river_crossing_b', label: 'Rio com Estrada B', category: 'base', group: 'Água', path: `${K}/tiles/rivers/hex_river_crossing_B.gltf` },

  // Margens / Costas
  { id: 'coast_a', label: 'Margem de Lago A', category: 'base', group: 'Água', path: `${K}/tiles/coast/hex_coast_A.gltf` },
  { id: 'coast_b', label: 'Margem de Lago B', category: 'base', group: 'Água', path: `${K}/tiles/coast/hex_coast_B.gltf` },
  { id: 'coast_c', label: 'Margem de Lago C', category: 'base', group: 'Água', path: `${K}/tiles/coast/hex_coast_C.gltf` },
  { id: 'coast_d', label: 'Margem de Lago D', category: 'base', group: 'Água', path: `${K}/tiles/coast/hex_coast_D.gltf` },
  { id: 'coast_e', label: 'Margem de Lago E', category: 'base', group: 'Água', path: `${K}/tiles/coast/hex_coast_E.gltf` },

  // Estradas (Índice oficial A–M)
  { id: 'road_a', label: 'Estrada Reta (A)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_A.gltf` },
  { id: 'road_b', label: 'Estrada Curva Aberta 120° (B)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_B.gltf` },
  { id: 'road_c', label: 'Estrada Curva Fechada 60° (C)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_C.gltf` },
  { id: 'road_d', label: 'Bifurcação em Y (D)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_D.gltf` },
  { id: 'road_e', label: 'Junção em T Esq. (E)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_E.gltf` },
  { id: 'road_f', label: 'Junção em T Dir. (F)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_F.gltf` },
  { id: 'road_g', label: 'Curva Tripla (G)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_G.gltf` },
  { id: 'road_h', label: 'Entroncamento 4 Vias (H)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_H.gltf` },
  { id: 'road_i', label: 'Cruzamento Duplo (I)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_I.gltf` },
  { id: 'road_j', label: 'Entroncamento Lateral (J)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_J.gltf` },
  { id: 'road_k', label: 'Encruzilhada 5 Vias (K)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_K.gltf` },
  { id: 'road_l', label: 'Encruzilhada 6 Vias (L)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_L.gltf` },
  { id: 'road_m', label: 'Fim de Estrada / Trilha (M)', category: 'base', group: 'Estradas', path: `${K}/tiles/roads/hex_road_M.gltf` },
];

export const TERRAIN_FEATURES: AssetCatalogItem[] = [
  // Florestas
  { id: 'trees_a_large', label: 'Bosque Denso (Pinheiros)', category: 'terrain', group: 'Florestas', path: `${K}/decoration/nature/trees_A_large.gltf` },
  { id: 'trees_a_medium', label: 'Bosque Médio (Pinheiros)', category: 'terrain', group: 'Florestas', path: `${K}/decoration/nature/trees_A_medium.gltf` },
  { id: 'trees_a_small', label: 'Clareira (Pinheiros)', category: 'terrain', group: 'Florestas', path: `${K}/decoration/nature/trees_A_small.gltf` },
  { id: 'trees_b_large', label: 'Bosque Denso (Carvalhos)', category: 'terrain', group: 'Florestas', path: `${K}/decoration/nature/trees_B_large.gltf` },
  { id: 'trees_b_medium', label: 'Bosque Médio (Carvalhos)', category: 'terrain', group: 'Florestas', path: `${K}/decoration/nature/trees_B_medium.gltf` },
  { id: 'trees_b_small', label: 'Pomar / Árvores Esparsas', category: 'terrain', group: 'Florestas', path: `${K}/decoration/nature/trees_B_small.gltf` },
  { id: 'trees_a_cut', label: 'Corte de Lenha (Pinheiros)', category: 'terrain', group: 'Florestas', path: `${K}/decoration/nature/trees_A_cut.gltf` },
  { id: 'trees_b_cut', label: 'Troncos Cortados (Carvalhos)', category: 'terrain', group: 'Florestas', path: `${K}/decoration/nature/trees_B_cut.gltf` },

  // Colinas
  { id: 'hills_a_trees', label: 'Colinas Arborizadas A', category: 'terrain', group: 'Colinas', path: `${K}/decoration/nature/hills_A_trees.gltf` },
  { id: 'hills_b_trees', label: 'Colinas Arborizadas B', category: 'terrain', group: 'Colinas', path: `${K}/decoration/nature/hills_B_trees.gltf` },
  { id: 'hills_c_trees', label: 'Colinas Arborizadas C', category: 'terrain', group: 'Colinas', path: `${K}/decoration/nature/hills_C_trees.gltf` },
  { id: 'hills_a', label: 'Colinas Abertas A', category: 'terrain', group: 'Colinas', path: `${K}/decoration/nature/hills_A.gltf` },
  { id: 'hills_b', label: 'Colinas Abertas B', category: 'terrain', group: 'Colinas', path: `${K}/decoration/nature/hills_B.gltf` },
  { id: 'hills_c', label: 'Colinas Abertas C', category: 'terrain', group: 'Colinas', path: `${K}/decoration/nature/hills_C.gltf` },
  { id: 'hill_single_a', label: 'Elevação Baixa A', category: 'terrain', group: 'Colinas', path: `${K}/decoration/nature/hill_single_A.gltf` },
  { id: 'hill_single_b', label: 'Elevação Baixa B', category: 'terrain', group: 'Colinas', path: `${K}/decoration/nature/hill_single_B.gltf` },
  { id: 'hill_single_c', label: 'Elevação Baixa C', category: 'terrain', group: 'Colinas', path: `${K}/decoration/nature/hill_single_C.gltf` },

  // Montanhas
  { id: 'mountain_a_trees', label: 'Serra Arborizada A', category: 'terrain', group: 'Montanhas', path: `${K}/decoration/nature/mountain_A_grass_trees.gltf` },
  { id: 'mountain_b_trees', label: 'Serra Arborizada B', category: 'terrain', group: 'Montanhas', path: `${K}/decoration/nature/mountain_B_grass_trees.gltf` },
  { id: 'mountain_c_trees', label: 'Serra Arborizada C', category: 'terrain', group: 'Montanhas', path: `${K}/decoration/nature/mountain_C_grass_trees.gltf` },
  { id: 'mountain_a', label: 'Pico Rochoso A', category: 'terrain', group: 'Montanhas', path: `${K}/decoration/nature/mountain_A.gltf` },
  { id: 'mountain_b', label: 'Pico Rochoso B', category: 'terrain', group: 'Montanhas', path: `${K}/decoration/nature/mountain_B.gltf` },
  { id: 'mountain_c', label: 'Pico Rochoso C', category: 'terrain', group: 'Montanhas', path: `${K}/decoration/nature/mountain_C.gltf` },

  // Detalhes e Água
  { id: 'rock_a', label: 'Rochedo A', category: 'terrain', group: 'Detalhes', path: `${K}/decoration/nature/rock_single_A.gltf` },
  { id: 'rock_b', label: 'Rochedo B', category: 'terrain', group: 'Detalhes', path: `${K}/decoration/nature/rock_single_B.gltf` },
  { id: 'rock_c', label: 'Rochedo C', category: 'terrain', group: 'Detalhes', path: `${K}/decoration/nature/rock_single_C.gltf` },
  { id: 'waterplant_a', label: 'Juncos / Margem A', category: 'terrain', group: 'Água', path: `${K}/decoration/nature/waterplant_A.gltf` },
  { id: 'waterplant_b', label: 'Juncos / Margem B', category: 'terrain', group: 'Água', path: `${K}/decoration/nature/waterplant_B.gltf` },
  { id: 'waterlily_a', label: 'Vitórias-régias / Lago A', category: 'terrain', group: 'Água', path: `${K}/decoration/nature/waterlily_A.gltf` },
  { id: 'waterlily_b', label: 'Vitórias-régias / Lago B', category: 'terrain', group: 'Água', path: `${K}/decoration/nature/waterlily_B.gltf` },
];

export const POI_MODELS: AssetCatalogItem[] = [
  // Castelos e Fortalezas
  { id: 'castle_red', label: 'Castelo (Arenito / Vermelho)', category: 'poi', group: 'Castelos & Torres', path: `${K}/buildings/red/building_castle_red.gltf`, defaultScale: 0.72 },
  { id: 'castle_blue', label: 'Castelo (Azul)', category: 'poi', group: 'Castelos & Torres', path: `${K}/buildings/blue/building_castle_blue.gltf`, defaultScale: 0.72 },
  { id: 'castle_green', label: 'Castelo (Verde)', category: 'poi', group: 'Castelos & Torres', path: `${K}/buildings/green/building_castle_green.gltf`, defaultScale: 0.72 },
  { id: 'castle_yellow', label: 'Castelo (Dourado)', category: 'poi', group: 'Castelos & Torres', path: `${K}/buildings/yellow/building_castle_yellow.gltf`, defaultScale: 0.72 },
  { id: 'tower_a_red', label: 'Torre de Vigia A (Vermelha)', category: 'poi', group: 'Castelos & Torres', path: `${K}/buildings/red/building_tower_A_red.gltf`, defaultScale: 0.85 },
  { id: 'tower_b_blue', label: 'Torre de Vigia B (Azul)', category: 'poi', group: 'Castelos & Torres', path: `${K}/buildings/blue/building_tower_B_blue.gltf`, defaultScale: 0.85 },
  { id: 'tower_base_green', label: 'Torre / Pedra Antiga (Verde)', category: 'poi', group: 'Castelos & Torres', path: `${K}/buildings/green/building_tower_base_green.gltf`, defaultScale: 0.85 },

  // Vilas, Casas e Ofícios
  { id: 'lumbermill_yellow', label: 'Serraria / Carvoeiro (Amarela)', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/yellow/building_lumbermill_yellow.gltf`, defaultScale: 0.85 },
  { id: 'lumbermill_green', label: 'Serraria / Lenha (Verde)', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/green/building_lumbermill_green.gltf`, defaultScale: 0.85 },
  { id: 'home_a_yellow', label: 'Casa de Campo / Pomar (Amarela)', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/yellow/building_home_A_yellow.gltf`, defaultScale: 0.9 },
  { id: 'home_b_red', label: 'Casa de Vila (Vermelha)', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/red/building_home_B_red.gltf`, defaultScale: 0.9 },
  { id: 'home_a_blue', label: 'Casa de Vila (Azul)', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/blue/building_home_A_blue.gltf`, defaultScale: 0.9 },
  { id: 'tavern_red', label: 'Estalagem / Taverna', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/red/building_tavern_red.gltf`, defaultScale: 0.82 },
  { id: 'market_yellow', label: 'Mercado / Feira', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/yellow/building_market_yellow.gltf`, defaultScale: 0.82 },
  { id: 'blacksmith_red', label: 'Forja / Ferreiro', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/red/building_blacksmith_red.gltf`, defaultScale: 0.85 },
  { id: 'windmill_yellow', label: 'Moinho de Vento', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/yellow/building_windmill_yellow.gltf`, defaultScale: 0.85 },
  { id: 'watermill_blue', label: 'Moinho d’Água / Margem', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/blue/building_watermill_blue.gltf`, defaultScale: 0.85 },
  { id: 'grain_field', label: 'Lavoura / Pomar Dourado', category: 'poi', group: 'Vilas & Ofícios', path: `${K}/buildings/neutral/building_grain.gltf`, defaultScale: 0.95 },

  // Religião, Ruínas & Exploração
  { id: 'church_blue', label: 'Capela / Abadia (Azul)', category: 'poi', group: 'Ruínas & Marcos', path: `${K}/buildings/blue/building_church_blue.gltf`, defaultScale: 0.85 },
  { id: 'church_yellow', label: 'Capela / Abadia (Dourada)', category: 'poi', group: 'Ruínas & Marcos', path: `${K}/buildings/yellow/building_church_yellow.gltf`, defaultScale: 0.85 },
  { id: 'ruins_destroyed', label: 'Ruínas Destruídas', category: 'poi', group: 'Ruínas & Marcos', path: `${K}/buildings/neutral/building_destroyed.gltf`, defaultScale: 0.95 },
  { id: 'mine_blue', label: 'Gruta / Mina na Rocha (Azul)', category: 'poi', group: 'Ruínas & Marcos', path: `${K}/buildings/blue/building_mine_blue.gltf`, defaultScale: 0.88 },
  { id: 'mine_red', label: 'Mina Ocupada / Rocha (Vermelha)', category: 'poi', group: 'Ruínas & Marcos', path: `${K}/buildings/red/building_mine_red.gltf`, defaultScale: 0.88 },
  { id: 'well_blue', label: 'Fonte / Poço Sagrado', category: 'poi', group: 'Ruínas & Marcos', path: `${K}/buildings/blue/building_well_blue.gltf`, defaultScale: 0.95 },
  { id: 'archery_green', label: 'Campo de Caça (Verde)', category: 'poi', group: 'Ruínas & Marcos', path: `${K}/buildings/green/building_archeryrange_green.gltf`, defaultScale: 0.85 },
  { id: 'tent_camp', label: 'Acampamento / Tenda', category: 'poi', group: 'Ruínas & Marcos', path: `${K}/decoration/props/tent.gltf`, defaultScale: 1.45 },
  { id: 'pagan_grove', label: 'Bosque Antigo (Carvalho Cortado)', category: 'poi', group: 'Ruínas & Marcos', path: `${K}/decoration/nature/trees_B_cut.gltf`, defaultScale: 1.08 },
  { id: 'bridge_stone', label: 'Ponte de Pedra', category: 'poi', group: 'Ruínas & Marcos', path: `${K}/buildings/neutral/building_bridge_A.gltf`, defaultScale: 0.9 },
];

export const SPECIAL_MODELS = {
  pedestal: `${K}/tiles/base/hex_grass_bottom.gltf`,
  cloudBig: `${K}/decoration/nature/cloud_big.gltf`,
  cloudSmall: `${K}/decoration/nature/cloud_small.gltf`,
  partyFlag: `${K}/decoration/props/flag_red.gltf`,
};

const ALL_ITEMS = [...BASE_TILES, ...TERRAIN_FEATURES, ...POI_MODELS];
const CATALOG_MAP = new Map(ALL_ITEMS.map((item) => [item.id, item]));

export function getCatalogItem(id: string | null | undefined): AssetCatalogItem | undefined {
  if (!id) return undefined;
  return CATALOG_MAP.get(id);
}
