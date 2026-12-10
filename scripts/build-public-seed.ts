/**
 * Gera `src/data/public-seed.json`: o estado inicial da campanha já sanitizado para jogadores.
 * Roda com `vite-node` (precisa do `import.meta.glob` usado por `seed-campaign.ts`).
 *
 *   npm run seed:public
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createInitialCampaignState } from '../src/lib/seed-campaign';
import { sanitizeCampaignForPlayer } from '../src/lib/sanitize';

const outPath = fileURLToPath(new URL('../src/data/public-seed.json', import.meta.url));
const publicState = sanitizeCampaignForPlayer(createInitialCampaignState());
publicState.rollHistory = [];
publicState.meta.updatedAt = publicState.meta.vaultSyncedAt ?? '';

writeFileSync(outPath, `${JSON.stringify(publicState, null, 2)}\n`, 'utf8');
console.log(
  `public-seed.json: ${publicState.sheets.length} fichas, ${publicState.cards.length} cartas, ` +
    `${publicState.castle.nodes.length} alas (dados do mestre removidos).`
);
