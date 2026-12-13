import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

test('Estrelas e Desejos: o Mestre pede, o jogador responde e o Mestre lê', async ({ context, page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  if ((page.viewportSize()?.width ?? 1280) < 768) {
    await page.getByRole('button', { name: 'Mais', exact: true }).click();
    await page.getByRole('dialog', { name: 'Mais opções' }).getByRole('button', { name: 'Ferramentas' }).click();
  } else {
    await page.getByRole('button', { name: 'Ferramentas', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Encerrar sessão' }).click();
  const mestre = page.getByRole('dialog', { name: 'Estrelas e Desejos' });
  await mestre.getByRole('button', { name: 'Pedir ao grupo' }).click();
  await expect(mestre.getByRole('button', { name: 'Pedido enviado' })).toBeDisabled();

  const jogador = await context.newPage();
  await jogador.goto('/?view=player&sheet=pj-louis');

  const pedido = jogador.getByRole('dialog', { name: 'Fim de sessão' });
  await pedido.getByLabel('Estrela: o que você curtiu?').fill('A perseguição na neve');
  await pedido.getByLabel('Desejo: o que quer ver mais?').fill('Mais intrigas no castelo');
  // Só o diálogo: o axe acusa "alvo pequeno" em botões da ficha meio cobertos pelo fundo do modal
  const axe = await new AxeBuilder({ page: jogador }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(axe.violations).toEqual([]);
  await pedido.getByRole('button', { name: 'Enviar' }).click();
  await expect(pedido).toHaveCount(0);

  await expect(mestre.getByRole('region', { name: 'Estrelas' })).toContainText('A perseguição na neve');
  await expect(mestre.getByRole('region', { name: 'Desejos' })).toContainText('Mais intrigas no castelo');
  const axeMestre = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(axeMestre.violations).toEqual([]);
});
