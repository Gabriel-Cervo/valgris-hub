import { expect, test, type Page } from '@playwright/test';
import { entrarComoMestre } from './helpers';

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
  if (isMobile && name === 'Ferramentas') {
    await nav.getByRole('button', { name: 'Mais', exact: true }).click();
    await page.getByRole('dialog', { name: 'Mais opções' }).getByRole('button', { name }).click();
  } else {
    await nav.getByRole('button', { name, exact: true }).click();
  }
  await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });
}

test('mestre abre as 5 abas sem erro', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await entrarComoMestre(page);
  await expect(page.locator('#main-content')).toBeVisible();

  await openTab(page, 'Cartas');
  await expect(page).toHaveURL(/aba=cartas/);
  await openTab(page, 'Castelo');
  await openTab(page, 'Mapa');
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 30_000 });
  await openTab(page, 'Ferramentas');
  await expect(page.getByRole('button', { name: /Resumo da sessão/ })).toBeVisible();
  await openTab(page, 'Fichas');

  expect(errors).toEqual([]);
});

test('link direto para uma aba abre nela', async ({ page }) => {
  await page.goto('/?aba=castelo');
  await entrarComoMestre(page);
  await expect(page.getByText('Carregando módulo…')).toHaveCount(0, { timeout: 20_000 });
  await expect(page).toHaveURL(/aba=castelo/);
});

test('jogador não vê as Ferramentas do mestre nem o baralho de Cartas', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?view=player&sheet=pj-louis');
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ferramentas', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cartas', exact: true })).toHaveCount(0);

  await openTab(page, 'Castelo');
  await openTab(page, 'Mapa');
  await openTab(page, 'Fichas');

  // Escudo pedido pelo endereço cai na ficha
  await page.goto('/?view=player&sheet=pj-louis&aba=escudo');
  await expect(page.getByRole('button', { name: /Resumo da sessão/ })).toHaveCount(0);

  // Cartas pedidas pelo endereço também caem na ficha
  await page.goto('/?view=player&sheet=pj-louis&aba=cartas');
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'perícias' })).toBeVisible({ timeout: 20_000 });
  expect(errors).toEqual([]);
});

test('apagar um ataque oferece Desfazer e devolve o ataque', async ({ page }) => {
  await page.goto('/?aba=fichas');
  await entrarComoMestre(page);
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
  await entrarComoMestre(page);
  const nav = page.getByRole('navigation', { name: 'Módulos da campanha (mobile)', exact: true });
  const box = await nav.boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport && Math.round(box.y + box.height)).toBe(viewport?.height);
  await expect(nav.getByRole('button')).toHaveCount(5);
});

test('jogador troca o próprio retrato na ficha', async ({ page }) => {
  await page.goto('/?view=player&sheet=pj-louis&aba=fichas');
  // PNG 1×1 gerado na hora
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  await page.locator('input[data-image-picker]').setInputFiles({
    name: 'retrato.png',
    mimeType: 'image/png',
    buffer: png,
  });
  await expect(page.getByRole('img', { name: 'Retrato de Louis' })).toBeVisible();
  await page.getByRole('button', { name: 'Remover retrato de Louis' }).click();
  await expect(page.getByRole('img', { name: 'Retrato de Louis' })).toHaveCount(0);
});

test('jogador cria um item rápido pelo + do alforge', async ({ page }) => {
  await page.goto('/?view=player&sheet=pj-louis&aba=fichas');
  await page.getByTestId('add-item-open').click();
  await page.getByTestId('add-item-new').click();
  await page.getByRole('dialog').getByLabel('Nome').fill('Corda de cânhamo');
  await page.getByTestId('add-item-create').click();
  await expect(page.getByText('Corda de cânhamo').first()).toBeVisible();
});

test('marcar carga do alforge não repete a animação do carimbo', async ({ page }) => {
  await page.goto('/?view=player&sheet=pj-louis&aba=fichas');
  await page.getByTestId('add-item-open').click();
  await page.getByTestId('add-item-new').click();
  await page.getByRole('dialog').getByLabel('Nome').fill('Tocha');
  await page.getByRole('dialog').getByRole('combobox').selectOption('3');
  await page.getByTestId('add-item-create').click();
  // rola uma perícia para o carimbo animar
  await page.getByRole('button', { name: /animais/i }).first().click();
  await page.getByRole('button', { name: 'Rolar teste' }).click();
  const stamp = page.locator('.zine-stamp:visible').first();
  await expect(stamp).toHaveClass(/zine-stamp-a/);
  const before = await stamp.getAttribute('class');
  await page.getByRole('button', { name: 'Tocha: carga 1' }).click();
  await expect(page.getByRole('button', { name: 'Tocha: carga 1' })).toHaveText('□');
  expect(await stamp.getAttribute('class')).toBe(before);
});

test('modal de Acesso abre fixo sobre o conteúdo na viewport', async ({ page }) => {
  await page.goto('/');
  await entrarComoMestre(page);
  await (async () => {
    if ((page.viewportSize()?.width ?? 1280) < 768) {
      await page.getByRole('button', { name: 'Mais', exact: true }).click();
      await page.getByRole('dialog', { name: 'Mais opções' }).getByRole('button', { name: /Links e PINs/ }).click();
    } else {
      await page.getByRole('button', { name: /Links e PINs/ }).click();
    }
  })();
  const dialog = page.getByRole('dialog', { name: 'Acesso à mesa e chaves' });
  await expect(dialog).toBeVisible();
  const pos = await dialog.evaluate((el) => getComputedStyle(el).position);
  expect(pos).toBe('fixed');
  const box = await dialog.boundingBox();
  expect(box && Math.round(box.y)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('ao abrir sem papel, pergunta Mestre ou Jogador', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Quem está à mesa?' });
  await expect(dialog).toBeVisible({ timeout: 20_000 });

  // Senha errada não entra
  await dialog.getByRole('button', { name: /Mestre/ }).click();
  await page.getByLabel('Senha do Mestre').fill('1234');
  await page.getByRole('button', { name: 'Entrar como Mestre' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Senha incorreta' })).toBeVisible();

  // Jogador escolhe a ficha e cai nela, sem o Escudo
  await page.getByRole('button', { name: 'Voltar' }).click();
  await dialog.getByRole('button', { name: /^Jogador/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Louis/ }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: /Louis/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ferramentas', exact: true })).toHaveCount(0);

  // Lembrado neste aparelho: recarregar não pergunta de novo
  await page.reload();
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Quem está à mesa?' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('PV mantém o rosa da ficha nas duas larguras da barra lateral', async ({ page }, info) => {
  test.skip(info.project.name === 'celular', 'O celular usa navegação inferior.');
  await page.goto('/?aba=castelo');
  await entrarComoMestre(page);
  const menu = page.getByLabel('Menu do app');
  const fichas = menu.getByRole('tab');
  await expect(fichas.first()).toBeVisible();
  const total = await fichas.count();
  for (const expandido of [false, true]) {
    if (expandido) await menu.getByTitle('Expandir menu').click();
    for (const ficha of await fichas.all()) {
      const barras = ficha.locator('span.h-full');
      await expect(barras.first()).toHaveCSS('background-color', 'rgb(214, 90, 110)');
      if (expandido) await expect(barras.last()).toHaveCSS('background-color', 'rgb(90, 158, 196)');
    }
    await expect(fichas).toHaveCount(total);
  }
});

test('realçar e rolar uma perícia mantém o nome e os dados no lugar', async ({ page }, info) => {
  test.skip(info.project.name === 'celular', 'A passagem do mouse exige um ponteiro.');
  await page.goto('/?view=player&sheet=pj-louis');
  const pericia = page.locator('.zine-skill-btn').first();
  await pericia.waitFor();
  await page.evaluate(() => document.fonts.ready);
  // A entrada da ficha também transforma a posição de todos os seus filhos.
  const aguardarAnimacoes = () =>
    pericia.evaluate(async (el) => {
      const animacoes = document.getAnimations().filter((animacao) => {
        const efeito = animacao.effect;
        return efeito instanceof KeyframeEffect && efeito.target?.contains(el) &&
          efeito.getTiming().iterations !== Infinity;
      });
      await Promise.all(animacoes.map((animacao) => animacao.finished));
    });
  await aguardarAnimacoes();
  const posicoes = () =>
    pericia.locator(':scope > span').evaluateAll((itens) =>
      itens.map((item) => item.getBoundingClientRect().toJSON())
    );
  const antes = await posicoes();
  await pericia.hover();
  await aguardarAnimacoes();
  expect(await posicoes()).toEqual(antes);
  await page.mouse.down();
  expect(await posicoes()).toEqual(antes);
  await page.mouse.up();
  expect(await posicoes()).toEqual(antes);
});

test('a ficha cabe com o menu aberto e a rolagem aparece na tela', async ({ page }, info) => {
  test.skip(info.project.name === 'celular', 'Menu lateral do computador');
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/?view=player&sheet=pj-louis');
  await page.getByTitle('Expandir menu').click();
  const pericias = page.locator('.zine-skill-btn');
  await pericias.first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  expect(await pericias.evaluateAll((items) =>
    items.every((item) => item.firstElementChild!.clientWidth === item.firstElementChild!.scrollWidth)
  )).toBe(true);
  await pericias.first().click();
  await page.getByRole('button', { name: 'Rolar teste' }).click();
  const resultado = page.locator('.zine-stamp:visible');
  await expect(resultado).toBeInViewport();
  await resultado.click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('o Alforge acompanha a identidade no computador e os ataques no celular', async ({ page }, info) => {
  await page.goto('/?view=player&sheet=pj-louis');
  const alforge = page.locator('#section-equipment');
  await expect(alforge).toHaveCount(1);
  const coluna = page.locator('.sheet-columns > div').filter({ has: alforge });
  await expect(coluna.locator(info.project.name === 'celular' ? '#section-attacks' : 'h1')).toHaveCount(1);
});

test('o modo sessão oculta edição e exportação e mantém os recursos em jogo', async ({ page }, info) => {
  await page.goto('/?aba=fichas');
  await entrarComoMestre(page);
  const modo = page.getByRole('button', { name: 'Modo sessão', exact: true });
  const editar = page.getByRole('button', { name: 'Editar identidade' });
  await expect(editar).toBeVisible();
  if (info.project.name === 'celular') {
    await expect(modo).toHaveCount(0);
    return;
  }
  await modo.click();
  await expect(editar).toHaveCount(0);
  await expect(page.getByTitle(/Abrir folha A4/)).toHaveCount(0);
  await expect(page.getByRole('slider', { name: 'Pontos de Vida' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rolar dados', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sair do modo sessão' }).click();
  await expect(editar).toBeVisible();
  await expect(page.getByTitle(/Abrir folha A4/)).toBeVisible();
});
