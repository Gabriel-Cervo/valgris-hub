import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

test('diário e objetivos: o jogador cria, edita, conclui e apaga, e tudo persiste', async ({ page }) => {
  await page.goto('/?view=player&sheet=pj-louis');
  await page.getByRole('tab', { name: 'Verso' }).click();

  await page.getByRole('button', { name: 'Nova anotação' }).click();
  await page.getByLabel('Título da anotação').fill('A torre');
  await page.getByLabel('Texto da anotação').fill('Não contei a ninguém.');
  await page.getByRole('button', { name: 'Salvar anotação' }).click();

  await page.getByRole('button', { name: 'Novo objetivo' }).click();
  await page.getByLabel('Título do objetivo').fill('Achar Odile');
  await page.getByRole('button', { name: 'Salvar objetivo' }).click();
  await page.getByRole('checkbox', { name: 'Concluído: Achar Odile' }).click();

  await page.reload();
  await page.getByRole('tab', { name: 'Verso' }).click();
  await expect(page.getByText('Não contei a ninguém.')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Concluído: Achar Odile' })).toBeChecked();

  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
  if (process.env.DIARY_SHOT) {
    await page.locator('#section-diary').scrollIntoViewIfNeeded();
    await page.screenshot({ path: process.env.DIARY_SHOT });
  }

  await page.getByRole('button', { name: 'Editar anotação A torre' }).click();
  await page.getByLabel('Título da anotação').fill('A torre norte');
  await page.getByRole('button', { name: 'Salvar anotação' }).click();
  await page.getByRole('button', { name: 'Apagar anotação A torre norte' }).click();
  await page.getByRole('button', { name: 'Apagar de vez' }).click();
  await expect(page.getByText('Nenhuma anotação ainda.')).toBeVisible();
});

test('o Mestre não vê o diário de nenhuma ficha', async ({ page }) => {
  await page.goto('/?ficha=pj-louis');
  await entrarComoMestre(page);
  await page.getByRole('tab', { name: 'Verso' }).click();
  await expect(page.getByRole('heading', { name: 'história e notas' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'diário secreto' })).toHaveCount(0);
});

test('recolher o diário mantém a anotação em edição', async ({ page }, info) => {
  test.skip(info.project.name === 'celular', 'No celular o diário continua aberto.');
  await page.goto('/?view=player&sheet=pj-louis');
  await page.getByRole('tab', { name: 'Verso' }).click();
  await page.getByRole('button', { name: 'Nova anotação' }).click();
  const titulo = page.getByLabel('Título da anotação');
  await titulo.fill('Na biblioteca');
  const diario = page.getByRole('button', { name: /diário secreto/i });
  await diario.click();
  await expect(titulo).toBeHidden();
  await diario.click();
  await expect(titulo).toHaveValue('Na biblioteca');
});
