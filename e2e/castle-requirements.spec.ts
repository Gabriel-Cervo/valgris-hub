import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

test('Castelo: o Mestre marca um requisito da Horta e a ala vira Em obra, sem violações axe', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'celular', 'No celular o Mestre edita pelo painel lateral.');
  await page.goto('/?aba=castelo');
  await entrarComoMestre(page);
  await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });

  await page.getByRole('button', { name: 'Ajustar árvore na tela' }).click();
  await page.screenshot({ path: testInfo.outputPath('castelo-arvore.png') });

  const horta = page.locator('[data-node-id="ala-horta"]');
  await horta.focus();
  await page.keyboard.press('Enter');

  const lista = page.getByTestId('castle-requirements');
  await expect(lista).toBeVisible();
  await expect(lista).toContainText('0 / 4');
  await expect(page.getByTestId('castle-pending-ala')).toContainText('Poço');

  await page.getByTestId('castle-req-req-2').click();
  await expect(lista).toContainText('1 / 4');
  await expect(horta).toHaveAttribute('data-node-status', 'building');

  await page.mouse.move(0, 0);
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);

  await page.screenshot({ path: testInfo.outputPath('castelo-requisitos.png') });
});
