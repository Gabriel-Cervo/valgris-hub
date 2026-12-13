import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarComoMestre } from './helpers';

test('ameaça entra no encontro direto pela lista', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  // Só depois de entrar: antes disso o app é de jogador e o endereço do Escudo não vale
  await page.goto('/?aba=escudo&escudo=ameacas');
  await page.getByRole('button', { name: 'Nova ameaça' }).click();
  await page.getByLabel('Nome da ameaça *').fill('Lobo da Névoa');
  await page.getByRole('button', { name: 'Criar ameaça' }).click();

  const quickAdd = page.getByRole('button', {
    name: 'Adicionar Lobo da Névoa ao encontro',
  });
  await expect(quickAdd).toBeVisible({ timeout: 20_000 });
  await quickAdd.click();
  await expect(page.getByText('1× Lobo da Névoa adicionado ao encontro.')).toBeVisible();

  await page.goto('/?aba=escudo');
  await expect(page.getByRole('heading', { name: 'Oponentes (1)' })).toBeVisible({
    timeout: 20_000,
  });
});

test('PV e PD do grupo no encontro usam número e ajuste − valor +', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  await page.goto('/?aba=escudo');
  const party = page.locator('section[aria-labelledby="enc-party-heading"]');
  await expect(party).toBeVisible({ timeout: 20_000 });
  await expect(party.getByRole('button', { name: /^Diminuir 5 de PV/ })).toHaveCount(0);

  const valor = party.getByRole('spinbutton', { name: /^Valor do ajuste de PV de / }).first();
  const nome = ((await valor.getAttribute('aria-label')) ?? '').replace(
    'Valor do ajuste de PV de ',
    '',
  );
  await valor.fill('3');
  const linha = valor.locator('xpath=ancestor::div[2]');
  const antes = Number((await linha.locator('.font-mono').first().innerText()).split('/')[0]);
  await party.getByRole('button', { name: `Diminuir 3 de PV de ${nome}` }).click();
  await expect(linha.locator('.font-mono').first()).toContainText(`${Math.max(0, antes - 3)}/`);

  const result = await new AxeBuilder({ page })
    .include('section[aria-labelledby="enc-party-heading"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
});

test('desafio vai para a cena, a cena é salva e volta com um clique', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  await page.goto('/?aba=escudo&escudo=desafios');
  // O build público não traz desafios do vault: cria um
  await page.getByRole('button', { name: 'Novo', exact: true }).click();
  await page.getByLabel('Nome do ponto / desafio *').fill('Bacia do teste');
  await page.getByRole('button', { name: 'Criar desafio' }).click();
  const titulo = 'Bacia do teste';
  await expect(page.getByRole('heading', { name: titulo, exact: true })).toBeVisible();

  // A lista se esconde e volta (preferência do aparelho)
  await page.getByRole('button', { name: 'Esconder lista' }).click();
  await expect(page.getByRole('complementary', { name: 'Lista de desafios' })).toHaveCount(0);
  await page.getByRole('button', { name: /Mostrar lista/ }).click();
  await expect(page.getByRole('complementary', { name: 'Lista de desafios' })).toBeVisible();

  await page.getByRole('button', { name: 'Pôr na cena' }).click();
  await expect(page.getByRole('button', { name: 'Na cena', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ver a cena' }).click();

  await expect(page.getByRole('heading', { name: 'Desafios na cena (1)' })).toBeVisible();
  await page.getByLabel('Nome do encontro').fill('Salão do teste');
  await page.getByRole('button', { name: 'Salvar cena' }).click();
  await expect(page.getByText('Cena salva nas preparadas.')).toBeVisible();

  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Cena em branco' }).click();
  await expect(page.getByRole('heading', { name: 'Desafios na cena (0)' })).toBeVisible();

  await page.getByRole('button', { name: /Carregar|Salão do teste/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Desafios na cena (1)' })).toBeVisible();
  await expect(page.getByRole('heading', { name: titulo, exact: true })).toBeVisible();

  const result = await new AxeBuilder({ page })
    .include('section[aria-labelledby="scene-prep-heading"]')
    .include('section[aria-labelledby="enc-pois-heading"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
});

test('desafio entra direto numa cena preparada, pela lista, sem carregá-la', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);

  // Prepara uma cena vazia e deixa outra carregada
  await page.goto('/?aba=escudo');
  await page.getByLabel('Nome do encontro').fill('Cripta');
  await page.getByRole('button', { name: 'Salvar cena' }).click();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Cena em branco' }).click();
  await page.getByLabel('Nome do encontro').fill('Estrada');

  await page.goto('/?aba=escudo&escudo=desafios');
  await page.getByRole('button', { name: 'Novo', exact: true }).click();
  await page.getByLabel('Nome do ponto / desafio *').fill('Sino rachado');
  await page.getByRole('button', { name: 'Criar desafio' }).click();

  await page.getByLabel('Cena de destino').selectOption({ label: 'Preparada: Cripta' });
  await page.getByRole('button', { name: 'Pôr Sino rachado em Cripta' }).click();
  await expect(page.getByText('Sino rachado posto em “Cripta”.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tirar Sino rachado de Cripta' })).toBeVisible();

  // A cena atual não mudou; ao carregar a Cripta, o desafio está lá
  await page.goto('/?aba=escudo');
  await expect(page.getByRole('heading', { name: 'Desafios na cena (0)' })).toBeVisible();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: /^Cripta/ }).click();
  await expect(page.getByRole('heading', { name: 'Desafios na cena (1)' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sino rachado', exact: true })).toBeVisible();
});
