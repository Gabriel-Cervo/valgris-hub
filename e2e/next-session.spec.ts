import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

test('mestre marca a sessão, jogador confirma e o mestre vê', async ({ page, context }) => {
  await page.goto('/?aba=fichas');
  await entrarComoMestre(page);
  await page.getByRole('button', { name: 'Marcar data' }).click();
  await page.getByLabel('Data e hora').fill('2099-03-07T19:30');
  await page.getByRole('button', { name: 'Salvar data' }).click();
  await expect(page.getByRole('list', { name: 'Presenças' })).toContainText('Louis: Sem resposta');

  await page.goto('/?view=player&sheet=pj-louis&aba=fichas');
  const confirmo = page.getByRole('button', { name: 'Confirmo' });
  await confirmo.click();
  await expect(confirmo).toHaveAttribute('aria-pressed', 'true');
  const axe = await new AxeBuilder({ page }).include('section[aria-labelledby]').analyze();
  expect(axe.violations).toEqual([]);

  // Aba nova (sessão limpa): "Lembrar neste aparelho" devolve o mestre direto, sem boas-vindas
  const mesa = await context.newPage();
  await mesa.goto('/?aba=fichas');
  await expect(mesa.getByRole('list', { name: 'Presenças' })).toContainText('Louis: Confirmou');
  await mesa.getByRole('button', { name: 'Desmarcar' }).click();
  await expect(mesa.getByText('Sem data marcada')).toBeVisible();
});
