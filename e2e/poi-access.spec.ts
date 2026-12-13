import { test, expect } from '@playwright/test';
import { entrarComoMestre } from './helpers';

test('pista trancada aparece sob o desafio de acesso', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  await page.goto('/?aba=escudo&escudo=desafios');
  await page.getByRole('button', { name: 'Novo' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByPlaceholder('Ex.: Altar da Capela…').fill('Cripta');
  await dlg.getByRole('button', { name: 'Adicionar' }).first().click();
  await dlg.getByLabel('Nome do desafio de acesso').fill('Porta selada — Força DT 8');
  await dlg.getByLabel('Descrição do desafio de acesso').fill('Limite 3 · Falha: barulho');
  await dlg
    .getByPlaceholder('Informação objetiva entregue aos jogadores…')
    .first()
    .fill('Pegadas no pó');
  await dlg.getByRole('button', { name: 'Adicionar pista' }).click();
  await dlg.getByPlaceholder('Percepção 6…').nth(1).fill('Bruxaria 10');
  await dlg
    .getByPlaceholder('Informação objetiva entregue aos jogadores…')
    .nth(1)
    .fill('Sigilo atrás da porta');
  await dlg
    .getByLabel('Desafio de acesso que tranca esta pista')
    .nth(1)
    .selectOption('Porta selada — Força DT 8');
  await dlg.getByRole('button', { name: 'Criar desafio' }).click();
  // Desafios de acesso vêm antes do quadro; a pista trancada fica sob o desafio, a livre no quadro
  const locked = page.getByRole('group', { name: /Pistas atrás de Porta selada/ });
  await expect(locked).toContainText('Sigilo atrás da porta');
  await expect(locked).not.toContainText('Pegadas no pó');
  await expect(page.getByRole('heading', { name: 'Desafios de Acesso' })).toBeVisible();
  const headings = await page.getByRole('heading', { level: 3 }).allTextContents();
  expect(headings.indexOf('Desafios de Acesso')).toBeLessThan(
    headings.indexOf('Quadro de Informações')
  );
});
