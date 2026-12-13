import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

/** Texto "Maior" + contraste alto: aumenta de verdade, fica guardado e não cria rolagem horizontal. */
test('legibilidade aumenta o texto, persiste e não estoura a largura', async ({ page }) => {
  await page.goto('/?aba=fichas');
  await entrarComoMestre(page);
  const heading = page.getByRole('heading', { name: 'perícias' });
  await expect(heading).toBeVisible({ timeout: 20_000 });
  const size = () => heading.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const before = await size();

  if ((page.viewportSize()?.width ?? 1280) < 768) {
    await page.getByRole('button', { name: 'Mais', exact: true }).click();
    await page.getByRole('button', { name: 'Legibilidade' }).click();
  } else {
    await page.getByRole('button', { name: 'Acessibilidade' }).click();
  }
  const dialog = page.getByRole('dialog', { name: 'legibilidade' });
  await dialog.getByRole('group', { name: 'Tamanho do texto' }).getByRole('button', { name: 'Maior' }).click();
  await dialog.getByRole('group', { name: 'Contraste' }).getByRole('button', { name: 'Alto' }).click();
  await dialog.getByRole('button', { name: 'Fechar (Esc)' }).click();
  expect(await size()).toBeCloseTo(before * 1.3, 0);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-texto', 'maior');
  await expect(page.locator('html')).toHaveAttribute('data-contraste', 'alto');

  for (const tab of ['fichas', 'cartas', 'castelo', 'escudo']) {
    await page.goto(`/?aba=${tab}`);
    await expect(page.locator('#main-content')).toBeVisible();
    await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `rolagem horizontal em ${tab}`).toBeLessThanOrEqual(1);
  }
});
