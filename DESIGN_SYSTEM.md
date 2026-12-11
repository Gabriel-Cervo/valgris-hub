# Valgris Hub — Sistema de Design `v5` · "Zine do Fim"

Fonte única de regras visuais do app. Vale para **todas** as telas (Fichas, Cartas, Castelo, Mapa 3D, Escudo do Mestre) em desktop `1440px` / `1280px`, celular `390px` e impressão A4.

- **Fonte da verdade visual (Fase 1 — Ficha):** [`docs/prototypes/zine/`](./docs/prototypes/zine/) (`ficha-zine-desktop.dc.html` e `ficha-zine-celular.dc.html`, aprovados em 2026-12-11).
- **Fonte da verdade visual (Fase 2 — Demais telas e A4):** [`docs/prototypes/zine/fase2/`](./docs/prototypes/zine/fase2/) (`castelo.dc.html`, `escudo.dc.html`, `mapa-hud.dc.html`, `folha-a4.dc.html`).
- **Versão arquivada:** [`docs/archive/DESIGN_SYSTEM-v4-R3.md`](./docs/archive/DESIGN_SYSTEM-v4-R3.md) (R3 · névoa cinza, substituído pela v5).
- **Referência de UX/gosto:** [`docs/skills-taste-digest.md`](./docs/skills-taste-digest.md).

> **Regra de ouro:** antes de inventar um valor, use um token daqui (`src/styles/theme.css` e `tailwind.config.js`). Se nenhum serve, o token muda aqui primeiro e depois no app inteiro.

---

## 1. Direção

- **Fanzine punk de terror em xerox:** fundo preto chapado (`#0b0b0b`), tinta branca (`#f2f2f2`), tipografia gótica + condensada pesada + máquina de escrever, blocos levemente tortos como papel colado, **raio `0` em tudo** e **sombras duras** deslocadas (sem `blur`).
- **Cor única dentro da ficha (`--main`):** cada personagem usa apenas preto, branco e a cor da sua atribuição (`Vigilante #35e06a`, `Executor #ff2fa0`, `Analista #3ba3ff`). Sem vermelho (`#ff3b3b` rejeitado pelo mestre) e sem misturar duas cores de destaque na ficha.
- **Paleta fora da ficha (`--z-app` + `--z-app-2`):** Shell, entrada (`WelcomeGate`), Cartas, Castelo, Mapa 3D HUD e Escudo DM usam **amarelo `#ffe600`** como destaque principal e **rosa `#ff2fa0`** como destaque secundário (alertas, etiquetas de perigo, custos/rumores, elementos secundários). Texto sobre amarelo ou rosa é **sempre `#0b0b0b`**.

---

## 2. Cor e superfícies

| Token | Valor | Uso |
| --- | --- | --- |
| `--z-black` | `#0b0b0b` | Fundo global do app e texto sobre blocos coloridos (`--main`, `--z-app`, `--z-app-2`, `--z-paper`). |
| `--z-surface` | `#111111` | Painéis, modais, gavetas e cartões `.z-panel`. |
| `--z-paper` | `#f2f2f2` | Tinta principal (títulos, valores, etiqueta branca, quadrados de Determinação). |
| `--z-ink-2` | `#bdbdbd` | Texto corrido em máquina de escrever (descrições, notas, citações). |
| `--z-ink-3` | `#9a9a9a` | Metadados, dicas ("clique para rolar"), controles inativos (contraste AA sobre `#0b0b0b`). |
| `--z-rule` | `#2b2b2b` | Fios divisórios `3px` e bordas padrão de painéis e controles. |
| `--z-empty` | `#555555` | Borda de quadrados vazios (PV/PD/PA gastos) e nós trancados. |
| `--z-app` | `#ffe600` | Destaque principal **fora da ficha** (aba ativa, ação principal, ala ativa, título de painel). |
| `--z-app-2` | `#ff2fa0` | Destaque secundário **fora da ficha** (Atenção, Contagem Regressiva, rumores, oponentes, "só o mestre vê", moradores). |
| `--main` | Por atribuição (abaixo) | **Única cor de destaque na ficha.** Definida no container raiz da ficha via `profileAccent(sheet.profile)`. |
| `--main-wash` | `color-mix(in srgb, var(--main) 10%, transparent)` | Fundo sutil de realce em hover/rolagem na ficha. |

### Cor por atribuição (`CharacterSheet.profile`)

| `profile` | `--main` | Texto sobre `--main` |
| --- | --- | --- |
| `Vigilante` | `#35e06a` (verde) | `#0b0b0b` |
| `Executor` | `#ff2fa0` (rosa) | `#0b0b0b` |
| `Analista` | `#3ba3ff` (azul) | `#0b0b0b` |

- **Piso de contraste (WCAG 2.2 AA):** nunca usar cinzas abaixo de `#8a8a8a` em texto legível sobre `#0b0b0b` (perícias `d4` usam `#8a8a8a`; dicas usam `#9a9a9a`).
- **Retícula (*halftone*):** o retrato do PJ é renderizado em P&B de alto contraste (`grayscale(1) contrast(1.4)`) com retícula `radial-gradient(#0b0b0b 1.1px, transparent 1.3px)` em `5px 5px`, moldura preta e fita adesiva translúcida.

---

## 3. Tipografia (100% local via `@fontsource`)

Quatro famílias servidas localmente (subconjunto `latin`, sem Google Fonts):

| Família | Pacote | Classe Tailwind | Papel |
| --- | --- | --- | --- |
| **UnifrakturCook** `700` | `@fontsource/unifrakturcook` | `font-gothic` | Marca `Valgris`, nome do PJ, títulos de página e títulos de seção (`.z-title`). Sempre em minúsculas, exceto nomes próprios. |
| **Anton** `400` | `@fontsource/anton` | `font-display` | Condensada pesada, **sempre em caixa alta**: atributos, nomes de perícia, valores de PV/PD/PA, nomes de dom/arma, etiquetas (`.z-tag`), botões (`.z-btn*`) e abas. |
| **Special Elite** `400` | `@fontsource/special-elite` | `font-typewriter` | Máquina de escrever: texto corrido, descrições, citação do PJ, dicas, contadores ("perdidos/gastos"), custos em PD, campos `.z-input`, itens do alforge. |
| **EB Garamond** `400 / 400i / 500 / 600` | `@fontsource/eb-garamond` | `font-serif` | **Exclusiva** para dentro das faces de carta (`CardFace`) e impressão do Ateliê A4. |

- **Piso da UI:** `13px` em todo controle, rótulo e metadado (exceção: faces de carta impressas). Inputs mantêm `≥ 16px` no celular para evitar zoom automático no iOS.
- `tabular-nums` em todo número dinâmico (`PV`, `PD`, `PA`, pratas, contadores, rolagens).
- **Sem `font-bold`** em classes Tailwind (Anton e UnifrakturCook já têm peso único; há teste automatizado protegendo isso).

---

## 4. Forma, espaçamento e primitivos `.z-*`

- **Raio `0`:** proibido `rounded-*` (testes bloqueiam `rounded-xl`, `rounded-2xl`; na v5 nada tem canto arredondado).
- **Rotação de "papel colado":** blocos de destaque e etiquetas usam rotação sutil (`±1.5deg` a `-5deg`). **Nunca** rotacionar texto corrido, tabelas ou listas.
- **Sombras duras:** deslocamento sólido sem blur (`4px 4px 0 #000`, `6px 6px 0 var(--z-app)`, `7px 7px 0 #0b0b0b`).
- **Escala base:** `4 · 8 · 12 · 16 · 24 · 32 · 40 · 48`. Margem de página `16px` celular · `24px` desktop (`px-4 sm:px-6`). Largura máxima `1600px` para páginas de conteúdo; Castelo e Mapa 3D ocupam a tela inteira (`--app-top-h`).

| Primitivo | Visual | Uso |
| --- | --- | --- |
| `.z-btn` | Anton caixa alta, borda `2px var(--z-rule)`, fundo `#111`, raio `0`; hover branco; `[aria-pressed="true"]` chapado `--z-app`/`--main` + texto preto | Ações padrão, filtros, alternadores, abas em grupo. Combinar com `ctl-sm` (`28px`), `ctl-md` (`32px`) ou `ctl-lg` (`40px`). |
| `.z-btn-primary` | Fundo `--main` / `--z-app` chapado, texto `#0b0b0b`, sombra dura `4px 4px 0 #000`; `:active` desce `2px` e some a sombra | Ação principal da visão (**no máximo 1 por visão**). |
| `.z-btn-danger` | Fundo `--z-app-2` (`#ff2fa0`) chapado, texto `#0b0b0b`, sombra dura `4px 4px 0 #000` | Ações de alerta/perigo ou destaque secundário forte ("Grupo está aqui", ações destrutivas). |
| `.z-btn-ghost` | Texto Special Elite `--z-ink-3`, transparente, sublinhado no hover | Ações secundárias discretas, fechar, cancelar. |
| `.z-tag` | Etiqueta Anton `14–18px` caixa alta, fundo chapado (`--main` / `--z-app` / `--z-app-2` / `--z-paper` ou só borda), rotação opcional `±1.5deg` | Rótulos de seção, condições, lesões, traumas, badges de elemento/status. |
| `.z-title` | UnifrakturCook `700` minúsculas, cor `--main` ou `--z-app` / `--z-paper` | Títulos de página, seções recolhíveis (`perícias`, `dons`), cabeçalhos de painel. |
| `.z-panel` | Fundo `#111111`, borda `3px solid var(--z-rule)`, raio `0` (sombra dura opcional) | Modais, gavetas, cartões de conteúdo, HUD do mapa, painéis do Escudo. |
| `.z-input` | Fundo `#0b0b0b`, borda `2px solid #333`, foco `--main`/`--z-app` + outline `3px`, texto Special Elite `16px` | Campos de texto, `select` e `textarea`. |

- **Toque (WCAG 2.2 AA):** todo controle interativo garante `≥ 24×24px` (mesmo com `.no-hit`). Em `(pointer: coarse)` botões ganham alvo invisível de `44px` via `::before`.

---

## 5. Movimento

Todas as animações zeram em `prefers-reduced-motion: reduce`. **Proibido `transition: all`** — sempre liste propriedades.

| Momento | Keyframe / Regra | Comportamento |
| --- | --- | --- |
| Troca de abas / filtros | `0ms` | Resposta instantânea. |
| Abrir a ficha (montagem) | `zSlam` | Colunas batem na mesa (`translateY(-28px) rotate(-3deg) scale(1.03)` → repouso em `0.5s`, **sempre `opacity: 1`** para não reprovar axe). |
| Rolar atributo | `zSpinA` / `zSpinB` | Dado poligonal gira `720deg` em `0.6s`; linha ganha `--main-wash`. |
| Carimbo de rolagem | `zStampA` / `zStampB` | Carimbo cai com `scale(1.6)` → `-3deg` em `0.42s`. |
| Marcar/recuperar PV, PD, PA ou nó do Castelo | `zPopA` / `zPopB` | Quadrado/nó pulsa `scale(1.25)` em `0.28s`. |
| Expandir seção ou dom | `zDrop` | Conteúdo desce `translateY(-6px)` → `0` em `0.22s` (`opacity: 1`). |
| Nome do PJ | `zFlick` | Breve falha de luz a cada `6s`. |
| Pressão de botão | `:active` | `translate(2px, 2px)` com recolhimento da sombra dura. |

---

## 6. Regra de ordenação das perícias (Ficha digital + Folha A4)

1. Unir numa única lista as **20 perícias** + **aptidões** (`aptitudes`) + **ofícios** (`crafts`).
2. Ordenar por **passo do dado decrescente** (`d12 → d10 → d8 → d6 → d4`) e, dentro de cada passo, em **ordem alfabética pt-BR**. Aptidões e ofícios entram no grupo do seu dado (não no fim).
3. Perícias `d4` ficam sempre por último, em cinza acessível `#8a8a8a` (nome e dado).
4. Em 2 colunas, a leitura desce a coluna da esquerda e depois a da direita (`grid-auto-flow: column`).

---

## 7. Padrões por módulo

| Módulo | Aplicação do Zine (`v5`) |
| --- | --- |
| **Shell & Entrada (`AppShell`, `WelcomeGate`, `SyncStatusBadge`)** | Fundo `#0b0b0b` chapado, barra lateral com fio `3px` e marca gótica `Valgris`, aba ativa chapada `--z-app` com texto preto, abas inferiores do celular com borda superior `3px` amarela, `WelcomeGate` com blocos tortos amarelo e rosa. |
| **Fichas (`src/features/sheets/*`)** | Cor única `--main` por atribuição. Desktop 3 colunas + celular 1 coluna. Retrato P&B em retícula com troca/remoção, dados poligonais, PV/PD/PA em quadrados (`role="slider"`), 20 perícias + aptidões/ofícios em 2 colunas (fluxo por coluna), acordeão de dons (1 aberto por vez), alforge com `■ □ □` e `CardFace` via `createPortal`, carimbo fixo de rolagem, rodapé de etiquetas (condições/lesões/traumas). Verso (`SheetBack`) e modais herdam `--main`. |
| **Folha A4 (`PrintableSheetA4`)** | "Print" fiel da ficha digital em **A4 paisagem** (fundo preto com `print-color-adjust: exact`, cor da atribuição, 3 colunas, dons todos abertos, perícias pela regra de ordenação em fluxo de coluna). Campos preenchíveis à mão usam **linha sublinhada** (`border-bottom: 2px`, sem caixas brancas); quadrados de PV/PD/PA, Pavor e cargas vêm vazados. |
| **Cartas (`src/features/cards/*`)** | Moldura Zine (`--z-app` amarelo, filtros `.z-btn`, tiles com borda `3px` e título Anton, elemento apenas como `.z-tag`). **`CardFace` e `PrintDeckSheets`/`print.css` permanecem intocados** (EB Garamond e versos elementais para impressão física). |
| **Castelo (`src/features/castle/*`)** | Árvore radial em blocos de papel colado: ativa = bloco amarelo `#ffe600` texto preto; disponível = borda branca `2px` + preço amarelo; trancada = borda tracejada `#555` texto `#8a8a8a`; moradores/vantagens em rosa `#ff2fa0`. Núcleo "castelo de valgris" em gótica sobre amarelo com sombra dura rosa. Barra de topo com Prata, 6 quadrados rosa de Atenção e dado poligonal de Suprimento. Painel lateral direito ao clicar no nó. |
| **Mapa 3D (`src/features/hexcrawl/*`)** | Cena 3D intacta. HUD superior com bloco amarelo torto, controles `.z-btn` (alvo `40px` no celular), `HexCard` preto com borda branca e sombra dura amarela, seção de rumor e notas secretas "só o mestre vê" em rosa tracejado, barra inferior com contadores de revelados e rumores. |
| **Escudo DM (`src/features/dm/*`)** | Título gótico, abas `.z-btn` (ativa amarela), faixa de cena atual com rodada grande em Anton amarelo e fases OP2, lista do grupo com losango na cor da atribuição de cada PJ + PV em quadrados rosa e PD em quadrados brancos, oponentes com borda esquerda rosa, Membrana em 5 botões e Contagem Regressiva em 5 quadrados rosa. |

---

## 8. Checklist binário (antes de cada entrega visual)

- [ ] Fundo `#0b0b0b` chapado, raio `0` (zero `rounded-xl`/`rounded-2xl`), sombras duras sem blur.
- [ ] Dentro da ficha: só preto, branco e `--main` da atribuição; fora da ficha: `--z-app` (`#ffe600`) + `--z-app-2` (`#ff2fa0`).
- [ ] Fontes 100% locais (`UnifrakturCook`, `Anton`, `Special Elite`; `EB Garamond` exclusiva de `CardFace`/Ateliê).
- [ ] Todo controle usa `.z-btn*` / `.z-tag` / `.z-panel` / `.z-input`, piso `13px` (`16px` em inputs no celular), sem `font-bold` nem `transition-all`.
- [ ] Números dinâmicos com `tabular-nums`; alvos clicáveis `≥ 24×24px` (mesmo com `.no-hit`).
- [ ] `CardFace` real no hover/clique de equipamento (via `createPortal`) e `print.css` isolado.
- [ ] `npm run lint`, `npm test`, `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build` (`check:dist` verde) e `npx playwright test --trace off` (axe WCAG 2.2 AA e sem rolagem horizontal em desktop e celular) 100% verdes.

---

## 9. Anti-padrões de mesa (o que NÃO fazer)

Regras permanentes para preservar a mesa presencial/híbrida limpa, rápida e "olhos na mesa":

1. **Não virar um VTT de grid tático:** nada de tokens com visão dinâmica, medição de quadrados em combate ou automação pesada que transforme a mesa presencial em videogame lento e mate o teatro da mente de Ordem Paranormal.
2. **Não usar notificações barulhentas nem animações de distração contínua:** feedback sutil (micro-pulso em PV/PD, retrato reativo discreto) soma; popups frequentes e efeitos chamativos causam fadiga e roubam atenção da mesa.
3. **Não esconder ações recorrentes em submenus no celular:** o jogador precisa resolver 90% da sessão na tela principal da ficha (rolar perícia, marcar PV/PD/carga, ver carta, receber sussurro) em 1–2 toques.
4. **Não duplicar a autoria do Obsidian:** o Obsidian continua sendo a fonte única de narrativa, casos, handouts longos e preparação; o Valgris Hub consome snapshots/sync e foca na **execução ao vivo na mesa**.
5. **Não deixar tela brilhante poluindo cenas de RP:** qualquer futuro Modo TV / Segunda Tela precisa de um botão **"Tela Calma / Cortina"** em 1 clique para não competir com o contato visual durante cenas dramáticas.
6. **Não digitalizar o que a mesa prefere físico:** handouts impressos, cartas de Tarot na mesa e áudio externo continuam fora do Hub para manter o app enxuto e fiel ao ritmo presencial.
