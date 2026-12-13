# Handoff — Design "Zine do Fim" (v5)

> **Arquivado:** a migração para a v5 terminou; o estado vivo está no código, em `DESIGN_SYSTEM.md` e em `docs/DECISOES.md`.
>
> **Para o agente que vai implementar.** Este documento descreve a nova direção visual aprovada pelo mestre em **2026-12-11** e como levar o app inteiro do design `v4 · R3` (névoa cinza, Cinzel, carmesim) para o padrão **Zine do Fim**. Leia também `HANDOFF.md`, `DESIGN_SYSTEM.md` e `AGENTS.md`/`CLAUDE.md` do vault antes de mexer no código.
>
> **Status:** **Fase 1 concluída em 2026-12-11** (tokens, fontes, ficha desktop + celular + animações + carimbo + rodapé de etiquetas, Shell, WelcomeGate e SyncStatusBadge — tudo verde no lint, Vitest, build/`check:dist` e Playwright/axe). **Próximo passo:** atualizar `DESIGN_SYSTEM.md` para v5 e migrar as páginas restantes — ver [`docs/HANDOFF_ZINE_FASE2.md`](./HANDOFF_ZINE_FASE2.md).

---

## 0. Material de referência

Tudo em [`docs/prototypes/zine/`](../prototypes/zine/):

| Arquivo | O que é |
| --- | --- |
| `ficha-zine-desktop.dc.html` | Protótipo clicável da ficha no desktop (1368×900). Abra direto no navegador; usa `support.js` local. |
| `ficha-zine-celular.dc.html` | Protótipo clicável da ficha no celular (390px, rolagem inteira). |
| `support.js` | Runtime mínimo que renderiza os `.dc.html` localmente (só para visualizar, não vai para o app). |
| `01-desktop-vigilante.png` | Ficha completa, atribuição Vigilante (verde). **Referência principal.** |
| `02-desktop-executor.png` | Mesma ficha em Executor (rosa). |
| `03-desktop-analista.png` | Mesma ficha em Analista (azul). |
| `04-celular-vigilante.png` | Celular, rolagem inteira, com abas inferiores no estilo Zine. |
| `05-vida-determinacao.png` | Detalhe das barras de Vida (PV) e Determinação (PD). |
| `06-rolagem-carimbo.png` | Atributo rolado (realce + dado girando) e o carimbo de resultado. |
| `07-secoes-recolhidas.png` | "dons" recolhido pela setinha ao lado do título. |
| `08-celular-topo.png` | Cabeçalho do celular (retrato, frase, etiquetas, nome). |

O mesmo protótipo também existe no canvas de design do mestre (artifact "fichas3", boards `Ficha-Zine2` e `Ficha-Zine2-Celular`), mas os arquivos acima são a fonte para implementação.

![Desktop Vigilante](../prototypes/zine/01-desktop-vigilante.png)
![Celular](../prototypes/zine/04-celular-vigilante.png)

---

## 1. Direção em uma frase

**Fanzine punk de terror impresso em xerox:** fundo preto chapado, tinta branca, **uma única cor de destaque por personagem** (definida pela atribuição), tipografia gótica + condensada pesada + máquina de escrever, blocos levemente tortos como papel colado, nada de cantos arredondados, sombras duras em vez de sombras suaves. Inspiração declarada pelo mestre: *Mörk Borg*, *Infaernum* e a árvore de ramos do Castelo.

O que **sai** do R3: névoa cinza (`--bg-mist`), Cinzel, Barlow, IBM Plex Sans, carmesim `#B5262E` como acento, latão, fitas em losango (`.r3-ribbon`), moldura fina osso, selos redondos.

---

## 2. Tokens

### 2.1 Cor

| Token novo | Valor | Uso |
| --- | --- | --- |
| `--z-black` | `#0b0b0b` | Fundo de tudo. Texto sobre blocos coloridos. |
| `--z-paper` | `#f2f2f2` | Tinta principal (títulos, valores, etiqueta branca). |
| `--z-ink-2` | `#bdbdbd` | Texto corrido (descrições em máquina de escrever). |
| `--z-ink-3` | `#9a9a9a` | Metadados, dicas ("clique para rolar"), botões inativos. |
| `--z-rule` | `#2b2b2b` | Fios divisórios de `3px` e bordas de controle inativo. |
| `--z-empty` | `#555` (borda) | Quadradinho vazio de PV/PD (só a borda; fundo transparente). |
| `--z-app` / `--z-app-2` | `#ffe600` / `#ff2fa0` | Cores do app fora da ficha (amarelo principal, rosa secundário). |
| `--main` | por atribuição (abaixo) | **Única cor de destaque.** Bloco do retrato, Físico, Emoção, barra de PV, armas, títulos "perícias"/"dons", dados das perícias treinadas, borda dos dons, custo em PD, alforge, "perdidos/gastos", carimbo de rolagem, foco de teclado. |
| `--main-wash` | `color-mix(in srgb, var(--main) 10%, transparent)` | Fundo de hover/realce de linha (atributo rolado, dom em hover). |

**Cor por atribuição (`CharacterSheet.profile`):**

| `profile` | `--main` | Texto sobre `--main` |
| --- | --- | --- |
| `Vigilante` | `#35e06a` (verde) | `#0b0b0b` |
| `Executor` | `#ff2fa0` (rosa) | `#0b0b0b` |
| `Analista` | `#3ba3ff` (azul) | `#0b0b0b` |

> O mestre testou vermelho (`#ff3b3b`) para Executor e rejeitou: "muito ruim de visualizar". **Não use vermelho.** Também rejeitou rosa como segunda cor fixa misturada com as outras: **a ficha usa só preto, branco e `--main`.**

Regras:
- `--main` é definido no elemento raiz da ficha (`style={{'--main': ...}}`), derivado de `sheet.profile`. Um helper `profileAccent(profile)` em `src/features/sheets/sheet-utils.ts` (ou similar) devolve o hex.
- **Fora da ficha** (Shell, Cartas, Castelo, Mapa, Escudo, telas de entrada), **decidido pelo mestre:** usar as cores do primeiro protótipo, inspiradas em *Mörk Borg*: `--z-app: #ffe600` (amarelo, cor principal) e `--z-app-2: #ff2fa0` (rosa, segunda cor). Nessas telas o amarelo faz o papel de `--main` e o rosa entra como destaque secundário (etiquetas, alertas, custo em PD, item ativo secundário). **Dentro da ficha** continua só preto, branco e a cor da atribuição. Texto sobre amarelo e rosa é sempre `#0b0b0b`.
- **Contraste (axe AA):** o protótipo tem cinzas que reprovam. Ajuste ao implementar:
  - Perícias `d4` (nome `#6a6a6a`, dado `#555`) → use **`#8a8a8a`** no mínimo (≈5.6:1 sobre `#0b0b0b`) e diferencie por tamanho/peso, não por cor apagada.
  - Dicas `#777` → **`#9a9a9a`**.
  - As três cores `--main` passam AA tanto como texto sobre preto quanto com texto preto por cima.

### 2.2 Tipografia (substitui as 5 famílias do R3)

Instalar via `@fontsource` (já verificado: existem na versão `5.3.1`) e importar em `src/main.tsx` apenas `latin`:

| Família | Pacote | Papel |
| --- | --- | --- |
| **UnifrakturCook** 700 | `@fontsource/unifrakturcook` | Gótica. Nome do PJ, títulos de seção ("perícias", "dons"), marca do app, títulos de página. Sempre minúsculas exceto o nome próprio. |
| **Anton** 400 | `@fontsource/anton` | Condensada pesada, **sempre em caixa alta**. Atributos, nomes de perícia, valores de PV/PD, nomes de dom/arma, etiquetas, botões, abas. |
| **Special Elite** 400 | `@fontsource/special-elite` | Máquina de escrever. Texto corrido, descrições, citação do PJ, dicas, "perdidos/gastos", custos em PD, itens. |
| **EB Garamond** | (já instalado) | **Manter** dentro das faces de carta (`CardFace`) e folhas A4 de impressão, para não quebrar o Ateliê. |

Escala usada no protótipo (desktop → celular):

| Elemento | Desktop | Celular |
| --- | --- | --- |
| Nome do PJ (gótica) | `132px` | `104px` |
| Título de seção ("perícias") | `52px` | `46px` |
| "dons" | `40px` | `38px` |
| Nome do atributo (Anton) | `46px` | `22px` (sob o dado) |
| Valor PV/PD | `40px` + `/16` em `20px` | `34px` + `/16` em `18px` |
| Perícia treinada (≥ d8) | `26px` | `22px` |
| Perícia comum | `20px` | `18px` |
| Etiqueta (`.tag`) | `18px` | `18–22px` |
| Texto corrido (Special Elite) | `15–16px` | `14–15px` |
| Dicas / metadados | `14px` | `13px` |

O piso de `13px` da UI continua valendo. `tabular-nums` continua em números dinâmicos (Anton suporta).

### 2.3 Forma

- **Raio:** `0` em tudo. Nada de `rounded-*` (o teste que proíbe `rounded-xl` continua; na prática não use nenhum).
- **Rotação de "papel colado":** blocos de destaque levemente tortos: bloco do retrato `-3deg`/`-4deg`, foto `-5deg`, etiquetas `±1.5–2deg`, carimbo `-3deg`, fita adesiva `+14deg`. Só em elementos decorativos/de destaque, **nunca** em texto corrido ou listas.
- **Sombra:** só sombra dura deslocada (`box-shadow: 7px 7px 0 #0b0b0b` na foto, `4px 4px 0` no carimbo). Proibido `blur` de sombra.
- **Fios:** `3px solid var(--z-rule)` entre blocos da coluna do meio.
- **Retícula (halftone):** o retrato do jogador é mostrado em **preto e branco com retícula** por cima: `filter: grayscale(1) contrast(1.4)` + sobreposição `radial-gradient(#0b0b0b 1.1px, transparent 1.3px)` em `5px 5px`, opacidade `.55`. Moldura de `5–6px` preta + fita adesiva translúcida `rgba(242,242,242,.75)`.

---

## 3. A ficha (`src/features/sheets/*`) — especificação

### 3.1 Desktop (≥ 1024px): 3 colunas

Grade `420px | 440px | 1fr`, `gap 36px`, `padding 36px 40px`, fundo `--z-black`. Ver `01-desktop-vigilante.png`.

**Coluna 1 — identidade (bloco `--main` torto):**
- Bloco de cor `--main` rotacionado `-3deg`, sangrando para fora do topo/esquerda.
- **Retrato do jogador** (`sheet.avatarUrl`) com retícula, moldura preta, fita adesiva e etiqueta "retrato do jogador · trocar" (Special Elite, fundo preto). Clicar em "trocar" abre o `ImagePicker` existente. Sem imagem: placeholder em retícula (silhueta).
- **Nome** em UnifrakturCook `132px`, preto.
- Linha de perfil em Anton: `{profile} · {vocation} · nível {romano(level)}`.
- Citação/descrição curta do PJ em Special Elite (usar `alias` ou um campo de frase se existir; se não existir, omitir; **não inventar texto**).

**Coluna 2 — mecânica:**
1. **Atributos** (`sheet.attributes`): 3 linhas grandes, cada uma um botão que rola o atributo. Ícone SVG com o **formato do dado** (`d4` triângulo, `d6` quadrado, `d8` losango com faceta, `d10` pipa, `d12` pentágono), preenchido com a cor, contorno preto `3px`, texto `dN` dentro em Anton. Ao lado, o nome em Anton `46px` na mesma cor. Cores: **Físico = `--main`, Mente = `--z-paper`, Emoção = `--main`.** Fios `3px` entre linhas. Reaproveitar/estender `DieGlyph.tsx`/`DieSeal.tsx` para o formato poligonal.
2. **Vida (PV)**: etiqueta "vida · risque ao sangrar" (fundo `--main`, texto preto, `-2deg`). Barra de **quadrados `20×34px`**, um por ponto de `pv.max`: **cheio = preenchido `--main`**, **gasto = vazio com borda `#555`** (sem risco, sem X: o mestre rejeitou o risco rosa como "barato"). À direita, `{current}` em Anton `40px` `--main` + `/{max}` cinza. Embaixo, só `"{max-current} perdidos"` em Special Elite `--main` (**não** mostrar "12 de pé": já está no número). Clicar num quadrado define o valor (cheio → gasta daquele em diante; vazio → recupera até ali). Para `pv.max` alto, os quadrados encolhem/quebram linha (definir: máx. 20 por linha).
3. **Determinação (PD)**: igual à vida, etiqueta branca, quadrados cheios `--z-paper`, texto "{n} gastos".
4. **PA**: o protótipo não tem. Adicionar como terceira barra igual (etiqueta "ação"), ou como contador compacto ao lado de Pavor/DT. Manter visual de quadrados.
5. **Ataques** (`sheet.attacks`): nome em Anton `--main` + `atributo + perícia · fórmula` em Special Elite. Clicar rola o ataque (lógica atual).
6. **Pavor e DT**: `PAVOR d6 · DT 7` (Anton + Special Elite). Usar `dreadDie` e a DT já calculada hoje.
7. **Alforge** (equipamento/cartas atribuídas): etiqueta `--main`, lista em Special Elite. Cargas como quadradinhos `■ □ □` na cor `--main`. Hover/clique no item continua mostrando o `CardFace` real (regra do R3 mantida, via `createPortal`). Pratas e bálsamos entram aqui.

**Coluna 3 — perícias e dons:**
1. Cabeçalho: botão-título **"perícias" + setinha `▾`** (gótica `52px` `--main`); clicar no título recolhe/expande e a seta gira `-90deg` (`▸`). À direita, dica "clique para rolar" (celular: "toque para rolar"). **Sem botão "esconder" separado** (rejeitado).
2. Grade de **2 colunas**, todas as perícias de `sheet.skills` (são **20** no tipo; o protótipo mostra 18: incluir `oficio`, `pontaria`, `vigor`). Ordem: por dado desc., depois alfabética. Treinadas (`> d4`) em `--z-paper` com dado em `--main`; `≥ d8` maiores. `d4` em cinza acessível (ver §2.1). Cada linha é botão que rola (atributo + perícia conforme a regra atual do app, não só a perícia como no protótipo).
3. Aptidões e Ofícios (`aptitudes`, `crafts`) entram como linhas extras da grade com o nome da especialização.
4. **"dons" + setinha** (gótica `40px` `--main`), mesmo comportamento de recolher. Cada habilidade (`sheet.abilities`) é um bloco com borda esquerda `6px --main`, nome em Anton, custo `-N PD` em Special Elite `--main` à direita; clicar abre a descrição (acordeão **igual ao protótipo**, decisão do mestre: uma aberta por vez, sem "Expandir/Recolher todas").
5. **Estado de recolhido** de perícias e dons fica salvo **por aparelho** em `localStorage` (chave `valgris-hub:zine:collapsed:v1`).
6. **Carimbo de rolagem** no canto inferior direito: bloco `--main` torto `-3deg`, total em Anton `58px` preto + descrição em Special Elite (`Mente 4`, `Medicina d10 + Mente d8 = 11`). Antes da primeira rolagem: `?` + "clique num dado ou perícia". Itens alinhados ao centro (`align-items:center`, corrigido a pedido do mestre). No desktop fica fixo no canto da ficha; no celular fica **fixo acima das abas inferiores**. O `DiceRollerModal`/`RollHistoryDrawer` atuais continuam acessíveis (ex.: tocar no carimbo abre o histórico).

**Rodapé de etiquetas (decisão do mestre):** condições, lesões e traumas ficam num **rodapé de etiquetas** da ficha: cada uma é uma `.z-tag` Anton torta (condição na cor `--main`, lesão em branco, trauma só com borda), com o botão `+ Pavor` / `+ Lesão` / `+ Trauma` / `+ Condição` no fim da fileira. No celular o rodapé fica logo antes do alforge e quebra linha. Clicar numa etiqueta abre o detalhe/relógio (`LesionTraumaModal`).

**Fora do protótipo, mas precisam existir na ficha nova** (estilizar no mesmo idioma, sem inventar layout novo demais): relações, relógios, notas públicas, verso da ficha (`SheetBack`), botões de DM (editar identidade, "Tirar X do grupo"), sussurros. Mantenha todas as funções atuais: **é troca de pele, não de comportamento.**

### 3.2 Celular (< 768px): uma coluna

Ver `04-celular-vigilante.png` e `08-celular-topo.png`. Ordem de cima para baixo:
1. **Cabeçalho `--main`** (bloco torto `-4deg`, ~`400px` de altura, sem área amarela sobrando embaixo do nome, ajuste pedido): foto `170×210` à esquerda; à direita a citação e **três etiquetas empilhadas** legíveis: `{profile}` (fundo preto, texto `--main`), `{vocation}` (fundo preto, texto branco), `nível iii` (fundo branco, texto preto), todas Anton `22px`. Nome gótico `104px` abaixo da foto, com respiro.
2. Atributos: 3 dados lado a lado (`78px`), nome embaixo. Alvo de toque ≥ 44px.
3. Vida e Determinação: título à esquerda, número à direita na mesma linha, barra de quadrados ocupando toda a largura (`flex:1` por quadrado, altura `30px`), "perdidos/gastos" embaixo.
4. Ataques, Pavor, DT.
5. Perícias (2 colunas, recolhíveis), dons (recolhíveis), alforge.
6. Abas inferiores no estilo Zine (ver §4.1).

---

## 4. Resto do app (levar TODO o design system para o padrão)

Princípio: **mesmos tokens, mesmas três fontes, mesmo idioma de etiquetas tortas e blocos chapados**, mas com mais contenção fora da ficha (as outras telas são ferramentas; a ficha é o "pôster").

### 4.1 Shell (`AppShell.tsx`, `SyncStatusBadge`, nav do celular)
- Fundo `--z-black` chapado (remove `--bg-mist` e `.dossier-backdrop`).
- **Barra lateral** (já existe, recolhida por padrão): fundo preto, fio direito `3px --z-rule`. Marca "Valgris" em UnifrakturCook. Itens de módulo em Anton caixa alta; item ativo = bloco chapado `--z-app`/`--main` com texto preto (como a aba "FICHAS" no celular do protótipo), sem barra lateral fina carmesim.
- **Abas inferiores do celular:** borda superior `3px` na cor de destaque, aba ativa com fundo chapado e texto preto, demais em `--z-ink-3` (ver `04-celular-vigilante.png`).
- Indicador de sync: quadrado chapado na cor de destaque (salvo), branco piscando (salvando), só borda tracejada branca (erro); rótulo em Special Elite no `title` e no texto para leitor de tela.

### 4.2 Controles (substituem `ctl-*`, `btn-*`, `.r3-*`)
| Novo | Visual | Substitui |
| --- | --- | --- |
| `.z-btn` | Anton caixa alta, borda `2px`, raio `0`, altura `32px` (`ctl-md`), padding `6px 12px`; hover: borda e texto brancos; ativo: fundo chapado + texto preto | `btn-secondary`, `.r3-tg`, `.r3-item-btn` |
| `.z-btn-primary` | Fundo `--main`/`--z-app` chapado, texto preto, sombra dura `4px 4px 0 #000` (no `:active` a sombra some e o botão desce `2px`) | `btn-primary` (continua no máximo 1 por visão) |
| `.z-btn-ghost` | Só texto Special Elite `--z-ink-3`, sublinhado no hover | `btn-ghost` |
| `.z-tag` | Etiqueta Anton `18px` com fundo chapado e rotação `±1.5–2deg` | `.r3-ribbon`, `.r3-pill` |
| `.z-title` | Título gótico em minúsculas com setinha opcional para recolher | Títulos de seção R3 |
| `.z-panel` | Fundo `#111`, borda `3px --z-rule`, raio `0`, sombra dura opcional | `.dossier-frame`, painéis translúcidos |
| `.z-input` | Fundo preto, borda `2px #333`, foco borda `--main` + outline `3px`; texto Special Elite `16px` (evita zoom iOS) | inputs atuais |

Os tamanhos `ctl-sm/md/lg` (28/32/40px) e o alvo invisível de 44px em `(pointer: coarse)` **continuam**. Pressão: `translate(2px,2px)` + sumir sombra dura em vez de `scale(.96)`.

### 4.3 Cartas (`src/features/cards/*`)
- Tela de cartas: tiles com borda `3px`, raio 0, título Anton, filtros como `.z-btn`. Cor de destaque da tela: `--z-app`; o **elemento** da carta (Sangue, Morte, Conhecimento, Energia, Medo) pode usar suas cores próprias **só** como uma etiqueta `.z-tag`.
- **`CardFace` e o Ateliê A4 não mudam de desenho** (impressão física com EB Garamond e versos elementais). Só a moldura de UI ao redor muda. Preserve o isolamento do `print.css`.

### 4.4 Castelo (`src/features/castle/*`)
- A árvore radial SVG continua (o mestre citou os "ramos" como inspiração): trocar filigrana azul-real por **traço branco `2px`** e nós como blocos chapados; nó desbloqueado = cor de destaque, bloqueado = só borda `#555` (mesma lógica do quadrado vazio de PV). Títulos góticos, gaveta DM como `.z-panel`.

### 4.5 Mapa 3D (`src/features/hexcrawl/*`)
- A cena 3D não muda. HUD, `HexCard` e `GmDrawer` viram `.z-panel` com títulos góticos e etiquetas Anton; botões `.z-btn` com alvo `40px` no celular.

### 4.6 Escudo do Mestre (`src/features/dm/*`) e telas de entrada
- Mesmo vocabulário: títulos góticos, `.z-panel`, `.z-tag`. Custos em PD passam de `#8FB0F5` para a cor de destaque. `WelcomeGate`/`AccessGate`: tela preta, "Valgris" gótico gigante, dois blocos chapados tortos "Mestre" e "Jogador".

### 4.7 Impressão
- **Atualizado (2026-12-11):** o mestre preferiu a folha A4 como um *print* da ficha digital (fundo preto, mesmo layout), com campos brancos só onde se escreve. Ver `HANDOFF_ZINE_FASE2.md` §4 e `docs/prototypes/zine/fase2/folha-a4.dc.html`. A proposta abaixo (folha branca) foi **descartada**.
- ~~Decidido pelo mestre:~~ `PrintableSheetA4.tsx` vira Zine, com o mesmo visual da ficha ou adaptado ao papel. Adaptações recomendadas: fundo branco com tinta preta (economia de toner e cara de xerox), cor da atribuição só no bloco do nome/retrato e nas etiquetas, quadrados vazios de PV/PD/PA para preencher à caneta, sem animações. Prototipar a folha antes de implementar. As faces de carta (`CardFace`) e o Ateliê A4 continuam com o desenho atual.

---

## 5. Movimento

Todas as animações abaixo **zeram em `prefers-reduced-motion: reduce`** (regra já existente). Nada de `transition: all` (teste proíbe): liste propriedades.

| Momento | Animação | Valores |
| --- | --- | --- |
| Abrir a ficha | As 3 colunas "batem na mesa" em sequência | `slam`: `translateY(-40px) rotate(-6deg) scale(1.08)` → leve overshoot `translateY(4px) rotate(1deg)` → repouso; `.6s cubic-bezier(.2,.8,.2,1)`; atrasos `0 / .12s / .24s`. Só na montagem, não em troca de aba repetida (respeitar "troca de abas 0ms" do R3: rodar uma vez por sessão/PJ). |
| Rolar atributo | O dado gira 2 voltas; a linha ganha `--main-wash` | `spin`: `rotate(720deg)` `.6s cubic-bezier(.2,.8,.2,1)` |
| Resultado | Carimbo cai e assenta | `stamp`: `scale(2.2) opacity 0` → `rotate(-6deg) scale(.92)` → `rotate(-3deg) scale(1)` em `.45s` |
| Marcar/recuperar PV/PD | O quadrado pulsa e a cor entra/sai suave | `pop`: `scale(1.35)` em `40%`, `.3s`; `background-color/border-color .25s` |
| Hover do dado | Inclina | `rotate(-8deg) scale(1.06)` `.2s` |
| Hover da perícia | Desliza e entorta | `translateX(4px) rotate(-1deg)` + fundo `--main` texto preto, `.12s` |
| Abrir dom / expandir seção | Conteúdo desce | `drop`: `translateY(-6px) opacity 0` → repouso, `.25s` |
| Setinha de seção | Gira | `rotate(-90deg)` fechado, `.2s` |
| Nome do PJ | Falha de luz ocasional | `flick`: opacidade cai a `.4` por ~2% de um ciclo de `6s` |

Implementação: keyframes em `theme.css`; para reiniciar animação a cada clique, alternar duas classes/keyframes iguais (`A`/`B`, como no protótipo) ou trocar a `key` do elemento no React. O micro-feedback já existente de PV/PD (delta flutuante `−N/+N`) pode ficar, no estilo Anton.

---

## 6. Mapeamento de dados (protótipo → `CharacterSheet`)

| Protótipo | Campo |
| --- | --- |
| Cor da ficha | `profile` → `--main` |
| Retrato | `avatarUrl` (upload do jogador; não usar RPGpedia) |
| Nome / perfil / vocação / nível | `name`, `profile`, `vocation`, `level` (romano) |
| Atributos | `attributes.fisico/mente/emocao` |
| Vida | `pv.current/max` (+ `nonLethal` se houver: quadrado com borda tracejada) |
| Determinação | `pd.current/max` |
| Ação | `pa.current/max` (não está no protótipo) |
| Ataques | `attacks[]` |
| Pavor / DT | `dreadDie`, DT atual |
| Perícias | `skills` (20), `aptitudes`, `crafts` |
| Dons | `abilities[]` (`costPd`) |
| Alforge | `assignedCardIds` + `cardChargesUsed` + `equipmentNotes` + pratas/bálsamos |

Textos de exemplo do protótipo ("cheira a urtiga e terra de cova", "Arsenal de Herborista", itens do alforge) são **placeholder**: não copie para o app nem para o vault.

---

## 7. Plano sugerido (commits pequenos, CI verde a cada um)

1. **Tokens e fontes:** instalar `@fontsource/unifrakturcook`, `anton`, `special-elite`; tokens `--z-*` e `--main` em `theme.css` + `tailwind.config.js`; helper `profileAccent`. Sem mudar telas ainda.
2. **Ficha desktop** (`SheetFront` e seções `Sheet*Section`, `VitalMeter`, `DieGlyph`/`DieSeal`, `SheetHeader`).
3. **Ficha celular** + carimbo fixo + estado recolhido em `localStorage`.
4. **Animações** da ficha (+ teste de reduced-motion).
5. **Shell** (barra lateral, abas do celular, sync, Welcome/Access gate).
6. **Controles globais** (`.z-btn*`, `.z-panel`, `.z-tag`, `.z-input`) e troca de `btn-*`/`ctl-*`/`.r3-*` por eles.
7. **Cartas → Castelo → Mapa 3D → Escudo DM**, um commit por módulo.
8. Remover tokens/classes R3 mortos e fontes antigas não usadas (manter EB Garamond).
9. Reescrever `DESIGN_SYSTEM.md` como **v5 · Zine** (mover o v4 para `docs/archive/DESIGN_SYSTEM-v4-R3.md`) e atualizar `HANDOFF.md`.

Antes de cada passo visual grande, o mestre pediu **prototipar e mostrar antes de aplicar** (vale para Castelo/Mapa/Escudo, que não foram prototipados).

---

## 8. Decisões do mestre (2026-12-11)

1. **Cor fora da ficha:** amarelo `#ffe600` + rosa `#ff2fa0` do primeiro protótipo (*Mörk Borg*). Ver §2.1.
2. **Folha A4:** vira Zine, com o mesmo visual da ficha ou adaptado. Ver §4.7.
3. **Dons:** acordeão igual ao protótipo (uma aberta por vez).
4. **Condições, lesões e traumas:** rodapé de etiquetas. Ver §3.1.

---

## 9. Regras do projeto que continuam valendo

- Repositório **privado**; nunca torne público (segredos do mestre).
- Não commitar `.env` nem `supabase/schema.sql` (pertence a outra thread).
- Não mexer em `hexcrawl-3d` nem `valgris-press` (backups).
- Tailwind: opacidades só em múltiplos de 5 ou valores arbitrários; sem `rounded-xl`, `transition-all`, classe `font-bold` (há testes); UI `≥ 13px`; não rodar prettier.
- `print.css` isolado; overlays sobre a ficha via `createPortal(document.body)`.
- Verificação antes de cada push: `npm run lint`, `npm test` (136+), `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build && npx playwright test --trace off` (27+ e2e, axe WCAG 2.2 AA, sem rolagem horizontal em 1280px e celular), `npm run check:dist` (nenhum segredo do mestre no bundle).
- Commits terminam com a linha de coautoria combinada; sem PR a menos que o mestre peça. Deploy é automático na Vercel a partir da `main`.

## 10. Checklist de aceite da ficha

- [x] Cores: só preto, branco e `--main`; Vigilante verde, Executor rosa, Analista azul.
- [x] Retrato do jogador em retícula P&B, com "trocar".
- [x] Atributos com ícone do formato do dado e rolagem ao clicar.
- [x] PV/PD em quadrados (cheio colorido, gasto só borda), número `x/max` à direita, só "N perdidos/gastos" embaixo.
- [x] Perícias (20) e dons recolhíveis clicando no título com setinha; "clique/toque para rolar" visível; estado salvo por aparelho.
- [x] Carimbo de rolagem centralizado, fixo; no celular acima das abas.
- [x] Cabeçalho do celular legível (etiquetas grandes), nome com respiro, sem área colorida sobrando.
- [x] Todas as animações do §5, zeradas em reduced-motion.
- [x] Nenhuma função da ficha atual perdida (cartas, condições, lesões, traumas, DM, sussurros, verso).
- [x] axe sem violações (atenção aos cinzas do §2.1), sem rolagem horizontal, testes e e2e verdes.
