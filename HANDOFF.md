# Handoff — `valgris-hub` (Campanha *França Medieval* · Ordem Paranormal 2)

> **Data:** 2026-12-11  
> **Projeto:** `/Users/gabrielcervo/Documents/Projetos/valgris-hub`  
> **Vault Obsidian (fonte da campanha):** `/Users/gabrielcervo/Documents/Obsidian/RPG/Ordem-2`  
> **Projetos legados preservados como backup (não alterar):**  
> - `/Users/gabrielcervo/Documents/Projetos/hexcrawl-3d`  
> - `/Users/gabrielcervo/Documents/Projetos/valgris-press`

---

## 0. PRÓXIMA TAREFA: aplicar o design system "R3" no app inteiro (aprovado em 2026-12-11)

O usuário revisou protótipos e **aprovou a direção "R3 · Referência mais leve"**, derivada do dossiê de referência `https://dossie.cildum.workers.dev/` (ficha da Rhiona). Ela **substitui a v3 "Dossiê Gravado"** que está no ar hoje (commit `7338319`). A tarefa é reescrever `DESIGN_SYSTEM.md` como **v4 "R3"** e aplicar em **todas** as telas (Fichas, Cartas, Castelo, Mapa 3D, Escudo).

- **Fonte da verdade visual:** [`docs/prototypes/ficha-r3.dc.html`](./docs/prototypes/ficha-r3.dc.html) (código do protótipo aprovado; HTML + uma classe JS com os dados de exemplo do Louis). Canvas com todas as rodadas (privado do usuário): https://claude.ai/artifact/4wL7MiVpMM29pDe8pCUk47 — linha de baixo, artboard R3. As rodadas A/B/C e R1/R2 foram **descartadas**.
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

### Como aplicar (sugestão)
1. Reescrever `DESIGN_SYSTEM.md` como v4 com a tabela acima, mantendo as regras ainda válidas da v3 (3 alturas de controle `ctl-*`, margem de página única, `tabular-nums`, piso de 13px na UI — o rótulo de atributo nas perícias a 12px é exceção a decidir com o usuário).
2. Adicionar as fontes Barlow / Barlow Condensed / EB Garamond via `@fontsource` (o app não baixa fontes do Google).
3. Reescrever a Ficha (`src/features/sheets/*`) primeiro; depois levar fitas, névoa e botões para Cartas, Castelo, Escudo e HUD do Mapa.
4. As cartas de item já existem no app (cartas vinculadas ao equipamento): o popover deve usar o componente de face de carta real (`InteractiveCardTile`/face de `CardsPage`), não um desenho novo.
5. Rodar `npm run lint`, `npm test`, `npm run build`, `npx playwright test` (axe WCAG 2.2 AA e sem rolagem horizontal em 1280px e no Pixel 7) antes de subir. Comparação visual de como a v3 ficou: `docs/prototypes/v3-antes-depois.png`.

**Pendência fora do app:** o usuário precisa rodar o `supabase/schema.sql` de novo no Supabase (o retrato do PJ entrou na RPC `apply_player_sheet_patch`).

---

## 1. Objetivo e Decisões Fechadas (entrevista `/grill-me`)

App web único unificado em **React 18 + Vite 6 + TypeScript + Tailwind 3 + Three.js/R3F + Supabase** que centraliza a campanha *França Medieval* (Ordem Paranormal 2 — Playtest Beta 1.2 + Homebrews do vault):

1. **Arquitetura unificada:** absorve e adapta `hexcrawl-3d` e `valgris-press` como páginas nativas dentro de `valgris-hub`, compartilhando estado, autenticação/papéis e tema.
2. **Persistência, Sync e Anti-Spoiler:** **Supabase Realtime** com acesso zero-cadastro por **Link/PIN por Jogador** + **Chave Secreta do DM**, mais **Modo Local** (`localStorage` + `BroadcastChannel`) de fallback automático. Proteção anti-spoiler real no banco via **RLS + RPCs `security definer`** (`supabase/schema.sql`) espelhada no cliente em `src/lib/sanitize.ts`.
3. **Fichas de Personagens (OP2 Beta 1.2 + Homebrews):** inspirada funcionalmente em `dossie.cildum.workers.dev`, focada 100% em OP2 Beta 1.2 (`Físico / Mente / Emoção` em `d4–d20`, `PV / PD / PA`, 20 Perícias + Aptidões, Habilidades, Rituais, Equipamento + Cartas vinculadas com cargas interativas, Relações, Rolador 2D com `RA / RB` + Histórico ao vivo, Dado de Pavor, Lesões/Traumas, edição inline e **exportação PDF A4** limpa em 2 páginas).
4. **Identidade Visual — *Dossiê de Ferro e Lacre (`v2.0`)*:**
   - Após feedback do usuário de que a v1 tinha "cara de IA", foi feito redesign completo baseado em:
     - Skills estudadas em [`docs/skills-taste-digest.md`](./docs/skills-taste-digest.md) (`Leonxlnx/taste-skill`, `emilkowalski/skills`, `vercel-labs/agent-skills`).
     - Identidades visuais de **Ordem Paranormal 2**, **A Vigília** e **Hexatombe** + a foto de referência da árvore radial de upgrades (obsidiana + filigrana azul-real + ícones gravados em branco).
     - Especificação completa em [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) (v3 "Dossiê Gravado"; v2 arquivada em `docs/design-system-v2.md`) (**leitura obrigatória** antes de alterar qualquer UI).
   - **Regras invioláveis da UI:** 90–95% preto-tinta obsidiana quente (`#09080A` / `#0E0D10` / `#151418`, proibido azul-slate SaaS), marfim-osso (`#ECE6DA`), fios `1px` e cantos secos `0–3px` (proibido `rounded-xl`/`rounded-2xl`, cards aninhados, pílulas decorativas e glows em repouso), **Lacre Carmesim (`#B5262E`)** como único acento global plano (no máx. 1 CTA primário por tela), **Azul-Real (`#2864E6`)** reservado à Árvore do Castelo / `PD` / *Energia*, **Latão (`#C49B48`)** para *Conhecimento* / Prata / selos DM, tipografia exclusiva **`Cormorant Garamond`** (*sentence case*) + **`IBM Plex Sans`** (`tabular-nums`, mínimo `13px`), e `0ms` nas ações de alta frequência (`PV/PD`, abas, fases).
5. **Obsidian Sync Híbrido:** CLI `npm run sync:vault` (`scripts/sync-vault.ts` → `src/data/vault-snapshot.json`) + importação/exportação de arquivos `.md` e blocos `statblock`/`card` direto na tela do DM (`src/lib/obsidian-parser.ts`, `src/lib/obsidian-exporter.ts`).
6. **Castelo de Valgris (Árvore Radial):** diagrama radial SVG de filigrana azul-real em 2 camadas barrocas sobre `#060608` com **3 estados (`locked / available / active`)** + barra plana da Base (Pratas, Atenção `0/6`, Dado de Suprimento) + drawer de edição do DM. Na visão de Jogador, nós `locked` mostram **exclusivamente `"Necessário desbloquear"`** (sanitizado também no servidor).
7. **Cartas & Ateliê (`Valgris Press`):** Jogadores veem galeria filtrável (*Minhas Cartas*, *Grupo*, *Itens*, *Condições*, *Rituais*, *Boatos e Alas*) com flip de versos reais (`/assets/card-backs/*.png`) e cargas `○ ○ ○` sincronizadas com a ficha; DM alterna para o **Ateliê & Impressão A4** completo (5 módulos, 30 ícones, atribuição a PJ/Grupo, visibilidade `public`/`dm_only`, colar/copiar ```` ```card ```` e impressão A4 `Só Frente / Gutter Fold / Duplex`).
8. **Mapa 3D (`Hexcrawl 3D`):** cena Three.js/R3F carregada via `React.lazy` com 456 arquivos KayKit em `public/models/kaykit/`, `vosges-map.json` (61 hexes), Fog of War em 4 estados, peão do grupo, atmosferas (*Sol / Yule / Crepúsculo*) e controles restritos ao DM.
9. **Escudo Tático do DM (exclusivo DM):** Bestiário (`OP2 - Criatura*`), Desafios/POIs (`OP2 - Ponto de Interesse` com checklist de pistas por DT e Contexto do Mestre recolhido), **Rastreador de Encontro** (4 PJs sincronizados ao vivo + oponentes + 3 Fases de Combate do OP2 Beta 1.2 + Membrana + Contagem Regressiva) e painel de Import/Export `.md` + PINs dos jogadores.

---

## 2. Mapa de Arquivos Principais

| Caminho | Responsabilidade |
|---|---|
| `DESIGN_SYSTEM.md` | Sistema de design v3 *Dossiê Gravado* (no ar; **será substituído pela v4 "R3"**, ver seção 0) |
| `docs/prototypes/ficha-r3.dc.html` | Protótipo aprovado da ficha (fonte da verdade visual da v4) |
| `docs/skills-taste-digest.md` | Digest de `taste-skill`, `emilkowalski/skills` e `vercel-labs/agent-skills` |
| `README.md` | Guia de setup local, `sync:vault`, `.env` e deploy Supabase + Vercel |
| `supabase/schema.sql` | Schema idempotente com RLS + RPCs anti-spoiler + Realtime |
| `scripts/sync-vault.ts` | CLI `npm run sync:vault` que extrai PJs, criaturas, POIs, cards e Castelo do vault |
| `src/data/vault-snapshot.json` | Snapshot real do vault (4 PJs, 7 criaturas, 16 POIs, 87 cards, 12 nós do Castelo, 22 Arcanos) |
| `src/types/` | Tipos canônicos (`campaign`, `sheet`, `cards`, `castle`, `hexcrawl`, `dm`) |
| `src/lib/` | `store.ts`, `supabase.ts`, `auth.ts`, `sanitize.ts`, `op2-rules.ts`, `obsidian-parser.ts` (barril de `obsidian/`), `obsidian-exporter.ts`, `seed-campaign.ts` (dev/testes), `seed-public.ts` (build publicado), `gm-sync.ts`, `hotkeys.ts`, `module-loaders.ts`, `useWakeLock.ts` |
| `src/styles/` | `theme.css` (tokens v2.0 + `.dossier-*`) e `print.css` (isolamento A4 para Ficha 2pp e Ateliê 4pp) |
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
- `npm test`: **10 suites, 109 testes**. Inclui `schema-sql.test.ts`, que roda o `supabase/schema.sql` de verdade num Postgres em memória (PGlite) e testa PIN com bloqueio, conflito de versão, `append_roll_log` com PIN e `create_campaign` com `creation_key`.
- `npm run build` = semente pública + tsc + `vite build --mode public` + `check:dist`. **O pacote publicado não leva nada do mestre**: usa `src/data/public-seed.json` (gerado por `npm run seed:public`) no lugar do snapshot completo, e o `check:dist` falha se algum dos 340 trechos só do mestre aparecer em `dist/`. `npm run build:full` gera o build com o snapshot inteiro, só para uso local.
- `npm run e2e` (Playwright): abre as 5 abas como mestre e como jogador, desktop e celular, sem erro de console. Rodar depois de `npm run build`.
- CI no GitHub Actions (`.github/workflows/main.yml`): lint, testes, build e e2e a cada push. Resultados: https://github.com/Gabriel-Cervo/valgris-hub/actions
- **Carregamento:** cada aba é um chunk `React.lazy` (`src/lib/module-loaders.ts`), pré-carregado no hover/foco do botão; o mestre recebe o Mapa 3D no ocioso. A abertura baixa só `index` + `react-vendor` + `icons`.
- **PWA:** `vite-plugin-pwa` (manifest, ícones em `public/icons/`, cache offline do app, fontes e versos; modelos 3D entram no cache na primeira abertura do mapa). Tela acesa (Wake Lock) na ficha e no escudo, com botão na barra.
- **Assets:** fontes servidas pelo app (`@fontsource`, Cormorant 500/600 e Plex 400/500); versos de carta em WebP com PNG de reserva (`npm run optimize:images`); modelos KayKit comprimidos com Meshopt, 11,9 MB → 4,4 MB, mesmos caminhos (`npm run optimize:models`, idempotente).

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

## 4. Próximos Passos Prováveis (a pedido do usuário)

1. **Revisão interativa pelo usuário:** rodar `npm run dev` e ajustar eventuais detalhes visuais ou de UX que o usuário notar ao usar o app ao vivo.
2. **Deploy online (Supabase + Vercel):** *(repositório GitHub privado já criado: `https://github.com/Gabriel-Cervo/valgris-hub`; nota `00 - Painel/Valgris Hub.md` já criada no vault com os links locais e a tabela a preencher)*
   - Criar projeto no Supabase, executar `supabase/schema.sql`, configurar `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (`.env` / Vercel).
   - Conectar o repositório à Vercel (build: `npm run build`, saída `dist/`).
   - Depois de publicar, preencher a tabela recolhida da nota `00 - Painel/Valgris Hub.md` com os links (formato `#gm=` / `#pin=`).
4. **Arquivos grandes já divididos (dez/2026):** `SheetFront` virou 6 seções (`SheetHeader`, `SheetMarksSection`, `SheetAttacksSection`, `SheetSkillsSection`, `SheetAbilitiesSection`, `SheetEquipmentSection`) e o `CardsPrintStudio` ganhou `StudioToolbar` e `StudioSidebar` (`studio-shared.ts` guarda tipos e abas). Os maiores que sobraram são `EncounterTrackerTab` (~970), `CastleRadialTree` (~890) e `PrintableSheetA4` (~860).
3. **Cuidados técnicos importantes para o próximo agente:**
   - **Tailwind v3 opacity modifiers:** usar APENAS múltiplos de 5 (`/85`, `/90`, `/95`) ou notação arbitrária `/[0.88]` — `/88` ou `/92` são ignorados silenciosamente pelo Tailwind v3.
   - **`manualChunks` em forma de função (`vite.config.ts`):** a forma de objeto colocava React e o helper de preload do Vite dentro do `three-vendor`, e toda página baixava o Three.js. Ao mexer nisso, confira que `dist/index.html` não referencia `three-vendor` nem `supabase-vendor`.
   - **Print CSS (`src/styles/print.css`):** manter `.app-workspace > div:not(.no-print)` e o isolamento entre `PrintableSheetA4` e `.print-only-container` do Ateliê.
   - **Convenções do Vault:** ao editar notas no Obsidian `/Users/gabrielcervo/Documents/Obsidian/RPG/Ordem-2`, sempre seguir `/Users/gabrielcervo/Documents/Obsidian/RPG/Ordem-2/AGENTS.md` (não inventar fatos canônicos de sessão, manter segredos em `> [!danger]-`).

---

## 5. Comandos Rápidos

```bash
cd /Users/gabrielcervo/Documents/Projetos/valgris-hub
npm run sync:vault   # re-sincroniza PJs, criaturas, POIs, cards e Castelo do Obsidian
npm run dev          # abre localmente (Vite)
npm run lint         # ESLint (typescript-eslint + react-hooks)
npm test             # 109 testes (10 suites Vitest, inclui o schema SQL no PGlite)
npm run build        # semente pública + tsc + build publicado + check:dist (nada do mestre no pacote)
npm run e2e          # Playwright: 5 abas, mestre e jogador, desktop e celular (depois do build)
npm run build:full   # build com o snapshot completo, só para uso local
npm run optimize:images && npm run optimize:models   # WebP dos versos e Meshopt dos modelos
```
