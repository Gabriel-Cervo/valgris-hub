# Valgris Hub — Sistema de Design `v2.0` (arquivado, substituído pelo `DESIGN_SYSTEM.md` v3)
**Identidade:** *Dossiê de Ferro e Lacre* — Síntese de **Ordem Paranormal 2 (Playtest Beta)**, **Ordem Paranormal: A Vigília**, **Ordem Paranormal: Hexatombe**, **França Medieval (séc. XIII)** e a **Gravura de Filigrana Azul-Real do Castelo de Valgris**.

> **Status:** Especificação canônica obrigatória para todos os módulos do `valgris-hub` (`@foundation`, `@sheets`, `@castle`, `@cards`, `@hexcrawl`, `@dm-screen`) e critérios binários de aprovação para `@verifier`. Incorpora integralmente o digest em `docs/skills-taste-digest.md` (`Leonxlnx/taste-skill` v2.5.1, `emilkowalski/skills` e `vercel-labs/agent-skills`).

---

## 1. Autópsia do Visual "Feito por IA" (`v1.0` — O Que Morre Agora)

A auditoria direta das 6 capturas da primeira versão (`01-fichas` a `06-escudo-dm`) contra a foto de referência do Castelo e as identidades reais de *Ordem Paranormal* expôs os **7 vícios exatos** que denunciavam uma UI gerada por IA:

| # | Sintoma na `v1.0` | Onde aparece | Diagnóstico & Correção obrigatória |
| --- | --- | --- | --- |
| 1 | **Fundo azul-ardósia SaaS** (`#05070C`, `#080B14`, `#0D121F`, `#12192A`) + borda `cobalt-500/25` | App inteiro | Paleta clássica de dashboard genérico. **Substituir** por preto-tinta obsidiana neutro-quente (`#09080A` → `#0E0D10` → `#151418`) com tinta marfim-osso (`#ECE6DA`). |
| 2 | **Botão gradiente azul-Tailwind** (`#2563EB → #1D4ED8`) como CTA global | `Rolar`, `+ Nova Carta`, `+ Novo Nó`, `Avançar Fase`, `Imprimir` | Transforma um RPG medieval sombrio num painel de cloud SaaS. **Substituir** por **Lacre Carmesim seco** (`#B5262E`, plano, sem gradiente nem glow) — e reservar o Azul-Real exclusivamente à Filigrana do Castelo, PD e Energia. |
| 3 | **Febre de "Gaiolas de Card" (3–4 níveis aninhados)** | `01-fichas`, `04-castelo` (tooltip), `06-escudo-dm` | Caixa `rounded-xl` dentro de caixa `rounded-lg` dentro de painel com borda. **Substituir** por arquitetura editorial de dossiê: divisórias secas de `1px` direto no fundo e **no máximo 2 níveis de superfície** (`canvas → surface`). |
| 4 | **Tipografia genérica + gritaria em `ALL CAPS`** | `Plus Jakarta Sans` (na lista negra do `taste-skill`) + `Cinzel` forçando caixa alta em todos os rótulos | **Substituir** por **`Cormorant Garamond`** (`500;600`, serifa barroca francesa cortante, verdadeiro *sentence case*) + **`IBM Plex Sans`** (`400;500`, neo-grotesca editorial seca de dossiê com `tabular-nums`). Apenas 2 famílias, 4 arquivos de fonte. |
| 5 | **Proliferação de pílulas (`rounded-full` / `rounded-md`) e micro-badges** | Barra do Castelo (`5 ativas`), filtros duplos de Cartas, seletor de PJs, chips de condição | Ruído visual de template Tailwind. **Substituir** por linhas tipográficas secas, abas com fio inferior de `2px`, marcadores de status discretos e contadores tabulares sem cápsula. |
| 6 | **Dot-grid de fundo SaaS** (`radial-gradient 24px 24px`) e glows borrados em repouso | `.grimoire-backdrop`, `.shadow-filigree-glow` | Clichê de landing page de IA. **Substituir** por granulação orgânica sutil de papel/pedra escura (`opacity: 0.035`), zero sombra em repouso e — exclusivamente no Castelo — fissuras atmosféricas sutis de carmesim-ferrugem e índigo nas bordas, fiel à foto de referência. |
| 7 | **Falta de fisicalidade e rigor web** | `transition: all`, sem `:active { scale(0.97) }`, sem `@media (hover: hover)`, sem `scrollbar-gutter: stable`, `<select>` sem cores explícitas | **Aplicar** todas as leis de `emilkowalski/skills` e `vercel-labs/agent-skills` (Seções 5 e 6 abaixo). |

---

## 2. Direção de Arte — Os 4 Pilares Visuais

O `valgris-hub` deixa de parecer um "painel web com tema azul" e passa a se comportar como um **documento tátil de investigação medieval-paranormal**, fundindo quatro linguagens reais:

1. **Ordem Paranormal 2 (Playtest Beta — Editorial & Dossiê):**
   - Estrutura de **arquivo confidencial / ficha impressa**: hierarquia limpa sem ornamento supérfluo, fios horizontais de `1px`, destaque monumental para os **3 Atributos (`Físico · Mente · Emoção`)** e recursos vitais (`PV · PD · PA`), lista de perícias limpa em tabela seca legível em 1 segundo na mesa.
2. **Ordem Paranormal: A Vigília (Medieval Folclórico & Scriptorium):**
   - Abandona completamente o visual digital/tech. Traz calor sombrio de fuligem, ferro batido, pedra úmida, pergaminho envelhecido (`#ECE6DA` / `#EFE9DC`), latão oxidado (`#C29B48`) e cortes tipográficos que parecem talhados a buril.
3. **Ordem Paranormal: Hexatombe (Alto Contraste Visceral & Geometria Ritual):**
   - Contraste dramático entre obsidiana profunda (`#09080A`), osso absoluto (`#ECE6DA`) e **Carmesim Sangue Seco / Lacre** (`#B5262E`). Cantos secos (`0–2px`), chanfros/marcas de registro discretas nos cantos (*hairline ticks*), tipografia grande e impiedosa em títulos e números críticos.
4. **Assinatura do Castelo de Valgris (Foto de Referência do Usuário):**
   - Na aba **Castelo**, a paleta de obsidiana bruta recebe **fissuras sutis de névoa carmesim-escura e índigo profundo nas bordas** e a **filigrana barroca orgânica em Azul-Real luminoso (`#2864E6` / `#5A93FF`)** com ícones em gravura/xilogravura de alto contraste (branco-osso chapado + contorno preto + detalhes azul-real), exatamente como na referência enviada.

### Regras Invioláveis (Anti-AI Checklist — Critério Binário)
É **TERMINANTEMENTE PROIBIDO** em qualquer arquivo do projeto:
- [ ] **PROIBIDO** fundo azul-ardósia (`#05070C`, `#080B14`, `#0D121F`, `#12192A`, `bg-slate-900`, `bg-slate-800`) ou bordas `border-blue-*` / `border-cobalt-*` fora da Árvore do Castelo e indicadores de PD/Energia.
- [ ] **PROIBIDO** `rounded-xl`, `rounded-2xl`, `rounded-3xl` em qualquer painel, card, modal, barra ou botão. (Exceção única: `rounded-full` exclusivamente em pontos indicadores `≤ 8px` ou círculos geométricos de SVG).
- [ ] **PROIBIDO** violeta/lavanda (`purple-*`, `violet-*`, `fuchsia-*`, `indigo-*` saturado — OKLCH `270°–330°`) em qualquer parte da UI.
- [ ] **PROIBIDO** 3 níveis de superfície aninhados (`card > painel com borda > subcard`). Máximo: `canvas → surface` (ou divisória `1px` direto no `canvas`).
- [ ] **PROIBIDO** `box-shadow` borrado ou neon glow em repouso em cards, botões ou barras.
- [ ] **PROIBIDO** `backdrop-filter: blur(...)` decorativo em cards, listas ou tabelas (permitido apenas no scrim de modais e no HUD fino sobre o canvas 3D do Hexcrawl).
- [ ] **PROIBIDO** botões com `linear-gradient(...)` azul/colorido ou mais de **1 botão primário preenchido** competindo na mesma visão.
- [ ] **PROIBIDO** pílulas decorativas (`rounded-full border px-2.5 py-0.5`) para contadores ou legendas de texto.
- [ ] **PROIBIDO** usar `Plus Jakarta Sans`, `Inter`, `Roboto`, `Open Sans`, `Lato`, `Montserrat`, `Poppins` ou `Space Grotesk`.
- [ ] **PROIBIDO** `font-bold` (`700`) / `font-extrabold` (`800`) generalizado, texto abaixo de `13px` na UI (exceção única: face de carta física `63×88mm` em impressão A4), ou `ALL CAPS` em todo título.
- [ ] **PROIBIDO** `transition-all` / `transition: all`, `ease-in`, entrada a partir de `scale(0)` e animações em ações de alta frequência (`100+/sessão`).
- [ ] **PROIBIDO** copy de IA (*"poderoso"*, *"imersivo"*, *"explore"*, *"saiba mais"*, exclamações desnecessárias, placeholders genéricos).

---

## 3. Paleta, Superfícies & Tokens CSS/Tailwind Exatos

### 3.1 Orçamento de Cor
- **90–95% da interface:** Obsidiana quente neutra + Osso/Pergaminho + Fios de Ferro (`1px`).
- **< 3% da tela:** **Lacre Carmesim (`--accent`)** — 1 ação primária por visão, indicador ativo `2px`, foco `:focus-visible`, PV/sangue.
- **Território reservado:** **Azul-Real Gravura (`--valgris-blue`)** — exclusivamente na Árvore de Filigrana do Castelo, em medidores de **PD (Determinação)** e na etiqueta do elemento **Energia**.
- **Selo de Relíquia:** **Latão Envelhecido (`--brass`)** — Conhecimento, Prata, avisos de DM/Só Mestre e rumos cartográficos.

### 3.2 Tokens `:root` (`src/styles/theme.css`)
```css
:root {
  color-scheme: dark;

  /* ── Superfícies (Preto-tinta obsidiana neutro-quente — ZERO slate azulado) ── */
  --bg-void: #09080A;            /* Topo, fundo absoluto, backdrop de modais */
  --bg-canvas: #0E0D10;          /* Mesa / área de trabalho principal */
  --bg-surface: #151418;         /* Único degrau elevado (1 passo acima do canvas) */
  --bg-surface-hover: #1C1A20;   /* Hover contido em itens clicáveis */
  --bg-input: #0B0A0D;           /* Campos escavados */
  --bg-paper: #EFE9DC;           /* Pergaminho físico (cartas A4 / ficha impressa) */
  --ink-paper: #171412;          /* Tinta sobre pergaminho */

  /* ── Tinta & Contraste (Corpo ≥ 7:1 | Metadados ≥ 4.5:1 sobre #0E0D10 e #151418) ── */
  --ink: #ECE6DA;                /* 15.4:1 em canvas · 13.9:1 em surface */
  --ink-secondary: #C5BEB2;      /* 10.1:1 em canvas · 9.1:1 em surface */
  --ink-muted: #968F84;          /* 5.9:1 em canvas · 5.3:1 em surface */
  --ink-faint: #6E685F;          /* 3.4:1 — apenas placeholders e display ≥24px inativo */

  /* ── Hairlines & Fios de Ferro (1px seco, 9–26% da tinta) ── */
  --line-subtle: rgba(236, 230, 218, 0.09);
  --line-default: rgba(236, 230, 218, 0.15);
  --line-strong: rgba(236, 230, 218, 0.28);
  --line-top-highlight: rgba(255, 250, 240, 0.06);

  /* ── Acento Dominante: Lacre Carmesim (Hexatombe / A Vigília) ── */
  --accent: #B5262E;             /* Botão primário preenchido (plano, sem gradiente) */
  --accent-hover: #C93039;
  --accent-ink: #F8F3EE;         /* Texto sobre --accent */
  --accent-text: #E87479;        /* Texto/link carmesim legível (6.5:1 em canvas) */
  --accent-wash: rgba(181, 38, 46, 0.14);
  --accent-line: rgba(214, 68, 76, 0.48);

  /* ── Assinatura Reservada: Azul-Real Gravura (SOMENTE Castelo, PD e Energia) ── */
  --valgris-blue: #2864E6;
  --valgris-blue-bright: #6096FF; /* 6.4:1 em canvas */
  --valgris-blue-deep: #102454;
  --valgris-blue-wash: rgba(40, 100, 230, 0.13);
  --valgris-blue-line: rgba(96, 150, 255, 0.45);

  /* ── Selo de Relíquia: Latão Envelhecido (Conhecimento, Prata, DM-only) ── */
  --brass: #C49B48;              /* 7.5:1 em canvas */
  --brass-wash: rgba(196, 155, 72, 0.13);
  --brass-line: rgba(196, 155, 72, 0.38);

  /* ── Semântica & Elementos OP2 (ZERO violeta/lavanda) ── */
  --elem-mundano: #968F84;
  --elem-sangue: #C92A33;
  --elem-morte: #A6A099;
  --elem-conhecimento: #C49B48;
  --elem-energia: #3A96E8;
  --elem-medo: #ECE6DA;

  --status-ok: #4E9F6E;
  --status-ok-wash: rgba(78, 159, 110, 0.14);
  --status-warn: #C49B48;
  --status-warn-wash: rgba(196, 155, 72, 0.14);
  --status-danger: #D1434B;
  --status-danger-wash: rgba(209, 67, 75, 0.15);

  /* ── Raios Sharp Editorial (1 família coerente no app inteiro) ── */
  --radius-none: 0px;            /* Tabelas, seções com fio 1px, divisórias */
  --radius-xs: 2px;              /* Botões, inputs, chips funcionais, marcadores */
  --radius-sm: 3px;              /* Cartões, modais, drawers, tooltips */

  /* ── Curvas de Motion (emilkowalski/skills — PROIBIDO ease-in) ── */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);

  /* ── Tipografia (2 famílias, 4 arquivos) ── */
  --font-display: 'Cormorant Garamond', Georgia, 'Times New Roman', serif;
  --font-sans: 'IBM Plex Sans', system-ui, -apple-system, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
```

### 3.3 Mapeamento `tailwind.config.js`
`@foundation` deve configurar no `tailwind.config.js`:
- **Tokens canônicos novos:**
  - `void: '#09080A'`, `canvas: '#0E0D10'`, `surface: '#151418'`, `'surface-hover': '#1C1A20'`, `input: '#0B0A0D'`, `paper: '#EFE9DC'`
  - `ink: { DEFAULT: '#ECE6DA', secondary: '#C5BEB2', muted: '#968F84', faint: '#6E685F', paper: '#171412' }`
  - `line: { subtle: 'rgba(236, 230, 218, 0.09)', DEFAULT: 'rgba(236, 230, 218, 0.15)', strong: 'rgba(236, 230, 218, 0.28)' }`
  - `crimson: { DEFAULT: '#B5262E', hover: '#C93039', text: '#E87479', ink: '#F8F3EE', wash: 'rgba(181, 38, 46, 0.14)', line: 'rgba(214, 68, 76, 0.48)' }`
  - `valgris: { DEFAULT: '#2864E6', bright: '#6096FF', deep: '#102454', wash: 'rgba(40, 100, 230, 0.13)', line: 'rgba(96, 150, 255, 0.45)' }`
  - `brass: { DEFAULT: '#C49B48', wash: 'rgba(196, 155, 72, 0.13)', line: 'rgba(196, 155, 72, 0.38)' }`
  - `elem: { sangue: '#C92A33', morte: '#A6A099', conhecimento: '#C49B48', energia: '#3A96E8', medo: '#ECE6DA', mundano: '#968F84' }`
- **Remapeamento de segurança (para zero vazamento azul-slate durante a migração):**
  - Remapear `obsidian.950: '#09080A'`, `900: '#0E0D10'`, `850: '#121115'`, `800: '#151418'`, `700: '#1E1C22'`, `600: '#2A2730'`.
  - Remapear `ivory.50: '#ECE6DA'`, `100: '#DDD6C8'`, `200: '#C5BEB2'`, `300: '#968F84'`, `400: '#787167'`.
  - Manter `cobalt` mapeado aos tons `valgris` **apenas** para compatibilidade temporária — todos os módulos devem migrar para `crimson` (global), `brass` (DM/relíquia) e `valgris` (Castelo/PD/Energia).
- **Fontes:** `display: ['"Cormorant Garamond"', 'Georgia', 'serif']`, `sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif']`.
- **Remover** `boxShadow.filigree` e `boxShadow['filigree-glow']` do `tailwind.config.js` (zero glow em repouso!).

### 3.4 Textura & Atmosfera Editorial
- **Substituir o dot-grid SaaS** por uma granulação orgânica quase imperceptível via SVG data-URI (`feTurbulence` em `opacity: 0.032`, `pointer-events: none`, sem impacto de layout) aplicada em `.dossier-backdrop` sobre `#0E0D10` sólido.
- **Detalhes de Dossiê / Lacre (substituindo `rounded-xl` e sombras):**
  - Fios horizontais retos de `1px solid var(--line-default)`.
  - Cantos de registro opcionais (`.dossier-frame` com 4 pequenos `L` de `6px × 6px` em `var(--line-strong)` via pseudo-elementos — estética direta de **OP2 + Hexatombe** sem pesar o DOM).
  - Sombra em repouso: **NENHUMA** (`box-shadow: none`). Sombra apenas em overlays/modais (`0 24px 48px -20px rgba(0, 0, 0, 0.85)`) e hover de carta física clicável (`0 12px 24px -10px rgba(0, 0, 0, 0.55)`).

---

## 4. Tipografia, Proporção & Copy

### 4.1 Carregamento exato (`index.html`)
Exatamente **2 famílias e 4 arquivos de fonte** (orçamento rígido `taste-skill`):
```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=IBM+Plex+Sans:wght@400;500&display=swap"
  rel="stylesheet"
/>
```
- **Pesos permitidos:** `400` e `500` em `IBM Plex Sans`; `500` e `600` em `Cormorant Garamond`. **Nunca** usar `font-bold` (`700`) ou `font-extrabold` (`800`) para evitar peso sintético do navegador (*faux bold*).

### 4.2 Escala Tipográfica (Nada abaixo de `13px` na UI!)
| Papel | Família & Peso | Tamanho | Line-height | Tracking | Caixa |
| --- | --- | --- | --- | --- | --- |
| **Display Hero (Nome do PJ / Título de Carta no Inspect)** | `Cormorant Garamond 600` | `32px–44px` (`clamp(2rem, 3vw, 2.75rem)`) | `1.05` | `-0.025em` | **Sentence case** (`Céline`, `Vivienne de Lioncourt`) |
| **Valor Monumental (Dado `D12`, `18/18`)** | `Cormorant Garamond 600` + `tabular-nums` | `28px–36px` | `1.0` | `-0.02em` | — |
| **Título de Módulo / Seção (`h1`, `h2`)** | `Cormorant Garamond 600` | `20px–26px` | `1.15` | `-0.015em` | **Sentence case** (`Castelo de Valgris`, `Escudo do Mestre`) |
| **Subtítulo / Cabeçalho de Bloco (`h3`)** | `IBM Plex Sans 500` | `15px–16px` | `1.3` | `-0.005em` | **Sentence case** (`Perícias`, `Habilidades e rituais`) |
| **Corpo / Descrição / Perícia** | `IBM Plex Sans 400` | `15px` (mínimo `14px` em tabelas densas) | `1.55` (max `64ch`) | `0` | Normal |
| **Metadado / Rótulo / Botão / Navegação** | `IBM Plex Sans 500` | `13px–14px` | `1.2` | `0.01em` (ou `0.06em` apenas nos raros rótulos técnicos curtos como `PV`, `PD`, `DT`) | **Sentence case** (siglas OP2 em caixa alta) |

- **Regra de Eyebrows:** máximo 1–2 rótulos pequenos por visão inteira e somente quando trouxerem contexto real (ex.: `Vigilante · Nível 3`). Se o título já diz o que é a seção, **não adicione eyebrow**.
- **Regra de `text-wrap`:** aplicar `text-wrap: balance` em todos os `h1`/`h2`.
- **Regra de números:** `font-variant-numeric: tabular-nums` obrigatório em PV, PD, PA, Pratas, Atenção `0/6`, Rodada, DT, contagens e resultados de rolagem.
- **Microcopy anti-slop:**
  - Botões sempre em **Verbo + Objeto concreto**: `Rolar dados`, `Nova carta`, `Novo nó`, `Avançar fase`, `Exportar PDF A4`, `Copiar link`.
  - Usar reticências tipográficas `…` (não `...`) e pluralização correta via `Intl.PluralRules` / helper (`1 carta` vs `2 cartas`, `1 oponente` vs `2 oponentes`).
  - Placeholders mostram exemplo real e terminam com `…` (ex.: `Filtrar perícia ou atributo…`).

---

## 5. Movimento, Física, Mobile & Qualidade Web (`emilkowalski` + `vercel-labs`)

### 5.1 Portão de Frequência (Lei #1 de Motion)
| Frequência na mesa | Ações no `valgris-hub` | Regra de animação |
| --- | --- | --- |
| **100+ vezes/sessão** | Troca de aba principal, troca de PJ, `±` de PV/PD/PA, filtros de perícia/carta, atalhos de teclado (`Escape`, setas) | **`0ms` — ZERO animação.** Troca instantânea (padrão Raycast). |
| **Dezenas/sessão** | Hover em linhas de perícia/tabela, chips de carga, seleção de fase/Membrana | Apenas `color` / `background-color` / `border-color` em `120–150ms ease` (dentro de `@media (hover: hover) and (pointer: fine)`). Sem `scale` ou `translateY`. |
| **Ocasional** | Modais (`AccessGate`, `DiceRollerModal`, `CardInspectModal`), drawers (`CastleDmDrawer`, `GmDrawer`), tooltip de nó do Castelo, virar carta frente/verso, toasts | Entradas de `scale(0.96) + opacity: 0` → `scale(1) + opacity: 1` com `var(--ease-out)` (`160–220ms` entrada, `120–150ms` saída). **Nunca `scale(0)`!** |
| **Raro** | Desbloquear ala do Castelo, resultado crítico de rolagem | Destaque curto (`≤ 260ms var(--ease-out)`), **nunca bloqueando o próximo clique**. |

### 5.2 Regras Táteis & Estabilidade (CLS = 0)
1. **Press tátil universal:** todo botão e controle clicável (`.btn-primary`, `.btn-secondary`, `.btn-ghost`, `[data-pressable]`) aplica:
   ```css
   transition: transform 160ms var(--ease-out), background-color 140ms ease, border-color 140ms ease, color 140ms ease;
   /* ao pressionar: */
   &:active:not(:disabled) { transform: scale(0.97); }
   ```
2. **Interruptibilidade obrigatória:** usar CSS `transition` (nunca `@keyframes` que reiniciam do zero em clique rápido). Ao fechar modal/drawer, aplicar `pointer-events: none` no backdrop no frame 0 do fechamento. Nunca travar cliques com `if (isAnimating) return`.
3. **Origin-aware:** tooltips/popovers do Castelo e menus de contexto ancoram `transform-origin` na direção do gatilho; modais centralizados mantêm `transform-origin: center`.
4. **Tooltips com skip-delay:** ao passar de um nó do Castelo para outro enquanto o cartão já está visível, atualizar o conteúdo instantaneamente (`0ms` de entrada repetida).
5. **Largura congelada (Zero CLS):**
   - Botões que alternam rótulo (`Copiar` ↔ `Copiado`, `Rolar` ↔ `Rolando…`) usam `display: inline-grid` com ambos os rótulos empilhados em `grid-area: 1 / 1` (inativo em `visibility: hidden`).
   - Abas de navegação reservam largura do peso ativo via `::after { content: attr(data-text); font-weight: 500; height: 0; overflow: hidden; visibility: hidden; display: block; }`.
   - `scrollbar-gutter: stable` no `html`.
   - `flex-shrink: 0` em ícones, brasões e indicadores.
   - `min-w-0` obrigatório em todo filho flex com `truncate` / `break-words`.
6. **Propriedades permitidas para animar:** exclusivamente `transform`, `opacity` e `clip-path` (e cores em hover). **Nunca** animar `width`, `height`, `padding`, `margin`, `top`, `left`, `border-width` ou `box-shadow`. **Nunca** usar `transition: all`.
7. **Arraste / Pan / Zoom sem re-render:** no Castelo (pan/zoom do SVG), atualizar transformações de arraste via `ref` direto no DOM durante `pointermove`, sincronizando estado React apenas no `pointerup` quando necessário.

### 5.3 Piso Mobile-Native & Acessibilidade (`src/styles/theme.css` + React)
```css
html {
  color-scheme: dark;
  -webkit-tap-highlight-color: transparent;
  -webkit-text-size-adjust: 100%;
  scrollbar-gutter: stable;
}
button, a, [role="button"] { touch-action: manipulation; }
button, [role="button"] { user-select: none; -webkit-user-select: none; }
select, option { background-color: var(--bg-input); color: var(--ink); }
@media (max-width: 767px) {
  input, textarea, select { font-size: 16px; } /* impede auto-zoom iOS */
}
```
- **Viewport:** `min-h-[100dvh]` no shell, `h-[calc(100dvh-3.5rem)]` em visões full-bleed (Castelo e Mapa 3D) — nunca `100vh` ou `100vw`. `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />` e `<meta name="theme-color" content="#09080A" />`.
- **Alvos de toque:** altura mínima `44px` em mobile em controles principais, com `≥ 8px` de espaçamento. Implementado em `theme.css`: em `(pointer: coarse)` todo `button` ganha uma área de toque invisível de `44px` (`::before`) sem mudar o desenho. Controles densos (bolinhas de carga, pontos de vínculo) usam `.no-hit` e alvo próprio de `24px` com o desenho de `16px` dentro. Trilhas de PV/PD/PA são **um** `role="slider"` (toque no traço mais próximo, setas no teclado), não 18 botões. Fora de impressão, nenhum alvo abaixo de `24px` (WCAG 2.2).
- **Campos no celular:** em `(pointer: coarse)` todo `input`/`select`/`textarea` usa no mínimo `16px`, senão o iPhone dá zoom ao focar.
- **Contraste:** `text-ink-faint` (3,4:1) só em placeholders, ícones, separadores `·` decorativos (`aria-hidden`) e display `≥ 24px`; texto legível usa `ink-muted` ou mais claro.
- **Troca de aba:** o foco vai para `<main>` (`tabIndex={-1}`, sem contorno, única exceção ao `outline-none`) para leitor de tela e teclado começarem no conteúdo novo.
- **Verificação automática:** `e2e/a11y.spec.ts` roda o axe (WCAG 2.2 AA) nas 5 abas, no desktop e no celular, e confere campos `< 16px` e rolagem horizontal. Roda no CI.
- **Hover protegido:** todo hover com destaque visual encapsulado em `@media (hover: hover) and (pointer: fine)` (ou utilitários CSS equivalentes), nunca escondendo ação crítica apenas em `:hover`.
- **Foco visível imediato:** `:focus-visible { outline: 2px solid var(--accent-line); outline-offset: 2px; }` sem transição no outline. Proibido `outline-none` nu.
- **Semântica:** `<button type="button">`, `<label htmlFor>`, `<table>` para perícias/listas tabulares, `aria-label` em botões só-ícone, `aria-hidden="true"` em ícones decorativos, `aria-live="polite"` para rolagens/avisos/salvamento, `overscroll-behavior: contain` em modais e drawers, `spellCheck={false}` em PINs e chaves.
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` zera durações de movimento mantendo feedback instantâneo de cor/opacidade e foco.
- **React limpo:** zero explosão de props booleanas (preferir variantes ou compound components), ternário `count > 0 ? ... : null` (nunca `{count && ...}` vazando `0`), nunca declarar componentes dentro de componentes.

---

## 6. Especificação Cirúrgica Módulo a Módulo

Cada agente abaixo tem diretrizes exatas e sem ambiguidade. **Nenhum módulo cria paleta paralela ou volta para `rounded-xl` / azul-slate.**

### 6.1 `@foundation` — Fundação, Shell Editorial & Portão de Acesso
**Arquivos:** `index.html`, `tailwind.config.js`, `src/styles/theme.css`, `src/components/AppShell.tsx`, `src/components/AccessGate.tsx`.
1. **`index.html`:**
   - Trocar `<meta name="theme-color" content="#09080A" />` e adicionar `viewport-fit=cover`.
   - Trocar favicon SVG para fundo `#09080A`, hexágono/losango em `#B5262E` (Lacre) e `V` em `#ECE6DA`.
   - Carregar exclusivamente `Cormorant Garamond:wght@500;600` e `IBM Plex Sans:wght@400;500` com `&display=swap` (remover `Cinzel` e `Plus Jakarta Sans`).
   - `<body>` com `bg-canvas text-ink antialiased selection:bg-crimson/35 selection:text-ink`.
2. **`tailwind.config.js` & `src/styles/theme.css`:**
   - Implementar integralmente os tokens da Seção 3 e piso CSS da Seção 5.3.
   - Remover o dot-grid `24px 24px` e todas as sombras neon. Criar:
     - `.dossier-backdrop`: fundo `#0E0D10` + overlay sutil de granulação mineral SVG (`opacity: 0.032`).
     - `.dossier-surface`: `background: var(--bg-surface); border: 1px solid var(--line-default); border-radius: var(--radius-sm); box-shadow: inset 0 1px 0 var(--line-top-highlight);`
     - `.dossier-frame`: variante com 4 cantoneiras sutis de registro (`6px` em `var(--line-strong)` via pseudo-elementos) para painéis focais.
     - `.dossier-rule`: `height: 1px; background: var(--line-default);` (fio seco, sem gradiente azul!).
     - `.btn-primary` (plano `#B5262E`, texto `#F8F3EE`, `rounded-[2px]`, `:active { scale(0.97) }`, sem gradiente nem glow), `.btn-secondary` (transparente/superfície `#151418`, `border: 1px solid var(--line-default)`, texto `#ECE6DA`, `rounded-[2px]`), `.btn-ghost` (texto `#C5BEB2`, hover `#1C1A20`, `rounded-[2px]`).
     - Aliases `.grimoire-*` removidos em dez/2026: use só `.dossier-*` e `.btn-*`.
3. **`AppShell.tsx`:**
   - Adicionar skip-link acessível (`Pular para o conteúdo`) no topo.
   - **Topbar editorial seca e imóvel** (`h-14`, fundo opaco `#09080A`, `border-b border-line`, **sem `backdrop-blur`** e sem salto no scroll).
   - **Marca à esquerda:** selo geométrico seco em `#B5262E` + `Valgris` em `Cormorant Garamond 600` (`19px`, `-0.015em`) + separador vertical `1px` + `França Medieval` em `text-[13px] text-ink-muted`.
   - **Navegação central:** abas limpas sem fundo colorido de pílula — apenas texto `14px` + ícone `15px` discreto, reserva de largura via `data-text` (zero CLS), estado ativo com texto `text-ink` e **fio inferior nítido de `2px` em `#B5262E`** (ZERO glow, ZERO `bg-cobalt-600/15`, troca `0ms`).
   - **Celular (`< 768px`):** as abas descem para uma **barra fixa embaixo** (`.app-bottom-nav`, 5 colunas iguais, ícone `18px` + rótulo `13px`, `56px` de altura + área do gesto do iPhone, fio superior de `2px` carmesim no ativo). A altura fica em `--mobile-nav-h` (0 no desktop): telas cheias (Mapa, Castelo) e avisos fixos descontam essa variável. A barra some enquanto um modal ou gaveta de tela cheia está aberto. Faixas de abas que rolam na horizontal usam `.scroll-strip` + `useScrollStrip` (borda esmaecida onde há mais abas, aba ativa trazida para a vista).
   - **Castelo no celular (`< 640px`):** a árvore abre aproximada (`260%`) no coração do castelo; arrastar move e **pinçar com dois dedos** aproxima (zoom de `65%` a `350%`). O nome de cada nó é o texto que aparece no mapa e o estado vai num `<desc>` (rótulo no nome, WCAG 2.5.3); o `<svg>` é `role="group"`, não `img`, porque tem botões dentro.
   - **Perícias para quem edita:** o dado aparece só no seletor (treinadas com borda forte e peso 500); o selo do dado fica para a leitura do jogador.
   - **Ficha em layout de dossiê:** faixa do topo com os atributos empilhados numa chave `‹` (`SheetAttributesBracket`), PV/PD/PA em medalhões redondos (`VitalMeter layout="medallion"`, número em algarismos alinhados) e o **retrato grande à direita** (`340px`, só desktop; sem retrato o Mestre vê um espaço tracejado com o monograma). Corpo em 3 colunas: perícias (dado da perícia `+` dado do atributo) · habilidades e ataques · equipamento. Retrato enviado é reduzido a `480px` em WebP (`lib/image-resize.ts`) porque o estado inteiro vai a cada salvamento. Inspirado no layout de dossiê da comunidade. **Exceção tipográfica só na frente da ficha (`.sheet-dossier`):** Cinzel 600/700 para nome, atributos, siglas PV/PD/PA e faixas de título (`.sheet-banner`), dados em selo cheio (`DieSeal`), marcas de PV/PD claras, fundo enevoado com grão e moldura de cantos em L, retrato sem moldura dissolvendo embaixo. Ornamentos desenhados no próprio Valgris (nada copiado do site de referência). **No app todo:** Cinzel na marca, nas abas de módulo e nos títulos `h1/h2.font-display` dentro de `main` (folhas A4 ficam de fora), fundo com névoa fria e grão, painéis levemente translúcidos. Retrato: o jogador dono da ficha envia/troca/remove o próprio (`avatarUrl` na allow-list do jogador, só `data:image` ou `https`, até 400 mil caracteres); imagem de ameaça (`imageUrl`) só no escudo do Mestre.
   - **Apagar sem confirmação, com Desfazer:** ataques, habilidades, marcas, cartas, ameaças e pontos de interesse saem na hora e o aviso `UndoToast` oferece **Desfazer** por 6 s (sem `window.confirm`, que trava a mesa).
   - **Direita:** indicador de papel sem cara de botão SaaS (rótulo seco com ponto de status `6px` em `#C49B48` para Mestre ou `#968F84` para Jogador), separador vertical `1px`, botões `.btn-ghost` / `.btn-secondary` secos para `Ver Jogador` (com acento latão `#C49B48` quando ativo em prévia) e `Acesso`.
   - **Banner de aviso/erro:** `role="status"` / `aria-live="polite"`, fio inferior seco em `--accent-line` (erro) ou `--brass-line` (aviso).
4. **`AccessGate.tsx`:**
   - Modal `.dossier-frame` (`rounded-[3px]`, `overscroll-behavior: contain`, `scale(0.96)→1` em `200ms var(--ease-out)`), scrim `bg-black/80` com `pointer-events-none` ao fechar.
   - Remover caixas aninhadas azul-slate: separar os formulários Jogador e Mestre por uma **divisória vertical `1px` (`md:divide-x md:divide-line-subtle`)** direto sobre a superfície do modal!
   - Inputs `.dossier-input` (`rounded-[2px]`, `spellCheck={false}` em PIN/chave, `inputMode="numeric"` no PIN), botão `Copiar` ↔ `Copiado` com largura congelada via `inline-grid`.

---

### 6.2 `@sheets` — Dossiê de Personagem (*OP2 Playtest Beta + A Vigília + Hexatombe*)
**Arquivos:** `SheetsPage.tsx`, `SheetFront.tsx`, `SheetBack.tsx`, `VitalMeter.tsx`, `DieGlyph.tsx`, `DiceRollerModal.tsx`, `LesionTraumaModal.tsx`, `RollHistoryDrawer.tsx`. *(Preservar `PrintableSheetA4.tsx` para impressão A4 intacta!)*

1. **Matar todas as caixas azul-SaaS (`01-fichas.png` → Dossiê Editorial):**
   - **Seletor de PJ (topo):** remover os 4 cards `rounded-xl` com bolinhas verdes. Substituir por uma **barra de dossiê contínua** com divisórias verticais de `1px` entre PJs (estilo abas de pasta de arquivo): nome em `Cormorant Garamond 600` (`17px`), PV/PD em `13px tabular-nums` abaixo; PJ ativo marcado por fio superior ou inferior de `2px` em `#B5262E` e fundo `#151418`.
   - **Barra de ações:** apenas **1 botão primário preenchido** (`Rolar dados` em `.btn-primary` carmesim). `Frente / Verso` como seletor segmentado seco de `2px` com `border-line`; `Histórico`, `PDF A4` e `.md` como `.btn-secondary` / `.btn-ghost`.
   - **Faixa operacional de Pavor / Lesões / Traumas / Condições:** remover a barra `rounded-xl` separada; integrar como uma **faixa enxuta delimitada por fios `1px` superior e inferior**, com ações de texto/borda fina (`+ Pavor`, `−1 PD`, `−5 PD`, `Lesões`, `Traumas`, `Condições`) e seletor de `Estado` alinhado à direita com `<select>` escuro estilizado.
2. **Cabeçalho da Ficha (`SheetFront.tsx`):**
   - **Sem caixa ao redor do cabeçalho!** Direto sobre o canvas com um fio `1px solid var(--line-strong)` abaixo:
   - Nome do personagem **monumental** em `Cormorant Garamond 600` (`clamp(2.25rem, 3.5vw, 3rem)`, `-0.025em`, *sentence case*: `Céline`, `Vivienne de Lioncourt`), seguido da alcunha em itálico/muted (`Pierre`), e abaixo em linha única seca: `Vigilante · Princesa · Nível 3 (Iniciante) · Jogador: Cris · RPGpedia ↗`.
   - Botão `Editar identidade` discreto (`.btn-ghost`) alinhado à linha de base.
3. **Grade Assimétrica Editorial (3 colunas separadas por fios `1px`, ZERO card dentro de card!):**
   - **Coluna 1 (Esquerda — Núcleo Vital & Atributos):**
     - **Atributos (`Físico`, `Mente`, `Emoção`):** abandonar os 3 subcards `rounded-lg`. Montar como uma **tríade de registro em grade `3 colunas` com divisórias internas de `1px`** (`border-y border-line divide-x divide-line`), glifo geométrico fino OP2 + **dado gigante em `Cormorant Garamond 600` (`34px`)** (`d6`, `d4`, `d12`) clicável para rolar, com controles `− / +` discretos de DM.
     - **Recursos Vitais (`VitalMeter.tsx`):**
       - Sem 3 sub-caixas arredondadas! Cada medidor (`PV`, `PD`, `PA`) separado apenas por `border-b border-line-subtle py-4`.
       - **PV (Pontos de Vida):** acento **Carmesim Sangue (`#C92A33`)** com traços/marcas táteis afiadas (`rounded-[1px]`, estilo entalhe de tinta/lacre — sem blocos gordinhos `rounded-md`!). Número grande `18/18` em `Cormorant Garamond 600` + `tabular-nums`. Troca instantânea (`0ms`).
       - **PD (Pontos de Determinação):** acento **Azul-Real Gravura (`#2864E6` / `#6096FF`)** — uso legítimo do azul reservado!
       - **PA (Pontos de Armadura):** acento **Ferro / Latão (`#968F84` / `#C49B48`)**.
       - Botões `−` / `+` quadrados secos (`28px`, `44px` hit-area em mobile, `:active { scale(0.97) }`).
   - **Coluna 2 (Centro — Perícias Beta 1.2 como Tabela Editorial Limpa):**
     - **Sem card envolvendo a lista!** Apenas cabeçalho `Perícias` + filtro segmentado seco (`Todas (20)` | `Treinadas`) + busca `.dossier-input` de `1px` + `<table>` (ou lista semântica) com **fios horizontais `1px solid var(--line-subtle)`**.
     - Perícias treinadas (`≥ d6`) ganham destaque tipográfico (`text-ink font-medium` + dado em borda `--line-strong` ou selo carmesim discreto) e não-treinadas (`d4`) ficam em `text-ink-muted` (≥ 4.5:1) para escaneamento instantâneo na mesa!
     - Hover de linha em `120ms ease` apenas com `bg-surface-hover` (em `@media (hover: hover)`).
     - `Aptidão` e `Ofício` indentados com fio vertical `1px` à esquerda (como sub-itens de dossiê), sem caixas extras.
   - **Coluna 3 (Direita — Habilidades, Rituais, Ataques & Equipamento):**
     - Seções separadas por espaço (`32px`) e fio superior `1px solid var(--line-strong)` — **sem `rounded-xl` envolvendo cada habilidade!**
     - Cada habilidade é um item editorial limpo com fio inferior `1px`, título em `IBM Plex Sans 500` (`15px`), custo (`−2 PD`) como etiqueta tipográfica plana `rounded-[2px]` em `valgris-wash` / `valgris-bright`, e corpo em `14px–15px` `text-ink-secondary` (`line-height: 1.55`).
4. **Modais & Drawer (`DiceRollerModal`, `LesionTraumaModal`, `RollHistoryDrawer`):**
   - Superfície `.dossier-frame` (`#151418`, `rounded-[3px]`, `overscroll-behavior: contain`), `aria-live="polite"` no resultado da rolagem, dado de Pavor/crítico em `Cormorant Garamond 600` (`42px`) com acento carmesim seco (sem glow neon!).

---

### 6.3 `@castle` — Árvore de Filigrana do Castelo de Valgris (*Fiel à Referência do Usuário!*)
**Arquivos:** `CastlePage.tsx`, `CastleStatusBar.tsx`, `CastleRadialTree.tsx`, `CastleNodeTooltip.tsx`, `CastleIcons.tsx`, `CastleDmDrawer.tsx`.

Este é o **único módulo onde o Azul-Real Gravura (`#2864E6` / `#5A93FF`) é protagonista**, honrando integralmente a foto de referência enviada pelo usuário (`media_1796929216184_14e96a32.jpg`):

1. **Palco da Árvore (`CastleRadialTree.tsx` — Realismo Artesanal da Referência):**
   - **Fundo Obsidiana Bruta + Fissuras Atmosféricas:** substituir o fundo azul-marinho limpo e remover qualquer dot-grid. Usar `#060608` profundo com:
     - Textura sutil de pedra/grão mineral (`feTurbulence` suave).
     - **Veios/névoa atmosférica muito sutil em carmesim-ferrugem (`rgba(145, 24, 30, 0.14)`) e índigo-noite (`rgba(22, 48, 128, 0.16)`) nas extremidades laterais** (ecoando diretamente as fissuras vermelhas e azuis nas bordas da imagem de referência!), mantendo o centro escuro e limpo para contraste máximo da filigrana.
   - **Filigrana Barroca Mais Orgânica & em Camadas:**
     - Camada 1 (sub-teia profunda): traços largos e difusos em `#0E2257` (`opacity: 0.65`) formando nervuras góticas/florais densas atrás dos ramos (como a rede escura atrás de `REFORMA INICIAL` na foto!).
     - Camada 2 (gravura principal): curvas bezier afiadas com **variação de espessura orgânica** e volutas enroladas (`#2460E8` → `#5E9BFF`), com glow contido e focado **apenas nos ramos desbloqueados/ativos** (ramos bloqueados ficam em ferro-grafite fosco `#2A2D38`, sem brilho).
   - **Ícones de Gravura / Xilogravura (`CastleIcons.tsx`):**
     - Evoluir os ícones para o estilo marcante da imagem de referência: **formas silhuetadas em marfim-branco chapado (`#F2ECE1`) com contornos internos pretos (`#060608`) e planos secundários em azul-real (`#2864E6`)**, sem depender de molduras geométricas idênticas de losango tracejado em todos os nós! Nós ativos irradiam aura azul-real contida na gravura; nós disponíveis usam contorno marfim-prateado limpo; nós bloqueados ficam em silhueta escura gravada + cadeado discreto.
   - **Tipografia dos Nós no SVG:**
     - Nome do nó em `Cormorant Garamond 600` (tracking `0.04em`), em `#6096FF` (ativos) / `#ECE6DA` (disponíveis) / `#6E685F` (bloqueados), com subtítulo curto em `IBM Plex Sans 400` (`#C5BEB2`, `11px` em SVG escalável).
   - **Pan & Zoom sem lag:** durante arraste (`pointermove`), aplicar `transform` direto via `ref` no wrapper do SVG (sem `setState` a cada pixel) e remover os colchetes decorativos estilo HUD sci-fi se competirem com a gravura.
2. **Faixa Superior da Base (`CastleStatusBar.tsx` — Fim das Pílulas!):**
   - Remover as 3 pílulas `rounded-full` (`• 5 ativas`, `• 5 disponíveis`, `• 6 bloqueadas`) e as 3 caixas arredondadas de Prata/Atenção/Suprimento.
   - Substituir por uma **faixa editorial plana** (`bg-void border-b border-line`), com:
     - Esquerda: `Castelo de Valgris` em `Cormorant Garamond 600` (`18px`) + contagem tipográfica seca separada por `·` (`5 ativas · 5 disponíveis · 6 bloqueadas`, com micro-ponto `6px` só em `ativas`).
     - Direita: **métricas separadas por divisórias verticais `1px`** (`Prata 10`, `Atenção 0/6` com 6 losangos `8px` gravados em fio fino, `Suprimento d6` — tudo em `tabular-nums`) + **1 único botão primário** `.btn-primary` (ou `.btn-secondary` com acento discreto) `Novo nó` para o DM.
3. **Cartão de Detalhes do Nó (`CastleNodeTooltip.tsx` — De Modal SaaS para Lâmina Editorial Gravada!):**
   - **Matar completamente os 4 subcards `rounded-lg` aninhados vistos em `04-castelo-arvore.png`!**
   - Transformar em uma **lâmina editorial limpa** (`.dossier-frame`, `rounded-[3px]`, `bg-[#100F13]/95`, largura `340px`, `border border-line-strong` com fio superior de `2px` em `#2864E6` quando ativo ou `#968F84` quando disponível).
   - Estrutura interna com **zero subcards**, apenas **fios horizontais `1px solid var(--line-subtle)`**:
     - Cabeçalho: estado em texto seco (`Construída · Sustento` — sem pílula!), título grande em `Cormorant Garamond 600` (`24px`), subtítulo em `text-ink-muted`.
     - Descrição curta em `14px` `text-ink-secondary`.
     - Blocos separados por `border-t border-line-subtle py-3`: `Custo de restauração` (valor `4 pratas` em latão `#C49B48` à direita), `Benefício permanente`, `Vantagem de preparação`, `Morador / Contato`.
     - Rodapé DM: seletor segmentado seco de 3 estados (`Bloqueada | Disponível | Ativa`) em `rounded-[2px]` + botão `Editar`.
   - **Skip-delay + origin-aware:** primeira abertura anima `scale(0.97) + opacity` em `160ms var(--ease-out)`; trocar de nó enquanto já aberto atualiza em `0ms`.
   - **Barreira anti-spoiler 100% preservada:** para jogadores em nós bloqueados, exibe somente a lâmina minimalista `Necessário desbloquear`.
4. **Controles de Zoom/Lista (canto inferior direito):** barra seca `rounded-[2px]` com `divide-x divide-line`, sem `rounded-xl`.

---

### 6.4 `@cards` — Mesa de Cartas & Ateliê A4 (*Objetos Físicos sobre Mesa de Obsidiana*)
**Arquivos:** `CardsPage.tsx`, `CardsGalleryView.tsx`, `InteractiveCardTile.tsx`, `CardInspectModal.tsx`, `CardsPrintStudio.tsx`, `CardEditorModal.tsx`, `MarkdownImportModal.tsx`.
*(**NÃO ALTERAR** a geometria física `63×88mm`, `3mm` bleed, marcas de corte de duplo contraste, `print.css` nem os versos reais `Arte 1`/`Arte 2` do motor de impressão A4!)*

1. **Fim do Visual "Diretório de Plugins SaaS" (`02-cartas-galeria.png`):**
   - **Cabeçalho & Alternância de Modo:** faixa única limpa (`Cartas e Ateliê` em `Cormorant Garamond 600` + `87 cartas` em `tabular-nums`, e à direita o seletor de 2 modos `Galeria da Mesa | Ateliê A4` em barra seca `rounded-[2px]` — sem pílulas azuis!).
   - **Filtros em 2 linhas enxutas SEM pílulas:**
     - Linha 1: abas de categoria com fio inferior `2px` em `#B5262E` (`Minhas`, `Grupo`, `Itens`, `Condições`, `Rituais`, `Boatos e Alas` — sem ícones repetitivos nem pílulas) + busca `.dossier-input` + `Colar card` (`.btn-secondary`) + **1 botão primário** `+ Nova carta` (`.btn-primary` carmesim).
     - Linha 2: filtro de elemento como links tipográficos limpos separados por ponto/fio (ponto colorido de `6px` + nome do elemento, sem cápsula `rounded-full`!) + filtro de visibilidade DM (`Todas | Mesa | Só DM`) discreto à direita.
2. **Presença Física de Carta sobre Mesa Escura (`InteractiveCardTile.tsx`):**
   - Abandonar os blocos `rounded-xl border-slate-800 bg-obsidian-900` cheios de badges no topo!
   - Cada carta na galeria deve parecer um **artefato físico / lâmina impressa de grimório** sobre a mesa escura:
     - Cantos secos (`rounded-[3px]`), proporção vertical elegante, superfície `#151418` com **fio superior de `2px` na cor do elemento** (ou filete duplo gravado em `1px` interno simulando moldura de carta!).
     - Metadados enxutos no topo em 1 linha limpa sem 3 badges empilhados: `Item · Conhecimento` à esquerda (texto com ponto `6px`) e dono/origem (`Catálogo` ou `Só DM` em latão `#C49B48`) em texto simples à direita.
     - Título da carta em **`Cormorant Garamond 600` (`20px`, `-0.015em`)** acompanhado do ícone gravado discreto (sem caixa quadrada arredondada pesada ao redor do ícone!).
     - Linha de custo/ativação separada por **fios horizontais `1px` superior e inferior** (como um bloco de regras de carta física, nunca dentro de uma caixa arredondada escura!).
     - Corpo em `14px` `text-ink-secondary`, nota de sabor em itálico `Cormorant Garamond` ou `IBM Plex Sans italic` no pé, e rodapé utilitário enxuto (`Verso`, `Inspecionar`, cargas clicáveis `0ms`).
     - Em `@media (hover: hover) and (pointer: fine)`: hover apenas escurece a borda para `--line-strong` e projeta sombra contida `0 12px 24px -10px rgba(0,0,0,0.6)` — **sem `tilt 3D` nem `scale` exagerado**.
3. **Ateliê & Impressão A4 (`CardsPrintStudio.tsx`):**
   - Manter a pré-visualização da folha branca A4 e as cartas de pergaminho (`#F6F1E6`) 100% intocadas!
   - Limpar o chrome ao redor: barra de modos (`Só Frente | Gutter Fold | Duplex`), toggle de marcas/sangria e barra de Versos Elementais em superfícies secas `#151418` + `border-line` (`rounded-[2px]`), fila lateral como tabela seca com `divide-y divide-line-subtle`, e **1 único botão primário** carmesim `Imprimir / Salvar PDF A4`.

---

### 6.5 `@hexcrawl` — HUD Cartográfico Seco sobre Cena 3D
**Arquivos:** `HexcrawlPage.tsx`, `UI/MapHudBar.tsx`, `UI/HexCard.tsx`, `UI/GmDrawer.tsx`, `UI/MapManagerModal.tsx`. *(Preservar integralmente `Scene3D/*`, modelos KayKit e lógica do mapa 3D!)*

1. **Fim das Pílulas Pesadas (`05-mapa-3d.png`):**
   - Substituir o bloco `rounded-xl` do título no canto superior esquerdo e os blocos `rounded-full` dos controles por **placas cartográficas finas estilo gravura/dossiê**:
     - `rounded-[2px]`, fundo `bg-[#09080A]/88` (`backdrop-blur-[6px]` permitido exclusivamente aqui por ser HUD flutuante sobre 3D), `border border-line-strong` + micro-cantoneiras de registro.
     - Título do mapa em `Cormorant Garamond 600` (`18px`), subtítulo `França Medieval · Século XIII · 3 km/hex` em `13px text-ink-muted`.
   - **Seletor de Atmosfera (`Sol | Yule | Crepúsculo`):** segmento plano `rounded-[2px]` com `divide-x divide-line`, estado ativo em fio inferior `2px` carmesim ou fundo `crimson-wash` + texto `ink` (nunca pílula azul!).
   - **Botões `Nomes`, `Mapas & JSON`, `N↑ Centralizar` e contador de névoa (`3 de 61 revelados · 1 rumor`):** faixas retas `rounded-[2px]`, `tabular-nums`, altura enxuta.
   - **Labels flutuantes sobre os hexágonos (se renderizados em HTML/Drei):** trocar pílulas `rounded-full` azul-escuras por etiquetas secas de pergaminho-obsidiana (`rounded-[2px]`, `bg-[#09080A]/90`, `border border-line-strong`, borda `#C49B48` para rumores `? Ruínas de Monet`).
2. **Cartão de Hexágono (`HexCard.tsx`) & Drawer do DM (`GmDrawer.tsx`):**
   - Adotar `.dossier-frame` (`rounded-[3px]`, divisórias `1px`, zero subcards aninhados, `overscroll-behavior: contain`, transição `var(--ease-drawer)`).
   - Garantir `h-[calc(100dvh-3.5rem)]` e DPR ≤ `1.5` no Canvas 3D.

---

### 6.6 `@dm-screen` — Escudo Tático Cirúrgico (*Clipboard de Mesa OP2 + Hexatombe*)
**Arquivos:** `DmScreenPage.tsx`, `EncounterTrackerTab.tsx`, `ThreatBestiaryTab.tsx`, `ChallengesPoiTab.tsx`, `EncounterSidePanel.tsx`, `DmPinsPanel.tsx`, `ObsidianSyncModal.tsx`, `ThreatEditorModal.tsx`, `ChallengeEditorModal.tsx`.

1. **Demolir a Caixa-dentro-de-Caixa (`06-escudo-dm.png`):**
   - **Cabeçalho do Escudo:** remover o banner `rounded-xl` envolvendo tudo. Usar faixa editorial plana com `border-b border-line`:
     - Esquerda: `Escudo do Mestre` em `Cormorant Garamond 600` (`22px`) + meta `Rodada 1 · Geral · 0 oponentes` (`Intl.PluralRules` / singular-plural correto, `tabular-nums`).
     - Centro: abas limpas (`Encontro ao Vivo`, `Ameaças`, `Desafios e Pontos`) com fio inferior `2px` carmesim (sem pílulas azuis).
     - Direita: ações secundárias secas (`Obsidian (.md)`, `PINs`).
2. **Controle de Combate OP2 — Barra Unificada (ZERO subcards aninhados!):**
   - **Linha de Comando da Cena:** título editável da cena inline (sem caixa ao redor), controle de `Rodada − 1 +` em `tabular-nums`, **1 único botão primário** `.btn-primary` carmesim (`Avançar fase →`) e `Limpar` (`.btn-ghost`).
   - **As 3 Fases OP2 (`1. Fase Geral | 2. Ataques à Distância | 3. Ataques Corpo a Corpo`):** em vez de 3 caixas `rounded-lg` flutuando dentro de outra caixa `rounded-xl`, montar como uma **faixa contínua de 3 colunas com `border border-line divide-x divide-line` (`rounded-[2px]`)**. A fase ativa ganha fundo `crimson-wash`, fio superior de `2px` em `#B5262E` e texto `text-ink` — troca instantânea (`0ms`).
   - **Membrana & Contagem Regressiva:** faixa horizontal dividida em 2 por um único fio vertical `1px` (sem 2 sub-caixas arredondadas!):
     - Esquerda: `Estado da Membrana` com os 5 degraus (`Intacta` → `Rompida`) como segmentos contíguos de `1px` (degraus `Danificada`/`Arruinada`/`Rompida` escalam para latão/carmesim quando ativos).
     - Direita: `Contagem Regressiva` com 5 barras/entalhes secos (`rounded-[1px]`) que preenchem em carmesim `#B5262E` + `− / +` e seletor `máx 5`.
3. **Grade Principal (2 colunas divididas por fio vertical `1px` ou espaço limpo de `24px`):**
   - **Esquerda — Personagens do Grupo (4):**
     - **Remover completamente os 3 níveis de caixas** (caixa do grupo → caixa do PJ → caixas separadas de PV e PD)!
     - Renderizar os 4 PJs como **linhas editoriais densas e escaneáveis** separadas por `border-b border-line` sobre `bg-surface` (ou direto no canvas):
       - Linha 1 do PJ: Nome em `Cormorant Garamond 600` (`20px`) + `Vigilante · Princesa` em `13px text-ink-muted` + `PA 0/0 − +` alinhado à direita.
       - Linha 2 do PJ: **PV** (barra fina `4px` carmesim + `18/18` tabular + controles compactos `−5  −1  +1  +5` em tira contígua `divide-x divide-line`) e **PD** (barra fina `4px` azul-real `#2864E6` + `14/14` tabular + controles `−2  −1  +1  +2` em tira contígua). Tudo instantâneo (`0ms`), sem caixas coloridas gritando verde/vermelho/amarelo!
   - **Direita — Oponentes no Encontro:**
     - Cabeçalho limpo `Oponentes no encontro (0)` + toggle discreto `Rolagens secretas` (acento latão `#C49B48` quando ativo).
     - Barra de adição compacta (`<select>` escuro + quantidade + `.btn-secondary` `+ Adicionar`).
     - Empty state enxuto e tipográfico (sem caixa gigante tracejada).
     - Quando houver oponentes: linhas editoriais densas com PV carmesim, condições em etiquetas secas `rounded-[2px]` e botões de ataque diretos.
4. **Abas `Ameaças` e `Desafios e Pontos`:**
   - Seguir exatamente o mesmo padrão de dossiê de 2 níveis: filtros em texto/abas secas, statblocks com fio superior na cor do elemento OP2 e divisórias internas de `1px` (sem gaiolas `rounded-xl`).

---

## 7. Checklist Binário de Verificação (`@verifier`)

Antes de aprovar o redesign final, `@verifier` deve confirmar **100% dos critérios** via inspeção de código + screenshots Desktop (`1440×900`) e Mobile (`390×844`):

- [ ] **Paleta:** Zero azul-ardósia (`#080B14`, `#0D121F`, `#12192A`) no DOM; zero violeta/lavanda; fundo `#09080A` / `#0E0D10`; Lacre Carmesim `#B5262E` como único acento primário global; Azul-Real `#2864E6` restrito ao Castelo, PD e Energia.
- [ ] **Fontes:** Apenas `Cormorant Garamond` (`500;600`) e `IBM Plex Sans` (`400;500`) carregadas em `index.html`; zero `Plus Jakarta Sans` e zero `Cinzel` no app UI; nenhum texto UI `< 13px`.
- [ ] **Geometria & Superfícies:** Zero `rounded-xl`/`rounded-2xl` em cards/painéis/modais; máximo 2 níveis de superfície (zero card dentro de card); zero `box-shadow` ou neon glow em repouso; dot-grid SaaS removido.
- [ ] **Hierarquia & Botões:** Exatamente 1 botão primário preenchido por visão; zero pílulas decorativas na barra do Castelo e nos filtros de Cartas; barra superior fixa sem salto e com fio ativo `2px`.
- [ ] **Castelo vs. Referência:** Obsidiana profunda com granulação e fissuras carmesim/índigo sutis nas bordas, filigrana azul-real em 2 camadas orgânicas, ícones gravados de alto contraste e tooltip editorial sem subcards aninhados.
- [ ] **Motion & Qualidade Web:** Zero `transition-all` / `transition: all`; zero `ease-in`; `:active { scale(0.97) }` presente; `tabular-nums` nos números; `scrollbar-gutter: stable`; `color-scheme: dark`; `<select>` legível; `prefers-reduced-motion` respeitado; inputs `≥ 16px` no mobile; `npm run build` e `npm test` 100% verdes.
- [ ] **Preservação Funcional:** Impressão A4 de Cartas (`63×88mm` + versos `Arte 1`/`Arte 2`) e Ficha A4 intactas; cena 3D do Hexcrawl intacta; regra anti-spoiler do Castelo e prévia de Jogador intactas.
