import { test, expect } from '@playwright/test';
import { entrarComoMestre } from './helpers';

test.describe('menu lateral (desktop)', () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'menu lateral só existe no desktop');
    await page.goto('/');
    await entrarComoMestre(page);
    const expand = page.getByRole('button', { name: 'Expandir menu' });
    if (await expand.count()) await expand.click();
  });

  test('Outros mantém a ordem e o controle fica no topo durante a rolagem', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 480 });
    const barra = page.getByRole('complementary', { name: 'Menu do app' });
    const expandir = barra.getByRole('button', { name: 'Expandir menu' });
    const outros = barra.getByRole('group', { name: 'Outros' });
    const textosOutros = await outros.getByRole('button').allTextContents();
    expect(textosOutros[0]).toBe('Acessibilidade');
    expect(textosOutros).toContain('Regras OP2');
    expect(textosOutros[textosOutros.length - 1]).toMatch(/Buscar/);
    await barra.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    const recolher = barra.getByRole('button', { name: 'Recolher menu' });
    await expect(recolher).toBeInViewport({ ratio: 1 });
    await recolher.click();
    await expect(expandir).toBeInViewport({ ratio: 1 });
  });

  test('Acessos agrupa Sussurros, Links e PINs e Ver Jogador, e esconde/mostra', async ({
    page,
  }) => {
    const menu = page.getByRole('complementary', { name: 'Menu do app' });
    const acessos = menu.getByRole('button', { name: 'Acessos', exact: true });
    await expect(acessos).toHaveAttribute('aria-expanded', 'true');
    const grupo = menu.getByRole('group', { name: 'Acessos' });
    await expect(grupo.getByRole('button', { name: /sussurros/i })).toBeVisible();
    await expect(grupo.getByRole('button', { name: 'Links e PINs' })).toBeVisible();
    await expect(grupo.getByRole('button', { name: 'Ver Jogador' })).toBeVisible();

    await acessos.click();
    await expect(acessos).toHaveAttribute('aria-expanded', 'false');
    await expect(grupo.getByRole('button', { name: 'Links e PINs' })).toHaveCount(0);

    // Fichas também esconde a lista de personagens
    const fichas = menu.getByRole('button', { name: 'Subitens de Fichas' });
    await expect(menu.getByRole('tablist', { name: 'Selecionar personagem' })).toBeVisible();
    await fichas.click();
    await expect(fichas).toHaveAttribute('aria-expanded', 'false');
    await expect(menu.getByRole('tablist', { name: 'Selecionar personagem' })).toHaveCount(0);

    // Lembrado depois de recarregar
    await page.reload();
    await expect(page.getByRole('button', { name: 'Subitens de Fichas' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    await expect(page.getByRole('button', { name: 'Acessos', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  test('sem "Salvo" fixo; Buscar e Mapa com o nome novo', async ({ page }) => {
    const menu = page.getByRole('complementary', { name: 'Menu do app' });
    await expect(menu.getByText('Salvo', { exact: true })).toHaveCount(0);
    await expect(menu.getByRole('button', { name: 'Buscar ⌘K' })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Mapa', exact: true })).toBeVisible();
  });

  test('Buscar: setas seguem navegando depois de trocar de categoria', async ({ page }) => {
    await page.getByRole('button', { name: 'Buscar ⌘K' }).click();
    const dlg = page.getByRole('dialog', { name: 'Buscar (só Mestre)' });
    await expect(dlg).toBeVisible();
    const selecionado = dlg.locator('[role=option][aria-selected=true]');

    await dlg.getByRole('tab', { name: /Cartas/ }).click();
    await expect(dlg.getByRole('combobox')).toBeFocused();
    const opcoes = dlg.getByRole('option');
    await expect(opcoes.first()).toHaveAttribute('aria-selected', 'true');

    // Mouse parado sobre a lista enquanto as setas rolam
    const box = await dlg.getByRole('listbox').boundingBox();
    await page.mouse.move(box!.x + 40, box!.y + box!.height / 2);
    const ids = await opcoes.evaluateAll((els) => els.map((el) => el.id));
    const inicio = ids.indexOf((await selecionado.getAttribute('id')) ?? '');
    for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowDown');
    await expect(opcoes.nth(inicio + 12)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowUp');
    await expect(opcoes.nth(inicio + 11)).toHaveAttribute('aria-selected', 'true');
    await expect(selecionado).toHaveCount(1);

    await page.keyboard.press('Enter');
    await expect(dlg).toHaveCount(0);
    await expect(page).toHaveURL(/aba=/);
  });
});

test('tema escuro inicial e preferência persistente no aparelho', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Usar tema claro' }).click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Usar tema escuro' }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
});

test('atalhos são reordenados, persistentes e separados por papel', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'A barra lateral só aparece no computador.');
  await page.goto('/');
  await entrarComoMestre(page);
  const nav = page.getByRole('navigation', { name: 'Módulos da campanha', exact: true });
  await nav.getByRole('button', { name: 'Desafixar Mapa' }).click();
  await nav.getByRole('button', { name: 'Fixar Castelo' }).click();
  await page.reload();
  await expect(nav.locator('.side-nav-btn').first()).toHaveText('Improviso');
  await expect(nav.locator('.side-nav-btn').nth(1)).toHaveText('Castelo');
  await page.getByRole('button', { name: 'Ver Jogador' }).click();
  await expect(nav.getByRole('button', { name: 'Desafixar Mapa' })).toBeVisible();
  await expect(nav.getByText('Improviso')).toHaveCount(0);
  await expect(nav.getByRole('button', { name: 'Fixar Castelo' })).toBeVisible();
});
