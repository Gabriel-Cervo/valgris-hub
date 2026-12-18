# Valgris Hub — Sistema de Design `v5.2` · Caderno e Zine do Fim

Fonte única de regras visuais do app. Vale para **todas** as telas (Fichas, Cartas, Castelo, Mapa, Ferramentas do Mestre, Improviso, Modo TV) em desktop `1440px` / `1280px`, celular `390px` e impressão A4.

Este documento é escrito para **quem vai contribuir** (pessoas e agentes de IA). Se você só tem 2 minutos, leia a §0 e a §3 (guia de cores).

- **Temas.** O Caderno abre no tema escuro com a paleta A3 por padrão. O tema claro é opcional. A escolha vale para o aparelho e é aplicada em `src/main.tsx` antes de montar a interface. Consulte a §2 para os pares de cores.
- **Código é a verdade:** tokens em [`src/styles/theme.css`](./src/styles/theme.css) e [`tailwind.config.js`](./tailwind.config.js); cor de atribuição em [`utils/profile.ts`](./src/features/sheets/utils/profile.ts) (`screenAccent` e `PROFILE_ACCENTS`). Em caso de conflito, o código vence e este arquivo deve ser corrigido no mesmo PR.
- **Galeria de prints (paleta A3):** [`docs/design/`](./docs/design/) — ver §9.
- **Protótipos históricos (estrutura/layout ainda valem, cores NÃO):** [`docs/prototypes/zine/`](./docs/prototypes/zine/) e [`fase2/`](./docs/prototypes/zine/fase2/) estão na paleta vívida antiga. A comparação das variações de paleta está em [`docs/prototypes/zine/matte/`](./docs/prototypes/zine/matte/) (A3 foi a aprovada).
- **Arquivo:** [`docs/archive/DESIGN_SYSTEM-v4-R3.md`](./docs/archive/DESIGN_SYSTEM-v4-R3.md) (R3, névoa cinza). Referência de gosto: [`docs/skills-taste-digest.md`](./docs/skills-taste-digest.md).

> **Regra de ouro:** antes de inventar um valor, use um token daqui. Se nenhum serve, o token muda **aqui primeiro** e depois no app inteiro. Nunca cole um hex solto em componente novo.

---

## 0. Resumo de bolso

| Pergunta | Resposta |
| --- | --- |
| Fundo da página? | `bg-z-black` (papel no claro, marrom-preto no escuro). |
| Painel / modal / gaveta? | `.z-panel` (`--bg-surface`, borda `3px` `--z-rule`). |
| Texto principal / secundário / dica? | `text-z-paper` / `text-z-ink2` / `text-z-ink3`. |
| Destaque principal (fora da ficha)? | `z-app` âmbar. |
| Destaque secundário / alerta / "só o mestre vê"? | `z-app2` rosa-queimado. |
| Dentro da ficha? | Preto, papel e **`--main`** da atribuição, mais as **zonas de cor** (§3.7): Vida em rosa, PD em azul, Ataques em papel, Alforge em âmbar. Nada de amarelo nem rosa avulsos fora dessas zonas. |
| Texto sobre cor chapada? | `text-z-black` acompanha o fundo do tema. |
| Cantos? | Raio `0`. Sombras? Duras, sem blur. |
| Fontes? | Gótica (títulos), Anton CAIXA ALTA (controles), Special Elite (texto), Garamond só em carta. |
| Botão principal? | `.z-btn-primary`, **no máximo 1 por visão**. |

---

## 1. Direção

- **Fanzine punk de terror em xerox, agora em papel envelhecido:** papel creme e tinta marrom-preta, invertidos no escuro, tipografia gótica + condensada pesada + máquina de escrever, blocos levemente tortos como papel colado, **raio `0` em tudo** e **sombras duras** deslocadas (sem `blur`).
- **Por que A3?** A paleta vívida original (amarelo/rosa/verde néon sobre preto puro) cansava a vista numa mesa de RPG por horas e brigava com a luz do ambiente. A3 mantém o mesmo contraste de hierarquia, mas com cores **menos saturadas e quentes** (comparativo em [`docs/prototypes/zine/matte/paleta-fosca-v2.png`](./docs/prototypes/zine/matte/paleta-fosca-v2.png)).
- **`--main` dentro da ficha, com zonas de cor:** a cor da atribuição (Vigilante verde, Executor rosa, Analista azul) marca a identidade, perícias e dons. Blocos funcionais usam a própria cor (§3.7) para a ficha não ficar de um tom só: Vida rosa-sangue, Determinação azul, Ataques papel, Alforge âmbar. Sem vermelho puro.
- **Fora da ficha:** `z-app` (âmbar) como destaque principal e `z-app2` (rosa-queimado) como secundário. Texto sobre qualquer um dos dois usa `text-z-black`.

![Entrada do app](./docs/design/a3-entrada.png)

---

## 2. Tokens (a única lista de cores permitida)

### 2.0 Temas de tela

Os nomes históricos dos tokens indicam funções. `z-black` acompanha o fundo e `z-paper` acompanha a tinta. As tabelas de valores das §§2.1–2.4 e as medições da §3.3 usam A3 como referência. Na tela, `html[data-theme="light"]` aplica os valores claros abaixo. Use as classes em ambos os temas.

| Função | Token Tailwind | Claro | Escuro |
| --- | --- | --- | --- |
| Fundo e texto sobre destaque | `z-black` | `#eee4d2` | `#14110f` |
| Tinta | `z-paper` | `#14110f` | `#eee4d2` |
| Painel e realce | `surface`, `surface-hover` | `#f8f0df`, `#e0d2ba` | `#1d1915`, `#26211b` |
| Texto auxiliar | `z-ink2`, `z-ink3` | `#40372c`, `#584a3d` | `#bfb3a0`, `#9b8f7b` |
| Perícia d4 | `ink-faint` | `#625342` | `#8a7f6c` |
| Fios e espaços vazios | `z-rule`, `z-empty` | `#bdad95`, `#8a785f` | `#342d26`, `#5c5246` |
| Âmbar | `z-app` | `#704300` | `#e8b83c` |
| Rosa, PV e Executor | `z-app2` | `#90243e` | `#d65a6e` |
| Azul, PD e Analista | `z-mind` | `#205575` | `#5a9ec4` |
| Verde e Vigilante | `z-ok` (`--status-ok`) | `#245c39` | `#6bbd7a` |

Os canais `--base-rgb`, `--surface-rgb` e `--rose-rgb` permitem transparência nas classes Tailwind. O contraste alto trabalha sobre o tema escolhido. Cartas de tamanho fixo, prévias A4 e impressão mantêm A3. Para verificar, alterne o tema com uma carta aberta e confira a prévia de impressão.

### 2.1 Superfícies, tinta e fios

| Token CSS | Tailwind | Valor | Papel |
| --- | --- | --- | --- |
| `--z-black` | `bg-z-black` `text-z-black` | `#14110f` | Fundo global **e** cor do texto sobre blocos chapados. |
| `--bg-surface` | `bg-surface` | `#1d1915` | Painéis, modais, gavetas (`.z-panel`). |
| `--bg-surface-hover` | `bg-surface-hover` | `#26211b` | Hover de linha/lista sobre painel. |
| `--z-mind` | `text-z-mind` `bg-z-mind` | `#5a9ec4` | Mente e Determinação. |
| `--z-paper` | `text-z-paper` `bg-z-paper` | `#eee4d2` | Tinta principal: títulos, valores, etiqueta "papel". |
| `--z-ink-2` | `text-z-ink2` | `#bfb3a0` | Texto corrido (descrições, notas, citações). |
| `--z-ink-3` | `text-z-ink3` | `#9b8f7b` | Metadados, dicas, controles inativos. |
| `--z-muted-skill` | `text-ink-faint` | `#8a7f6c` | Perícias `d4` e texto desbotado. **Só sobre `bg-z-black`** (ver contraste). |
| `--z-rule` | `border-z-rule` | `#342d26` | Fios de `3px`, bordas de painéis e controles. |
| `--line-default` | `border-line` | `#3f372e` | Borda um pouco mais forte (campos). |
| `--z-empty` | `border-z-empty` | `#5c5246` | Quadrados vazios (PV/PD/PA gastos), nós trancados. |

### 2.2 Destaques

| Token CSS | Tailwind | Valor | Papel |
| --- | --- | --- | --- |
| `--z-app` | `bg-z-app` `text-z-app` `border-z-app` | `#e8b83c` (âmbar) | Destaque **principal** fora da ficha: aba ativa, ação principal, nó ativo, título de painel. |
| `--z-app-2` | `bg-z-app2` `text-z-app2` `border-z-app2` | `#d65a6e` (rosa-queimado) | Destaque **secundário**: Atenção, perigo, rumores, oponentes, "só o mestre vê", moradores. |
| `--main` | `bg-z-main` `text-z-main` | por atribuição (§2.3) | **Única** cor de destaque **dentro da ficha**. Definida no contêiner raiz via `screenAccent(sheet.profile)`. Fora da ficha vale `--z-app`. |
| `--main-wash` | — | `color-mix(--main 10%, transparent)` | Realce sutil em hover/rolagem na ficha. |

### 2.3 Cor por atribuição (`CharacterSheet.profile`)

| `profile` | `--main` | Texto sobre `--main` | Nome |
| --- | --- | --- | --- |
| `Vigilante` | `#6bbd7a` | `#14110f` | verde-musgo |
| `Executor` | `#d65a6e` | `#14110f` | rosa-queimado (mesmo `z-app2`) |
| `Analista` | `#5a9ec4` | `#14110f` | azul-aço |

> Atribuição desconhecida cai em Vigilante. Para mudar essas cores, revise os tokens em `theme.css` e `PROFILE_ACCENTS` em `utils/profile.ts` **e** esta tabela (há teste em `src/__tests__/sheets.test.ts`).

### 2.4 Elementos (etiquetas de carta) e status

| Token | Valor | Uso |
| --- | --- | --- |
| `--elem-sangue` | `#d65a6e` | Etiqueta/`.z-tag` do elemento Sangue. |
| `--elem-morte` | `#bfb3a0` | Morte. |
| `--elem-conhecimento` | `#e8b83c` | Conhecimento. |
| `--elem-energia` | `#5a9ec4` | Energia. |
| `--elem-medo` | `#eee4d2` | Medo. |
| `--elem-mundano` | `#9b8f7b` | Mundano. |
| `--status-ok` | `#6bbd7a` | Sucesso/confirmação (`--status-ok-wash` = fundo `14%`). |
| `--status-warn` | `#e8b83c` | Aviso (`--status-warn-wash`). |
| `--status-danger` | `#d65a6e` | Erro/destrutivo (`--status-danger-wash`). |

> Os tokens legados do Tailwind (`brass`, `crimson`, `valgris`, `obsidian`, `ivory`) existem só por compatibilidade e já apontam para A3. **Em código novo use `z-*`.**

---

## 3. Guia de cores: qual usar e quando

### 3.1 Árvore de decisão

```
É fundo de página?                          → z-black
É superfície que "flutua" (painel/modal)?   → surface (.z-panel)
É texto?
  ├─ título ou valor que importa            → z-paper
  ├─ parágrafo / descrição                  → z-ink2
  └─ dica, metadado, desativado             → z-ink3  (d4: ink-faint, só sobre z-black)
É a única ação principal da tela?           → .z-btn-primary (z-app, ou --main na ficha)
É algo ativo/selecionado?                   → chapado z-app (ou --main na ficha) + texto z-black
É alerta, perigo, segredo do Mestre?        → z-app2 (rosa), nunca vermelho puro
É confirmação ("ok", sucesso)?              → status-ok
Está dentro de uma ficha?                   → z-black / z-paper / --main (+ cinzas) e as zonas de §3.7
É divisória ou borda?                       → z-rule (padrão) · z-empty (vazio/trancado)
```

### 3.2 Matriz de uso

| Cor | Use para | Não use para |
| --- | --- | --- |
| **Âmbar `z-app`** | Aba ativa, botão principal, nó ativo do Castelo, título de painel, rodada atual, "Prata", contadores de progresso, borda de foco fora da ficha. | Texto corrido, dentro da ficha (exceto a zona Alforge, §3.7), alertas, mais de um botão principal. |
| **Rosa `z-app2`** | Atenção/Contagem Regressiva, rumores, oponentes, "só o mestre vê" (tracejado), moradores/vantagens, PV do grupo no Escudo, ações destrutivas. | Ação principal, decoração gratuita, dentro da ficha (exceto a zona Vida, §3.7, e o Executor, que o usa como `--main`). |
| **`--main`** | Destaque **na ficha**: retrato, nome, perícias, dons e barras de dons, PA, rolagem, botão principal da ficha. Dentro de uma zona (§3.7) ele vira a cor da zona. | Fora da ficha (use `z-app`). |
| **Papel `z-paper`** | Títulos, números grandes, `.z-tag--paper`, bordas de modais ativos. | Texto longo (cansa; use `z-ink2`). |
| **`z-ink2` / `z-ink3`** | Corpo de texto / dicas. | Texto de ação (botão), títulos. |
| **`z-rule` / `z-empty`** | Fios, bordas, vazios, trancados. | Texto (contraste `1,4:1` e `2,5:1`: **proibido**). |
| **Verde/azul de atribuição** | Vigilante e Analista. Verde para Emoção e azul para Mente e PD. | Decoração fora da ficha. |
| **`status-ok`** | Confirmações discretas. | Substituir `--main`. |

### 3.3 Pares aprovados (contraste real, WCAG 2.2)

Medidos sobre o fundo `#14110f` (em painel `#1d1915` o valor cai ~7%):

| Par | Razão | Uso permitido |
| --- | --- | --- |
| `z-paper` `#eee4d2` | `14,9:1` | Qualquer texto. |
| `z-ink2` `#bfb3a0` | `9,1:1` | Qualquer texto. |
| `z-ink3` `#9b8f7b` | `5,9:1` | Texto ≥ `13px`. |
| `ink-faint` `#8a7f6c` | `4,8:1` (`4,4:1` em painel) | Só `d4` sobre fundo, ≥ `13px`. **Nunca** em `.z-panel`. |
| `z-app` `#e8b83c` | `10,2:1` | Texto e chapado. |
| `z-app2` `#d65a6e` | `5,0:1` | Texto ≥ `13px` e chapado (texto `#14110f` sobre ele: `5,0:1`). |
| Vigilante `#6bbd7a` / Analista `#5a9ec4` | `8,2:1` / `6,4:1` | Texto e chapado. |
| `z-rule` / `z-empty` | `1,4:1` / `2,5:1` | **Só bordas/preenchimentos**, nunca texto. |

Texto **sobre cor chapada**: sempre `#14110f` (`text-z-black`). Nunca papel sobre âmbar/rosa/verde/azul.

### 3.4 Exemplos de uso (TSX)

```tsx
{/* Painel com título gótico e ação principal única */}
<section className="z-panel z-panel--shadow p-4">
  <h2 className="z-title text-z-app text-3xl">escudo tático do mestre</h2>
  <p className="font-typewriter text-z-ink2">Rodada 1 · Geral</p>
  <button className="z-btn-primary ctl-md px-4">Avançar fase</button>
  <button className="z-btn ctl-md px-3">Distância</button>
</section>

{/* Alerta / só o Mestre vê (rosa, tracejado) */}
<div className="border-2 border-dashed border-z-app2 p-3">
  <span className="z-tag z-tag--pink">Só o mestre vê</span>
</div>

{/* Estado ativo: chapado + texto `text-z-black`, aria-pressed faz o resto */}
<button className="z-btn ctl-sm" aria-pressed={ativo}>Combate</button>

{/* Metadado e dica */}
<p className="font-typewriter text-z-ink3 text-[13px]">clique para rolar</p>
```

```tsx
{/* ERRADO: hex solto, canto redondo, vermelho, font-bold, transição genérica */}
<button className="rounded-xl bg-[#ff3b3b] font-bold transition-all" style={{ color: '#fff' }} />
```

### 3.5 Exemplos visuais (A3)

**Ficha (Vigilante, `--main` verde):** retrato, perícias e dons em `--main`; Vida em rosa, Determinação em azul, Ataques em papel, Alforge em âmbar (§3.7). O dom Ímpeto mostra a barra de espaços.

![Ficha A3](./docs/design/a3-ficha.png)

**Ficha no celular (390px):** uma coluna, alvos de toque de 44px.

![Ficha celular A3](./docs/design/a3-ficha-celular.png)

**Castelo:** ativo = bloco âmbar torto; em obra = borda âmbar `3px` + "em obra · 1/4"; disponível = borda papel + requisitos e preço ("0/4 · 5 pratas"); trancado = tracejado cinza com cadeado; desconhecido = tracejado cinza com "?"; morador = rosa.

![Castelo A3](./docs/design/a3-castelo.png)

**Ferramentas do Mestre** (antigo Escudo): abas `.z-btn` (ativa âmbar), PV em quadrados rosa, PD em quadrados papel, oponentes com rosa.

![Ferramentas A3](./docs/design/a3-escudo.png)

**Menu lateral:** itens com subitens (Fichas, Ferramentas, **Acessos**) mostram/escondem o conteúdo pela seta `.side-group-toggle` (32px, sem fundo, `ChevronDown` girado −90° quando fechado); em Acessos o próprio cabeçalho é o botão. Subitens usam `.side-sub-btn`. O estado do sync só aparece com problema.

**Improviso:** atalho independente, sem o cabeçalho das Ferramentas, subabas `.z-btn`, tabelas agrupadas por tipo (cabeçalho âmbar Anton 13px, fixo ao rolar) com seletor **Tipo**, vazio em tracejado com título gótico.

![Improviso A3](./docs/design/a3-improviso.png)

**Mapa 3D (HUD sobre a cena):** bloco âmbar torto, `HexCard` preto com borda papel, rumor em rosa.

![Mapa A3](./docs/design/a3-mapa.png)

**Modo TV (`?view=display`):** somente leitura, **sem dados do Mestre**, botão Cortina de um toque.

![Modo TV A3](./docs/design/a3-modo-tv.png)

### 3.6 Cartas e impressão também são A3

`CardFace`, `CardBack`, `PrintDeckSheets`, `PocketmodSheet`, `TentCardsSheet`, `CastleBaseBoardSheet` e `print.css` usam a **mesma paleta A3** (sem exceção). O Códice usa Georgia do sistema, com Times New Roman e serif como alternativas. A tipografia dos versos permanece a mesma.

![Carta no modal](./docs/design/a3-carta-modal.png)

![Galeria de cartas](./docs/design/a3-cartas.png)

- **Frentes · Códice** (`CardFace`). Papel `z-paper`, tinta `z-black`, moldura dupla, categoria à esquerda e custo, código ou estado à direita. Ícone Lucide central sem ornamentos, título em caixa alta, efeito com capitular UnifrakturCook e descrição em itálico. Elemento à esquerda no rodapé, cargas à direita quando aplicável. A impressão deixa os quadrados vazios.
- Condições preservam o código e a frequência. Rituais mostram círculo, custo, DT, execução, alcance, duração e a regra de pagar com a vida. Alas mostram estado, obra, benefício, preparo, linha para morador e relógio de treino. Boatos mantêm o relato e a frase em itálico.
- Blocos sobre o fundo escuro usam `#1d1915`; texto é `#eee4d2`, `#bfb3a0` ou o destaque. Sobre âmbar, rosa ou azul chapado, texto `#14110f`. Nada de painel claro dentro de prancha, pocketmod ou cavalete; o único branco é o papel em volta das peças recortáveis (cartas, cavaletes) e frente, verso e sangria usam o mesmo fundo `z-paper`.
- Os versos mantêm as gravuras, molduras e símbolos sobre o papel do Códice. A tinta do verso heráldico usa `backPlateInk` e `backPlateFrame` em `palettes.ts`.

![Prancha da Base](./docs/design/a3-prancha.png)

- Na impressão, fundo `#14110f`, tinta `#eee4d2`, fios `#342d26`, metadados `#9b8f7b`, texto de apoio `#bfb3a0`. Há opção explícita **Modo econômico** na prévia A4 e na Prancha da Base para provas com menos tinta em impressoras domésticas (mantendo A3 como padrão e o QR Code escuro sobre claro), além de calibração fina do verso (`±3 mm`) no modo Duplex. Cuidado: a impressora fosca pode escurecer; confira uma prova antes de imprimir lote.
- Exceção única: a escala de estados da Membrana em `TentCardsSheet` (azuis claros e `#450A0E`) é uma legenda própria, não parte da paleta.


### 3.7 Zonas de cor da ficha

A ficha toda em `--main` cansava e escondia a hierarquia. Cada bloco funcional agora troca o `--main` **localmente** com uma classe de zona (`theme.css`), então tags, quadrados, cargas, setas e realces do bloco mudam juntos sem tocar nos componentes:

| Classe | `--main` vira | Onde |
| --- | --- | --- |
| *(nenhuma)* | cor da atribuição | Retrato e nome, perícias, dons (e as barras de espaços), PA, carimbo de rolagem. |
| Dados e etiquetas | Físico rosa, Mente azul, Emoção verde do Vigilante | Atributos e PD azul (`--z-mind`). |
| `.zine-zone-life` | `z-app2` rosa-sangue `#d65a6e` | Barra de Vida (PV). No Executor coincide com a atribuição. |
| `.zine-zone-paper` | `z-paper` `#eee4d2` | Ataques (etiqueta, nomes, realce). |
| `.zine-zone-gear` | `z-app` âmbar `#e8b83c` | Alforge (etiqueta, cargas `■ □`, realce). |

A Folha A4 (`printable-a4/`) repete essas zonas no estilo inline. Cada zona recalcula `--main-wash` (o valor da raiz seria âmbar); `.zine-sheet` também recalcula para a cor da atribuição. Texto sobre zona chapada usa `text-z-black`. Zona nova? Documente aqui e em §8.

---

## 4. Tipografia (100% local via `@fontsource`)

Quatro famílias, subconjunto `latin`, sem Google Fonts:

| Família | Classe Tailwind | Papel |
| --- | --- | --- |
| **UnifrakturCook** `700` | `font-gothic` | Marca `Valgris`, nome do PJ, títulos de página e seção (`.z-title`). Minúsculas, exceto nomes próprios. |
| **Anton** `400` | `font-display` / `font-anton` | Condensada pesada, **sempre CAIXA ALTA**: atributos, cabeçalhos das perícias, valores de PV/PD/PA, etiquetas (`.z-tag`), botões, abas. |
| **Special Elite** `400` | `font-typewriter` | Máquina de escrever: texto corrido, descrições, dicas, contadores, custos, campos `.z-input`. |
| **EB Garamond** | `font-serif` | **Exclusiva** das cartas e do Ateliê A4. |

- **Tamanho ajustável:** o jogador escolhe o tamanho do texto (§5.2). Escreva tamanhos em `px`/`rem` normalmente (classes Tailwind ou CSS); o build multiplica por `--text-scale`. `style={{ fontSize }}` inline e `fontSize` de SVG **não** escalam: não use em texto de interface.
- **Piso da UI:** `13px` em todo controle, rótulo e metadado (exceção: faces de carta impressas). Inputs `≥ 16px` no celular (evita zoom no iOS).
- `tabular-nums` em todo número dinâmico (PV, PD, PA, pratas, contadores, rolagens).
- **Sem `font-bold`** (Anton e UnifrakturCook têm peso único; teste automatizado protege).

---

## 5. Forma, espaçamento e componentes `.z-*`

- **Raio `0`:** proibido `rounded-*`. Nada tem canto arredondado.
- **"Papel colado":** blocos de destaque e etiquetas usam rotação sutil (`±1,5deg` a `-5deg`). **Nunca** rotacionar texto corrido, tabelas ou listas.
- **Sombras duras:** deslocamento sólido sem blur: `4px 4px 0 #000`, `6px 6px 0 var(--z-app)`. Os valores em `shadow-[…]` devem usar os hexes A3 (`#e8b83c`, `#d65a6e`, `#14110f`) ou `#000`.
- **Escala:** `4 · 8 · 12 · 16 · 24 · 32 · 40 · 48`. Margem de página `16px` celular · `24px` desktop. Largura máxima `1600px` (Castelo e Mapa 3D usam a tela cheia).

### 5.1 Quando usar cada componente

| Componente | Visual | Use quando | Não use quando |
| --- | --- | --- | --- |
| `.z-btn` | Anton caixa alta, borda `2px` `--z-rule`, fundo `--z-black`. `aria-pressed="true"`/`.is-active` → chapado `--main`/`z-app` + texto `text-z-black`. | Ação comum, filtro, alternador, aba em grupo. Combine com `ctl-sm` (28px), `ctl-md` (32px) ou `ctl-lg` (40px). | A ação é a principal da tela. |
| `.z-btn-primary` | Chapado `--main` (ficha) / `z-app`, texto `text-z-black`, sombra dura `4px`; `:active` desce `2px`. | A **uma** ação principal da visão (Rolar dados, Novo nó, Avançar fase). | Mais de 1 por visão; ação destrutiva. |
| `.z-btn-ghost` | Special Elite `--z-ink-3`, transparente, sublinhado no hover. | Cancelar, fechar, ação discreta. | Qualquer ação que precise ser descoberta rápido. |
| Ação destrutiva / alerta forte | Não existe `.z-btn-danger`. Use `.z-btn` com `border-z-app2 text-z-app2`, ou chapado `bg-z-app2 text-z-black` quando for confirmação final. | Apagar, limpar, "Grupo está aqui". | Ação neutra. |
| `.z-tag` | Etiqueta Anton `14–18px`, chapada `--main`; variantes `--paper`, `--pink`, `--outline`, `--muted`; rotação `±1,5deg`. | Rótulo de seção, condição, lesão, elemento, "só o mestre vê". | Frases longas. |
| `.z-title` | UnifrakturCook minúscula, cor `--main` (ou `text-z-app`/`text-z-paper`). | Título de página, seção recolhível, cabeçalho de painel. | Rótulos de campo (use Special Elite). |
| `.z-panel` | `#1d1915`, borda `3px` `--z-rule`; `.z-panel--shadow` adiciona sombra dura `6px`. | Modal, gaveta, cartão, HUD, painel do Escudo. | Aninhar painel dentro de painel. |
| `.z-input` | Fundo `--z-black`, borda `2px` `--line-default`, foco `--main`, Special Elite com tamanho definido pelo campo (mínimo de `16px` no celular). No Safari, os campos usam métricas ajustadas da mesma fonte para centralizar o texto. | Texto, `select`, `textarea`. | — |

- **Toque (WCAG 2.2 AA):** todo controle `≥ 24×24px` (mesmo com `.no-hit`). Em `(pointer: coarse)` botões ganham alvo invisível de `44px`.
- **Foco visível:** `outline: 3px solid var(--main)` com `offset 2px`. Nunca remova.

### 5.2 Legibilidade ajustável

Botão **Acessibilidade** (menu lateral no desktop; **Mais** no celular), aberto a Mestre e jogadores. A escolha vale por aparelho (`valgris-hub:legibilidade:v1`) e aplica `data-texto` / `data-contraste` no `<html>` antes da primeira pintura ([`src/lib/legibility.ts`](./src/lib/legibility.ts)).

| Tamanho do texto | `--text-scale` |
| --- | --- |
| Padrão | `1` |
| Grande | `1.15` |
| Maior | `1.3` (abas inferiores do celular param em `1.15`) |

- Só o **texto** cresce ([`scripts/postcss-text-scale.mjs`](./scripts/postcss-text-scale.mjs)); espaçamentos e alvos ficam. Blocos com texto precisam de altura mínima, não fixa, e de posições absolutas que acompanhem `--text-scale`.
- **Ficam fixos:** faces e versos de carta (`.texto-fixo`), folhas A4 (`.a4-preview-wrapper`), impressão e os rótulos SVG da árvore do Castelo (ela tem zoom próprio).

| Contraste **Alto** | Padrão → Alto |
| --- | --- |
| `--z-paper` | `#eee4d2` → `#faf3e4` |
| `--z-ink-2` | `#bfb3a0` → `#e0d6c4` |
| `--z-ink-3` | `#9b8f7b` → `#c6bba7` |
| `--z-muted-skill` | `#8a7f6c` → `#b3a894` |
| `--z-rule` | `#342d26` → `#6e6253` |
| `--z-empty` | `#5c5246` → `#94856f` |
| `--line-default` | `#3f372e` → `#7e705f` |

Para o contraste valer, use as classes/variáveis (`text-z-ink3`, `var(--z-ink-3)`), nunca o hex. Os tokens de tinta e fio agora são `var()` no Tailwind, então **modificadores de opacidade neles (`text-z-ink2/80`) não funcionam**.

---

## 6. Movimento

Tudo zera em `prefers-reduced-motion: reduce`. **Proibido `transition: all`** — liste propriedades.

| Momento | Regra | Comportamento |
| --- | --- | --- |
| Troca de abas / filtros | `0ms` | Instantâneo. |
| Abrir a ficha | `zSlam` | Colunas batem na mesa em `0.5s`, **sempre `opacity: 1`** (axe). |
| Rolar atributo | `zSpinA/B` | Dado gira `720deg` em `0.6s`; linha ganha `--main-wash`. |
| Carimbo de rolagem | `zStampA/B` | `scale(1.6)` → `-3deg` em `0.42s`. |
| Marcar PV/PD/PA ou nó | `zPopA/B` | Pulso `scale(1.25)` em `0.28s`. |
| Expandir seção/dom | `zDrop` | `translateY(-6px)` → `0` em `0.22s`. |
| Nome do PJ | `zFlick` | Falha de luz a cada `6s`. |
| Pressão de botão | `:active` | `translate(2px, 2px)` e a sombra recolhe. |

---

## 7. Ordenação das perícias (Ficha digital + Folha A4)

A ficha digital abre em ordem alfabética (pt-BR). Os títulos **Perícia**, **Atributo** e **Dado** ordenam a lista. A primeira seleção de Dado começa pelo maior valor. Repetir o clique inverte a ordem. Só o título ativo recebe uma seta e a cor da atribuição. Empates seguem a ordem alfabética da perícia. A lupa abre a busca por nome ou ação.

Os nomes usam Arial ou a fonte sem serifa do sistema. Atributo e dado usam fonte monoespaçada. O dado da perícia aparece em `--main` ou `z-ink2` para d4. O dado do atributo aparece ao consultar o teste. Cada aptidão tem uma linha própria.

A Folha A4 mantém a ordenação por dado decrescente com desempate alfabético.

---

## 8. Padrões por módulo

| Módulo | Aplicação (v5.2) |
| --- | --- |
| **Shell & Entrada** (`AppShell`, `WelcomeGate`) | Caderno aberto no primeiro acesso, cabeçalho fixo com alternância de tema e controle de largura. Estrela cheia em **Na sessão**, vazia em **Acervo**. Improviso tem atalho independente. O módulo atual recebe uma faixa inclinada de tinta com letras âmbar no claro e tinta escura sobre papel no escuro. Fichas mantém PV e PD. Acessos e Outros ficam abaixo dos módulos. No celular, tema no topo e módulos na base. |
| **Fichas** (`features/sheets`) | `--main` da atribuição com zonas de cor (§3.7). Grade com 1, 2 ou 3 colunas conforme a largura útil. No desktop, Alforge e prata ficam abaixo do retrato, recursos e ataques no meio, perícias e dons à direita. No celular, o Alforge segue os ataques. No desktop, o resultado fica fixo por 6 segundos e abre o histórico ao clicar. Retrato P&B em retícula, dados poligonais em rosa, azul e verde, PD azul, PV/PD/PA em quadrados (`role="slider"`), com o PA extra de Segredo do Aço indicado na carta equipada, perícias em lista com cabeçalhos clicáveis e seta de ordenação (§7). A linha abre a consulta do teste. Ataques sem moldura, com nome e valores em Anton de 20 px e demais textos de 16 px. Atributo e perícia ficam acima de Teste e Dano, lado a lado com o dano em fundo de papel. O efeito vem abaixo. Dons em acordeão (dom com espaços, como o Ímpeto, mostra a barra sempre à vista com +1 / Usar / Apagar), **ataques** e **alforge** com etiqueta recolhível (`.zine-th`, lembrado por aparelho; Pavor e DT ficam à vista), alforge só com os itens do PJ (os do grupo ficam fora da ficha), com `CardFace` via `createPortal` e sem o texto livre de equipamento, carimbo de rolagem. No computador, condições, lesões e traumas mostram seus efeitos abaixo do retrato, a preparação escolhida ganha destaque e os dons mostram custo e saldo insuficiente antes de abrir. O modo sessão oculta agendamento, edição estrutural e exportação enquanto a tela está aberta. História, diário, objetivos, relações e relógios são recolhíveis no verso. No celular, as marcas ficam no rodapé. Acima da barra de ações, cartão `.z-panel` da próxima sessão (`NextSessionCard`: Mestre marca e vê presenças; jogador responde Confirmo / Não vou). Verso (`SheetBack`), recap público e modais herdam `--main`. No verso, diário secreto e objetivos pessoais só para o jogador dono da ficha (etiqueta “Só você vê”). O assistente de descanso tem abas Descanso · Fogueira · Tempo no Castelo (aba ativa âmbar, 1 `.z-btn-primary` por aba). |
| **Folha A4** (`PrintableSheetA4`) | "Print" da ficha em A4 paisagem, frente e verso (2 páginas), `print-color-adjust: exact`. **Verso** (`printable-a4/BackPage`): história e notas públicas com pautas, vínculos com 3 pontos vazados (rosa e rótulo "negativa" nas relações negativas) e relógios pessoais vazados, mais linhas em branco; nunca notas do Mestre nem diário privado. **Frente:** 3 colunas, dons abertos com a barra de espaços (`trackMax`) em linha própria. Mesmas zonas de cor da ficha (§3.7): vida rosa, determinação e ataques papel, alforge âmbar, o resto na cor da atribuição. O bloco da identidade acompanha o conteúdo e o resto da coluna vira pautas de anotações. O alforge da frente mostra só os itens que cabem inteiros (medidos no navegador); os demais vão para "alforge · continuação" no verso, com aviso "+N no verso" ao lado da etiqueta. Sem carimbo de rolagem (`.zine-stamp` some na impressão). Campos à mão: linha sublinhada (`border-bottom: 2px`). Quadrados vazados. |
| **Cartas** (`features/cards`) | Moldura A3 (âmbar, filtros `.z-btn`, tiles com borda `3px`); faces, versos e folhas de impressão também em A3 (§3.6). A galeria, o alforge, a inspeção, o editor e o Ateliê compartilham o Códice para itens, condições, rituais, alas e boatos. Dono, visibilidade e controles ficam fora da moldura. O Arsenal de Herborista e o grupo compartilham a carta de Bálsamo de Ervas Secas. |
| **Castelo** (`features/castle`) | Árvore radial em blocos de papel colado, com cinco estados: ativa = âmbar + texto `text-z-black`; em obra = borda âmbar `3px` + "em obra" (o jogador vê o que libera, sem botão de restaurar); disponível = borda papel `2px` + requisitos cumpridos e preço; trancada = tracejado `z-empty` + cadeado; desconhecida = tracejado + "?" (revelada depois de falar com NPCs; o jogador não vê nada dela); ativa parada (falta repor) = "parada" no bloco e aviso rosa na lâmina. Moradores em rosa; contatos dos vales em rosa no setor próprio "contatos", ligados ao núcleo. Abaixo de 768 px, setores expansíveis substituem a árvore. Sustento começa aberto. A contagem por setor inclui as ocultas, com cartões anônimos de interrogação ou cadeado para o jogador. As alas mostram o progresso, o preço e as dependências clicáveis. Os detalhes levam às melhorias liberadas e às demais ligações entre setores. A árvore ocupa o espaço abaixo da barra no computador. A roda do mouse aproxima e afasta o mapa em torno do cursor. A prévia permanece aberta no trajeto até a lâmina, que rola independentemente do editor, com o ponteiro sobre os detalhes. A lâmina da ala lista os **requisitos** em checklist (quadrado `2px` vazio ou âmbar cheio, nome, tipo e formas de conseguir em `z-ink3`, contador `1 / 4`); o Mestre marca tocando no item, e a ala pedida se cumpre sozinha. Depois vêm Reposição (com "Marcar parada" para o Mestre), Benefício e Preparo. Nomes dos setores em gótica `z-ink3` a 80%, com Bruxaria e religião no alto e Abrigo embaixo, calculados para ficar fora dos blocos de cada setor. Barra de topo: prata no cofre do castelo, dado de Suprimento (ícone de trigo) e etiquetas de contagem por estado. A Atenção não aparece no app: fica no planejamento de sessão do Mestre. |
| **Mapa** (`features/hexcrawl`) | Placa âmbar sobre a cena. O editor mostra hexes, testes de Suprimento e risco na chegada antes de Viajar. O painel Viagem ocupa o lugar do editor e destaca o resultado com uma régua âmbar. Apenas o Mestre vê essas ações. O jogador vê o `HexCard` preto com borda papel e rumores em rosa. |
| **Ferramentas** (`features/dm`, antigo Escudo DM) | Título gótico âmbar com o resumo da rodada logo abaixo. As abas `.z-btn` começam em outra linha. Em seguida vêm a faixa de cena, o grupo com losango na cor da atribuição + PV rosa / PD papel só em número, com ajuste `−` [valor] `+` (`StatStepper`), oponentes com borda rosa; no bestiário, cada ameaça da lista tem atalho `.z-btn` (espadas) que põe 1 no encontro atual, Membrana e Contagem Regressiva em quadrados rosa. No Encontro, faixa **cenas preparadas** no topo (gótica `z-ink3`, uma `.z-btn` por cena com contagem de oponentes e desafios; a carregada fica `is-active`; Salvar/Atualizar, Salvar como nova, Cena em branco; quadrado rosa quando há mudança não salva) e bloco **Desafios na cena** (`.z-tag` âmbar, cartões com fio esquerdo âmbar e pistas num `details`). **Desafios e Pontos:** lista recolhível (trilho de `44px` com “Mostrar lista” vertical; lembrada por aparelho), agrupada por caso · cena, com filtro “Na cena” ao lado da busca; cada item tem atalho `.z-btn` (claquete) que põe o desafio na cena de destino sem abri-lo, como o das ameaças (vira check `is-active` quando já está lá). Na ficha do desafio, seletor **Cena de destino** (cena atual ou uma preparada) ao lado de “Pôr na cena”, o `.z-btn-primary` (vira “Na cena” `is-active`); a linha “Está em …” lista todas as cenas com o desafio; estado e exportação numa segunda linha `ctl-sm`. Na ficha, **Desafios de Acesso** vêm antes do Quadro de Informações; as pistas trancadas por um desafio ficam logo abaixo dele (recuo com fio esquerdo `z-rule`, rótulo “Pistas atrás deste bloqueio” / “Pistas liberadas”) e o quadro mostra só as livres. No editor, cada pista tem o seletor “Livre / Atrás de: …”. **Improviso** (`dm/improv`, atalho independente) tem título e subabas próprios, sem a barra das Ferramentas. Tem tabelas agrupadas por tipo (Clima, NPC, Viagem, Complicações paranormais…) com seletor Tipo (texto centralizado verticalmente também no Safari); dentro do grupo o nome não repete o tipo (Clima → “Primavera”, não “Clima — primavera”; o Resumo da sessão e o Cmd+K seguem com o nome inteiro), atividade por PJ. **NPCs** e **Linha do Tempo** (`dm/chronicle`, só leitura): cartões `.z-panel` com etiqueta de atitude e `details`; linha vertical com marco âmbar (sessão) ou vazado (evento). |
| **Estrelas e Desejos** (`SessionFeedbackDialog`, `SessionFeedbackPrompt`) | Mestre: diálogo compacto com a situação por PJ, estrelas com fio âmbar e desejos com fio rosa. Jogador: folha ancorada embaixo no celular, dois campos `16px`, Enviar (primário) e Pular. |
| **Modo TV** (`?view=display`) | Somente leitura, zero dados do Mestre, controle remoto pelo Mestre (Cortina, Mapa 3D / Castelo / Cartão de cena, QR da mesa na Cortina e margem segura de overscan). |
| **Legibilidade** (`LegibilityDialog`) | `.z-panel` com dois grupos `.z-btn` (tamanho e contraste), aplicação imediata (§5.2). |

---

## 9. Galeria de referência (`docs/design/`)

A referência atual da navegação está em [Caderno claro](./docs/design/caderno-claro.png), [escuro](./docs/design/caderno-escuro.png) e [celular](./docs/design/caderno-celular.png). A galeria A3 abaixo registra as telas anteriores à nova navegação.

| Arquivo | Mostra |
| --- | --- |
| [`a3-entrada.png`](./docs/design/a3-entrada.png) | Tela "Quem está à mesa?" |
| [`a3-ficha.png`](./docs/design/a3-ficha.png) · [`a3-ficha-celular.png`](./docs/design/a3-ficha-celular.png) | Ficha Vigilante, desktop e celular. |
| [`a3-castelo-celular.png`](./docs/design/a3-castelo-celular.png) | Setores e dependências na visão do jogador. |
| [`a3-castelo-ocultas.png`](./docs/design/a3-castelo-ocultas.png) | Contagem por setor e cartões de melhorias desconhecidas. |
| [`a3-castelo.png`](./docs/design/a3-castelo.png) | Árvore do Castelo com os cinco setores, alas e moradores. |
| [`a3-modo-sessao.png`](./docs/design/a3-modo-sessao.png) · [`a3-verso-desktop.png`](./docs/design/a3-verso-desktop.png) | Ficha em modo sessão e verso recolhível no computador. |
| [`a3-diario.png`](./docs/design/a3-diario.png) | Diário secreto e objetivos pessoais no verso (celular). |
| [`a3-escudo.png`](./docs/design/a3-escudo.png) · [`a3-improviso.png`](./docs/design/a3-improviso.png) | Ferramentas do Mestre e Improviso com barras independentes. Versões para celular de [Ferramentas](./docs/design/a3-escudo-celular.png) e [Improviso](./docs/design/a3-improviso-celular.png). |
| [`a3-npcs.png`](./docs/design/a3-npcs.png) · [`a3-linha-do-tempo.png`](./docs/design/a3-linha-do-tempo.png) | NPCs e Linha do Tempo (só leitura). |
| [`a3-npcs-relacoes.png`](./docs/design/a3-npcs-relacoes.png) | NPCs, visão Relações. |
| [`a3-estrelas.png`](./docs/design/a3-estrelas.png) · [`a3-estrelas-celular.png`](./docs/design/a3-estrelas-celular.png) | Estrelas e Desejos: visão do Mestre e pedido no celular. |
| [`a3-mapa.png`](./docs/design/a3-mapa.png) | Viagem no mapa do Mestre. [Versão celular](./docs/design/a3-mapa-celular.png). |
| [`a3-modo-tv.png`](./docs/design/a3-modo-tv.png) | Modo TV. |
| [`a3-legibilidade-celular.png`](./docs/design/a3-legibilidade-celular.png) | Diálogo de legibilidade em `390px`, texto Maior e contraste Alto. |
| [`a3-prancha.png`](./docs/design/a3-prancha.png) | Prancha A4 da Base (impressão). |
| [`a3-cartas.png`](./docs/design/a3-cartas.png) · [`a3-carta-modal.png`](./docs/design/a3-carta-modal.png) | Galeria de cartas e carta no modal com [verso](./docs/design/a3-carta-verso.png). |
| [Condição](./docs/design/a3-carta-condicao.png) · [Ritual](./docs/design/a3-carta-ritual.png) · [Ala](./docs/design/a3-carta-ala.png) · [Boato](./docs/design/a3-carta-boato.png) | Frentes do Códice na galeria. |

Para as cartas, rode `PRINT_ITENS=1 npx playwright test items codice --project=desktop --trace off`.

**Como regenerar os prints** (Playwright já vem no projeto):

```bash
VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build
npx vite preview --mode public --port 4177
```

Entre como Mestre (senha da mesa nos testes `e2e/helpers.ts`) e capture `1440×900` (desktop) e `390×844` com `deviceScaleFactor: 2` (celular). Use as URLs `?view=player&sheet=pj-louis` (ficha), `?aba=castelo`, `?aba=mapa` e `?view=display`. Salve em `docs/design/` com o prefixo `a3-`.

---

## 10. Como contribuir (pessoas e agentes)

1. **Leia** §0, §3 e §5. Abra [`src/styles/theme.css`](./src/styles/theme.css) para ver os tokens reais.
2. **Reuse** `.z-btn*`, `.z-tag`, `.z-title`, `.z-panel`, `.z-input` e as classes `z-*` do Tailwind. Não crie variantes de cor locais.
3. **Precisa de uma cor/token novo?** Proponha **neste arquivo** (§2) e adicione em `theme.css` **e** `tailwind.config.js` no mesmo commit. Justifique com a razão de contraste (§3.3).
4. **Mudou o visual de uma tela?** Atualize o print correspondente em `docs/design/` e a linha da §8.
5. **Commits pequenos** (um assunto por commit), mensagem em português: `D1: …`. Rode o checklist (§11) antes de empurrar.
6. **Cartas e impressão** seguem a mesma paleta (§3.6); usam Georgia nas frentes do Códice.
7. **Agentes de IA:** além disto, leia [`AGENTS.md`](./AGENTS.md) (regras operacionais) e [`docs/DECISOES.md`](./docs/DECISOES.md) (decisões do projeto).

---

## 11. Checklist binário (antes de cada entrega visual)

- [ ] Fundo `bg-z-black` chapado nos dois temas, raio `0` (zero `rounded-*`), sombras duras sem blur.
- [ ] Nenhum hex avulso fora de `theme.css`/`tailwind.config.js`/`sheet-utils.ts` (inclusive nas cartas). Nada de `#0b0b0b`, `#f2f2f2`, `#ffe600`, `#ff2fa0`, `#35e06a`, `#3ba3ff` em UI nova.
- [ ] Dentro da ficha: preto, papel, `--main` e zonas de §3.7; fora: `z-app` + `z-app2`. Texto sobre cor chapada = `text-z-black`.
- [ ] Contraste: nada de `z-rule`/`z-empty` em texto; `ink-faint` só sobre `bg-z-black`.
- [ ] Fontes 100% locais; EB Garamond só em carta/Ateliê.
- [ ] Controles com `.z-btn*`/`.z-tag`/`.z-panel`/`.z-input`; piso `13px` (`16px` em input no celular); sem `font-bold` nem `transition-all`; no máximo 1 `.z-btn-primary` por visão.
- [ ] Números dinâmicos com `tabular-nums`; alvos `≥ 24×24px`.
- [ ] `npm run lint`, `npm test`, `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build` (`check:dist` verde) e `npx playwright test --trace off` (axe WCAG 2.2 AA, sem rolagem horizontal) verdes.

---

## 12. Anti-padrões de mesa (o que NÃO fazer)

Regras permanentes para manter a mesa presencial/híbrida limpa, rápida e "olhos na mesa":

1. **Não virar um VTT de grid tático:** nada de tokens com visão dinâmica, medição de quadrados ou automação pesada que mate o teatro da mente de Ordem Paranormal.
2. **Sem notificações barulhentas nem animações de distração contínua:** feedback sutil (micro-pulso em PV/PD) soma; popups frequentes roubam a mesa.
3. **Não esconder ações recorrentes em submenus no celular:** 90% da sessão (rolar, marcar PV/PD/carga, ver carta, receber sussurro) em 1–2 toques na ficha.
4. **Não duplicar a autoria do Obsidian:** o Obsidian é a fonte de narrativa, casos e handouts; o Hub consome snapshots e foca na **execução ao vivo**.
5. **Não deixar tela brilhante poluindo cenas de RP:** o Modo TV/Segunda Tela tem **Cortina** em 1 clique.
6. **Não digitalizar o que a mesa prefere físico:** handouts impressos, cartas de Tarot e áudio externo ficam fora do Hub.
