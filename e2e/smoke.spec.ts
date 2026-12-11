import { expect, test, type Page } from '@playwright/test';

/** Junta erros do console e da página; o teste falha se algum aparecer. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    // O service worker não registra em alguns navegadores headless; não é erro do app
    if (/ServiceWorker|sw\.js/i.test(text)) return;
    errors.push(text);
  });
  return errors;
}

async function openTab(page: Page, name: string) {
  const isMobile = (page.viewportSize()?.width ?? 1280) < 768;
  const nav = page.getByRole('navigation', {
    name: isMobile ? 'Módulos da campanha (mobile)' : 'Módulos da campanha',
    exact: true,
  });
  await nav.getByRole('button', { name, exact: true }).click();
  await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });
}

test('mestre abre as 5 abas sem erro', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.locator('#main-content')).toBeVisible();

  await openTab(page, 'Cartas');
  await expect(page).toHaveURL(/aba=cartas/);
  await openTab(page, 'Castelo');
  await openTab(page, 'Mapa 3D');
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 30_000 });
  await openTab(page, 'Escudo DM');
  await expect(page.getByRole('button', { name: /Resumo da sessão/ })).toBeVisible();
  await openTab(page, 'Fichas');

  expect(errors).toEqual([]);
});

test('link direto para uma aba abre nela', async ({ page }) => {
  await page.goto('/?aba=castelo');
  await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });
  await expect(page).toHaveURL(/aba=castelo/);
});

test('jogador não vê o Escudo do mestre', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?view=player&sheet=pj-louis');
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escudo DM', exact: true })).toHaveCount(0);

  await openTab(page, 'Cartas');
  await openTab(page, 'Castelo');
  await openTab(page, 'Mapa 3D');
  await openTab(page, 'Fichas');

  // Escudo pedido pelo endereço cai na ficha
  await page.goto('/?view=player&sheet=pj-louis&aba=escudo');
  await expect(page.getByRole('button', { name: /Resumo da sessão/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('apagar um ataque oferece Desfazer e devolve o ataque', async ({ page }) => {
  await page.goto('/?aba=fichas');
  const remove = page.getByRole('button', { name: /^Remover ataque / }).first();
  const label = (await remove.getAttribute('aria-label')) ?? '';
  await remove.click();
  await expect(page.getByRole('button', { name: label, exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByRole('button', { name: label, exact: true })).toHaveCount(1);
});

test('no celular as abas ficam numa barra embaixo', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1280) >= 768, 'só no celular');
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Módulos da campanha (mobile)', exact: true });
  const box = await nav.boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport && Math.round(box.y + box.height)).toBe(viewport?.height);
  await expect(nav.getByRole('button')).toHaveCount(5);
});

test('mestre envia um retrato e ele aparece grande na ficha', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1280) < 1024, 'retrato grande só no desktop');
  await page.goto('/?aba=fichas&ficha=pj-louis');
  await page.getByRole('button', { name: 'Editar identidade' }).click();
  // PNG 1×1 gerado na hora
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  await page.locator('input[type=file][aria-labelledby="portrait-label"]').setInputFiles({
    name: 'retrato.png',
    mimeType: 'image/png',
    buffer: png,
  });
  await expect(page.getByRole('img', { name: 'Retrato de Louis' })).toBeVisible();
});
