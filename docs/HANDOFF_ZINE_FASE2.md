# Handoff — Design "Zine do Fim" (v5) · Fase 2 (Design System + Demais Páginas)

> **Para o próximo agente.** A **Fase 1** (fontes locais, tokens `--z-*`, primitivos globais `.z-*`, **Ficha completa** desktop + celular + animações + carimbo + rodapé de etiquetas, **AppShell**, **SyncStatusBadge** e **WelcomeGate**) foi implementada e validada com **100% verde** (`lint`, `137` testes Vitest, `build` + `check:dist` e `27` e2e Playwright com axe WCAG 2.2 AA).
>
> **Próximo passo:** atualizar `DESIGN_SYSTEM.md` para **v5 · "Zine do Fim"** e migrar **todas as páginas, modais e componentes restantes** para o padrão da nova ficha, removendo o legado R3 (`v4`) ao final.
>
> Leia também [`docs/HANDOFF_ZINE.md`](./HANDOFF_ZINE.md) (especificação completa e decisões do mestre) e [`HANDOFF.md`](../HANDOFF.md).

---

## 1. O que já está pronto (Fase 1 · 2026-12-11)

| Área | Arquivos atualizados | Estado |
| --- | --- | --- |
| **Fontes & Tokens** | `package.json`, `src/main.tsx`, `tailwind.config.js`, `src/styles/theme.css` | `@fontsource/unifrakturcook`, `@fontsource/anton` e `@fontsource/special-elite` instalados e importados (subconjunto `latin`; `EB Garamond` mantida para `CardFace` e impressão A4). Tokens `--z-*`, `--main`, `--main-wash`, primitivos `.z-btn*`, `.z-tag*`, `.z-title`, `.z-panel`, `.z-input` e animações §5 (`zSlam`, `zStampA/B`, `zSpinA/B`, `zPopA/B`, `zDrop`, `zFlick`, zeradas em `prefers-reduced-motion`). |
| **Ficha (Frente)** | `src/features/sheets/SheetFront.tsx`, `SheetHeader.tsx`, `SheetAttributesBracket.tsx`, `DieSeal.tsx`, `VitalMeter.tsx`, `SheetSkillsSection.tsx`, `SheetAbilitiesSection.tsx`, `SheetAttacksSection.tsx`, `SheetEquipmentSection.tsx`, `SheetMarksSection.tsx`, `SheetsPage.tsx`, `PartyVitalsBar.tsx`, `sheet-utils.ts` | Cor única `--main` por atribuição (`Vigilante #35e06a`, `Executor #ff2fa0`, `Analista #3ba3ff`), desktop 3 colunas + celular 1 coluna, retrato P&B em retícula (*halftone*) com troca/remoção, dados poligonais girando, PV/PD/PA em quadrados (`role="slider"` acessível), 20 perícias + aptidões/ofícios recolhíveis, acordeão de dons (1 aberto por vez), alforge com `■ □ □` e prévia/modal `CardFace`, carimbo fixo de rolagem, rodapé de etiquetas (condições/lesões/traumas + ações) e estado recolhido salvo em `valgris-hub:zine:collapsed:v1`. |
| **Shell & Entrada** | `src/components/AppShell.tsx`, `SyncStatusBadge.tsx`, `WelcomeGate.tsx` | Fundo `#0b0b0b` chapado, barra lateral com marca gótica `Valgris` e aba ativa chapada, abas inferiores do celular no estilo Zine, indicador de sync quadrado e `WelcomeGate` com blocos tortos amarelo (`#ffe600`) e rosa (`#ff2fa0`). |
| **Compatibilidade temporária** | `src/styles/theme.css` | As classes legadas `.r3-*`, `.btn-*`, `.ctl-*` e `.dossier-*` foram **remapeadas** para o visual Zine (raio `0`, preto `#0b0b0b`, `#111`, amarelo/rosa, Anton/Special Elite) para que o app não fique misturado durante a migração. Elas devem ser substituídas pelos primitivos `.z-*` e removidas na limpeza final. |

### Validação atual (100% verde)
- `npm run lint`: 0 erros, 0 avisos
- `npm test`: 12 suites, 137 testes (incluindo testes de `profileAccent` e `toRoman` em `src/__tests__/sheets.test.ts`)
- `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build`: `seed:public` + `tsc --noEmit` + `vite build --mode public` + `check:dist` (348 trechos do mestre, 0 vazamentos)
- `npx playwright test --trace off`: 27 passando, 1 skipped (desktop), 0 falhas — todas as 5 abas + `WelcomeGate` sem violações no axe WCAG 2.2 AA, `overflowX: false`, `smallInputs: 0`

---

## 2. Roteiro da Fase 2 (ordem sugerida)

> **Paleta fora da ficha (decisão do mestre):** usar `--z-app: #ffe600` (amarelo principal) e `--z-app-2: #ff2fa0` (rosa secundário) sobre `--z-black: #0b0b0b` e `#111111`, com tinta `--z-paper: #f2f2f2` / `--z-ink-2: #bdbdbd` / `--z-ink-3: #9a9a9a`. Texto sobre amarelo e rosa é **sempre `#0b0b0b`**.
>
> **Atenção:** o mestre pediu para **prototipar e mostrar antes de aplicar** passos visuais grandes que ainda não têm protótipo (especialmente **Castelo**, **Mapa 3D HUD**, **Escudo DM** e **Folha A4 Zine**).

### Passo 1 — Reescrever `DESIGN_SYSTEM.md` como **v5 · "Zine do Fim"**
1. Mover o `DESIGN_SYSTEM.md` atual (`v4 · R3`) para `docs/archive/DESIGN_SYSTEM-v4-R3.md`.
2. Reescrever `DESIGN_SYSTEM.md` documentando os tokens `--z-*`, a regra de cor dentro vs. fora da ficha, as 3 fontes (+ `EB Garamond` exclusiva das cartas/Ateliê), os primitivos `.z-btn*`, `.z-tag*`, `.z-title`, `.z-panel`, `.z-input`, a lista de animações (§5) e o checklist binário de aceite.

### Passo 2 — Verso da ficha e Modais globais
Substituir `.r3-*`, `.dossier-*`, `.btn-*` e cantos arredondados (`rounded-*`) por `.z-panel`, `.z-btn*`, `.z-tag`, `.z-title` e `.z-input`:
- `src/features/sheets/SheetBack.tsx` (relações, relógios, notas públicas/DM — herda `--main` da ficha)
- `src/features/sheets/DiceRollerModal.tsx`, `LesionTraumaModal.tsx`, `RestInterludeModal.tsx`, `RollHistoryDrawer.tsx`
- `src/components/AccessGate.tsx`, `CommandPaletteModal.tsx`, `DmWhisperDrawer.tsx`, `ShortcutsDialog.tsx`, `UndoToast.tsx`, `WhisperOverlay.tsx`

### Passo 3 — Cartas (`src/features/cards/*`)
Conforme `HANDOFF_ZINE.md` §4.3:
- `CardsPage.tsx`, `CardsGalleryView.tsx`, `InteractiveCardTile.tsx`, `CardInspectModal.tsx`, `CardEditorModal.tsx`, `MarkdownImportModal.tsx`, `RitualBackCustomizer.tsx`, `StudioToolbar.tsx`, `StudioSidebar.tsx`.
- Tiles com borda `3px`, raio `0`, título em `Anton`, filtros como `.z-btn`. Cor da tela: `--z-app` (`#ffe600`); o **elemento** da carta aparece **apenas** como etiqueta `.z-tag`.
- **NÃO alterar** o desenho interno de `CardFace.tsx` nem o isolamento de `src/styles/print.css` / `PrintDeckSheets.tsx` (mantêm `EB Garamond` e versos elementais para impressão física).

### Passo 4 — Castelo (`src/features/castle/*`)
Conforme `HANDOFF_ZINE.md` §4.4 (prototipar antes se o mestre quiser validar):
- `CastleRadialTree.tsx`: manter a árvore radial SVG, trocar a filigrana azul-real por **traço branco `2px`** e nós como blocos chapados (desbloqueado = `--z-app` / cor de destaque; disponível = contorno branco; bloqueado = só borda `#555`, mesma lógica do quadrado vazio de PV).
- `CastleStatusBar.tsx`, `CastleNodeTooltip.tsx`, `CastleDmDrawer.tsx`: títulos góticos `.z-title`, `.z-panel`, `.z-tag`, `.z-btn`.
- **Atenção aos testes:** `src/__tests__/castle.test.ts` (linha ~375) hoje verifica `dossier-frame` e `dossier-drawer-surface` no HTML do Castelo; ao migrar para `.z-panel`, atualizar essa asserção no teste para o padrão v5.

### Passo 5 — Mapa 3D (`src/features/hexcrawl/*`)
Conforme `HANDOFF_ZINE.md` §4.5:
- **Não alterar** a cena 3D (`Scene3D/*`, exceto erro/fallback se precisar).
- Migrar `HexcrawlPage.tsx`, `UI/MapHudBar.tsx`, `UI/HexCard.tsx`, `UI/GmDrawer.tsx`, `UI/MapManagerModal.tsx` para `.z-panel`, `.z-title`, `.z-tag` e `.z-btn` (alvo `40px` no celular).

### Passo 6 — Escudo DM (`src/features/dm/*`)
Conforme `HANDOFF_ZINE.md` §4.6:
- Migrar `DmScreenPage.tsx`, `ThreatBestiaryTab.tsx`, `ChallengesPoiTab.tsx`, `EncounterTrackerTab.tsx`, `EncounterSidePanel.tsx`, `ThreatEditorModal.tsx`, `ChallengeEditorModal.tsx`, `ObsidianSyncModal.tsx`, `DmPinsPanel.tsx`.
- Títulos góticos `.z-title`, `.z-panel`, `.z-tag`, custos em PD na cor de destaque (`--z-app` ou `--z-app-2`).
- Atenção ao teste `src/__tests__/dm.test.ts` (proíbe `rounded-xl`, `rounded-2xl`, `bg-slate-`, `bg-cobalt-`, `font-bold`, `transition-all`).

### Passo 7 — Folha A4 Zine (`src/features/sheets/PrintableSheetA4.tsx`)
Conforme `HANDOFF_ZINE.md` §4.7:
- Prototipar antes de implementar: fundo branco com tinta preta (economia de toner e cara de xerox), cor da atribuição só no bloco do nome/retrato e etiquetas, quadrados vazios de PV/PD/PA para preencher à caneta, sem animações. Preservar `src/styles/print.css`.

### Passo 8 — Limpeza final do legado R3
1. Remover de `src/styles/theme.css` os aliases e classes R3 mortos (`.r3-*`, `.dossier-*`, `.btn-*`, tokens `--bg-mist`, `--valgris-blue-*`, `--brass-*`, `--line-ribbon` etc.) após confirmar com `grep` que nenhum arquivo em `src/` os usa.
2. Desinstalar os pacotes `@fontsource` não usados (`@fontsource/cinzel`, `@fontsource/barlow`, `@fontsource/barlow-condensed`, `@fontsource/ibm-plex-sans`) — **manter `@fontsource/eb-garamond`**.
3. Atualizar `HANDOFF.md` com o resumo final da v5 concluída.

---

## 3. Cuidados técnicos descobertos na Fase 1 (evitam regressões no CI)

1. **Axe `color-contrast` + animações de entrada:** não iniciar keyframes montados no primeiro frame (`zSlam`, `zDrop`) em `opacity: 0` — o Playwright/axe roda logo após o carregamento e reprova textos que ainda estão em opacidade intermediária. Anime `transform` com `opacity: 1`.
2. **Axe `target-size` (WCAG 2.2 AA ≥ 24×24px):**
   - Qualquer `<button>` com `.no-hit` (como cargas `■` ou `×` de remoção) precisa ter no mínimo `h-6 w-6` (`24×24px`).
   - Barras densas de quadrados (PV/PD/PA) devem usar um único container `role="slider"` com `<span>` clicáveis internos (em vez de 16 `<button>` estreitos no celular).
3. **Axe `label-content-name-mismatch`:** em botões que já têm texto visível (atributos, carimbo, botões numéricos), prefira `<span className="sr-only">` complementar em vez de sobrescrever com `aria-label` diferente do texto visível.
4. **Backdrop de modais sobre a página:** no `WelcomeGate` inicial (não dispensável), o `.app-shell` ao fundo fica com `invisible` + `aria-hidden="true"` para que o axe não analise contraste de elementos cobertos atrás do modal.
5. **Testes e2e com seletor único:** manter apenas **um** `input[data-image-picker]` e **um** `<h1>` na ficha (layout responsivo único, sem duplicar o DOM para desktop/celular).
6. **Regras permanentes do repositório:**
   - **Nunca** commitar `.env` nem `supabase/schema.sql` (modificado em outra thread).
   - Não alterar `hexcrawl-3d` nem `valgris-press`.
   - Sem `rounded-xl`, `rounded-2xl`, `font-bold`, `transition-all`; opacidades Tailwind só em múltiplos de 5 ou arbitrárias; inputs `≥ 16px` no celular; UI `≥ 13px`.
   - Rodar sempre antes de commitar/subir:
     ```bash
     npm run lint
     npm test
     VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build
     npx playwright test --trace off
     ```

---

## 4. Protótipos aprovados da Fase 2 (2026-12-11)

O mestre validou **todos** os protótipos abaixo; a Fase 2 está liberada para implementação. Estão em [`docs/prototypes/zine/fase2/`](./prototypes/zine/fase2/) (abra os `.dc.html` direto no navegador; `support.js` é só para visualizar). Eles substituem as descrições em texto dos Passos 4, 5, 6 e 7 onde houver diferença.

| Tela | Protótipo | Print | Pontos principais |
| --- | --- | --- | --- |
| **Castelo** | `castelo.dc.html` | `01-castelo.png` | Árvore com os ramos reais (`position` e `parentIds` dos nós) em **blocos de papel colado**: ala ativa = bloco amarelo `#ffe600` com texto preto; disponível = borda branca `2px` + preço em amarelo; trancada = borda tracejada `#555` e texto `#8a8a8a`; moradores/contatos em rosa `#ff2fa0`. Núcleo "castelo de valgris" em gótica sobre amarelo com sombra dura rosa. Ligações: ativa branca sólida `3px`, disponível tracejada `9 7`, trancada `#444` pontilhada. Nomes dos ramos (arcano, sustento, guerra, abrigo) em gótica `#1c1c1c` ao fundo. Barra de topo: título gótico, contadores como etiquetas, Prata `− n +`, Atenção em 6 quadrados rosa, dado de Suprimento poligonal, `+ novo nó` como `.z-btn-primary`. Clique no nó abre **painel à direita** (borda na cor do estado) com estado, ramo, descrição, restaurar/pratas, benefício, vantagem de preparação (rosa), morador e botões trancada/disponível/ativa + editar. O nó pulsa (`zPop`) ao mudar de estado. |
| **Escudo do Mestre** | `escudo.dc.html` | `02-escudo.png` | Título gótico, abas como grupo `.z-btn` (ativa amarela). Faixa "cena atual" com rodada grande em Anton amarelo, fases em grupo, `avançar fase →` primário e o texto da fase vindo de `op2-rules.ts`. Grupo: losango na **cor da atribuição** de cada PJ antes do nome; vida em quadrados rosa e determinação em quadrados brancos (cheio/vazio, como na ficha), botões `−5 −1 +1 +5` / `−2 −1 +1 +2`, etiqueta "pavor dN" rosa, PA em quadrados quando houver. Oponentes: etiqueta rosa, estado vazio com gótica apagada "ninguém em cena."; oponente com borda esquerda rosa e vida em quadrados. Rodapé: Membrana em 5 botões (ativo amarelo e torto) com o texto de `MEMBRANE_STATES`, Contagem em 5 quadrados grandes rosa clicáveis. |
| **Mapa 3D (HUD)** | `mapa-hud.dc.html` | `03-mapa-hud.png` | Cena 3D intacta (o fundo do protótipo é um print do app). Título em bloco amarelo torto com gótica, luz (sol/yule/crepúsculo), nomes e mapas como `.z-btn`; painel do hex preto com borda branca e **sombra dura amarela**, título gótico, visão dos jogadores em grupo, `revelar vizinhos` primário e `grupo está aqui` rosa, abas com sublinhado amarelo, campos `.z-input`, seção de rumor com etiqueta rosa e notas secretas em caixa tracejada rosa "só o mestre vê". Etiquetas dos hexes na cena em Anton preto com borda branca; marcador de rumor `?` em bloco rosa. Barra inferior: centralizar + etiquetas "3 de 61 revelados" (amarela) e "1 rumor" (rosa). |
| **Folha A4** *(aprovada)* | `folha-a4.dc.html` | `04-folha-a4.png` | **Decisão do mestre: a folha é um "print" da ficha digital**, com o mesmo visual (fundo preto, cor da atribuição, gótica/Anton/Special Elite, retrato em retícula, dados poligonais, 3 colunas), em **A4 paisagem**. Diferenças só nos **campos de escrever**, **sem áreas brancas** (pedido do mestre): campos de texto são só uma **linha sublinhada** (`border-bottom: 2px solid #9a9a9a`; no bloco colorido, preta) para escrever em cima — nome do jogador, valor atual `__/max`, DT, pratas, bálsamos, linha livre do alforge e duas linhas para condições, lesões e traumas no rodapé. Quadrados de vida/determinação, caixas de Pavor e de carga dos itens ficam **vazados** (só a borda na cor da atribuição, fundo preto). Dons vêm todos abertos (sem acordeão) e perícias todas visíveis, **ordenadas pela regra de perícias abaixo**, preenchendo a coluna da esquerda de cima para baixo e depois a da direita (`grid-auto-flow: column`). Sem animações. Ativar `print-color-adjust: exact` / `-webkit-print-color-adjust: exact` para o navegador imprimir o fundo. Isso **substitui** a ideia anterior de folha branca "xerox" do `HANDOFF_ZINE.md` §4.7. |

### Regra de ordenação das perícias (decisão do mestre, vale para a ficha digital e a folha A4)

- Junte numa lista só as 20 perícias **e** as aptidões e ofícios (`aptitudes`, `crafts`).
- Ordene **por passo do dado, do maior para o menor** (`d12 → d10 → d8 → d6 → d4`), em ordem alfabética dentro de cada passo. Aptidões e ofícios entram no grupo do seu dado (ex.: Folclore d8 junto de Aptidão d8), não no fim da lista.
- As perícias `d4` ficam **sempre por último**, em cinza (`#8a8a8a`, nome e dado).
- Em 2 colunas, a leitura segue a ordem descendo a coluna da esquerda e depois a da direita.

Cartas não foram prototipadas (o mestre aprovou seguir o §4.3 do `HANDOFF_ZINE.md`, que já está próximo do visual atual).
