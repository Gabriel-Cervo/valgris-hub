import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { entrarComoMestre } from './helpers';

async function abrirFerramentas(page: Page) {
  const celular = (page.viewportSize()?.width ?? 1280) < 768;
  if (celular) {
    await page
      .getByRole('navigation', { name: 'Módulos da campanha (mobile)' })
      .getByRole('button', { name: 'Mais', exact: true })
      .click();
    await page.getByRole('dialog', { name: 'Mais opções' }).getByRole('button', { name: 'Ferramentas' }).click();
  } else {
    await page
      .getByRole('navigation', { name: 'Módulos da campanha', exact: true })
      .getByRole('button', { name: 'Ferramentas', exact: true })
      .click();
  }
  await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });
}

async function abrirImproviso(page: Page) {
  await page.goto('/');
  await entrarComoMestre(page);
  const celular = (page.viewportSize()?.width ?? 1280) < 768;
  if (celular) {
    await page
      .getByRole('navigation', { name: 'Módulos da campanha (mobile)' })
      .getByRole('button', { name: 'Mais', exact: true })
      .click();
    await page.getByRole('dialog', { name: 'Mais opções' }).getByRole('button', { name: 'Improviso' }).click();
  } else {
    await page
      .getByRole('navigation', { name: 'Módulos da campanha', exact: true })
      .getByRole('button', { name: 'Improviso', exact: true })
      .click();
  }
  await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });
  await expect(page.getByRole('navigation', { name: 'Ferramentas de improviso' })).toBeVisible();
}

async function axe(page: Page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  // Deixa terminar as transições de cor dos botões antes de medir contraste
  await page.waitForTimeout(400);
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return result.violations.map(
    (v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`
  );
}

async function semRolagemHorizontal(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

test('Improviso: rola uma tabela com um toque, rerrola e fixa no resumo', async ({ page }) => {
  await abrirImproviso(page);
  await expect(page.getByRole('navigation', { name: 'Seções das Ferramentas' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Reação/ }).click();
  const resultado = page.getByRole('status').filter({ hasText: /2d6 = \d+/ });
  await expect(resultado).toBeVisible();
  await page.getByRole('button', { name: 'Rerrolar' }).click();
  await expect(resultado).toBeVisible();
  await page.getByRole('button', { name: /Fixar no resumo/ }).click();
  await expect(page.getByRole('button', { name: /Fixado/ })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await semRolagemHorizontal(page)).toBe(true);
});

test('Improviso: NPC na hora gera, rerrola uma linha e guarda', async ({ page }) => {
  await abrirImproviso(page);
  await page.getByRole('button', { name: 'NPC na hora' }).click();
  await page.getByRole('button', { name: 'Gerar NPC' }).click();
  await expect(page.getByText('O que esconde').first()).toBeVisible();
  await page.getByRole('button', { name: 'Rerrolar o que quer' }).click();
  await page.getByRole('button', { name: /Guardar na sessão/ }).click();
  await expect(page.getByText('Guardados nesta sessão (1)')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await semRolagemHorizontal(page)).toBe(true);
});

test('Improviso: lugar e segredos passam no axe', async ({ page }) => {
  await abrirImproviso(page);
  await page.getByRole('button', { name: 'Lugar', exact: true }).click();
  await page.getByRole('button', { name: 'Gerar lugar' }).click();
  await expect(page.getByRole('list').filter({ hasText: /\w/ }).first()).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: /^Segredos/ }).click();
  await page.getByLabel('Novo segredo ou pista solta').fill('O poço guarda uma pegada de criança.');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await expect(page.getByText('O poço guarda uma pegada de criança.').first()).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await semRolagemHorizontal(page)).toBe(true);
});

test('celular: gaveta Mais abre o Improviso em um toque', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'só no celular');
  await page.goto('/');
  await entrarComoMestre(page);
  await page.getByRole('navigation', { name: 'Módulos da campanha (mobile)' }).getByRole('button', { name: 'Mais', exact: true }).click();
  await page.getByRole('dialog', { name: 'Mais opções' }).getByRole('button', { name: 'Improviso' }).click();
  await expect(page.getByRole('navigation', { name: 'Ferramentas de improviso' })).toBeVisible({ timeout: 20_000 });
});

test('Improviso: relógio privado avança com presságio e passa no axe', async ({ page }) => {
  await abrirImproviso(page);
  await page.getByRole('button', { name: /^Relógios/ }).click();
  await page.getByLabel('Novo relógio').fill('O pântano se espalha');
  await page.getByRole('button', { name: 'Criar relógio' }).click();
  await expect(page.getByText('0/6').first()).toBeVisible();
  await page.getByRole('button', { name: 'Avançar O pântano se espalha' }).click();
  await expect(page.getByText('1/6').first()).toBeVisible();
  await expect(page.getByText('Presságio').first()).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await semRolagemHorizontal(page)).toBe(true);
});

test('Improviso: calendário avança com descanso e a viagem sorteia clima, sem violações axe', async ({ page }) => {
  await abrirImproviso(page);
  await page.getByRole('navigation', { name: 'Ferramentas de improviso' }).getByRole('button', { name: /Viagem/ }).click();
  const painel = page.getByRole('region', { name: 'Viagem e calendário' });
  await expect(painel.getByText('20 de', { exact: false }).first()).toBeVisible();
  await painel.getByRole('button', { name: 'Descanso (+1 dia)' }).click();
  await expect(painel.getByText('21 de', { exact: false }).first()).toBeVisible();
  await painel.getByRole('button', { name: 'Sortear clima' }).click();
  await expect(painel.getByText('não sorteado')).toHaveCount(0);
  await painel.getByRole('button', { name: 'vigília', exact: true }).click();
  expect(await axe(page)).toEqual([]);
  expect(await semRolagemHorizontal(page)).toBe(true);
});

test('Improviso: espólio entrega o achado a um PJ em um toque e passa no axe', async ({ page }) => {
  await abrirImproviso(page);
  await page.getByRole('navigation', { name: 'Ferramentas de improviso' }).getByRole('button', { name: /Espólio/ }).click();
  await page.getByLabel('Achado manual').fill('5 moedas de prata');
  await page.getByRole('button', { name: 'Usar', exact: true }).click();
  await expect(page.getByText('Vira prata da ficha ou do cofre.')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Cofre do Castelo' }).click();
  await expect(page.getByText(/Entregue: 5 prata/)).toBeVisible();
  expect(await semRolagemHorizontal(page)).toBe(true);
});

test('Encontro: perseguição e furtividade funcionam e passam no axe', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  await abrirFerramentas(page);
  await page.getByRole('navigation', { name: 'Seções das Ferramentas' }).getByRole('button', { name: /Encontro ao Vivo/ }).click();
  const tipos = page.getByRole('group', { name: 'Tipo de cena' });
  await tipos.getByRole('button', { name: 'Perseguição' }).click();
  await expect(page.getByRole('region', { name: 'Perseguição' })).toBeVisible();
  await page.getByRole('button', { name: 'Próxima rodada' }).click();
  await expect(page.getByText('limite 5 PA')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await tipos.getByRole('button', { name: 'Furtividade' }).click();
  await page.getByRole('button', { name: /Rolar fase das criaturas/ }).click();
  await expect(page.getByText(/^d10 \d+:/)).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await semRolagemHorizontal(page)).toBe(true);
});

test('Improviso: recap público é publicado e passa no axe', async ({ page }) => {
  await abrirImproviso(page);
  await page.getByRole('navigation', { name: 'Ferramentas de improviso' }).getByRole('button', { name: /Recap/ }).click();
  await page.getByLabel(/Na última sessão/).fill('Chegaram ao moinho abandonado.');
  await page.getByRole('button', { name: 'Publicar recap' }).click();
  await expect(page.getByRole('button', { name: 'Recap publicado' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await semRolagemHorizontal(page)).toBe(true);
});

test('Modo TV: ?view=display mostra a mesa, a cortina esconde em um toque e passa no axe', async ({ page }) => {
  await page.goto('/?view=display');
  await expect(page.getByRole('main', { name: 'Tela da mesa' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Editar|Salvar|Excluir/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cortina' }).click();
  await expect(page.getByRole('main', { name: 'Tela calma' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Mostrar a mesa' }).click();
  await expect(page.getByRole('main', { name: 'Tela da mesa' })).toBeVisible();
});

test('Improviso: atividade dos personagens passa no axe', async ({ page }) => {
  await abrirImproviso(page);
  await page.getByRole('navigation', { name: 'Ferramentas de improviso' }).getByRole('button', { name: /Atividade/ }).click();
  await expect(page.getByRole('region', { name: 'Atividade dos personagens' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await semRolagemHorizontal(page)).toBe(true);
});

test('Improviso: cria uma tabela pelo editor e passa no axe', async ({ page }) => {
  await abrirImproviso(page);
  await page.getByRole('button', { name: 'Nova', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'nova tabela' });
  await expect(editor).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await editor.getByRole('textbox').fill('nome: Teste do editor\ndado: 1d4\n1: um\n2: dois\n3: três\n4: quatro');
  await editor.getByRole('button', { name: 'Salvar tabela' }).click();
  await expect(editor).toHaveCount(0);
  await expect(page.getByText('Teste do editor').first()).toBeVisible();
});
