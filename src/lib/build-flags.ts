/**
 * `true` no build publicado (`vite build --mode public`, usado por `npm run build` e pela Vercel).
 * Nesse build o pacote carrega só a semente pública (`src/data/public-seed.json`): os dados do
 * mestre ficam fora do JavaScript e chegam apenas pelo Supabase, com a chave do mestre.
 */
export const IS_PUBLIC_BUILD = import.meta.env.MODE === 'public';
