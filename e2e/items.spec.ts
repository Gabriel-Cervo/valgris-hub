import { expect, test } from '@playwright/test';
import { entrarComoMestre, openTab } from './helpers';

test('itens da galeria exibem o efeito completo', async ({ page }, info) => {
  await page.goto('/');
  await entrarComoMestre(page);
  await openTab(page, 'Cartas');
  const buttons = page.getByRole('button', { name: 'Inspecionar', exact: true });
  await expect(buttons.first()).toBeVisible();
  const balm = page.locator('.codex-page').filter({ hasText: 'Bálsamo de Ervas Secas' });
  await expect(balm).toHaveCount(1);
  await expect(page.locator('.codex-page').filter({ hasText: 'Bálsamo de Confrei' })).toHaveCount(0);
  await expect(balm.locator('.codex-meta').first()).toContainText('1 ação');
  await expect(balm.locator('.codex-foot')).toContainText('Mundano');
  await expect(balm.locator('.codex-uses i')).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
  const faces = page.locator('.codex-page');
  await expect
    .poll(() =>
      faces.evaluateAll((nodes) =>
        nodes.every((n) => Math.abs(n.clientHeight - (n.clientWidth * 88) / 63) < 2)
      )
    )
    .toBe(true);
  if (process.env.PRINT_ITENS && info.project.name === 'desktop') {
    await page.screenshot({ path: 'docs/design/a3-cartas.png' });
  }
  for (const [index, button] of (await buttons.all()).entries()) {
    await button.click();
    const body = page.getByRole('dialog').locator('[data-card-body]');
    await expect(body.locator('.codex-effect')).not.toBeEmpty();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await body.evaluate((n) => n.scrollHeight - n.clientHeight),
      await body.innerText()
    ).toBeLessThanOrEqual(1);
    if (index === 0 && process.env.PRINT_ITENS && info.project.name === 'desktop') {
      await page.screenshot({ path: 'docs/design/a3-carta-modal.png' });
    }
    const dialog = page.getByRole('dialog');
    const paper = await body.locator('..').evaluate((n) => getComputedStyle(n).backgroundColor);
    await dialog.getByRole('button', { name: 'Virar para o verso elemental' }).click();
    const back = dialog.getByRole('button', { name: 'Mostrar frente da carta' });
    await expect(back.locator('.texto-fixo').first()).toHaveCSS('background-color', paper);
    if (index === 0 && process.env.PRINT_ITENS && info.project.name === 'desktop') {
      await back.locator('.texto-fixo').first().screenshot({ path: 'docs/design/a3-carta-verso.png' });
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(body).toHaveCount(0);
  }
});

test('Ateliê imprime os itens inteiros com cargas em branco', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'O Ateliê usa a tela de computador.');
  await page.goto('/');
  await entrarComoMestre(page);
  await openTab(page, 'Cartas');
  const count = await page.locator('.codex-page').count();
  expect(count).toBeGreaterThan(0);
  await page.getByRole('tab', { name: 'Ateliê A4' }).click();
  const faces = page.locator('.a4-sheet .codex-page');
  await expect(faces).toHaveCount(count);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.fonts.ready);
  await expect(faces.first()).toBeVisible();
  await expect
    .poll(() =>
      faces.evaluateAll((nodes) =>
        nodes
          .filter(
            (n) =>
              !n.clientHeight ||
              n.scrollHeight > n.clientHeight + 1 ||
              n.scrollWidth > n.clientWidth + 1
          )
          .map((n) => n.querySelector('.codex-title')?.textContent)
      )
    )
    .toEqual([]);
  await expect(faces.locator('.codex-uses i').first()).toBeVisible();
  await expect(faces.locator('.codex-uses .bg-z-black')).toHaveCount(0);
});
