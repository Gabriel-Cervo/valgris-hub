import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

test('dom com barra (Ímpeto): preenche, usa e apaga; ataques e alforge recolhem', async ({
  page,
}) => {
  await page.goto('/?aba=fichas');
  await entrarComoMestre(page);

  await page.getByRole('button', { name: /Novo dom/ }).click();
  await page.getByLabel('Nome da habilidade').fill('Ímpeto (Perfil)');
  await page.getByLabel('Espaços da barra (vazio = sem barra)').fill('5');
  await page.getByLabel('Descrição da habilidade').fill('Preenche 1 espaço ao falhar.');
  await page.getByRole('button', { name: 'Adicionar', exact: true }).click();

  const bar = page.getByRole('group', { name: /^Ímpeto \(Perfil\): \d de 5 espaços$/ });
  await expect(bar).toHaveAccessibleName('Ímpeto (Perfil): 0 de 5 espaços');
  await page.getByRole('button', { name: 'Preencher 1 espaço de Ímpeto (Perfil)' }).click();
  await page.getByRole('button', { name: 'Ímpeto (Perfil): espaço 4' }).click();
  await expect(bar).toHaveAccessibleName('Ímpeto (Perfil): 4 de 5 espaços');
  await page.getByRole('button', { name: 'Usar 1 espaço de Ímpeto (Perfil)' }).click();
  await expect(bar).toHaveAccessibleName('Ímpeto (Perfil): 3 de 5 espaços');

  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations).toEqual([]);

  await page.getByRole('button', { name: 'Apagar a barra de Ímpeto (Perfil)' }).click();
  await expect(bar).toHaveAccessibleName('Ímpeto (Perfil): 0 de 5 espaços');

  const attacks = page.getByRole('button', { name: /^ataques/ });
  await expect(attacks).toHaveAttribute('aria-expanded', 'true');
  await attacks.click();
  await expect(attacks).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('button', { name: /^Remover ataque / })).toHaveCount(0);

  const gear = page.getByRole('button', { name: /^alforge/ });
  await gear.click();
  await expect(gear).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByTestId('sheet-silver')).toBeHidden();
});
