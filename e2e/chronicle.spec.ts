import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

const NPC = `---
tipo: npc
local: "[[Castelo de Valgris]]"
papel: vizinho
atitude: Contato local
relações:
  - "[[Louis]]: fez escambo"
---

# Fulano de Teste

## Estado persistente

- Segue vivo.
`;

const SESSION = `---
tipo: sessão
sessão: 9
data: 2026-12-13
status: concluída
---

# Sessão de Teste

## Resumo

Nada **aconteceu**.

> [!quote] Na última sessão
> Vocês atravessaram os bosques.
`;

test('NPCs e linha do tempo: importa as notas e passa no axe', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  // Só depois de entrar: antes disso o app é de jogador e o endereço do Escudo não vale
  await page.goto('/?aba=escudo&escudo=npcs');
  await expect(page.getByText('Nenhum NPC ainda.', { exact: false })).toBeVisible({ timeout: 20_000 });

  await page.getByRole('button', { name: 'Obsidian' }).click();
  const dialog = page.getByRole('dialog', { name: /Sincronização Obsidian/ });
  for (const note of [NPC, SESSION]) {
    await dialog.getByRole('textbox').fill(note);
    await dialog.getByRole('button', { name: /^Importar \d/ }).click();
  }
  await dialog.getByRole('button', { name: 'Fechar sincronização Obsidian' }).click();

  const check = async () => {
    // O botão que perde o estado ativo ainda está em transição: o axe mediria uma cor intermediária
    await page.evaluate(() => Promise.allSettled(document.getAnimations().map((a) => a.finished)));
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    ).toBe(false);
  };

  await expect(page.getByRole('heading', { name: 'Fulano de Teste' })).toBeVisible();
  await page.getByText('Ficha completa').click();
  await expect(page.getByText('Segue vivo.')).toBeVisible();
  await check();

  await page.getByRole('button', { name: 'Relações', exact: true }).click();
  await expect(page.locator('li li', { hasText: 'fez escambo' })).toBeVisible();
  await check();

  await page.getByRole('button', { name: /Linha do Tempo/ }).click();
  await expect(page.getByRole('heading', { name: 'Sessão de Teste' })).toBeVisible();
  await check();

  // O jogador lê só o trecho marcado, no verso da ficha
  await page.goto('/?aba=fichas');
  await page.getByRole('tab', { name: 'Verso' }).click();
  await expect(page.getByRole('heading', { name: 'na última sessão…' })).toBeVisible();
  await expect(page.getByText('Vocês atravessaram os bosques.')).toBeVisible();
  await check();
});
