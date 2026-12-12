import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

test('ameaça entra no encontro direto pela lista', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  // Só depois de entrar: antes disso o app é de jogador e o endereço do Escudo não vale
  await page.goto('/?aba=escudo&escudo=ameacas');
  await page.getByRole('button', { name: 'Nova ameaça' }).click();
  await page.getByLabel('Nome da ameaça *').fill('Lobo da Névoa');
  await page.getByRole('button', { name: 'Criar ameaça' }).click();

  const quickAdd = page.getByRole('button', {
    name: 'Adicionar Lobo da Névoa ao encontro',
  });
  await expect(quickAdd).toBeVisible({ timeout: 20_000 });
  await quickAdd.click();
  await expect(page.getByText('1× Lobo da Névoa adicionado ao encontro.')).toBeVisible();

  await page.goto('/?aba=escudo');
  await expect(page.getByRole('heading', { name: 'Oponentes (1)' })).toBeVisible({
    timeout: 20_000,
  });
});

test('PV e PD do grupo no encontro usam número e ajuste − valor +', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  await page.goto('/?aba=escudo');
  const party = page.locator('section[aria-labelledby="enc-party-heading"]');
  await expect(party).toBeVisible({ timeout: 20_000 });
  await expect(party.getByRole('button', { name: /^Diminuir 5 de PV/ })).toHaveCount(0);

  const valor = party.getByRole('spinbutton', { name: /^Valor do ajuste de PV de / }).first();
  const nome = ((await valor.getAttribute('aria-label')) ?? '').replace(
    'Valor do ajuste de PV de ',
    '',
  );
  await valor.fill('3');
  const linha = valor.locator('xpath=ancestor::div[2]');
  const antes = Number((await linha.locator('.font-mono').first().innerText()).split('/')[0]);
  await party.getByRole('button', { name: `Diminuir 3 de PV de ${nome}` }).click();
  await expect(linha.locator('.font-mono').first()).toContainText(`${Math.max(0, antes - 3)}/`);

  const result = await new AxeBuilder({ page })
    .include('section[aria-labelledby="enc-party-heading"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
});
