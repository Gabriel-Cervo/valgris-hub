import { expect, test, type Locator } from '@playwright/test';
import { entrarComoMestre, openTab } from './helpers';

async function conferirFrentes(cards: Locator) {
  await expect(cards.first()).toBeVisible();
  await cards.first().evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      cards.evaluateAll((nodes) =>
        nodes
          .filter(
            (n) =>
              !n.clientHeight ||
              n.scrollHeight > n.clientHeight + 1 ||
              n.scrollWidth > n.clientWidth + 1
          )
          .map((n) => n.querySelector('.codex-title')?.textContent)
      )
    )
    .toEqual([]);
}

const grupos = [
  ['Condições', 'condicao', 'DT 7', 'Condições'],
  ['Rituais', 'ritual', 'Pagar com a Vida', 'Rituais'],
  ['Boatos e Alas', 'ala', 'Morador', 'Castelo'],
  ['Boatos e Alas', 'boato', 'Boato', 'Mesa'],
] as const;

test('Códice mantém os campos e a impressão das quatro categorias', async ({ page }, info) => {
  await page.goto('/');
  await entrarComoMestre(page);
  await openTab(page, 'Cartas');
  const counts = new Map<string, number>();
  for (const [tab, kind, field] of grupos) {
    await page.getByRole('tab', { name: new RegExp('^' + tab) }).click();
    const faces = page.locator(`[data-kind="${kind}"] .codex-page`);
    await conferirFrentes(faces);
    const example = faces.filter({ hasText: field }).first();
    await expect(example).toBeVisible();
    counts.set(kind, await faces.count());
    if (process.env.PRINT_ITENS && info.project.name === 'desktop') {
      await example.locator('..').screenshot({ path: `docs/design/a3-carta-${kind}.png` });
    }
  }
  if (info.project.name !== 'desktop') return;
  await page.getByRole('tab', { name: 'Ateliê A4' }).click();
  const nav = page.getByRole('navigation', { name: 'Módulos do Ateliê Valgris Press' });
  for (const [, kind, , section] of grupos) {
    await nav.getByRole('button', { name: new RegExp('^' + section) }).click();
    if (kind === 'boato') await page.getByRole('button', { name: 'Boatos (Mini)' }).click();
    const faces = page.locator(`.a4-sheet [data-kind="${kind}"] .codex-page`);
    await expect(faces).toHaveCount(counts.get(kind)!);
    const sizes =
      kind === 'ritual' ? ['Tarot', 'Poker'] : kind === 'condicao' ? ['Poker', 'Mini'] : [null];
    for (const size of sizes) {
      if (size) {
        await page.getByRole('button', { name: size, exact: true }).click();
        await expect(faces.first().locator('..')).toHaveAttribute('data-size', size.toLowerCase());
      }
      await page.emulateMedia({ media: 'print' });
      await conferirFrentes(faces);
      await page.emulateMedia({ media: 'screen' });
    }
  }
});
