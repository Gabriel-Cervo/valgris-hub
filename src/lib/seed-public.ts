/**
 * Semente usada no build publicado (`--mode public`).
 *
 * Contém apenas o que um jogador já pode ver (`sanitizeCampaignForPlayer`). Os dados do mestre
 * (ameaças, desafios, contexto, cartas `dm_only`, alas bloqueadas) nunca entram neste pacote.
 * Gerada por `npm run seed:public` a partir de `src/lib/seed-campaign.ts`.
 *
 * Exporta a mesma API de `seed-campaign.ts`; o Vite escolhe um dos dois pelo alias `@campaign-seed`.
 */
import publicSeed from '../data/public-seed.json';
import type { CampaignState, HexMapData, VaultSnapshot } from '../types';

const SEED = publicSeed as unknown as CampaignState;

export function getLoadedVaultSnapshot(): VaultSnapshot | null {
  return null;
}

export function getDefaultVosgesMap(): HexMapData {
  return structuredClone(SEED.hexcrawl);
}

export function createInitialCampaignState(slug = 'franca-medieval'): CampaignState {
  const state = structuredClone(SEED);
  return {
    ...state,
    meta: { ...state.meta, slug, updatedAt: new Date().toISOString() },
  };
}
