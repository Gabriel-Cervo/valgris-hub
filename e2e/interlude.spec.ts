import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { entrarComoMestre } from './helpers';

async function semViolacoes(page: Page) {
  // O axe deve medir as cores finais das abas após a troca de seleção.
  await page.locator('[role="dialog"] [role="tab"]').evaluateAll(async (abas) => {
    await Promise.all(abas.flatMap((aba) => aba.getAnimations().map((anim) => anim.finished)));
  });
  const result = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations).toEqual([]);
}

test('Interlúdio: Fogueira sorteia tema e Tempo no Castelo abre relógio, sem violações axe', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  await page.getByRole('button', { name: 'Descanso', exact: true }).click();
  const modal = page.getByRole('dialog', { name: /descanso/i });

  await modal.getByRole('tab', { name: 'Fogueira' }).click();
  await modal.getByRole('button', { name: 'Sortear tema (1d4)' }).click();
  await modal.getByRole('button', { name: 'Guardar +d4 para a próxima cena' }).click();
  await expect(modal.getByText(/anotado na Vantagem de Preparação/)).toBeVisible();
  await semViolacoes(page);

  await modal.getByRole('tab', { name: 'Tempo no Castelo' }).click();
  await modal.getByLabel('Lesão', { exact: true }).fill('Sem um olho');
  await modal.getByRole('button', { name: 'Dedicar esta fase' }).click();
  await expect(modal.getByText('Superação: Sem um olho: 1/3.')).toBeVisible();
  await semViolacoes(page);
});
