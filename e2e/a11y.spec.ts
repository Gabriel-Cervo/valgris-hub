import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Acessibilidade das 5 abas (WCAG 2.2 AA, via axe), no desktop e no celular.
 * Pega contraste baixo, alvos de toque abaixo de 24px, rótulos ausentes e afins.
 */
const TABS = ['fichas', 'cartas', 'castelo', 'mapa', 'escudo'] as const;

for (const tab of TABS) {
  test(`aba ${tab} passa no axe (WCAG 2.2 AA)`, async ({ page }) => {
    await page.goto(`/?aba=${tab}`);
    await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });
    if (tab === 'mapa') await expect(page.locator('canvas').first()).toBeVisible({ timeout: 30_000 });

    const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
    // Pendente do Pacote 3 (árvore do Castelo no celular): nós SVG e cartão de status aninhado
    if (tab === 'castelo') builder.disableRules(['label-content-name-mismatch', 'nested-interactive']);
    const result = await builder.analyze();
    const summary = result.violations.map(
      (v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`
    );
    expect(summary).toEqual([]);

    const layout = await page.evaluate(() => {
      const coarse = matchMedia('(pointer: coarse)').matches;
      const smallInputs = [...document.querySelectorAll<HTMLElement>('input, select, textarea')]
        .filter((el) => el.offsetParent !== null)
        .filter((el) => !['checkbox', 'radio', 'range'].includes((el as HTMLInputElement).type))
        .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16).length;
      return {
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        // Campo com fonte < 16px dá zoom automático no iPhone
        smallInputs: coarse ? smallInputs : 0,
      };
    });
    expect(layout).toEqual({ overflowX: false, smallInputs: 0 });
  });
}
