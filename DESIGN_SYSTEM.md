# Valgris Hub — Sistema de Design `v3` · "Dossiê Gravado"

> [!IMPORTANT]
> Em 2026-12-11 o usuário aprovou a direção **"R3"** (`docs/prototypes/ficha-r3.dc.html`), que vai substituir esta v3. Leia a seção 0 do `HANDOFF.md` antes de mexer na UI.

Fonte única de regras visuais do app. Vale para **todas** as telas (Fichas, Cartas, Castelo, Mapa 3D, Escudo do Mestre) em desktop `1440px`, celular `390px` e impressão A4. A versão anterior está em `docs/design-system-v2.md` (só histórico). As leis de gosto que embasam este documento estão em `docs/skills-taste-digest.md` (taste-skill, emilkowalski, vercel-labs e make-interfaces-feel-better).

> **Regra de ouro:** antes de inventar um valor, use um token daqui. Se nenhum serve, o token muda aqui primeiro e depois no app inteiro.

---

## 1. Direção

- **Dossiê gravado em ferro e osso:** preto-tinta quente, osso (`--ink`), fios de `1px`, um único acento (Lacre carmesim). Névoa fria e grão discretos no fundo do app.
- **Moderno por contenção:** poucos tamanhos, poucas alturas, alinhamento rigoroso. A ornamentação (faixas, chave `‹`, selos de dado, cantos em L) é **só** da ficha do personagem, que é um documento.
- **O conteúdo manda:** cor forte vem do conteúdo (PV/PD, elementos, cartas, mapa), não da moldura.

## 2. Grade e espaçamento

| Token | Valor | Uso |
| --- | --- | --- |
| Escala | `4 · 8 · 12 · 16 · 24 · 32 · 48` | Todo `gap`, `padding` e `margin`. `6px` só entre ícone e rótulo. Proibidos `10px`, `14px`, `20px` em layout novo. |
| Margem de página | `16px` celular · `24px` a partir de `sm` (`px-4 sm:px-6`) | Cabeçalho de módulo, barras de ferramentas e corpo da página **sempre** com a mesma margem. |
| Largura máxima | `1600px` (`mx-auto max-w-[1600px]`) | Todas as páginas de conteúdo. Castelo e Mapa ocupam a tela inteira. |
| Recuo de painel | `16px` celular · `24px` desktop | Moldura da ficha (`.sheet-dossier`), modais e painéis grandes. |
| Linha de cabeçalho de seção | `min-h-9` (`36px`), `items-center`, `justify-between` | Toda seção começa com título à esquerda e ações à direita na mesma linha. Colunas vizinhas começam na mesma altura. |

**Alinhamento:** todo bloco começa na borda do contêiner ou no início de uma coluna da grade. Nada de `position: absolute` para posicionar texto de layout. Texto é alinhado à esquerda (números à direita em tabelas).

## 3. Tipografia

Três famílias, cada uma com um papel fechado:

| Família | Pesos | Papel |
| --- | --- | --- |
| **Cinzel** | 600 · 700 | Marca, abas do app, títulos de página (`h1`) e de seção (`h2`), nome do PJ, atributos, siglas PV/PD/PA e faixas da ficha. Fonte de capitulares: as minúsculas viram versaletes. |
| **IBM Plex Sans** | 400 · 500 · 600 pontual | Todo o resto: corpo, rótulos, botões, campos, números. |
| **Cormorant Garamond** | 500 · 600 | Só dentro das **faces de carta**, citações em itálico e folhas A4 (conteúdo impresso). |

| Papel | Tamanho | Regras |
| --- | --- | --- |
| Título de página (`h1`) | `22px` Cinzel 700 | Um por módulo, no cabeçalho do módulo. |
| Título de seção (`h2`) | `16–18px` Cinzel 700 | Na ficha vira faixa (`.sheet-banner`, caixa alta `16px`, `0.14em`). Fora da ficha: título normal, sem caixa alta forçada. |
| Nome do PJ | `clamp(2.2rem, 4vw, 3.4rem)` Cinzel | Único texto gigante do app. |
| Subtítulo de item (`h3`) | `15px` Plex 500 | Habilidades, ataques, itens. |
| Corpo | `14–15px` Plex 400, `line-height 1.5–1.6` | `text-wrap: pretty` em parágrafos. |
| Rótulo, meta, botão | `13px` Plex 500 | **Piso do app: nada abaixo de `13px`** (exceto faces impressas). |

- `text-wrap: balance` em `h1–h3` (global).
- `tabular-nums` em todo número que muda (PV, PD, pratas, contadores, rolagens). Algarismos alinhados (`lining-nums`) nos números grandes em Cinzel.
- Caixa alta só onde a Cinzel faz o papel de letra gravada (abas, faixas, nome, perícias da ficha). Em Plex, caixa alta só em rótulos curtos da ficha (perícia, atributo), nunca em parágrafo.

## 4. Controles

**Só três alturas de controle** (`src/styles/theme.css`, `@layer components`):

| Classe | Altura | Padding | Fonte | Uso |
| --- | --- | --- | --- | --- |
| `ctl-sm` | `28px` | `0 10px` | `13px` 500 | Dentro de linhas, listas e cards (Rolar, Nova, Remover). |
| `ctl-md` | `32px` | `0 12px` | `13px` 500 | Barras de ferramentas e formulários (padrão). |
| `ctl-lg` | `40px` | `0 16px` | `14px` 500 | Ação principal de uma tela ou diálogo. |

- Combine **sempre** um estilo (`btn-primary` · `btn-secondary` · `btn-ghost`) com um tamanho (`ctl-*`). Não escreva `px-*`/`py-*`/`text-*` em botão de texto.
- Botões só de ícone: quadrados `h-7 w-7` (28) ou `h-8 w-8` (32), ícone `14–16px`.
- **Um** `btn-primary` por visão. O resto é secundário ou fantasma.
- Toque: em ponteiro grosso todo botão ganha alvo invisível de `44px` (`::before`); controles densos usam `.no-hit` e trazem o próprio alvo de `24px`.
- Pressão: `scale(0.96)` no `:active` (nunca menor que `0.95`), só `transform`, `160ms var(--ease-out)`.
- Campos (`.dossier-input`): altura igual ao `ctl` vizinho; `16px` de fonte em ponteiro grosso (evita zoom no iOS).
- Segmentados (Frente/Verso, Todas/Treinadas): altura `28px` ou `32px`, igual aos botões da mesma linha.

## 5. Superfícies, raios e imagens

- **Dois níveis no máximo:** fundo → superfície (`.dossier-surface`, `.dossier-frame`). Nunca card dentro de card.
- Superfícies levemente translúcidas (`86%`) para a névoa aparecer; borda `1px` `--line-default`.
- **Raio único:** `2px` (`--radius-xs`) em controles e superfícies; `9999px` só em pontos, anéis e selos redondos. Raios aninhados seguem `externo = interno + recuo` (com `2px` e recuo ≥ `8px`, o interno fica `0–2px`).
- Divisórias: fio `1px` (`border-line`), nunca sombra.
- **Imagens** (retratos, ameaças): classe `.img-outline` (contorno branco `10%`, `outline-offset: -1px`). Retrato grande da ficha é recortado, sem moldura, dissolvendo embaixo (`.sheet-portrait`).
- `object-fit: cover` em miniaturas, `contain` no retrato grande; `shrink-0` em todo avatar.

## 6. Cor

Tokens em `src/styles/theme.css` (`:root`): `--bg-void/canvas/surface/input`, `--ink`, `--ink-secondary`, `--ink-muted` (mín. 4.5:1), `--line-*`, `--accent*` (Lacre), `--valgris-blue*` (Castelo, PD, Energia), `--brass*` (alerta, Conhecimento), `--elem-*`.

- Acento carmesim em < 3% da tela: ação primária, aba ativa, foco, alerta.
- Texto de leitura sempre `--ink` ou `--ink-secondary`; `--ink-faint` só em separadores decorativos (`·`).
- Na ficha, marcas de PV/PD acesas são osso (`--ink`); a identidade de cor de PV (sangue) e PD (azul) fica no anel do selo.

## 7. Movimento

- Troca de aba, filtros, ± de PV/PD: **zero animação**.
- Hover: só cor/fundo/borda, `≤ 150ms`. Nunca `transition: all` (há teste que barra).
- Modais e gavetas `200–300ms` `var(--ease-out)`; saída mais rápida que entrada.
- `prefers-reduced-motion` zera transições e o `scale` de pressão.

## 8. Padrões por módulo

| Módulo | Cabeçalho | Regras próprias |
| --- | --- | --- |
| Todos | Faixa `bg-void` + `border-b`, `px-4 sm:px-6 py-3`, `h1` `22px` à esquerda, contagem/estado em `13px` muted, ações `ctl-md` à direita | — |
| **Fichas** | Seletor de PJ + barra Frente/Verso/Rolar (`ctl-md`) | Frente e verso dentro de `.sheet-dossier` (moldura com cantos em L, névoa, grão). Faixa do topo: Atributos (chave `‹` + selos) · Recursos (PV/PD/PA em faixa com selo) · Retrato. Corpo em 12 colunas: perícias `4` · habilidades e ataques `5` · equipamento `3`. Todas as seções começam com a linha de cabeçalho `min-h-9`. Perícia: nome · selo da perícia · `+` · selo do atributo · atributo (este último some no celular). Selos de dado: `DieSeal` (triângulo d4, quadrado d6, losango d8, pipa d10, pentágono d12, hexágono d20). |
| **Cartas** | Galeria/Ateliê como segmentado à direita | Faces de carta mantêm Cormorant e o desenho impresso. |
| **Castelo** | Barra de estado com Prata/Atenção/Suprimento | Rótulos do mapa ≥ `13px` em zoom 100%. |
| **Mapa 3D** | HUD em `dossier-frame` sobre a cena | Botões do HUD `ctl-md`, alvo `40px` no celular. |
| **Escudo** | Abas Ameaças/Desafios/Encontro | Lista à esquerda, detalhe no centro, encontro à direita; imagem da ameaça `96×112` com `.img-outline`. |

## 9. Checklist binário (antes de cada commit visual)

- [ ] Nenhum valor fora da escala `4/8/12/16/24/32/48` em layout novo.
- [ ] Todo botão de texto usa `btn-*` + `ctl-*`, sem `px/py/text` soltos.
- [ ] Cabeçalhos de seção vizinhos começam na mesma altura (`min-h-9`).
- [ ] Margem da página igual entre cabeçalho, barra e corpo (`px-4 sm:px-6`).
- [ ] Nada abaixo de `13px` fora das faces impressas.
- [ ] Números dinâmicos com `tabular-nums`.
- [ ] Imagens com `.img-outline` (exceto retrato recortado).
- [ ] `npm run lint`, `npm test`, `npm run build` e `npx playwright test` (axe WCAG 2.2 AA, sem rolagem horizontal) verdes.
