import { expect, type Page } from '@playwright/test';

/** Passa pela tela de boas-vindas como Mestre (senha fixa da mesa). */
export async function entrarComoMestre(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Quem está à mesa?' });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  await dialog.getByRole('button', { name: /Mestre/ }).click();
  await page.getByLabel('Senha do Mestre').fill('2001');
  await page.getByRole('button', { name: 'Entrar como Mestre' }).click();
  await expect(page.getByRole('dialog', { name: 'Acesso do Mestre' })).toHaveCount(0);
}
