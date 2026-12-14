import { entrarComoMestre } from './helpers';
import { expect, test } from '@playwright/test';

test('perícias ordenam, filtram ações e consultam sem rolar', async ({ page }) => {
  await page.goto('/?view=player&sheet=pj-louis');
  const section = page.locator('section[aria-labelledby="section-skills"]');
  const rows = section.locator('.zine-skill-btn');
  await section.getByRole('button', { name: 'Buscar perícia' }).click();
  const search = section.getByRole('searchbox');
  const header = section.locator('.skill-orders');
  await expect(header.getByText('Perícia')).toHaveAttribute('aria-pressed', 'true');
  await expect(rows.filter({ hasText: 'Aptidão (' })).toHaveCount(6);
  await expect(rows.filter({ hasText: 'Aptidão (Artes)' })).toContainText('Mente');
  await header.getByText('Atributo').click();
  const attrs = await rows.locator('.zine-skill-attr').allTextContents();
  expect(attrs).toEqual([...attrs].sort((a, b) => a.localeCompare(b, 'pt-BR')));
  const total = await rows.count();
  await search.fill('  AGEIS ');
  await expect(rows).toHaveCount(1);
  await expect(section.locator('output')).toHaveText('1/' + total);
  await rows.first().click();
  const dialog = page.getByRole('dialog', { name: 'Acrobacia' });
  await expect(dialog).toContainText('piruetas');
  await expect(dialog).toContainText(/Físico d\d+ \+ perícia d\d+/);
  await dialog.getByText('Voltar à lista').click();
  await expect(dialog).toBeHidden();
  await expect(rows.first()).toBeFocused();
  await search.fill('xyzxyz');
  await expect(section.getByText('Nenhuma perícia encontrada.')).toBeVisible();
  await expect(rows).toHaveCount(0);
  await search.clear();
  await header.getByText('Perícia').click();
  const names = await rows.locator('> span:first-child').allTextContents();
  expect(names).toHaveLength(total);
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'pt-BR')));
  await section.locator('.skill-orders').getByText('Dado').click();
  const dice = (await rows.locator('.zine-skill-die').allTextContents()).map((d) =>
    Number(d.slice(1))
  );
  expect(dice).toEqual([...dice].sort((a, b) => b - a));
  await header.getByText('Dado').click();
  expect(await rows.locator('.zine-skill-die').allTextContents()).toEqual(
    dice.reverse().map((d) => 'd' + d)
  );
  for (const width of [320, 360, 390, 600, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await section.evaluate((el) =>
        [el, ...el.querySelectorAll('button')]
          .filter((b) => b.scrollWidth > b.clientWidth + 1)
          .map((b) => [b.className, b.clientWidth, b.scrollWidth])
      ),
      String(width)
    ).toEqual([]);
  }
});

test('editar dados e especializações atualiza a lista filtrada', async ({ page }) => {
  await page.goto('/?aba=fichas');
  await entrarComoMestre(page);
  const section = page.locator('section[aria-labelledby="section-skills"]');
  await section.getByTitle('Editar dados das perícias').click();
  await section.locator('.skill-orders').getByText('Dado').click();
  await section.getByRole('button', { name: 'Buscar perícia' }).click();
  const search = section.getByRole('searchbox');
  await search.fill('aptidao');
  const artes = section.getByLabel('Editar dado de Aptidão (Artes)');
  await artes.selectOption('d12');
  await expect(artes).toHaveValue('d12');
  await search.fill('acrobacia');
  await section.getByLabel('Editar dado de Acrobacia').selectOption('d20');
  await expect(section.locator('.zine-skill-die')).toHaveText('d20');
  await section.getByRole('button', { name: 'Ofício', exact: true }).click();
  await section.getByLabel('Nome da especialização').fill('Gravura');
  await section.getByLabel('Confirmar especialização').click();
  await search.fill('gravura');
  await expect(section.locator('.zine-skill-btn')).toContainText('Gravura');
  await section.getByLabel('Remover Gravura').click();
  await expect(section.locator('.zine-skill-btn')).toHaveCount(0);
});
