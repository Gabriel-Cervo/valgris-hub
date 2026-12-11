# Valgris Hub — Sistema de Design `v4` · "R3"

Fonte única de regras visuais do app. Vale para **todas** as telas (Fichas, Cartas, Castelo, Mapa 3D, Escudo do Mestre) em desktop `1440px` / `1280px`, celular `390px` e impressão A4.

- **Fonte da verdade visual:** [`docs/prototypes/ficha-r3.dc.html`](./docs/prototypes/ficha-r3.dc.html) (direção **R3 · Referência mais leve**, aprovada em 2026-12-11).
- **Referência de UX/gosto:** [`docs/skills-taste-digest.md`](./docs/skills-taste-digest.md).

> **Regra de ouro:** antes de inventar um valor, use um token daqui (`src/styles/theme.css` e `tailwind.config.js`). Se nenhum serve, o token muda aqui primeiro e depois no app inteiro.

---

## 1. Direção

- **Referência leve sobre névoa cinza:** sem painéis pesados nem caixas tipo SaaS — conteúdo flutua diretamente sobre névoa cinza neutra (`--bg-mist`) com fios de `1px` em osso translúcido (`rgba(233, 228, 218, .12–.35)`).
- **Moldura limpa:** a ficha traz moldura simples `1px rgba(233, 228, 218, .35)` a `24px` da borda, **sem** ornamentos nos cantos. Modais e painéis flutuantes usam `.dossier-frame` translúcido (`rgba(18, 19, 20, .9)`) com fio `1px` limpo.
- **Contenção cromática:** tinta osso (`#E9E4DA`), texto corrido `#D6D0C5`, apagado `#9E988D`. Custo em PD em azul claro `#8FB0F5`. Lacre carmesim (`#B5262E`) reservado exclusivamente à ação principal (`btn-primary`), aba ativa e alertas críticos.

---

## 2. Espaçamento e grade

| Token / Regra | Valor | Uso |
| --- | --- | --- |
| Escala base | `4 · 8 · 12 · 16 · 24 · 32 · 48 · 56` | `gap`, `padding` e `margin`. `6px` só entre ícone e rótulo. |
| Margem de página | `16px` celular · `24px` a partir de `sm` (`px-4 sm:px-6`) | Cabeçalho de módulo, barras e corpo da página sempre com a mesma margem. |
| Largura máxima | `1600px` (`mx-auto max-w-[1600px]`) | Páginas de conteúdo. Castelo e Mapa 3D ocupam a tela inteira. |
| Espaçamento interno da ficha (R3) | Página `40px 64px` (dentro da moldura a `24px`) · blocos `32px` · colunas `56px` · atributos/recursos `56px` | Aprovado após ajuste de respiro; no celular compacta mantendo `0px` de rolagem horizontal. |
| Alinhamento de cabeçalhos | `min-h-9` (`36px`), `items-center`, `justify-between` | Títulos de seção (fitas `.r3-ribbon`) à esquerda e controles à direita na mesma linha. |

---

## 3. Tipografia (100% local via `@fontsource`)

Cinco famílias servidas localmente (sem Google Fonts), cada uma com papel fechado:

| Família | Pesos | Papel |
| --- | --- | --- |
| **Cinzel** (`font-display`) | `600 · 700 · 900` | Marca, abas do app, fitas de seção (`.r3-ribbon` `13px/700`, `.2em`), nome do PJ (`58px/900`), atributos (`28px/600`), títulos de habilidade/ataque (`15px/700`, `.12em`), siglas `PV/PD/PA` (`22px/700`) e rótulo de atributo nas perícias (`12px` apagado — exceção aprovada do R3). |
| **Barlow Condensed** (`font-condensed`) | `600 · 700` | Nomes de perícia em caixa alta (`14px/700`, `letter-spacing: .04em`, alinhados à direita). |
| **Barlow** (`font-ui`) | `500 · 600 · 700` | Botões (`ctl-*`, `.r3-tg`, `.r3-pill`, `.r3-item-btn`), selos de dado, rótulos, custos (`#8FB0F5`) e contadores (`13px/600`). |
| **IBM Plex Sans** (`font-sans`) | `400 · 500 · 600` | Texto corrido de habilidades, ataques, descrições e campos (`15px / 1.55`, termos de regra em **negrito** `#E9E4DA`). |
| **EB Garamond** (`font-serif`) | `400 · 400i · 500 · 600` | Exclusiva para **dentro das faces de carta** (`CardFace`), citações em itálico e folhas A4. |

- **Piso da UI:** `13px` em todo controle, rótulo e metadado (exceções: faces de carta impressas/popover e o rótulo de atributo nas perícias em `12px` conforme protótipo R3).
- `tabular-nums` em todo número dinâmico (`PV`, `PD`, pratas, contadores, rolagens) e `lining-nums` nos números em Cinzel.
- `text-wrap: balance` em `h1–h3`; `text-wrap: pretty` em parágrafos.

---

## 4. Controles e primitivos R3

| Classe | Altura | Raio | Fonte | Uso |
| --- | --- | --- | --- | --- |
| `ctl-sm` | `28px` | `4px` | Barlow `600` `13px` | Ações em linhas, listas e cards (`Rolar`, `Nova`, `Remover`). |
| `ctl-md` | `32px` | `4px` | Barlow `600` `13px` | Barras de ferramentas e formulários (padrão). |
| `ctl-lg` | `40px` | `4px` | Barlow `600` `14px` | Ação principal de tela ou diálogo. |
| `.r3-tg` | `28px` | `4px` | Barlow `600` `13px` | Alternância discreta transparente (`Expandir todas`, filtros compactos). |
| `.r3-item-btn` | `36px` | `4px` | Barlow `600` `13px` | Botões de equipamento na ficha (hover pré-visualiza carta; clique fixa). |
| `.r3-pill` | `36px` | `16px` | Barlow `600` `13px` | Ações flutuantes no canto inferior direito da ficha (`+ Pavor`, `Lesões`, `Traumas`, `Condições`). |
| `.r3-ribbon` | auto (`6px 22px`) | losango (`clip-path`) | Cinzel `700` `13px` `.2em` | Títulos de seção em fitas com fios superior/inferior `rgba(233,228,218,.6)` e fundo `rgba(233,228,218,.06)`. |

- Combine sempre um estilo (`btn-primary` · `btn-secondary` · `btn-ghost`) com um tamanho (`ctl-*`).
- **No máximo um** `btn-primary` carmesim por visão.
- **Toque:** em `(pointer: coarse)` todo botão ganha alvo invisível de `44px` (`::before`), exceto controles densos com `.no-hit`; inputs mantêm `≥ 16px` para evitar zoom automático no iOS.
- **Pressão:** `scale(0.96)` no `:active`, `160ms var(--ease-out)`.

---

## 5. Cor e superfícies

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg-mist` | `radial-gradient(ellipse 60% 70% at 70% 35%, #2b2c2f 0%, #17181a 60%, #0f1011 100%)` | Fundo fixo do app (`.dossier-backdrop`) e da ficha (`.sheet-dossier`). |
| `--bg-void` / `--bg-canvas` / `--bg-surface` | `#0f1011` / `#121314` / `#17181a` | Barras estruturais, canvas e superfícies translúcidas (`rgba(18,19,20,.85)`). |
| `--ink` / `--ink-secondary` / `--ink-muted` | `#E9E4DA` / `#D6D0C5` / `#9E988D` | Tinta principal, texto corrido e metadados (contraste ≥ `4.8:1` mesmo sobre `#2b2c2f`). |
| `--line-subtle` / `--line-default` / `--line-strong` | `rgba(233,228,218, .12 / .25 / .35)` | Divisórias internas, bordas de controle e moldura da ficha. |
| `--pd-cost` / `--valgris-blue-bright` | `#8FB0F5` | Custos em PD nas habilidades/rituais e destaques do Castelo / Energia. |
| `--accent` (`#B5262E`) | Lacre carmesim | Ação primária, indicador de aba ativa e alertas críticos (`0 PV`, falha crítica). |
| `--brass` (`#C49B48`) | Latão | Conhecimento, Prata, avisos e indicadores `Só DM`. |

- **Imagens:** `.img-outline` em retratos/miniaturas emolduradas; o retrato principal da ficha é recortado, sem moldura, dissolvendo embaixo (`.sheet-portrait`).

---

## 6. Movimento

- Troca de abas, filtros e cargas: **0ms** (resposta instantânea).
- Alteração de `PV`/`PD`/`PA`: micro-feedback contido (pulso rápido no medalhão, tick numérico, delta flutuante `−N/+N` e cascata leve nos pips, sempre zerado em `prefers-reduced-motion`).
- Hover: só cor/fundo/borda (`≤ 150ms`). Proibido `transition: all`.
- Modais e gavetas: `180–240ms var(--ease-out)` / `var(--ease-drawer)`. Overlays flutuantes sobre a ficha (prévia/modal de carta) devem usar `createPortal(..., document.body)` para evitar artefatos de sombra/composição sobre `.sheet-dossier`.
- `prefers-reduced-motion` zera transições, animações e o `scale` de pressão.

---

## 7. Padrões por módulo

| Módulo | Aplicação do R3 |
| --- | --- |
| **Shell (`AppShell`)** | Topo seco `#0f1011`/translúcido, marca e abas em Cinzel com fio carmesim `2px`, controles em Barlow. Fundo global em `--bg-mist`. |
| **Fichas (`src/features/sheets/*`)** | Moldura limpa `1px` a `24px` sem cantoneiras. Nome `58px/900` Cinzel + perfil sublinhado `.r3-bn` + `◆ Vocação` + círculo de nível `34px`. Faixa de **Atributos** (fita + chave `‹` SVG + grade alinhada `auto 22px` com `DieSeal` cheio `#E9E4DA`) ao lado de **PV/PD/PA** (sigla em caixa + selo redondo `56px` borda dupla + marcas retangulares `16×12`, 8 por linha). Corpo em 2 colunas (`Perícias` com nome condensado à direita · selo · `+` · selo · atributo; `Habilidades` em **acordeão** com 1ª aberta, `Expandir/Recolher todas` e custo `#8FB0F5` + `Ataques` logo abaixo). **Equipamento** com fita e botões `36px` (hover mostra `CardFace` real `240×336`; clique fixa) + pratas e bálsamos ao lado. **Retrato** grande à direita sem moldura dissolvendo embaixo. Pílulas `.r3-pill` (`+ Pavor`, `Lesões`, `Traumas`, `Condições`) no canto inferior direito. |
| **Cartas (`src/features/cards/*`)** | Cabeçalho sobre névoa, filtros e botões em Barlow `4px`, tiles translúcidos com fio `1px` sem excesso de molduras. `CardFace` e folhas A4 preservam o desenho impresso usando **EB Garamond** no corpo. |
| **Castelo (`src/features/castle/*`)** | Barra de estado limpa sobre `#0f1011`, rótulos em Barlow/Cinzel, tooltips e gaveta DM com `.r3-ribbon` e superfícies translúcidas `1px`. A árvore radial SVG preserva sua filigrana azul-real em `#060608`. |
| **Mapa 3D (`src/features/hexcrawl/*`)** | HUD superior, `HexCard` e `GmDrawer` em superfícies translúcidas R3 (`rgba(18,19,20,.9)` + `1px rgba(233,228,218,.35)`), títulos em Cinzel / `.r3-ribbon`, controles em Barlow com alvo `40px` no celular. |
| **Escudo DM (`src/features/dm/*`)** | Cabeçalho limpo sem caixas SaaS, seções principais com `.r3-ribbon`, painéis translúcidos `1px` sem cantoneiras, PD em `#8FB0F5`, botões em Barlow. |

---

## 8. Checklist binário (antes de cada entrega visual)

- [ ] Fundo em névoa cinza `--bg-mist` e moldura da ficha `1px` sem cantoneiras.
- [ ] Fontes servidas 100% localmente via `@fontsource` (Cinzel, Barlow, Barlow Condensed, IBM Plex Sans, EB Garamond).
- [ ] Todo botão de texto usa `btn-*` + `ctl-*` ou primitivos `.r3-tg` / `.r3-pill` / `.r3-item-btn`.
- [ ] Piso de `13px` na UI (exceções: faces de carta e rótulo de atributo das perícias em `12px`).
- [ ] Números dinâmicos com `tabular-nums`.
- [ ] Hover/clique em equipamento mostra o `CardFace` real (não desenho duplicado).
- [ ] `npm run lint`, `npm test`, `npm run build` e `npm run e2e` (axe WCAG 2.2 AA e sem rolagem horizontal em 1280px e Pixel 7) verdes.

---

## 9. Anti-padrões de mesa (o que NÃO fazer)

Regras permanentes para preservar a mesa presencial/híbrida limpa, rápida e "olhos na mesa":

1. **Não virar um VTT de grid tático:** nada de tokens com visão dinâmica, medição de quadrados em combate ou automação pesada que transforme a mesa presencial em videogame lento e mate o teatro da mente de Ordem Paranormal.
2. **Não usar notificações barulhentas nem animações de distração contínua:** feedback sutil (micro-pulso em PV/PD, retrato reativo discreto) soma; popups frequentes e efeitos chamativos causam fadiga e roubam atenção da mesa.
3. **Não esconder ações recorrentes em submenus no celular:** o jogador precisa resolver 90% da sessão na tela principal da ficha (rolar perícia, marcar PV/PD/carga, ver carta, receber sussurro) em 1–2 toques.
4. **Não duplicar a autoria do Obsidian:** o Obsidian continua sendo a fonte única de narrativa, casos, handouts longos e preparação; o Valgris Hub consome snapshots/sync e foca na **execução ao vivo na mesa**.
5. **Não deixar tela brilhante poluindo cenas de RP:** qualquer futuro Modo TV / Segunda Tela precisa de um botão **"Tela Calma / Cortina"** em 1 clique para não competir com o contato visual durante cenas dramáticas.
6. **Não digitalizar o que a mesa prefere físico:** handouts impressos, cartas de Tarot na mesa e áudio externo continuam fora do Hub para manter o app enxuto e fiel ao ritmo presencial.
