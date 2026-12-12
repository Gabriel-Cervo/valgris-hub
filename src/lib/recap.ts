import type { CampaignMeta } from '../types';

/**
 * O "Na última sessão…" que o jogador lê: o escrito no app, a menos que o vault traga um trecho
 * marcado de data posterior à publicação dele.
 */
export function pickRecap(meta: CampaignMeta): string | undefined {
  const { recap, vaultRecap } = meta;
  if (!vaultRecap) return recap?.text;
  if (!recap) return vaultRecap.text;
  return recap.updatedAt.slice(0, 10) >= vaultRecap.date ? recap.text : vaultRecap.text;
}
