# Skills & Taste Digest — Redesign do `valgris-hub`

Síntese acionável das regras extraídas integralmente de três repositórios de referência de design engineering e qualidade web, calibradas para o stack do `valgris-hub` (**React 18 + Vite + Tailwind 3.4 + Three.js**, usado em mesa ao vivo de RPG em Desktop `1440px`, Mobile `390px` e Impressão A4):

1. **`Leonxlnx/taste-skill` (v2.5.1)** — Leis anti-AI-slop: sistema único, cor/contraste, superfícies, tipografia, composição, copy e orçamento de efeitos.
2. **`emilkowalski/skills`** — Craft & Motion: portão de frequência, física/curvas, feedback tátil, interruptibilidade, coreografia, zero layout shift e acabamento mobile-native.
3. **`vercel-labs/agent-skills`** — Qualidade Web & React: `web-design-guidelines`, `writing-guidelines`, `composition-patterns` e `react-best-practices`.

> **Como usar este documento:** o `@op-art-director` incorpora estas leis diretamente no `DESIGN_SYSTEM.md` (com tokens CSS concretos e regras por módulo). Nenhuma regra abaixo é sugestão estética abstrata — cada item é um critério binário de aprovação ou rejeição.

---

## 1. Leis Anti-AI-Slop (`Leonxlnx/taste-skill`)

### 1.1 Um Único Sistema Estrito
- **Um sistema para o app inteiro:** uma escala de espaçamento (`4, 8, 12, 16, 24, 32, 48, 64`), uma família de raios de borda, uma espessura de hairline (`1px`), um par de botões (primário + secundário) e um estilo de link.
- **Nunca inventar sistemas paralelos** por tela (ex.: um módulo com `rounded-2xl` e glow, outro com borda reta). Todo módulo herda exatamente os mesmos tokens.

### 1.2 Cor, Contraste e Morte do Azul-Slate / Violeta de IA
- **Interface 90–95% neutra:** a cor de destaque vem do conteúdo real (cartas, arte elemental, mapa 3D, árvore de filigrana do Castelo), não de tintas azuladas espalhadas nos painéis.
- **Preto-tinta real, nunca azul-ardósia de dashboard SaaS:** superfícies escuras devem ser neutras ou levemente quentes (referência `taste-skill`: fundo `#070708`–`#111111`, superfície elevada `#151517` — um degrau claro acima do fundo; nunca `#000000` puro e nunca slate azulado `#080B14`/`#12192A`).
- **Um único acento por visão (< 3% da tela fora da área focal):** usado apenas na ação primária, anel de foco (`:focus-visible`), link ativo, indicador de estado e detalhe de assinatura. **Proibido** colorir cada chip, badge, número, borda e ícone com o acento.
- **Violeta e lavanda banidos no design próprio da UI** (`OKLCH hue ~270°–330°` proibido em fundo, acento, gradiente ou tint). Exceção exclusiva: marcas/cores canônicas de terceiros ou arte oficial dos elementos quando aplicável.
- **Contraste rigoroso:**
  - Texto de leitura (corpo, perícias, descrições, valores): **≥ 7:1** em tinta principal (`--ink`, marfim/osso de alta legibilidade).
  - Metadados, rótulos, datas e texto secundário (`--muted`): **≥ 4.5:1**. **Nunca** usar texto de corpo em cinza apagado de `14px`–`15px`.
  - Texto grande (`≥ 24px`) em estado secundário/inativo: **≥ 3:1**.

### 1.3 Superfícies, Caixas e Fim das "Gaiolas de Card"
- **No máximo 2 níveis de superfície, nunca 3:** `fundo → superfície` (ou divisória seca de `1px` direto no fundo). **Proibido:** `card > painel com borda/grid > subcard` (caixas dentro de caixas) e **proibido** card dentro de card para agrupar texto.
- **O card deve quase desaparecer:** um degrau sutil acima do fundo + hairline `1px` (`8%–14%` da cor de tinta) + destaque superior interno opcional de `1px` (`white 5%–7%` em modo escuro). Sem caixa quando um fio horizontal `1px` (`12%–15%` de tinta) já resolve a tabela/lista.
- **Proibido glassmorphism decorativo** (`backdrop-filter` em cards/listas) e **proibido `box-shadow` borrado ou neon glow em repouso**. Sombra suave só quando um card clicável entra em `:hover` (e ainda assim contida: blur `≤ 24px`, `≤ 10%` de opacidade).
- **Raio de borda intencional:** para estética editorial/técnica/dossiê, usar família `sharp` (`0px–2px` editorial ou `4px / 6px / 8px` no máximo) e raios aninhados coerentes (`raio_interno = raio_externo - margem`, nunca menor que `0`/`2px`). **Nunca** aplicar `rounded-xl`/`rounded-2xl` genérico de SaaS em tudo.

### 1.4 Tipografia Sem Clichê de IA
- **Lista negra explícita de fontes (`taste-skill`):** **nunca usar** `Inter`, `Roboto`, `Open Sans`, `Lato`, `Montserrat`, `Poppins`, `Space Grotesk` ou **`Plus Jakarta Sans`** *(atualmente instalada no `valgris-hub`!)*.
- **Orçamento de fontes:** no máximo **2 famílias** (1 display editorial com caráter + 1 fonte de texto/dados nítida) e **≤ 4 arquivos de fonte** (com `font-display: swap` e preload dos pesos críticos).
- **Peso controlado, sem `700`/`800` gritando em tudo:**
  - Display/títulos: escala + **tracking negativo** (`-0.02em` / `-0.5%` a `-4.5%` acima de `40px`) + line-height apertado (`1.05–1.15`).
  - Texto/UI: apenas pesos `400` e `500` (e `600` pontual para ênfase/tab ativa). Sem peso `300` (light) abaixo de `20px`.
- **Escala e legibilidade:**
  - Nada abaixo de **`13px`** (nem rótulos, notas de rodapé ou badges).
  - Corpo de leitura ≥ `15px–16px`, `line-height: 1.5–1.7`, medida máxima `62ch–65ch`.
  - **Sentence case** nos títulos e rótulos por padrão; **proibido** encher a tela de `ALL CAPS` com `tracking-widest` + micro-badges/eyebrows acima de todo bloco (máximo 1–2 eyebrows por visão se realmente orientarem; se o título já nomeia a seção, corte o eyebrow).
  - Não pintar fundo de palavras com marcadores coloridos; hierarquia nasce de contraste, tamanho, espaço e peso.

### 1.5 Composição, Navegação e Botões
- **Alinhamento rigoroso e fim da simetria preguiçosa:** todo bloco nasce na borda do contêiner ou no início de coluna da grade. Evitar grades idênticas de 3–4 cards com mesma altura de parágrafo e mesma estrutura interna ("eyebrow + título + 2 linhas + pill"). Variar composição conforme o dado: tabela seca com fios `1px`, split editorial assimétrico, lista densa, área focal dominante.
- **Separação limpa:** separar seções por espaço ou mudança de superfície — nunca empilhar borda + sombra + fundo colorido ao mesmo tempo.
- **Barra de navegação seca e imóvel:** altura fixa, fundo opaco (ou material proposital sem salto), hairline de `1px` inferior constante — sem shrink, hide, shadow dinâmica ou pílula flutuante no scroll. Itens de navegação com 1–2 palavras secas, nunca quebrando linha; estado ativo marcado por barra limpa de `2px` (`aria-current="page"`).
- **Hierarquia única de botões:** **exatamente 1 botão primário preenchido** por visão marcando a ação principal; demais ações usam o estilo secundário único ou link de texto. **Nunca** 3–4 estilos de botão competindo, nunca botões em pílula por toda parte, nunca botão com gradiente, sombra neon ou efeito de brilho no cursor.
- **Alvos de toque:** altura mínima `44px` em controles fora de texto corrido em mobile, com ≥ `8px` entre alvos adjacentes.

### 1.6 Copy & Microcopy Anti-Slop
- **Sem jargão de IA nem adjetivo vazio:** proibido texto genérico, slogans, metáforas vagas, palavras-virtude (*poderoso, fluido, imersivo, completo*), exclamações em UI e frases que explicam o óbvio.
- **Botões = Verbo + Objeto concreto:** *"Rolar 2d8"*, *"Desbloquear ala"*, *"Exportar PDF A4"*, *"Copiar link do jogador"* — nunca *"Continuar"*, *"Explorar"*, *"Saiba mais"*.
- **Sem legenda desculpando visual** nem placeholders (`[Nome]`, `TODO`, `(exemplo)`).
- **Uma fonte de verdade para cada dado:** cada valor (PV, PD, Pratas, Atenção) aparece com uma única grafia consistente, acompanhado de sua unidade.

### 1.7 Orçamento de Efeitos & WebGL
- **O assunto sempre vence o efeito:** nenhum shader, névoa ou brilho pode substituir ou atrapalhar a leitura de dados funcionais.
- **Proibido na UI:** cards que inclinam em 3D (`tilt`), botões magnéticos, brilho que segue o cursor, fade-in/stagger ao rolar cada seção, pulsos/shimmers infinitos em badges ou elementos estáticos.
- **Orçamento WebGL:** manter o WebGL restrito ao Hexcrawl 3D (chunk `React.lazy`, DPR ≤ `1.5`, pausado fora de vista, fallback limpo). Máximo absoluto de 4 contextos WebGL simultâneos (ideal no `valgris-hub`: **1**).

---

## 2. Craft, Física & Motion (`emilkowalski/skills`)

> *"All those unseen details combine to produce something that's just stunning, like a thousand barely audible voices all singing in tune."* — A regra central de Emil Kowalski: **na dúvida, corte movimento; onde houver movimento, acerte os ingredientes exatos.**

### 2.1 Portão de Frequência (Decisão #1 antes de qualquer animação)
O `valgris-hub` é uma ferramenta usada **ao vivo durante 4 horas de sessão**. Animação em ação repetida vira atraso.

| Frequência na mesa | Exemplos no `valgris-hub` | Decisão |
| --- | --- | --- |
| **100+ vezes/sessão** | Troca de aba principal, atalhos de teclado, incremento/decremento de PV/PD/PA, seleção de perícia, filtros de busca | **ZERO animação.** Troca instantânea (padrão Raycast). |
| **Dezenas/sessão** | Hover em linhas de tabela/perícias, toggles, chips de carga, seleção de nó | Quase imperceptível: apenas cor/opacidade/borda em `≤ 150ms`. Sem `scale`/lift em linhas de lista. |
| **Ocasional** | Modais (`AccessGate`), drawers mobile, popovers/tooltips do Castelo, toasts, virar carta frente/verso | Animação padrão (`125–250ms`; exceções documentadas: modais/drawers `200–400ms`, toasts `400ms`). |
| **Raro / Momento dramático** | Desbloquear ala no Castelo, rolagem crítica / Dado de Pavor, transição de atmosfera | Orçamento controlado de deleite (nunca bloqueia o próximo clique). |

**Regra absoluta:** **nunca animar ações disparadas por teclado** (atalhos, Escape, navegação por setas, abertura de menu por tecla).

### 2.2 Curvas de Easing e Durações Exatas
As curvas nativas do CSS (`ease-out`, `ease-in-out`) são frouxas demais. Usar sempre tokens explícitos:

```css
:root {
  /* Entradas, saídas e resposta tátil (padrão de UI) */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  /* Movimento ou morph de elemento já visível na tela */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  /* Drawers e bottom sheets (curva Ionic / iOS) */
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
}
```

- **Árvore de decisão de easing:**
  - Entrando ou saindo → `var(--ease-out)`
  - Movendo/redimensionando já na tela → `var(--ease-in-out)`
  - Hover / mudança de cor → `ease` (`150ms` in / `120ms` out)
  - Progresso contínuo (ex.: *hold-to-confirm* destrutivo) → `linear`
  - **PROIBIDO `ease-in` em UI:** começa devagar no instante exato em que o usuário clicou, criando sensação de lentidão mesmo com a mesma duração.
- **Tabela de durações (UI sempre `< 300ms`, salvo exceções):**
  - Feedback de clique (`:active`): **`100–160ms`**
  - Tooltips e pequenos popovers: **`125–200ms`**
  - Dropdowns e menus: **`150–250ms`**
  - Modais, drawers e sheets: **`200–400ms`** (máx. `500ms`)
  - Toasts: **`400ms ease`**
  - **Saída sempre mais rápida que entrada** (ex.: enter `220ms`, exit `150ms`). O usuário já decidiu fechar.

### 2.3 Feedback Tátil & Fisicalidade
- **Pressão instantânea no `:active` (`pointerdown`, nunca esperar `click`):**
  ```css
  .btn, [data-pressable] {
    transition: transform 160ms var(--ease-out), background-color 150ms ease, border-color 150ms ease;
  }
  .btn:active, [data-pressable]:active {
    transform: scale(0.97);
  }
  ```
  Manter entre `0.95` e `0.98`. O `scale()` reduz rótulo e ícone juntos, entregando peso físico real.
- **Nunca animar a partir de `scale(0)`:** nada no mundo real surge do ponto zero. Entradas sempre partem de **`scale(0.95–0.97)` + `opacity: 0`**.
- **Popovers ancorados à origem (*Origin-Aware*):** menus, dropdowns e cartões de nó do Castelo devem escalar a partir do gatilho (`transform-origin` apontando para o botão/nó). **Exceção:** modais centralizados mantêm `transform-origin: center`.
- **Tooltips em grupo (skip-delay):** o primeiro tooltip espera breve delay para evitar disparo acidental; enquanto um tooltip estiver aberto, mover o cursor para o vizinho abre o próximo com `transition-duration: 0ms` (instantâneo).
- **Crossfade limpo entre estados:** se trocar texto/ícone de botão (ex.: *"Copiar"* → *"Copiado"*) parecer seco, usar `filter: blur(2px)` + `opacity` em `180–200ms` (sempre manter `blur < 20px`, especialmente por causa do Safari).
- **Assimetria temporal em ações destrutivas (ex.: resetar encontro / apagar carta):** fase de decisão lenta (`clip-path: inset(0 100% 0 0)` → `inset(0 0 0 0)` em `1.5–2s linear` enquanto segura), soltar rápido (`200ms var(--ease-out)`), ou modal de confirmação explícita.
- **Springs (quando houver gesto/arraste):** começar com amortecimento crítico (`bounce: 0`, `duration: 0.35–0.4s`); reservar leve `bounce` (`0.1–0.2`) apenas para gestos com momento físico (arremesso/arraste de drawer).

### 2.4 Interruptibilidade & Coreografia
- **CSS `transition` em vez de `@keyframes` para UI dinâmica:** transições (com `@starting-style` ou `data-mounted`) redirecionam suavemente a partir da posição atual se o usuário clicar 3 vezes rápido; `@keyframes` reiniciam do zero e causam pulo.
- **Nunca travar cliques durante animação:** proibido guardas `if (isAnimating) return` ou desabilitar o botão de fechar enquanto abre.
- **Overlay liberado imediatamente ao fechar:** aplicar `pointer-events: none` no backdrop no frame em que o fechamento começa, para não engolir o clique seguinte na tela de trás.
- **Consistência espacial:** o que entra pela direita sai pela direita; o que sobe de baixo sai para baixo.
- **Uma entrada por contêiner (`choreograph`):** se um modal ou drawer abre, seu conteúdo já está lá — **nunca** animar o contêiner e ainda fazer stagger nos filhos.
- **Stagger uniforme é proibido:** nunca `delay: i * 100ms`. Quando usado em tela ocasional, usar intervalos curtos e decrescentes (`0ms, 50ms, 90ms, 120ms`), total `< 300ms`, apenas nos primeiros itens, sem jamais bloquear interação. Exits são simultâneos (nunca reverse-stagger).

### 2.5 Performance de Animação & Zero Layout Shift (CLS = 0)
- **Propriedades permitidas:** animar apenas **`transform` e `opacity`** (e `clip-path` quando aplicável). **Proibido `transition: all`** (listar cada propriedade explicitamente). **Proibido** animar `width`, `height`, `padding`, `margin`, `top`, `left`, `border-width` ou `box-shadow` (se precisar animar sombra, preferir `filter: drop-shadow()` ou opacidade de pseudo-elemento).
- **Armadilha de CSS Variables herdadas:** nunca atualizar uma `--var` em um contêiner pai durante drag/pan/scroll (recalcula estilos de todos os filhos a cada frame). Escrever `element.style.transform` diretamente via `ref`, nunca via `setState` em `pointermove`/`scroll`/`requestAnimationFrame`.
- **`will-change: transform` sob demanda:** usar apenas quando houver evidência de tremor de `1px` ou queda de frames — nunca espalhar em `*` nem em contêineres gigantes.
- **Zero saltos de layout (`fix-layout-shift` + `ui-cheatsheet`):**
  - **`font-variant-numeric: tabular-nums`** obrigatório em todo valor numérico dinâmico (PV, PD, PA, modificadores, rolagens, Pratas, Atenção `0/6`, tabelas).
  - **Botões que mudam de texto não podem mudar de largura:** empilhar os rótulos (*"Rolar"* / *"Rolando…"*, *"Copiar"* / *"Copiado"*) no mesmo `display: inline-grid` (`grid-area: 1 / 1`) com o inativo em `visibility: hidden`.
  - **Abas que ganham negrito não podem empurrar vizinhas:** reservar largura do peso ativo via `::after { content: attr(data-text); font-weight: 600; height: 0; overflow: hidden; visibility: hidden; display: block; }`.
  - **Bordas em hover/seleção sem pulo de `1–2px`:** manter `border: 1px solid transparent` em repouso ou usar `box-shadow: inset ...` / `outline`.
  - **`scrollbar-gutter: stable`** no `html` para evitar deslocamento horizontal de ~15px quando o conteúdo cresce ou um modal trava o scroll.
  - **`flex-shrink: 0`** em retratos/avatares/ícones para nunca distorcer em oval.
  - **Gradientes de vinheta/fade sem degrau:** usar 4–6 color stops seguindo curva suave (eased gradient), nunca 2 paradas secas `rgba(..., 0) → rgba(..., 1)`.

### 2.6 Acabamento Mobile-Native & Stress Test (`mobile-native`, `break-ui`)
- **Piso CSS mobile obrigatório:**
  ```css
  html {
    -webkit-tap-highlight-color: transparent;
    -webkit-text-size-adjust: 100%;
    scrollbar-gutter: stable;
  }
  input, textarea, select { font-size: 16px; } /* impede auto-zoom no iOS */
  button, a, [role="button"] { touch-action: manipulation; }
  button, [role="button"] { user-select: none; -webkit-user-select: none; }
  @media (hover: hover) and (pointer: fine) {
    /* TODOS os estilos :hover com movimento ou destaque ficam aqui */
  }
  ```
- **Viewport sem bug de barra mobile:** usar `100dvh` em shells/overlays que acompanham a barra do navegador e `100svh` em heros/seções estáveis (nunca `100vh` nu). Usar `width: 100%` (nunca `100vw`, que inclui scrollbar).
- **Safe areas:** `viewport-fit=cover` no `<meta name="viewport">` + `env(safe-area-inset-*)` em barras fixas/full-bleed. **Nunca** `user-scalable=no` nem `maximum-scale=1`.
- **Catálogo de stress test (`break-ui`):** todo componente deve sobreviver sem quebrar a:
  - Nomes longos/compostos (*"Vivienne de Lioncourt"*, *"Gautier, o Carvoeiro"*), strings sem espaço (`overflow-wrap: anywhere`), títulos com 1 letra ou vazios.
  - Estados extremos de coleção: `0` itens (empty state explícito), `1` item, `50+` itens, `0` / `1` / `999+` em contadores (pluralização real com `Intl.PluralRules`, nunca `"1 cartas"` ou `"1 dias"`).
  - Largura `320px`, zoom `200%` (evitar alturas fixas em containers de texto) e toque puro (nenhuma ação crítica escondida apenas em `:hover`).

---

## 3. Qualidade Web & Arquitetura React (`vercel-labs/agent-skills`)

### 3.1 Checklist Obrigatório de Web Interface (`web-design-guidelines`)
- **Acessibilidade & Semântica:**
  - HTML semântico antes de ARIA: `<button type="button">` para ações, `<a>` para navegação, `<label>` para campos, `<table>` para dados tabulares — **nunca `<div onClick>` ou `<span onClick>`**.
  - Todo botão só-ícone tem `aria-label` claro em pt-BR; todo ícone decorativo tem `aria-hidden="true"`.
  - Atualizações assíncronas (resultado de rolagem de dado, toast, salvamento, erro de sincronização) usam `aria-live="polite"` (ou `role="status"`).
  - Hierarquia estrita `<h1>` → `<h2>` → `<h3>` sem pular níveis; incluir skip link (`Pular para o conteúdo`) e `scroll-margin-top` em âncoras.
- **Estados de Foco:**
  - Todo elemento interativo tem foco visível via **`:focus-visible`** (nunca `:focus` no clique de mouse), com anel nítido de `2px` (`offset: 2px`) e contraste ≥ 3:1 — **sem transição no anel de foco** (aparece no primeiro frame).
  - **Proibido `outline-none` / `outline: none`** sem substituição equivalente de `:focus-visible`.
  - Controles compostos (barra de rolagem de dado, campo + botão) usam `:focus-within`.
  - Barra fixa superior nunca pode encobrir o elemento focado.
- **Formulários:**
  - Todo input tem `<label htmlFor>` visível e clicável (placeholder nunca substitui label), `name`, `type`/`inputmode` adequados (`numeric` para PV/PD/Pratas/PIN) e `spellCheck={false}` em chaves/PINs/códigos.
  - Checkboxes e rádios compartilham alvo de toque único com o label (sem zona morta).
  - **Nunca bloquear colar (`onPaste` + `preventDefault`)**.
  - Erros aparecem inline ao lado do campo (vinculados via `aria-describedby` + `aria-invalid="true"`), movendo o foco para o primeiro erro no submit e indicando como corrigir.
  - Placeholders terminam com `…` e mostram um exemplo real.
  - Botão de envio permanece habilitado até o clique; durante o envio mostra estado claro (`Salvando…`) sem mudar de largura.
- **Tipografia & Conteúdo:**
  - Usar reticências tipográficas `…` (não `...`), aspas tipográficas `“` `”` quando houver citações, e `text-wrap: balance` em títulos.
  - Filhos de flex containers com texto truncado precisam obrigatoriamente de **`min-w-0`** junto de `truncate` / `line-clamp-*` / `break-words`.
  - Datas, números e contagens formatados com `Intl.DateTimeFormat`, `Intl.NumberFormat` e `Intl.PluralRules`; tempos relativos mudam para data absoluta após 7 dias.
- **Dark Mode, Imagens & Reduced Motion:**
  - `color-scheme: dark` no `<html>` (scrollbars e controles nativos respeitam o tema escuro) e `<meta name="theme-color">` igual à cor de fundo do topo da página.
  - Todo `<select>` nativo declara `background-color` e `color` explícitos (evita dropdown branco ilegível no Windows em dark mode).
  - `overscroll-behavior: contain` em modais, drawers e painéis roláveis internos.
  - `<img>` e SVGs inline sempre com `width`/`height` (ou `aspect-ratio`) explícitos; imagens fora da dobra com `loading="lazy"`; imagem crítica acima da dobra com `fetchPriority="high"`.
  - **`prefers-reduced-motion: reduce`** obrigatório: reduzir movimento para fade curto ou estado instantâneo, manter sinais de cor/opacidade que comunicam estado, e parar qualquer loop decorativo.
- **Ações Destrutivas & Estado:**
  - Ações irreversíveis (excluir carta, limpar log, resetar encontro) exigem confirmação explícita ou janela de desfazer (*undo*).
  - Estado navegável principal (módulo ativo, PJ selecionado, filtros principais) refletido na URL sempre que fizer sentido para reload e compartilhamento.

### 3.2 Composição & Performance React (`composition-patterns` + `react-best-practices`)
- **Zero explosão de props booleanas:** não criar `<Card isCompact isGlowing hasBorder isInteractive isDark />`. Preferir **variantes explícitas** ou **Compound Components** (`<DossierSection>`, `<DossierSection.Header>`, `<DossierSection.Body>`) usando `children` em vez de `renderHeader`/`renderFooter`.
- **Re-renderização limpa:**
  - Derivar estado durante o render (não sincronizar estado derivado com `useEffect`).
  - Nunca declarar componentes dentro de outros componentes.
  - Usar ternário (`count > 0 ? <Badge /> : null`) em vez de `{count && <Badge />}` para nunca vazar `0` na UI.
  - Mover valores transitórios de alta frequência (coordenadas de pan/zoom do Castelo, arraste, hover) para `useRef` + atualização direta de DOM, nunca `useState`.
  - Listeners de scroll sempre `{ passive: true }`; listas grandes (> 50 itens) virtualizadas ou com `content-visibility: auto`.
  - Manter módulos pesados (Three.js / Hexcrawl 3D) em `React.lazy` com fallback dimensionado (evita CLS).
  - Preferir animar um wrapper `<div>` ao invés de animar dezenas de nós internos de `<svg>` quando possível; manter precisão decimal curta em paths SVG.

---

## 4. Autópsia Direta do `valgris-hub` Atual (O Que Deve Morrer no Redesign)

Cruzando os 3 repositórios com o código atual (`tailwind.config.js` e UI atual), estes são os **6 culpados exatos** do aspecto "feito por IA" que o `DESIGN_SYSTEM.md` deve eliminar:

| # | O que existe hoje no `valgris-hub` | Lei violada | Substituição obrigatória |
| --- | --- | --- | --- |
| 1 | **Fundo azul-ardósia SaaS** (`#05070C`, `#080B14`, `#0D121F`, `#12192A`) + `border-blue-500/20` em todo painel | `taste-skill` (90–95% neutro; preto-tinta real, nunca slate azulado de dashboard) | Obsidiana / preto-tinta neutro-quente (`#09090b`–`#141316`) + marfim/pergaminho (`#ece7dc`), reservando o azul-real luminoso para a assinatura do Castelo / Conhecimento-Energia |
| 2 | **Fonte `Plus Jakarta Sans`** no `tailwind.config.js` | `taste-skill` (explicitamente na lista negra de fontes de IA) | Par tipográfico autoral (display editorial de alto contraste + grotesca/serifa seca de dados + mono/tabular para valores), ≤ 4 arquivos |
| 3 | **Glows borrados em repouso** (`filigree-glow: 0 0 24px ...`) e sombras pesadas em cards | `taste-skill` (proibido shadow/glow em repouso) + `emil` (custo de paint) | Hairlines secas `1px` (`8%–15%` tinta), chanfros/cortes editoriais, brilho concentrado apenas onde há propósito (filigrana ativa do Castelo) |
| 4 | **Gaiolas `rounded-xl` aninhadas** (card dentro de card dentro de seção, tudo com o mesmo raio e borda) | `taste-skill` ("dois níveis, nunca três"; raio único `sharp`) | Estrutura de **dossiê / ficha impressa**: divisórias `1px` secas, superfícies em no máximo 2 níveis, cantos retos/secos (`0px–2px`) |
| 5 | **Proliferação de pílulas/micro-badges** e botões competindo no topo e nos cards | `taste-skill` (1 botão primário por visão, sem pílulas decorativas) + `vercel` (hierarquia) | 1 ação primária preenchida por tela, texto/metadados em linha editorial limpa, barra superior seca com indicador `2px` |
| 6 | **Falta de acabamento tátil e estabilidade:** ausência de `:active { scale(0.97) }`, `tabular-nums` inconsistente, hovers sem media query de ponteiro fino, `transition: all` e falta de `scrollbar-gutter: stable` | `emilkowalski/skills` + `vercel web-design-guidelines` | Tokens `--ease-out` / `--ease-drawer`, press `scale(0.97)` em `160ms`, `tabular-nums` global em dados, `@media (hover: hover) and (pointer: fine)`, `color-scheme: dark`, `<select>` estilizado, zero animação em trocas 100+/sessão |

---

## 4. `jakubkrehel/make-interfaces-feel-better` (adicionado na v3)

Detalhes que somam. Aplicados no `DESIGN_SYSTEM.md` v3:

- **Raio concêntrico:** raio externo = raio interno + recuo. Com a família `2px` do Valgris, superfície interna fica em `0–2px`.
- **Alinhamento óptico > geométrico:** botão com ícone pode ter `2px` a menos de recuo do lado do ícone; ícones assimétricos se corrigem no SVG.
- **Sombra para profundidade, borda para estrutura:** no Valgris (tema escuro) a profundidade é um anel `1px` claro; divisórias, campos e seleção continuam com borda.
- **Transições interrompíveis:** `transition` para estados, `@keyframes` só para sequências únicas.
- **Saídas mais suaves que entradas;** `translateY` pequeno, nunca altura inteira.
- **`-webkit-font-smoothing: antialiased`** na raiz.
- **`tabular-nums`** em todo número que muda.
- **`text-wrap: balance`** em títulos e **`pretty`** em parágrafos.
- **Contorno de imagem:** `1px` branco a `10%` no escuro (preto a `10%` no claro), `outline-offset: -1px`, nunca cinza tingido.
- **Pressão `scale(0.96)`**, nunca abaixo de `0.95`.
- **Nunca `transition: all`;** `will-change` só com engasgo comprovado.
- **Alvo mínimo** `44×44` no toque (`40×40` em desktop denso), estendido por pseudo-elemento sem sobrepor vizinhos.
- **Ícone acompanha o peso do texto** (`1.5px` com 400, `2px` com 600); um SVG com `currentColor`, estados por CSS.
- **Contenção de movimento:** nada animado em interação de alta frequência; movimento nunca é o único sinal de estado.
