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

export async function openTab(page: Page, name: string) {
  const isMobile = (page.viewportSize()?.width ?? 1280) < 768;
  const nav = page.getByRole('navigation', {
    name: isMobile ? 'Módulos da campanha (mobile)' : 'Módulos da campanha',
    exact: true,
  });
  if (isMobile && name === 'Ferramentas') {
    await nav.getByRole('button', { name: 'Mais', exact: true }).click();
    await page.getByRole('dialog', { name: 'Mais opções' }).getByRole('button', { name }).click();
  } else {
    await nav.getByRole('button', { name, exact: true }).click();
  }
  await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });
}
