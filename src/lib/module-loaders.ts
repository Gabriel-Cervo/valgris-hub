import type { AppTab } from '../types';

/**
 * Carregadores das páginas, um chunk cada. O navegador guarda a promessa, então chamar de novo
 * (pré-carga no hover e depois o clique) não baixa duas vezes.
 * Import direto do arquivo da página (não do barrel) para não arrastar o módulo inteiro.
 */
export const MODULE_LOADERS = {
  sheets: () => import('../features/sheets/SheetsPage'),
  cards: () => import('../features/cards/CardsPage'),
  castle: () => import('../features/castle/CastlePage'),
  hexcrawl: () => import('../features/hexcrawl/HexcrawlPage'),
  dm: () => import('../features/dm/DmScreenPage'),
} satisfies Record<AppTab, () => Promise<unknown>>;

/** Começa a baixar uma aba antes do clique (hover, foco ou ociosidade). Erros ficam para o clique. */
export function preloadTab(tab: AppTab): void {
  MODULE_LOADERS[tab]().catch(() => undefined);
}
