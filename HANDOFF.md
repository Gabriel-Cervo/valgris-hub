# Handoff — `valgris-hub` (Campanha *França Medieval* · Ordem Paranormal 2)

> **Data:** 2026-12-11  
> **Projeto:** `/Users/gabrielcervo/Documents/Projetos/valgris-hub`  
> **Vault Obsidian (fonte da campanha):** `/Users/gabrielcervo/Documents/Obsidian/RPG/Ordem-2`  
> **Projetos legados preservados como backup (não alterar):**  
> - `/Users/gabrielcervo/Documents/Projetos/hexcrawl-3d`  
> - `/Users/gabrielcervo/Documents/Projetos/valgris-press`

---

## 0. Estado atual (2026-12-11)

- **Visual:** Design System **v5.1 "Zine do Fim", paleta fosca A3** em todo o app: fundo `#14110f`, tinta de papel `#eee4d2`, cor única `--main` por atribuição na ficha (Vigilante `#6bbd7a`, Executor `#d65a6e`, Analista `#5a9ec4`), âmbar `#e8b83c` e rosa-queimado `#d65a6e` fora dela, fontes locais UnifrakturCook + Anton + Special Elite, EB Garamond só nas cartas.  Cartas, versos e folhas de impressão (`CardFace`, `CardBack`, `print.css`, Pocketmod, Tenda, Tabuleiro da base) também migraram para a A3. Guia de cores, quando usar cada componente, prints e como contribuir: [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) (galeria em [`docs/design/`](./docs/design/)); histórico em [`docs/HANDOFF_ZINE.md`](./docs/HANDOFF_ZINE.md), [`docs/HANDOFF_ZINE_FASE2.md`](./docs/HANDOFF_ZINE_FASE2.md) e `docs/archive/` (v4 R3). Regras operacionais para agentes: [`AGENTS.md`](./AGENTS.md).
- **Validação:** lint limpo, **298 testes (32 suites)**, build com `check:dist` verde e e2e com **77 passando** (axe WCAG 2.2 AA e sem rolagem horizontal, desktop e Pixel 7).
- **Legibilidade ajustável (2026-12-12):** botão **Legibilidade** (menu lateral e **Mais** no celular) com texto Padrão/Grande/Maior e contraste Padrão/Alto, por aparelho. Detalhes e limites em `DESIGN_SYSTEM.md` §5.2 (cartas, folhas A4 e rótulos SVG do Castelo não crescem).
- **Banco Supabase (`valgris-hub` / `dmzsiihbyzofeepaoibe`):** `supabase/schema.sql` aplicado em produção. As funcionalidades abaixo **não mudaram o schema**: todo dado novo do Mestre mora em `dm` (JSON), que a visão do jogador zera por inteiro.

### Diário secreto e objetivos pessoais (fase 2, 2026-12-12)

- No **verso da ficha**, só quando quem olha é o jogador dono dela (`features/sheets/PrivateDiarySection.tsx`): anotações (data, título, texto) e objetivos (título, descrição, pendente/concluído).
- **Privado por construção:** gravado só no `localStorage` do aparelho (`lib/private-diary.ts`, chave por campanha e ficha). Não entra no `CampaignState`, no Supabase, no Resumo, no `.md` nem no PDF. Não sincroniza entre aparelhos; limpar o navegador apaga. Quem usar o mesmo aparelho e entrar na mesma ficha consegue ler.

### Funcionalidades do Escudo e do mapa (dez/2026)

Tudo em pt-BR, Zine v5, só do Mestre (nada vai para o build público; `dm-prep-sanitize.test.ts` e `check:dist` cobrem os campos novos).

- **Improviso** (4ª seção do Escudo, tecla `4`, também na gaveta "Mais" e no `Cmd+K`): tabelas roláveis de fábrica, do vault e do Mestre (`src/lib/factory-tables.ts`, `roll-tables.ts`), **NPC na hora**, **Lugar**, **Segredos e Pistas** do caso, **Relógios** privados com presságio sugerido, **Viagem**, **Espólio**, **Recap** e **Atividade**. Diário da sessão em `dm.sessionLog` (`src/lib/session-log.ts`).
- **Obsidian:** bloco ` ```tabela ` (`src/lib/obsidian/tables.ts`), leitura de "Segredos e Pistas Flutuantes" (`obsidian/secrets.ts`), export de tabela/NPC/segredos (`obsidian-exporter.ts`) e `sync:vault` trazendo tudo.
- **Resumo da sessão:** gera pistas descobertas, NPCs, estado dos casos, tabelas fixadas, relógios, viagem, espólio, calendário e hipóteses dos jogadores (`session-summary.ts`).
- **Viagem e calendário:** `src/lib/calendar.ts` (data do mundo, festas, estações) e `travel.ts` (eventos por terreno, clima, 4 vigílias por dia). Painel `features/dm/travel/TravelPanel.tsx` no Improviso e como botão "Viagem" no mapa (só Mestre). "Descanso (+1 dia)" avança a data; o terreno do hex vem do tile ou de `dm.hexRegions`. Sem HUD nem régua para jogadores.
- **Espólio em 1 toque** (`lib/loot.ts`): rola `fab-achados` e entrega prata ao PJ ou ao cofre do Castelo (`castle.silver` e `resources.silver` juntos) ou uma carta de item.
- **Encontro:** `EncounterTrackerTab` virou orquestrador de `features/dm/encounter/*`; agora tem os modos **Combate**, **Perseguição** (limites de PA, fôlego) e **Furtividade** (dados de esconderijo, fase das criaturas), regras de `06 - Sistema/Cenas de Perseguição.md` e `Cenas de Furtividade.md` (`lib/scenes.ts`).
- **Recap público:** `meta.recap` ("Na última sessão…") aparece no verso da ficha; jogadores escrevem `Hipótese: …` nas notas e isso entra no Resumo. `updateCampaign` agora respeita mudanças de `meta` feitas pelo atualizador.
- **Modo TV:** `?view=display` (botão "Tela da mesa" no mapa do Mestre): só leitura, mapa sanitizado, atmosfera e faixa de combate (rodada, fase e nº de oponentes; o Mestre publica em `meta.tableCombat` a cada gravação, então aparece também na TV em outro aparelho), Cortina/Tela Calma em 1 clique ou tecla `C` (`lib/display-view.ts`).
- **Estrelas e Desejos:** "Encerrar sessão" no Escudo pede a cada PJ uma estrela e um desejo (`lib/session-feedback.ts`); o jogador responde no celular e o Mestre lê junto no diálogo e no Resumo da sessão. Usa o canal privado dos sussurros (pedido `blind_roll` com `skillHint` `estrela-desejo`; resposta em `blindRollResult`), sem mudar o schema. Janela de 16 h.
- **Atividade por PJ:** rolagens, acertos, críticos, descansos, marcas, itens e prata (`lib/pc-activity.ts`). Cada descanso aplicado entra em `rollHistory` com `kind: 'rest'` (fora das estatísticas de rolagem) e aparece também no histórico de rolagens.
- **Interlúdios** (abas do assistente de descanso, `sheets/InterludePanel.tsx` + `utils/interlude.ts`): **Fogueira** (1d4 de tema, +1d4 PD ou +d4 anotado em `prepAdvantage`) e **Tempo no Castelo** (6 atividades; Superar lesão e Treinar perícia movem relógios da ficha; Fabricar/consertar rola contra DT). Homebrew do vault. Os limites de 1× por viagem/abrigo e 1 atividade por fase não são controlados pelo app.

---

- **NPCs e Linha do Tempo (só leitura):** abas `npcs` e `linha-do-tempo` do Escudo (teclas 5 e 6), em `dm.npcs` / `dm.timeline`. Leitor em `src/lib/obsidian/chronicle.ts`; convenção em [`docs/vault-npcs-e-linha-do-tempo.md`](./docs/vault-npcs-e-linha-do-tempo.md). A aba NPCs tem a visão **Relações**. Público por padrão: nada; só o callout `[!quote] Na última sessão` vira `meta.vaultRecap` (`src/lib/recap.ts` escolhe entre ele e o recap escrito no app). `meta` já passa pelo `sanitize_campaign_data`, sem migração no Supabase.

### Ferramentas e Improviso no menu (2026-12-12)

- O **Escudo DM** passou a se chamar **Ferramentas** em toda a interface (menu, gaveta Mais, Cmd+K, atalhos). O endereço continua `?aba=escudo` para não quebrar links salvos.
- **Improviso** virou subitem das Ferramentas no menu lateral (`.side-sub-btn`) e saiu das abas do cabeçalho; a tecla `4` e a gaveta **Mais** no celular ainda abrem. As Ferramentas avisam a sub-aba visível pelo evento `DM_SUBTAB_CHANGED_EVENT` (`lib/hotkeys.ts`).
- **Tabelas por tipo:** `tableType` / `groupTablesByType` em `lib/factory-tables.ts` dão rótulo e ordem às categorias (Clima, NPC + Reação, Nomes, Viagem, Lugares, Complicações paranormais, Rumores, Ganchos, Presságios, Espólio, Oráculo; categorias novas do Mestre depois, "Outras" por último). A lista agrupa com cabeçalho e o seletor **Tipo** filtra.
- **Pontos das sessões 1 e 2:** os 16 pontos de *A Canção da Montanha* e *O Castelo Sem Nome* ficaram `esgotado` no vault (frontmatter e `statblock`), que é a fonte: o `push:vault` sobrescreve o estado marcado só no app.
- **Prettier:** `.prettierrc.json` (aspas simples, `es5`, 100 colunas) e `.prettierignore`; o código antigo ainda não foi formatado (veja `AGENTS.md`).

### Menu lateral: Acessos, grupos recolhíveis e Buscar (2026-12-12)

- **Acessos** (só Mestre, também na prévia de jogador) agrupa **Sussurros**, **Links e PINs** e **Ver Jogador / Voltar DM** como subitens (`.side-sub-btn`). O cabeçalho do grupo é o próprio botão de mostrar/esconder.
- **Fichas** e **Ferramentas** ganharam a seta `.side-group-toggle` ("Subitens de …", `aria-expanded`) que esconde a lista de personagens e o Improviso. O que ficou fechado é lembrado por aparelho (`valgris-hub:sidebar-groups-closed:v1`); com o menu recolhido a seta some e vale o último estado.
- **Sync** só aparece quando há problema (sem internet, erro ao salvar, desconectado): `SyncStatusBadge` com `problemsOnly`, no menu e no topo do celular. A região ao vivo fica montada e vazia para o leitor de tela anunciar o erro.
- **Comandos** virou **Buscar** (menu, gaveta Mais, lista de atalhos e título do diálogo); **Mapa 3D** virou **Mapa** no menu, nas abas do celular, na busca e nos atalhos. O Resumo da sessão em `.md` mantém o título "Mapa 3D dos Vosges".
- **Correção na busca:** clicar numa categoria devolvia o foco ao botão da aba, então Enter reativava a aba (volta ao 1º resultado) em vez de abrir o item; agora o foco volta ao campo. E o destaque só segue o mouse quando ele se move de verdade (`pointermove`), não quando a lista rola sob o cursor parado. Coberto por `e2e/sidebar.spec.ts`.

### Ficha: barras de dons, seções recolhíveis e zonas de cor (2026-12-12)

- **Dons com barra de espaços** (ex.: Ímpeto, 5): `AbilityEntry.trackMax` (estrutural; o Mestre define em **Novo dom → Espaços** ou no campo *barra* do dom aberto; o vault lê "N espaços" do nome, ex. `Ímpeto (Perfil — 5 espaços)`, e o export devolve). O preenchimento fica em `cardChargesUsed['dom:<id>']`, que o RPC do jogador já aceita: **sem mudança no Supabase**. A barra fica sempre à vista com clique por quadrado, **+1**, **Usar** e **Apagar**; a folha A4 imprime os quadrados vazados. Regras em `src/lib/ability-track.ts`; o Resumo da sessão ignora as chaves `dom:`.
- **Ataques** ganhou etiqueta "ataques" e, como o **alforge**, mostra/esconde pela seta (lembrado por aparelho em `valgris-hub:zine:collapsed:v1`). Pavor e DT continuam à vista.
- **Alforge sem a descrição geral:** o texto livre `equipmentNotes` (linha "Equipamento de combate" do vault) e o botão Notas saíram da ficha; o campo segue no tipo, no `.md` e no vault.
- **Zonas de cor** (`DESIGN_SYSTEM.md` §3.7): Vida rosa, Ataques papel, Alforge âmbar; o resto em `--main`. Também corrigiu `--main-wash`, que na ficha herdava o âmbar da raiz.

### Próxima sessão (2026-12-12)

Data em `meta.nextSession` (pública), presença em `sheets[].nextSessionRsvp` (`src/lib/next-session.ts`, `components/NextSessionCard.tsx`). Cartão no topo das Fichas e aviso na tela de boas-vindas; sem lembrete PWA (não há servidor de push). No Supabase, a presença usa `supabase/migrations-2026-12-12-presenca-na-sessao.sql` (aplicada em produção em 2026-12-12).

---

## 1. Objetivo e Decisões Fechadas (entrevista `/grill-me`)

App web único unificado em **React 18 + Vite 6 + TypeScript + Tailwind 3 + Three.js/R3F + Supabase** que centraliza a campanha *França Medieval* (Ordem Paranormal 2 — Playtest Beta 1.2 + Homebrews do vault):

1. **Arquitetura unificada:** absorve e adapta `hexcrawl-3d` e `valgris-press` como páginas nativas dentro de `valgris-hub`, compartilhando estado, autenticação/papéis e tema.
2. **Persistência, Sync e Anti-Spoiler:** **Supabase Realtime** com acesso zero-cadastro por **Link/PIN por Jogador** + **Chave Secreta do DM**, mais **Modo Local** (`localStorage` + `BroadcastChannel`) de fallback automático. Proteção anti-spoiler real no banco via **RLS + RPCs `security definer`** (`supabase/schema.sql`) espelhada no cliente em `src/lib/sanitize.ts`.
3. **Fichas de Personagens (OP2 Beta 1.2 + Homebrews):** inspirada funcionalmente em `dossie.cildum.workers.dev`, focada 100% em OP2 Beta 1.2 (`Físico / Mente / Emoção` em `d4–d20`, `PV / PD / PA`, 20 Perícias + Aptidões, Habilidades, Rituais, Equipamento + Cartas vinculadas com cargas interativas, Relações, Rolador 2D com `RA / RB` + Histórico ao vivo, Dado de Pavor, Lesões/Traumas, edição inline e **exportação PDF A4** limpa em 2 páginas).
4. **Identidade Visual — *Zine do Fim (`v5.1`, paleta A3)*:**
   - Especificação completa em [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) (**leitura obrigatória** antes de alterar qualquer UI) e referências de UX em [`docs/skills-taste-digest.md`](./docs/skills-taste-digest.md). O protótipo `docs/prototypes/ficha-r3.dc.html` é só histórico da v4.
   - **Regras invioláveis:** fundo `#14110f` chapado, raio `0`, sombras duras sem blur, cor única `--main` dentro da ficha, âmbar `#e8b83c` + rosa `#d65a6e` fora dela, texto sobre cor chapada sempre `#14110f`, Anton em caixa alta nos controles, sem `font-bold` nem `transition-all`, tokens `z-*` em vez de hex solto.
5. **Obsidian Sync Híbrido:** CLI `npm run sync:vault` (`scripts/sync-vault.ts` → `src/data/vault-snapshot.json`) + importação/exportação de arquivos `.md` e blocos `statblock`/`card` direto na tela do DM (`src/lib/obsidian-parser.ts`, `src/lib/obsidian-exporter.ts`).
6. **Castelo de Valgris (Árvore Radial):** diagrama radial SVG em blocos de papel colado (Zine A3: ativo âmbar, disponível com borda papel, trancado tracejado) sobre `#14110f` com **3 estados (`locked / available / active`)** + barra plana da Base (Pratas, Atenção `0/6`, Dado de Suprimento) + drawer de edição do DM. Na visão de Jogador, nós `locked` mostram **exclusivamente `"Necessário desbloquear"`** (sanitizado também no servidor).
7. **Cartas & Ateliê (`Valgris Press`):** Jogadores veem galeria filtrável (*Minhas Cartas*, *Grupo*, *Itens*, *Condições*, *Rituais*, *Boatos e Alas*) com flip de versos reais (`/assets/card-backs/*.png`) e cargas `○ ○ ○` sincronizadas com a ficha; DM alterna para o **Ateliê & Impressão A4** completo (5 módulos, 30 ícones, atribuição a PJ/Grupo, visibilidade `public`/`dm_only`, colar/copiar ```` ```card ```` e impressão A4 `Só Frente / Gutter Fold / Duplex`).
8. **Mapa 3D (`Hexcrawl 3D`):** cena Three.js/R3F carregada via `React.lazy` com 456 arquivos KayKit em `public/models/kaykit/`, `vosges-map.json` (61 hexes), Fog of War em 4 estados, peão do grupo, atmosferas (*Sol / Yule / Crepúsculo*) e controles restritos ao DM.
9. **Escudo Tático do DM (exclusivo DM):** Bestiário (`OP2 - Criatura*`), Desafios/POIs (`OP2 - Ponto de Interesse` com checklist de pistas por DT e Contexto do Mestre recolhido), **Rastreador de Encontro** (4 PJs sincronizados ao vivo + oponentes + 3 Fases de Combate do OP2 Beta 1.2 + Membrana + Contagem Regressiva) e painel de Import/Export `.md` + PINs dos jogadores.

---

## 2. Mapa de Arquivos Principais

| Caminho | Responsabilidade |
|---|---|
| `DESIGN_SYSTEM.md` | Sistema de design v5.1 *"Zine do Fim"* / paleta A3: tokens, guia de cores, componentes, prints, como contribuir (v4 R3 em `docs/archive/`) |
| `AGENTS.md` | Regras operacionais para agentes de IA e contribuidores (design, testes, segredos do Mestre, git) |
| `docs/design/` | Prints de referência da paleta A3 (ficha, castelo, escudo, improviso, mapa, modo TV, carta) |
| `docs/prototypes/` | Protótipos históricos (`ficha-r3` da v4; `zine/` na paleta vívida antiga: valem para layout, não para cor; `zine/matte/` compara as paletas, A3 aprovada) |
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
| `src/__tests__/` | 18 suites Vitest (sanitize, obsidian-sync, hexcrawl, castle, sheets, dm, cards, improv, roll-tables, scenes, travel-calendar, display-view, session-summary, public-build, gm-sync, schema-sql, entre outras) |
| `e2e/` | Teste de fumaça Playwright |
| `scripts/` | `sync-vault`, `build-public-seed`, `check-public-dist`, `optimize-card-backs`, `compress-models`, `build-icons` |

---

## 3. Estado Atual e Validação (100% Verde, dez/2026)

- `npm run lint` (ESLint + react-hooks): **0 erros, 0 avisos**. `npx tsc --noEmit`: **0 erros**.
- `npm test`: **31 suites, 293 testes**. Inclui `schema-sql.test.ts`, que roda o `supabase/schema.sql` de verdade num Postgres em memória (PGlite) e testa PIN com bloqueio, conflito de versão, `append_roll_log` com PIN e `create_campaign` com `creation_key`.
- `npm run build` = semente pública + tsc + `vite build --mode public` + `check:dist`. **O pacote publicado não leva nada do mestre**: usa `src/data/public-seed.json` (gerado por `npm run seed:public`) no lugar do snapshot completo, e o `check:dist` falha se algum dos 340 trechos só do mestre aparecer em `dist/`. `npm run build:full` gera o build com o snapshot inteiro, só para uso local.
- `npm run e2e` (Playwright): abre as 5 abas como mestre e como jogador, desktop e celular, sem erro de console. Rodar depois de `npm run build`.
- CI no GitHub Actions (`.github/workflows/main.yml`): lint, testes, build e e2e a cada push. Resultados: https://github.com/Gabriel-Cervo/valgris-hub/actions
- **Carregamento:** cada aba é um chunk `React.lazy` (`src/lib/module-loaders.ts`), pré-carregado no hover/foco do botão; o mestre recebe o Mapa 3D no ocioso. A abertura baixa só `index` + `react-vendor` + `icons`.
- **PWA:** `vite-plugin-pwa` (manifest, ícones em `public/icons/`, cache offline do app, fontes e versos; modelos 3D entram no cache na primeira abertura do mapa). Tela acesa (Wake Lock) na ficha e no escudo, com botão na barra.
- **Assets:** fontes servidas localmente pelo app (`@fontsource`: UnifrakturCook, Anton, Special Elite e EB Garamond); versos de carta em WebP com PNG de reserva (`npm run optimize:images`); modelos KayKit comprimidos com Meshopt, 11,9 MB → 4,4 MB, mesmos caminhos (`npm run optimize:models`, idempotente).

### Acesso por tela de boas-vindas (2026-12-11)

- Ao abrir sem papel definido (sem `#gm=`, `?sheet=`, sessão da aba ou escolha lembrada), o app mostra `WelcomeGate` (`src/components/WelcomeGate.tsx`): **Mestre** (senha fixa `DM_PASSWORD = '2001'` em `src/lib/auth.ts`) ou **Jogador** (escolhe uma das fichas; se a ficha tiver PIN, pede o PIN depois).
- "Lembrar neste aparelho" grava a escolha em `localStorage` (`valgris-hub:welcome-choice:v1`). No Supabase, a senha `2001` só libera o Mestre se o aparelho já conhece a chave real (gravada ao abrir o link `#gm=` uma vez ou digitada no campo "Chave do Mestre" que aparece na primeira vez). A senha é só um portão de mesa; a proteção real continua sendo a chave + RLS.
- Na barra, o botão com o nome atual reabre a tela para trocar; o Mestre tem o ícone de chave para Links e PINs (`AccessGate`).
- **e2e local:** o `.env` local aponta para o Supabase, onde o Mestre precisa da chave real. Para rodar os testes, gere o build sem Supabase: `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build && npm run e2e` (o CI já roda assim, sem `.env`). O helper `e2e/helpers.ts` entra como Mestre com `2001`.

### Navegação lateral (2026-12-11)

- **Desktop (≥768px):** a barra do topo saiu. `AppShell` tem um `aside.app-sidebar` fixo à esquerda (248px aberto, 72px recolhido; estado em `localStorage` `valgris-hub:sidebar-collapsed`). Contém marca, módulos (`nav.app-nav` "Módulos da campanha", classe `.side-nav-btn` com fio na cor do módulo), lista "Grupo" (só Mestre; clica e abre a ficha via `requestSheetSelection` em `lib/hotkeys.ts`, que dispara o evento `valgris:select-sheet` ouvido pela `SheetsPage`) o grupo **Acessos** (Sussurros, Links e PINs, Ver Jogador) e, embaixo, Buscar, Tela acesa, Legibilidade, aviso de sync (só com problema), quem está jogando (trocar) e Recolher.
- **Celular (<768px):** topo enxuto só com marca e status. Abas embaixo: Fichas, Cartas, Castelo, Mapa e **Mais**, que abre a gaveta "Mais opções" (Ferramentas, Improviso, Buscar, tela acesa, prévia, links, legibilidade, trocar).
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

### Funcionalidades aprovadas já entregues (alinhadas com mesa presencial)
1. **Barra de Grupo ao Vivo + Retrato Reativo:** tira compacta com os 4 PJs (avatar, PV/PD e condições) + estado visual sutil no retrato (*Machucado ≤50% PV*, *Perturbado* PD baixo, *Morrendo 0 PV*).
2. **Paleta de Comandos Global (`Cmd+K` / `Ctrl+K`) para o Mestre:** busca fuzzy instantânea de criaturas, POIs, cartas, hexes do mapa, alas do Castelo e regras rápidas de OP2 Beta 1.2 (DTs, condições, fases, descanso, Membrana).
3. **Assistente de Descanso & Interlúdio (1 clique) + Condições/Rituais integrados:** modal de descanso (*Acampamento / Abrigo em Valgris / Capela ativa*) recuperando PV/PD/PA, zerando testes de Lesão/Trauma da cena e rolando Dado de Suprimento opcional + avisos/modificadores de condições no rolador + gatilho **"Conjurar"** em Rituais (desconta PD ou *Pagar com a Vida* + rola).
4. **Sussurros Privados & Rolagens Secretas (DM ↔ 1 Jogador):** envio de recado curto privado para 1 PJ específico e pedido de rolagem cega (jogador rola, mas só o DM vê o resultado).
5. **Exportação Bidirecional Pós-Sessão (Hub → Vault Obsidian):** ampliar **Resumo da sessão** no Escudo (incluindo hexes revelados, alas do Castelo, cartas/cargas e estado de PV/PD/pratas pronto para `## 2. Ao Vivo` / `## 3. Pós-Sessão`) + comando CLI `npm run pull:supabase` para puxar o estado vivo do Supabase de volta ao vault.

### Roadmap futuro
- Nada priorizado: o Modo TV já foi entregue (seção 0).

### Fora de escopo por decisão da mesa presencial (ver Anti-padrões em `DESIGN_SYSTEM.md` §12)
- Handouts digitais, mesa de Tarot digital, mural de pistas digital, SoundPad/áudio embutido, HUD de viagem/régua 3D e relógios públicos/estado qualitativo de inimigos por hora.

### Notas técnicas importantes para o próximo agente
- **Arquivos grandes já divididos (dez/2026):** `SheetFront` virou 6 seções (`SheetHeader`, `SheetMarksSection`, `SheetAttacksSection`, `SheetSkillsSection`, `SheetAbilitiesSection`, `SheetEquipmentSection`) e o `CardsPrintStudio` ganhou `StudioToolbar` e `StudioSidebar` (`studio-shared.ts` guarda tipos e abas). Os maiores que sobraram são `CastleRadialTree` e `PrintableSheetA4` (o `EncounterTrackerTab` já foi dividido).
- **Store (dez/2026):** o `CampaignProvider` fala só com `CampaignRepository` (`src/lib/campaign-repository.ts`: `localRepository` e `supabaseRepository`; `resolveRepository(session)` é o único ponto que escolhe). O contexto foi dividido: `useCampaignState()` (muda) e `useCampaignActions()` (identidade estável); `useCampaign()` segue existindo (junta os dois). Testes: `campaign-store.test.ts` (provider com Supabase falso, renderizador sem DOM em `__tests__/helpers/render-hook.ts`) e `campaign-repository.test.ts`. Em testes com `vi.spyOn`, espione os três hooks.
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
npm test             # 293 testes (31 suites Vitest, inclui o schema SQL no PGlite)
npm run build        # semente pública + tsc + build publicado + check:dist (nada do mestre no pacote)
npm run e2e          # Playwright: 5 abas, mestre e jogador, desktop e celular (depois do build)
npm run build:full   # build com o snapshot completo, só para uso local
npm run optimize:images && npm run optimize:models   # WebP dos versos e Meshopt dos modelos
```
