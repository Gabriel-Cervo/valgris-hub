import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarComoMestre, openTab } from './helpers';

/**
 * Acessibilidade das 5 abas (WCAG 2.2 AA, via axe), no desktop e no celular.
 * Pega contraste baixo, alvos de toque abaixo de 24px, rótulos ausentes e afins.
 */
const TABS = ['fichas', 'cartas', 'castelo', 'mapa', 'escudo'] as const;

for (const tab of TABS) {
  test(`aba ${tab} passa no axe (WCAG 2.2 AA)`, async ({ page }) => {
    // Antes do login o app redireciona as duas abas privadas para Fichas.
    const privateTab = tab === 'cartas' || tab === 'escudo';
    await page.goto(privateTab ? '/' : `/?aba=${tab}`);
    await entrarComoMestre(page);
    if (privateTab) {
      await openTab(page, tab === 'cartas' ? 'Cartas' : 'Ferramentas');
      const label = tab === 'cartas' ? 'Modo do módulo Cartas' : 'Seções das Ferramentas';
      await expect(page.getByLabel(label, { exact: true })).toBeVisible();
    }
    await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });
    if (tab === 'mapa') await expect(page.locator('canvas').first()).toBeVisible({ timeout: 30_000 });
    // O mouse fica onde estava "Entrar como Mestre"; o hover gira o botão de baixo (perícia,
    // atributo) por cima do vizinho e o axe acusa alvo encoberto. Mede o estado em repouso.
    await page.mouse.move(0, 0);

    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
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

test('tela de boas-vindas passa no axe (WCAG 2.2 AA)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('dialog', { name: 'Quem está à mesa?' })).toBeVisible({ timeout: 20_000 });
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
});
