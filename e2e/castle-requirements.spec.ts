import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

test('Castelo: o Mestre marca um requisito da Horta e a ala vira Em obra, sem violações axe', async ({
  page,
}, testInfo) => {
  const desktop = testInfo.project.name === 'desktop';
  await page.goto('/?aba=castelo');
  await entrarComoMestre(page);
  await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });

  if (desktop) await page.getByRole('button', { name: 'Ajustar árvore na tela' }).click();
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

test('Castelo: a prévia e os detalhes fixados rolam sem ampliar a página', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'celular', 'A prévia usa o mouse.');
  await page.setViewportSize({ width: 1440, height: 720 });
  await page.goto('/?aba=castelo');
  await entrarComoMestre(page);
  const ala = page.locator('[data-node-id="ala-horta"]');
  const painel = page.getByTestId('castle-node-tooltip');
  // O ponteiro pode abrir outra prévia ao fechar a tela de entrada.
  await ala.waitFor();
  await page.keyboard.press('Escape');
  const alturaExtra = await page.addStyleTag({ content: 'body { min-height: 150vh !important; }' });
  await ala.hover();
  await expect(painel).toContainText('Horta');
  const scroll = await page.evaluate(() => window.scrollY);
  const mapa = page.getByRole('group', { name: /Árvore radial/ });
  const largura = () => mapa.evaluate((el) => (el as SVGSVGElement).viewBox.baseVal.width);
  const inicial = await largura();
  const centro = () => ala.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return [box.x + box.width / 2, box.y + box.height / 2];
  });
  const antes = await centro();
  await page.mouse.wheel(0, -120);
  await expect.poll(largura).toBeLessThan(inicial);
  const depois = await centro();
  expect(Math.hypot(antes[0] - depois[0], antes[1] - depois[1])).toBeLessThan(3);
  await page.mouse.wheel(0, 120);
  await expect.poll(largura).toBeCloseTo(inicial, 1);
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  await painel.evaluate((el) => { el.scrollTop = 0; });
  await painel.hover();
  await page.mouse.wheel(0, 2000);
  await expect.poll(() => painel.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

  await alturaExtra.evaluate((el) => el.remove());
  await page.keyboard.press('Escape');
  await ala.hover();
  await expect(painel).toContainText('Horta');
  await ala.click();
  await expect(page.getByText('Editor do Mestre', { exact: true })).toBeVisible();
  await painel.hover();
  await page.mouse.wheel(0, 2000);
  await expect.poll(() => painel.evaluate((el) =>
    el.scrollHeight - el.scrollTop - el.clientHeight
  )).toBeLessThanOrEqual(1);
  expect(await painel.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(720);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(720);
});

test('Castelo no celular liga a Horta ao Poço e à Enfermaria com cartões anônimos para as ocultas', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'celular', 'O computador usa a árvore radial.');
  await page.goto('/?view=player&sheet=pj-louis&aba=castelo');
  const poco = page.locator('[data-node-id="ala-poco"]');
  await expect(poco).toContainText('Libera 2 melhorias');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath('castelo-celular.png'), scale: 'css' });
  await page.getByRole('button', { name: /Requer.*Poço/ }).first().click();
  const painel = page.getByTestId('castle-node-tooltip');
  await expect(painel).toHaveAccessibleName('Detalhes de Poço');
  await painel.getByRole('button', { name: /Enfermaria/ }).click();
  await expect(painel).toHaveAccessibleName('Detalhes de Enfermaria');
  await painel.getByLabel('Fechar detalhes').click();
  await expect(page.locator('[data-node-id="ala-enfermaria"]')).toBeVisible();
  await page.getByRole('button', { name: /Defesa e Guerra/ }).click();
  const ocultas = page.locator('[data-node-status="unknown"]');
  await expect(ocultas.first()).toContainText('Melhoria desconhecida');
  await ocultas.first().click();
  await expect(page.getByTestId('castle-node-tooltip-unknown')).toBeVisible();
  await expect(painel).toHaveCount(0);
});
