# Handoff — `valgris-hub` (Campanha *França Medieval* · Ordem Paranormal 2)

> **Data:** 2026-12-11  
> **Projeto:** `/Users/gabrielcervo/Documents/Projetos/valgris-hub`  
> **Vault Obsidian (fonte da campanha):** `/Users/gabrielcervo/Documents/Obsidian/RPG/Ordem-2`  
> **Projetos legados preservados como backup (não alterar):**  
> - `/Users/gabrielcervo/Documents/Projetos/hexcrawl-3d`  
> - `/Users/gabrielcervo/Documents/Projetos/valgris-press`

---

## 0. Design System v5 "Zine do Fim" — Fase 1 e Fase 2 concluídas (2026-12-11)

Em **2026-12-11**, a direção visual **Zine do Fim (v5)** (fanzine punk de terror em xerox: fundo `#0b0b0b` chapado, tinta `#f2f2f2`, cor única `--main` por atribuição na ficha — `Vigilante #35e06a`, `Executor #ff2fa0`, `Analista #3ba3ff` — e amarelo `#ffe600` + rosa `#ff2fa0` fora da ficha, fontes locais `UnifrakturCook` + `Anton` + `Special Elite`, mantendo `EB Garamond` nas cartas/Ateliê, raio `0` e sombras duras) foi **100% implementada em todo o app**:

- **Especificação completa e protótipos aprovados:** [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) (**v5 · Zine do Fim**, v4 R3 arquivado em [`docs/archive/DESIGN_SYSTEM-v4-R3.md`](./docs/archive/DESIGN_SYSTEM-v4-R3.md)), [`docs/HANDOFF_ZINE.md`](./docs/HANDOFF_ZINE.md), [`docs/HANDOFF_ZINE_FASE2.md`](./docs/HANDOFF_ZINE_FASE2.md) e [`docs/prototypes/zine/fase2/`](./docs/prototypes/zine/fase2/).
- **Fase 1 concluída:** tokens `--z-*`, fontes locais `@fontsource/unifrakturcook`, `anton` e `special-elite`, primitivos globais `.z-*`, **Ficha completa** (desktop 3 colunas + celular 1 coluna, retrato em retícula, dados poligonais, PV/PD/PA em quadrados, 20 perícias em fluxo vertical por coluna + dons recolhíveis com persistência local, alforge com `CardFace`, carimbo de rolagem e rodapé de etiquetas), **AppShell**, **SyncStatusBadge** e **WelcomeGate**.
- **Fase 2 concluída (Passos 1–8):**
  1. `DESIGN_SYSTEM.md` reescrito como v5 (v4 R3 arquivado) + grade de perícias em 2 colunas fluindo por coluna (`grid-flow-col`).
  2. Verso da ficha (`SheetBack`) e todos os modais/drawers globais migrados para `.z-panel`, `.z-btn*`, `.z-tag*`, `.z-title`, `.z-input`.
  3. **Cartas & Ateliê** migrados para Zine v5 (preservando `CardFace.tsx`, `PrintDeckSheets.tsx` e o isolamento A4 retrato de `src/styles/print.css`).
  4. **Castelo de Valgris** migrado para blocos de papel colado no SVG radial (`castelo.dc.html`), marca d'água gótica por ramo, barra de Atenção 6 quadrados rosa e tooltip/drawer `.z-panel`.
  5. **Mapa 3D HUD** migrado (`mapa-hud.dc.html`: título gótico amarelo inclinado, `.z-btn`, painel do hex com sombra amarela dura, notas DM tracejadas rosa; cena Three.js preservada).
  6. **Escudo do Mestre** migrado (`escudo.dc.html`: encontro ao vivo com rodada em Anton amarelo, pips quadrados rosa/branco, losangos de atribuição do grupo, Membrana e Contagem quadrada, Bestiário, Desafios/POIs, Obsidian Sync e PINs).
  7. **Folha A4 Zine** (`PrintableSheetA4.tsx`) refatorada para A4 paisagem escura em 3 colunas (`folha-a4.dc.html`, `.a4-sheet-zine` isolada em `src/styles/print.css`, campos preenchíveis apenas sublinhados e quadrados vazados).
  8. **Limpeza final:** removidos 100% dos seletores/tokens R3 legados (`.r3-*`, `.dossier-*`, `.btn-*`, `--bg-mist`, `--valgris-blue-*`, `--brass-*`, `--line-ribbon`) de `src/styles/theme.css` e desinstalados os 4 pacotes `@fontsource` obsoletos (`cinzel`, `barlow`, `barlow-condensed`, `ibm-plex-sans`), mantendo `eb-garamond`.
- **Validação final:** `npm run lint` (0 erros), `npm test` (**137 testes**, 12 suites), `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build` (`check:dist` verde, 0 vazamentos) e `npx playwright test --trace off` (**27 passando**, 1 skipped, 0 falhas, axe WCAG 2.2 AA verde em desktop e celular).

### Histórico anterior — Design System v4 "R3" (em substituição pela v5)

O usuário revisou protótipos e **aprovou a direção "R3 · Referência mais leve"**, derivada do dossiê de referência `https://dossie.cildum.workers.dev/` (ficha da Rhiona). Ela **substituiu a v3 "Dossiê Gravado"**: `DESIGN_SYSTEM.md` foi reescrito como **v4 "R3"** e o sistema foi aplicado em **todas** as telas (Fichas, Cartas, Castelo, Mapa 3D, Escudo) com fontes `@fontsource` locais (`Cinzel 600/700/900`, `Barlow 500/600/700`, `Barlow Condensed 600/700`, `IBM Plex Sans 400/500/600`, `EB Garamond 400/400i/500/600`).

- **Fonte da verdade visual:** [`docs/prototypes/ficha-r3.dc.html`](./docs/prototypes/ficha-r3.dc.html) (código do protótipo aprovado; HTML + uma classe JS com os dados de exemplo do Louis). As rodadas anteriores (v2/v3, A/B/C e R1/R2) foram substituídas e seus arquivos mortos removidos.
- **O que o usuário NÃO quer:** as direções "moderno genérico" (blocos arredondados tipo SaaS) e "ferramenta tática". Ele quer algo **derivado do print do dossiê**, porém mais limpo.

### Linguagem do R3 (extraída do protótipo)

| Elemento | Regra |
| --- | --- |
| Fundo | Sem painéis/cards: tudo flutua sobre **névoa cinza** `radial-gradient(ellipse 60% 70% at 70% 35%, #2b2c2f 0%, #17181a 60%, #0f1011 100%)`. Moldura simples `1px rgba(233,228,218,.35)` a `24px` da borda, **sem** ornamentos nos cantos. |
| Cor | Tinta `#E9E4DA`, texto corrido `#D6D0C5`, apagado `#9E988D`, linhas `rgba(233,228,218,.12–.35)`. Custo em PD em azul claro `#8FB0F5`. Acento carmesim só na ação principal. |
| Fontes | **Cinzel** (nome 58px/900, atributos 28px/600, títulos de habilidade 15px/700 `.12em`, siglas PV/PD 22px/700); **Barlow Condensed** 700 caixa alta para nomes de perícia (14px, alinhados à direita); **Barlow** 600 13px para botões e rótulos; **IBM Plex Sans** 15px/1.55 para texto de habilidades (com **negrito** nos termos de regra); **EB Garamond** só dentro das cartas. |
| Títulos de seção | **Fita** (`.rib`): Cinzel 13px `.2em`, fios em cima e embaixo, pontas em losango por `clip-path`, fundo `rgba(233,228,218,.06)`. |
| Atributos | Fita "Atributos" + **chave `‹` desenhada em SVG** (`preserveAspectRatio=none`, vai do topo do 1º ao pé do 3º atributo) + grade `auto 22px` (nome · selo) com os **selos alinhados em coluna**. |
| Selos de dado | Formas cheias `#E9E4DA` com número escuro: d4 triângulo, d6 quadrado, d8 losango, d10 pentágono (`clip-path`). |
| PV / PD | Sigla em caixa com fio, selo redondo `56px` com borda dupla e o valor, e **marcas retangulares** `16×12` (8 por linha). |
| Perícias | Linha `34px`: nome condensado à direita · selo da perícia · `+` · selo do atributo · atributo (Cinzel 12px apagado). Sem cartões, só linhas. |
| Habilidades | **Acordeão**: cada título é um botão (`min-height 44px`) com custo e seta `▸` que gira; botão "Expandir todas / Recolher todas" ao lado da fita. Só a primeira começa aberta. |
| Equipamento | Fita "Equipamento" e, **abaixo dela**, os itens como botões (36px, cantos 4px). **Passar o mouse mostra a carta do item** (face clara de carta, 240×336, por cima da ficha); **clicar fixa** a carta, clicar de novo fecha. Pratas e bálsamos em texto ao lado. |
| Retrato | Grande à direita, recortado, sem moldura, dissolvendo embaixo. |
| Ações flutuantes | `+ Pavor`, `Lesões (n)`, `Traumas (n)` em pílulas no canto inferior direito. |
| Espaçamento (aprovado após pedido de "aumentar um pouco") | Página `40px 64px`; blocos `32px`; colunas `56px`; atributos/recursos `56px`; botões de item `36px`. |

### Status da aplicação (concluída)
- `DESIGN_SYSTEM.md` reescrito como **v4 · "R3"**.
- Fontes servidas 100% localmente via `@fontsource` (`Cinzel`, `Barlow`, `Barlow Condensed`, `IBM Plex Sans`, `EB Garamond`); `@fontsource/cormorant-garamond`, `docs/design-system-v2.md` e `docs/prototypes/v3-antes-de-pois.png` removidos.
- Ficha (`src/features/sheets/*`) reescrita no layout R3 (névoa cinza, moldura `1px` sem cantoneiras, atributos com chave `‹` e selos alinhados, PV/PD/PA em selos duplos + marcas `16×12`, perícias condensadas, acordeão de habilidades com custo `#8FB0F5`, equipamento com popover de `CardFace` real, retrato recortado à direita e pílulas no rodapé).
- Linguagem R3 (névoa cinza, fitas `.r3-ribbon`, botões Barlow `4px` e superfícies translúcidas `1px`) aplicada também em `AppShell`, Cartas, Castelo, Mapa 3D e Escudo DM.
- Validado com `npm run lint`, `npm test` (110 testes), `npm run build` (`check:dist` verde) e `npm run e2e` (axe WCAG 2.2 AA e sem rolagem horizontal em desktop e Pixel 7).

**Banco Supabase (`valgris-hub` / `dmzsiihbyzofeepaoibe`):** `supabase/schema.sql` aplicado e verificado em produção (todas as 23 funções com `search_path` fixo, `apply_player_sheet_patch` com suporte a `avatarUrl` e `campaigns_public` restrita a `SELECT`).

---

## 1. Objetivo e Decisões Fechadas (entrevista `/grill-me`)

App web único unificado em **React 18 + Vite 6 + TypeScript + Tailwind 3 + Three.js/R3F + Supabase** que centraliza a campanha *França Medieval* (Ordem Paranormal 2 — Playtest Beta 1.2 + Homebrews do vault):

1. **Arquitetura unificada:** absorve e adapta `hexcrawl-3d` e `valgris-press` como páginas nativas dentro de `valgris-hub`, compartilhando estado, autenticação/papéis e tema.
2. **Persistência, Sync e Anti-Spoiler:** **Supabase Realtime** com acesso zero-cadastro por **Link/PIN por Jogador** + **Chave Secreta do DM**, mais **Modo Local** (`localStorage` + `BroadcastChannel`) de fallback automático. Proteção anti-spoiler real no banco via **RLS + RPCs `security definer`** (`supabase/schema.sql`) espelhada no cliente em `src/lib/sanitize.ts`.
3. **Fichas de Personagens (OP2 Beta 1.2 + Homebrews):** inspirada funcionalmente em `dossie.cildum.workers.dev`, focada 100% em OP2 Beta 1.2 (`Físico / Mente / Emoção` em `d4–d20`, `PV / PD / PA`, 20 Perícias + Aptidões, Habilidades, Rituais, Equipamento + Cartas vinculadas com cargas interativas, Relações, Rolador 2D com `RA / RB` + Histórico ao vivo, Dado de Pavor, Lesões/Traumas, edição inline e **exportação PDF A4** limpa em 2 páginas).
4. **Identidade Visual — *Sistema R3 (`v4`)*:**
   - Especificação completa em [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) (**leitura obrigatória** antes de alterar qualquer UI), derivada do protótipo [`docs/prototypes/ficha-r3.dc.html`](./docs/prototypes/ficha-r3.dc.html) e das referências de UX em [`docs/skills-taste-digest.md`](./docs/skills-taste-digest.md).
   - **Regras invioláveis da UI:** névoa cinza (`radial-gradient` `#2b2c2f → #17181a → #0f1011`), tinta osso (`#E9E4DA`), texto `#D6D0C5`, apagado `#9E988D`, fios `1px` sem cantoneiras nem caixas SaaS, **Lacre Carmesim (`#B5262E`)** só na ação principal e aba ativa, **Azul claro (`#8FB0F5`)** nos custos de PD e destaques do Castelo / *Energia*, **Latão (`#C49B48`)** para *Conhecimento* / Prata / `Só DM`, tipografia local **`Cinzel` + `Barlow` + `Barlow Condensed` + `IBM Plex Sans` + `EB Garamond`** (esta última exclusiva das cartas), `tabular-nums` e `0ms` nas ações de alta frequência (`PV/PD`, abas, fases).
5. **Obsidian Sync Híbrido:** CLI `npm run sync:vault` (`scripts/sync-vault.ts` → `src/data/vault-snapshot.json`) + importação/exportação de arquivos `.md` e blocos `statblock`/`card` direto na tela do DM (`src/lib/obsidian-parser.ts`, `src/lib/obsidian-exporter.ts`).
6. **Castelo de Valgris (Árvore Radial):** diagrama radial SVG de filigrana azul-real em 2 camadas barrocas sobre `#060608` com **3 estados (`locked / available / active`)** + barra plana da Base (Pratas, Atenção `0/6`, Dado de Suprimento) + drawer de edição do DM. Na visão de Jogador, nós `locked` mostram **exclusivamente `"Necessário desbloquear"`** (sanitizado também no servidor).
7. **Cartas & Ateliê (`Valgris Press`):** Jogadores veem galeria filtrável (*Minhas Cartas*, *Grupo*, *Itens*, *Condições*, *Rituais*, *Boatos e Alas*) com flip de versos reais (`/assets/card-backs/*.png`) e cargas `○ ○ ○` sincronizadas com a ficha; DM alterna para o **Ateliê & Impressão A4** completo (5 módulos, 30 ícones, atribuição a PJ/Grupo, visibilidade `public`/`dm_only`, colar/copiar ```` ```card ```` e impressão A4 `Só Frente / Gutter Fold / Duplex`).
8. **Mapa 3D (`Hexcrawl 3D`):** cena Three.js/R3F carregada via `React.lazy` com 456 arquivos KayKit em `public/models/kaykit/`, `vosges-map.json` (61 hexes), Fog of War em 4 estados, peão do grupo, atmosferas (*Sol / Yule / Crepúsculo*) e controles restritos ao DM.
9. **Escudo Tático do DM (exclusivo DM):** Bestiário (`OP2 - Criatura*`), Desafios/POIs (`OP2 - Ponto de Interesse` com checklist de pistas por DT e Contexto do Mestre recolhido), **Rastreador de Encontro** (4 PJs sincronizados ao vivo + oponentes + 3 Fases de Combate do OP2 Beta 1.2 + Membrana + Contagem Regressiva) e painel de Import/Export `.md` + PINs dos jogadores.

---

## 2. Mapa de Arquivos Principais

| Caminho | Responsabilidade |
|---|---|
| `DESIGN_SYSTEM.md` | Sistema de design v5 *"Zine do Fim"* (fonte única de regras visuais; v4 R3 em `docs/archive/`) |
| `docs/prototypes/ficha-r3.dc.html` | Protótipo aprovado da ficha (fonte da verdade visual da v4) |
| `docs/skills-taste-digest.md` | Digest de `taste-skill`, `emilkowalski/skills` e `vercel-labs/agent-skills` |
| `README.md` | Guia de setup local, `sync:vault`, `.env` e deploy Supabase + Vercel |
| `supabase/schema.sql` | Schema idempotente com RLS + RPCs anti-spoiler + Realtime |
| `scripts/sync-vault.ts` | CLI `npm run sync:vault` que extrai PJs, criaturas, POIs, cards e Castelo do vault |
| `src/data/vault-snapshot.json` | Snapshot real do vault (4 PJs, 7 criaturas, 16 POIs, 87 cards, 12 nós do Castelo, 22 Arcanos) |
| `src/types/` | Tipos canônicos (`campaign`, `sheet`, `cards`, `castle`, `hexcrawl`, `dm`) |
| `src/lib/` | `store.ts`, `supabase.ts`, `auth.ts`, `sanitize.ts`, `op2-rules.ts`, `obsidian-parser.ts` (barril de `obsidian/`), `obsidian-exporter.ts`, `seed-campaign.ts` (dev/testes), `seed-public.ts` (build publicado), `gm-sync.ts`, `hotkeys.ts`, `module-loaders.ts`, `useWakeLock.ts` |
| `src/styles/` | `theme.css` (tokens Zine v5 + primitivos `.z-*`) e `print.css` (isolamento A4 paisagem Zine para Ficha e A4 retrato para Ateliê) |
| `src/components/` | `AppShell.tsx`, `AccessGate.tsx`, `SyncStatusBadge.tsx`, `ShortcutsDialog.tsx` |
| `src/features/sheets/` | `SheetsPage`, `SheetFront`, `SheetBack`, `VitalMeter`, `DiceRollerModal`, `LesionTraumaModal`, `RollHistoryDrawer`, `PrintableSheetA4`, `InlineMarkdown` |
| `src/features/castle/` | `CastlePage`, `CastleRadialTree`, `CastleIcons`, `CastleNodeTooltip`, `CastleStatusBar`, `CastleDmDrawer` |
| `src/features/cards/` | `CardsPage`, `CardsGalleryView`, `InteractiveCardTile`, `CardInspectModal`, `CardsPrintStudio`, `PrintDeckSheets`, `CardEditorModal`, `MarkdownImportModal`, `RitualBackCustomizer` |
| `src/features/hexcrawl/` | `HexcrawlPage`, `Scene3D/*`, `UI/*`, `data/catalog.ts`, `lib/hexMath.ts` |
| `src/features/dm/` | `DmScreenPage`, `ThreatBestiaryTab`, `ChallengesPoiTab`, `EncounterTrackerTab`, `EncounterSidePanel`, `ObsidianSyncModal`, `DmPinsPanel` |
| `src/__tests__/` | 10 suites Vitest (`sanitize`, `obsidian-sync`, `hexcrawl`, `castle`, `sheets`, `dm`, `cards`, `public-build`, `gm-sync`, `schema-sql`) |
| `e2e/` | Teste de fumaça Playwright |
| `scripts/` | `sync-vault`, `build-public-seed`, `check-public-dist`, `optimize-card-backs`, `compress-models`, `build-icons` |

---

## 3. Estado Atual e Validação (100% Verde, dez/2026)

- `npm run lint` (ESLint + react-hooks): **0 erros, 0 avisos**. `npx tsc --noEmit`: **0 erros**.
- `npm test`: **10 suites, 110 testes**. Inclui `schema-sql.test.ts`, que roda o `supabase/schema.sql` de verdade num Postgres em memória (PGlite) e testa PIN com bloqueio, conflito de versão, `append_roll_log` com PIN e `create_campaign` com `creation_key`.
- `npm run build` = semente pública + tsc + `vite build --mode public` + `check:dist`. **O pacote publicado não leva nada do mestre**: usa `src/data/public-seed.json` (gerado por `npm run seed:public`) no lugar do snapshot completo, e o `check:dist` falha se algum dos 340 trechos só do mestre aparecer em `dist/`. `npm run build:full` gera o build com o snapshot inteiro, só para uso local.
- `npm run e2e` (Playwright): abre as 5 abas como mestre e como jogador, desktop e celular, sem erro de console. Rodar depois de `npm run build`.
- CI no GitHub Actions (`.github/workflows/main.yml`): lint, testes, build e e2e a cada push. Resultados: https://github.com/Gabriel-Cervo/valgris-hub/actions
- **Carregamento:** cada aba é um chunk `React.lazy` (`src/lib/module-loaders.ts`), pré-carregado no hover/foco do botão; o mestre recebe o Mapa 3D no ocioso. A abertura baixa só `index` + `react-vendor` + `icons`.
- **PWA:** `vite-plugin-pwa` (manifest, ícones em `public/icons/`, cache offline do app, fontes e versos; modelos 3D entram no cache na primeira abertura do mapa). Tela acesa (Wake Lock) na ficha e no escudo, com botão na barra.
- **Assets:** fontes servidas localmente pelo app (`@fontsource`: Cinzel 600/700/900, Barlow 500/600/700, Barlow Condensed 600/700, IBM Plex Sans 400/500/600 e EB Garamond 400/400i/500/600); versos de carta em WebP com PNG de reserva (`npm run optimize:images`); modelos KayKit comprimidos com Meshopt, 11,9 MB → 4,4 MB, mesmos caminhos (`npm run optimize:models`, idempotente).

### Acesso por tela de boas-vindas (2026-12-11)

- Ao abrir sem papel definido (sem `#gm=`, `?sheet=`, sessão da aba ou escolha lembrada), o app mostra `WelcomeGate` (`src/components/WelcomeGate.tsx`): **Mestre** (senha fixa `DM_PASSWORD = '2001'` em `src/lib/auth.ts`) ou **Jogador** (escolhe uma das fichas; se a ficha tiver PIN, pede o PIN depois).
- "Lembrar neste aparelho" grava a escolha em `localStorage` (`valgris-hub:welcome-choice:v1`). No Supabase, a senha `2001` só libera o Mestre se o aparelho já conhece a chave real (gravada ao abrir o link `#gm=` uma vez ou digitada no campo "Chave do Mestre" que aparece na primeira vez). A senha é só um portão de mesa; a proteção real continua sendo a chave + RLS.
- Na barra, o botão com o nome atual reabre a tela para trocar; o Mestre tem o ícone de chave para Links e PINs (`AccessGate`).
- **e2e local:** o `.env` local aponta para o Supabase, onde o Mestre precisa da chave real. Para rodar os testes, gere o build sem Supabase: `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build && npm run e2e` (o CI já roda assim, sem `.env`). O helper `e2e/helpers.ts` entra como Mestre com `2001`.

### Navegação lateral (2026-12-11)

- **Desktop (≥768px):** a barra do topo saiu. `AppShell` tem um `aside.app-sidebar` fixo à esquerda (248px aberto, 72px recolhido; estado em `localStorage` `valgris-hub:sidebar-collapsed`). Contém marca, módulos (`nav.app-nav` "Módulos da campanha", classe `.side-nav-btn` com fio carmesim), lista "Grupo" (só Mestre; clica e abre a ficha via `requestSheetSelection` em `lib/hotkeys.ts`, que dispara o evento `valgris:select-sheet` ouvido pela `SheetsPage`) e, embaixo, Comandos, Sussurros, Tela acesa, Ver Jogador, Links e PINs, status de sync, quem está jogando (trocar) e Recolher.
- **Celular (<768px):** topo enxuto só com marca e status. Abas embaixo: Fichas, Cartas, Castelo, Mapa 3D e **Mais**, que abre a gaveta "Mais opções" (Escudo DM, Comandos, tela acesa, prévia, links, trocar).
- Alturas de tela cheia usam `--app-top-h` (0 no desktop, 3.5rem + borda no celular) em vez de `3.5rem` fixo.
- Recolhido, os botões ganham `aria-label`; aberto, o nome visível é o nome acessível (axe `label-content-name-mismatch`).

### Sincronização (Supabase)

- Mestre grava por `GmSyncQueue` (`src/lib/gm-sync.ts`): agrupa cliques (400 ms), manda `p_base_revision`; se um jogador gravou no meio, o servidor responde `conflito_de_versao` e a fila relê, reaplica as edições pendentes e tenta de novo. O mestre também ouve o Realtime.
- `meta.revision` sobe a cada escrita no servidor (`bump_campaign_revision`).
- Indicador na barra (`SyncStatusBadge`): Salvo, Salvando, Conectando, Desconectado, Sem internet, Erro ao salvar.
- PIN: 5 erros seguidos bloqueiam a ficha por 5 min (`pin_attempts`); o painel pede 6 dígitos ou mais. `append_roll_log` exige o PIN da ficha.
- `create_campaign`: a primeira é livre; as próximas só com `creation_key` de `app_config` (e `VITE_SUPABASE_CREATION_KEY` no app).
- Links: chave do mestre e PIN vão no fragmento (`#gm=…`, `#pin=…`) e somem da barra de endereço depois de lidos. Links antigos com `?gm=` ainda funcionam.
- **Ao atualizar um Supabase que já existe, rode o `schema.sql` inteiro de novo** (é idempotente e troca as assinaturas das RPCs).

### Atalhos e endereço

- `?aba=fichas|cartas|castelo|mapa|escudo` e `?ficha=<id>` guardam onde se está (F5 não perde o lugar).
- `Alt+1…5` troca de aba, `?` mostra os atalhos, `/` busca carta, `N` nova carta, `+ − 0` zoom do Ateliê, `1 2 3` no Escudo.
- Escudo: **Resumo da sessão** copia e baixa PV/PD, recursos, encontro e rolagens do dia em Markdown para colar em `## 2. Ao Vivo`.

---

## 4. Roadmap Aprovado & Pendências

### Produção (no ar)
- **URL online (Vercel):** `https://valgris-hub.vercel.app` (deploy automático a cada `push` na `main`; Previews protegidos por SSO; Produção pública).
- **Supabase:** `valgris-hub` (`dmzsiihbyzofeepaoibe` · `sa-east-1` São Paulo) com `supabase/schema.sql` aplicado e campanha publicada.

### Próximas funcionalidades aprovadas (alinhadas com mesa presencial)
1. **Barra de Grupo ao Vivo + Retrato Reativo:** tira compacta com os 4 PJs (avatar, PV/PD e condições) + estado visual sutil no retrato (*Machucado ≤50% PV*, *Perturbado* PD baixo, *Morrendo 0 PV*).
2. **Paleta de Comandos Global (`Cmd+K` / `Ctrl+K`) para o Mestre:** busca fuzzy instantânea de criaturas, POIs, cartas, hexes do mapa, alas do Castelo e regras rápidas de OP2 Beta 1.2 (DTs, condições, fases, descanso, Membrana).
3. **Assistente de Descanso & Interlúdio (1 clique) + Condições/Rituais integrados:** modal de descanso (*Acampamento / Abrigo em Valgris / Capela ativa*) recuperando PV/PD/PA, zerando testes de Lesão/Trauma da cena e rolando Dado de Suprimento opcional + avisos/modificadores de condições no rolador + gatilho **"Conjurar"** em Rituais (desconta PD ou *Pagar com a Vida* + rola).
4. **Sussurros Privados & Rolagens Secretas (DM ↔ 1 Jogador):** envio de recado curto privado para 1 PJ específico e pedido de rolagem cega (jogador rola, mas só o DM vê o resultado).
5. **Exportação Bidirecional Pós-Sessão (Hub → Vault Obsidian):** ampliar **Resumo da sessão** no Escudo (incluindo hexes revelados, alas do Castelo, cartas/cargas e estado de PV/PD/pratas pronto para `## 2. Ao Vivo` / `## 3. Pós-Sessão`) + comando CLI `npm run pull:supabase` para puxar o estado vivo do Supabase de volta ao vault.

### Roadmap futuro (deixar registrado, não priorizar agora)
- **Modo TV / Segunda Tela (`?view=display`):** tela limpa só-leitura com botão de Cortina/Tela Calma, atmosfera, mapa 3D focado e faixa de combate.

### Fora de escopo por decisão da mesa presencial (ver Anti-padrões em `DESIGN_SYSTEM.md` §9)
- Handouts digitais, mesa de Tarot digital, mural de pistas digital, SoundPad/áudio embutido, HUD de viagem/régua 3D e relógios públicos/estado qualitativo de inimigos por hora.

### Notas técnicas importantes para o próximo agente
- **Arquivos grandes já divididos (dez/2026):** `SheetFront` virou 6 seções (`SheetHeader`, `SheetMarksSection`, `SheetAttacksSection`, `SheetSkillsSection`, `SheetAbilitiesSection`, `SheetEquipmentSection`) e o `CardsPrintStudio` ganhou `StudioToolbar` e `StudioSidebar` (`studio-shared.ts` guarda tipos e abas). Os maiores que sobraram são `EncounterTrackerTab`, `CastleRadialTree` e `PrintableSheetA4`.
- **Tailwind v3 opacity modifiers:** usar APENAS múltiplos de 5 (`/85`, `/90`, `/95`) ou notação arbitrária `/[0.88]` — `/88` ou `/92` são ignorados silenciosamente pelo Tailwind v3.
- **`manualChunks` em forma de função (`vite.config.ts`):** a forma de objeto colocava React e o helper de preload do Vite dentro do `three-vendor`, e toda página baixava o Three.js. Ao mexer nisso, confira que `dist/index.html` não referencia `three-vendor` nem `supabase-vendor`.
- **CSS cascade (`theme.css`):** nunca colocar regras unlayered de `position` / `z-index` em `.dossier-backdrop > *` ou `.dossier-frame` (sobrescrevem Tailwind `fixed` / `absolute` / `sticky`). Overlays flutuantes sobre `.sheet-dossier` devem usar `createPortal(..., document.body)`.
- **Print CSS (`src/styles/print.css`):** manter `.app-workspace > div:not(.no-print)` e o isolamento entre `PrintableSheetA4` e `.print-only-container` do Ateliê.
- **Convenções do Vault:** ao editar notas no Obsidian `/Users/gabrielcervo/Documents/Obsidian/RPG/Ordem-2`, sempre seguir `/Users/gabrielcervo/Documents/Obsidian/RPG/Ordem-2/AGENTS.md` (não inventar fatos canônicos de sessão, manter segredos em `> [!danger]-`).

---

## 5. Comandos Rápidos

```bash
cd /Users/gabrielcervo/Documents/Projetos/valgris-hub
npm run sync:vault   # re-sincroniza PJs, criaturas, POIs, cards e Castelo do Obsidian
npm run dev          # abre localmente (Vite)
npm run lint         # ESLint (typescript-eslint + react-hooks)
npm test             # 110 testes (10 suites Vitest, inclui o schema SQL no PGlite)
npm run build        # semente pública + tsc + build publicado + check:dist (nada do mestre no pacote)
npm run e2e          # Playwright: 5 abas, mestre e jogador, desktop e celular (depois do build)
npm run build:full   # build com o snapshot completo, só para uso local
npm run optimize:images && npm run optimize:models   # WebP dos versos e Meshopt dos modelos
```
