import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

// A captura em alta resolução multiplica o custo do WebGL no runner sem GPU.
test.use({ deviceScaleFactor: process.env.PRINT_MAPA ? 2 : 1 });

test('Mapa permite acampar no hex atual e consultar a chegada', async ({ page }, info) => {
  const mobile = info.project.name === 'celular';
  if (!mobile && !process.env.PRINT_MAPA) {
    await page.setViewportSize({ width: 1024, height: 700 });
  }
  if (process.env.PRINT_MAPA) {
    await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
  }
  await page.goto('/?aba=mapa');
  await entrarComoMestre(page);
  await expect(page.locator('canvas').first()).toBeVisible();
  await page.getByRole('button', { name: 'Viagem', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Viagem e calendário' });
  await expect(panel).toBeVisible();
  if (process.env.PRINT_MAPA) {
    await page.mouse.move(0, 0);
    await page.waitForTimeout(3200);
    await page.screenshot({ path: 'docs/design/a3-mapa' + (mobile ? '-celular' : '') + '.png' });
  }
  const supply = panel.getByLabel('Suprimento da viagem');
  const before = await supply.inputValue();
  await panel.getByRole('button', { name: /Acampar/ }).click();
  await expect(supply).toHaveValue(before);
  await expect(panel.getByText(/Dia 2 · Manhã/)).toBeVisible();
  await expect(panel.getByText(/Acampamento em Castelo de Valgris/)).toBeVisible();
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
});
