# Valgris Hub

App web da mesa da campanha **França Medieval** (Ordem Paranormal 2, Playtest Beta 1.2 + homebrews). Reúne fichas, cartas e Ateliê de impressão, Castelo de Valgris, Mapa 3D e Escudo do Mestre num só lugar, alimentado pelo vault Obsidian em `/Users/gabrielcervo/Documents/Obsidian/RPG/Ordem-2`.

- **Produção:** https://valgris-hub.vercel.app (deploy automático a cada push na `main`)
- **Supabase:** projeto `valgris-hub` (`dmzsiihbyzofeepaoibe`, região `sa-east-1`)
- **CI:** https://github.com/Gabriel-Cervo/valgris-hub/actions (lint, testes, build e e2e a cada push)

> Antes de mexer no app, leia [`HANDOFF.md`](HANDOFF.md) (estado, decisões e notas técnicas), [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) (sistema visual v5.1 "Zine do Fim", paleta A3: guia de cores, componentes e prints; obrigatório para qualquer UI), [`AGENTS.md`](AGENTS.md) (regras para agentes e contribuidores) e [`docs/skills-taste-digest.md`](docs/skills-taste-digest.md) (regras de acabamento e movimento).

## Módulos

| Módulo | Pasta | O que faz |
|---|---|---|
| **Fichas** | `src/features/sheets` | Fichas OP2 dos PJs no visual Zine v5: atributos, PV/PD/PA, 20 perícias, habilidades em acordeão, equipamento com prévia da carta, Lesões/Traumas, rolador 2D com Dado de Pavor, descanso/interlúdio, retrato do PJ e folha A4 para PDF. |
| **Cartas & Ateliê** | `src/features/cards` | Galeria de cartas com verso elemental e cargas ao vivo; para o Mestre, o Ateliê Valgris Press com impressão A4 (Só Frente, Gutter Fold, Duplex). |
| **Castelo de Valgris** | `src/features/castle` | Árvore radial de melhorias, barra da base (pratas, Atenção `0/6`, Dado de Suprimento) e edição do Mestre. Nós bloqueados mostram só "Necessário desbloquear" ao jogador. |
| **Mapa 3D** | `src/features/hexcrawl` | Hexcrawl dos Vosges em Three.js/R3F, miniaturas KayKit, atmosferas e Fog of War. |
| **Escudo do Mestre** | `src/features/dm` | Bestiário, desafios e pontos de interesse, rastreador de encontro (combate, perseguição e furtividade), Membrana, **Improviso** (tabelas, NPC e lugar na hora, segredos, relógios, viagem e calendário, espólio, recap), **NPCs** e **Linha do Tempo** lidos do vault ([convenção](docs/vault-npcs-e-linha-do-tempo.md)), Resumo da sessão e import/export `.md`. |

Extras do Mestre: **tela da mesa** (`?view=display`, só leitura, com Cortina), paleta de comandos (`Cmd+K` / `Ctrl+K`), sussurros e rolagens secretas para um jogador, barra do grupo com PV/PD dos PJs e tela acesa (Wake Lock).

## Visual (Zine do Fim · paleta A3)

Fanzine punk de terror em papel envelhecido: fundo marrom-preto `#14110f`, tinta creme, âmbar e rosa-queimado, cantos retos e sombras duras. Guia de cores, componentes e como contribuir em [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md); todos os prints em [`docs/design/`](docs/design/).

| Ficha | Castelo | Escudo do Mestre |
|---|---|---|
| ![Ficha](docs/design/a3-ficha.png) | ![Castelo](docs/design/a3-castelo.png) | ![Escudo](docs/design/a3-escudo.png) |

## Início rápido

```bash
npm install
npm run sync:vault   # lê o vault e gera src/data/vault-snapshot.json + a semente pública
npm run dev          # http://localhost:5175
```

Outro caminho de vault:

```bash
VALGRIS_VAULT_PATH="/caminho/do/vault" npm run sync:vault
```

### Todos os comandos

| Comando | Uso |
|---|---|
| `npm run dev` | Servidor local (Vite). |
| `npm run sync:vault` | Re-sincroniza PJs, criaturas, POIs, cartas e Castelo do Obsidian. |
| `npm run push:vault -- --vault <pasta>` | Funde o vault na campanha viva do Supabase (NPCs, linha do tempo, criaturas, pontos, tabelas e segredos do vault, recap). Não toca fichas, cartas nem Castelo. `--dry-run` só confere. Precisa de `VALGRIS_GM_SECRET`. O Action do repositório do vault chama isto a cada push. |
| `npm run pull:supabase` | Puxa o estado vivo do Supabase para um relatório Markdown (`--gm <chave>`, `--public`, `--out <arquivo.md>`, `--json <arquivo>`; veja `--help`). |
| `npm run lint` | ESLint (typescript-eslint + react-hooks). |
| `npm test` | Vitest, incluindo o `schema.sql` rodando num Postgres em memória (PGlite). |
| `npm run build` | Build publicado: semente pública + `tsc` + `vite build --mode public` + `check:dist`. |
| `npm run build:full` | Build com o snapshot completo do Mestre. **Só para uso local, nunca publicar.** |
| `npm run e2e` | Teste de fumaça Playwright (5 abas, Mestre e Jogador, desktop e celular). Rode depois do build. |
| `npm run optimize:images` / `optimize:models` / `optimize:icons` | Versos em WebP, modelos KayKit com Meshopt e ícones do PWA. |

## Acesso: "Quem está à mesa?"

Ao abrir o app sem papel definido, aparece a tela de boas-vindas (`src/components/WelcomeGate.tsx`):

- **Mestre:** pede a senha da mesa (`2001`, em `src/lib/auth.ts`). No Supabase, a senha só libera o Mestre num aparelho que já conhece a chave real do Mestre (gravada ao abrir o link `#gm=…` uma vez, ou digitada no campo "Chave do Mestre" na primeira entrada). A senha é só um portão de mesa; a proteção de verdade é a chave + RLS no banco.
- **Jogador:** escolhe a própria ficha. Se a ficha tiver PIN, o app pede o PIN em seguida.
- **Lembrar neste aparelho** guarda a escolha. Para trocar, use o botão com o nome atual no menu.
- O Mestre gera os links individuais e define PINs em **Links e PINs** (ícone de chave).

Links com chave ou PIN usam o fragmento (`#gm=…`, `#pin=…`), que some da barra de endereço depois de lido.

## Navegação

- **Desktop (a partir de 768px):** menu lateral fixo à esquerda (pode ser recolhido) com os módulos, a lista do Grupo (só Mestre), Comandos, Sussurros, Tela acesa, Ver Jogador, Links e PINs, status de sync e troca de papel.
- **Celular:** topo enxuto e abas embaixo (Fichas, Cartas, Castelo, Mapa 3D e **Mais**). A aba Mais abre o Escudo do Mestre e as demais opções.
- **Endereço e atalhos:** `?aba=fichas|cartas|castelo|mapa|escudo` e `?ficha=<id>` guardam onde você está. `Alt+1…5` troca de aba e `?` mostra todos os atalhos.

## Retratos dos jogadores

Cada ficha tem um retrato grande à direita. O jogador pode trocar o próprio retrato direto na ficha, e o Mestre envia imagens das ameaças. As imagens são reduzidas no navegador (no máximo 480 px no lado maior, em WebP) antes de salvar e, no Supabase, gravam pela RPC `apply_player_sheet_patch`.

## Segredos do Mestre fora do pacote público

O build publicado não leva nada que seja só do Mestre:

- `npm run build` usa `src/data/public-seed.json` (gerado por `npm run seed:public`) no lugar do snapshot completo do vault.
- O `check:dist` falha o build se algum trecho exclusivo do Mestre aparecer em `dist/`.
- No banco, a tabela `campaigns` é privada (RLS sem policy de leitura) e os jogadores leem `campaigns_public`, já sanitizada. A mesma sanitização existe no cliente em `src/lib/sanitize.ts`.

## Desempenho e PWA

- **Bundle dividido:** cada aba é um chunk `React.lazy` (`src/lib/module-loaders.ts`), pré-carregado no hover/foco do botão. A abertura baixa só `index`, `react-vendor` e `icons`; o Three.js fica no chunk do Mapa 3D. Os chunks são definidos por função em `vite.config.ts` (confira que `dist/index.html` não referencia `three-vendor` nem `supabase-vendor`).
- **PWA offline:** `vite-plugin-pwa` com manifest, ícones em `public/icons/` e cache offline do app, fontes e versos de carta. Os modelos 3D entram no cache na primeira abertura do mapa. Dá para instalar no celular pela opção "Adicionar à tela de início".
- **Fontes locais** via `@fontsource` (UnifrakturCook, Anton, Special Elite e EB Garamond nas cartas), sem chamadas externas.

## Sincronização

### Modo Local (sem `.env`)

Funciona direto no navegador com `localStorage` + `BroadcastChannel`, sincronizando as abas abertas no mesmo aparelho. Bom para preparar sessão e testar.

### Supabase Realtime (mesa)

A gravação do Mestre passa por uma fila (`src/lib/gm-sync.ts`) que **não sobrescreve o que os jogadores gravaram**: ela agrupa cliques (400 ms) e envia a revisão base. Se um jogador gravou no meio, o servidor responde `conflito_de_versao`, a fila relê o estado, reaplica só as edições pendentes do Mestre e tenta de novo. Os patches dos jogadores também são mesclados em vez de substituídos.

O indicador de sync mostra: Salvo, Salvando, Conectando, Desconectado, Sem internet ou Erro ao salvar.

Proteções no servidor: 5 PINs errados seguidos bloqueiam a ficha por 5 minutos, o painel exige PIN de 6 dígitos ou mais, e `append_roll_log` também pede o PIN.

## Deploy (Supabase + Vercel)

### 1. Supabase

1. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
2. No SQL Editor do projeto, cole e rode **o arquivo inteiro** [`supabase/schema.sql`](supabase/schema.sql). Ele cria `campaigns`, `campaigns_public`, o Realtime e as RPCs `security definer` (`create_campaign`, `get_gm_campaign`, `upsert_gm_campaign`, `verify_player_pin`, `apply_player_sheet_patch`, `append_roll_log`, as de sussurros e outras).
3. **Sempre que o `schema.sql` mudar, rode-o inteiro de novo.** Ele é idempotente e atualiza as assinaturas das RPCs. Se o app mostrar "Erro ao salvar" depois de uma atualização (por exemplo ao trocar o retrato), o schema do banco provavelmente está desatualizado.
4. Abra o app como Mestre e use **Links e PINs → Publicar no Supabase** para criar a campanha e gerar os links.

Para uma segunda campanha no mesmo projeto, defina `creation_key` em `app_config` (veja o comentário no schema) e `VITE_SUPABASE_CREATION_KEY` no `.env`.

### 2. Vercel

- O `vercel.json` já traz o comando (`npm run build`), a pasta `dist`, o fallback de SPA e os cabeçalhos de cache (`sw.js` sem cache, modelos 3D imutáveis).
- Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas variáveis de ambiente do projeto na Vercel.
- Cada push na `main` publica em produção. Previews de branch ficam protegidos por login.

### Rodar o e2e local com `.env` apontando para o Supabase

O Mestre no Supabase precisa da chave real, então gere o build sem Supabase antes:

```bash
VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build && npm run e2e
```

O CI já roda assim, sem `.env`.

## Obsidian

- `npm run sync:vault` (`scripts/sync-vault.ts`) lê o vault e gera o snapshot. Blocos ```` ```card ```` explícitos têm prioridade sobre cartas extraídas automaticamente com o mesmo ID.
- O Escudo do Mestre importa e exporta `.md` com blocos `statblock` e `card`, e o **Resumo da sessão** gera Markdown pronto para colar em `## 2. Ao Vivo` da nota da sessão.
- Ao editar o vault, siga o `AGENTS.md` **do vault** (não confundir com o [`AGENTS.md`](AGENTS.md) deste repositório).


### Vault → site automático

1. O Obsidian Git envia o vault para `Gabriel-Cervo/obsidian-ordem-2`.
2. O workflow `sync-site.yml` desse repositório roda `push:vault` (Supabase) e chama o Deploy Hook da Vercel.
3. O build da Vercel (`scripts/vercel-build.sh`) clona o vault com a chave `VAULT_DEPLOY_KEY` (base64) e roda o sync antes do `npm run build`; o `check:dist` continua barrando segredos do Mestre. Sem a chave, usa o snapshot versionado.

Secrets do repositório do vault: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VALGRIS_GM_SECRET`, `VERCEL_DEPLOY_HOOK`. Localmente, `npm run sync:vault` e o botão "Atualizar do vault" seguem funcionando.
