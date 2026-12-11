# Valgris Hub

Aplicação web unificada da campanha **França Medieval** (**Ordem Paranormal 2 — Playtest Beta 1.2 + Homebrews**), integrada de forma bidirecional ao vault Obsidian em `/Users/gabrielcervo/Documents/Obsidian/RPG/Ordem-2`.

## Módulos

- **Fichas (`src/features/sheets`):** fichas interativas OP2 Beta 1.2 dos 4 PJs no sistema visual **R3** (Frente/Verso sobre névoa cinza, rolador 2D com passos `d4..d20`, Total/RA/RB, Dado de Pavor, atributos com chave `‹` e selos alinhados, PV/PD/PA em selos duplos com marcas `16×12`, 20 perícias + Aptidões/Ofícios, habilidades em acordeão, equipamento com prévia/fixação da carta real, Lesões/Traumas/Condições e folha A4 para PDF).
- **Cartas & Ateliê (`src/features/cards`):** galeria de cartas da mesa com flip frente/verso elemental (`/assets/card-backs/*.png`) e cargas ao vivo, além do Ateliê **Valgris Press** exclusivo do Mestre (5 módulos + motor de impressão A4 Só Frente / Gutter Fold / Duplex Espelhado).
- **Castelo de Valgris (`src/features/castle`):** árvore radial de melhorias em filigrana azul-real sobre obsidiana, barra da base (pratas, Atenção `0/6`, Dado de Suprimento), edição DM e blindagem anti-spoiler em nós bloqueados (`"Necessário desbloquear"`).
- **Mapa 3D (`src/features/hexcrawl`):** Hexcrawl 3D dos Vosges em Three.js / React Three Fiber (`React.lazy` em chunk dedicado), miniaturas KayKit em `/models/kaykit/`, atmosferas (Sol / Yule / Crepúsculo) e Fog of War em 4 estados.
- **Escudo DM (`src/features/dm`):** exclusivo do Mestre — bestiário de ameaças (`OP2 - Criatura*`), desafios e pontos de interesse (`OP2 - Ponto de Interesse`), rastreador de encontro com as 3 fases de combate do OP2 Beta 1.2, controle de Membrana e importação/exportação `.md` do Obsidian.

## Início rápido

```bash
npm install
npm run sync:vault   # lê o vault Obsidian e gera src/data/vault-snapshot.json
npm run dev          # inicia servidor de desenvolvimento (http://localhost:5175)
npm run lint         # ESLint
npm test             # Vitest (inclui o schema SQL rodando num Postgres em memória)
npm run build        # build publicado em dist/, sem nada do mestre (confere com check:dist)
npm run e2e          # teste de fumaça Playwright (rode depois do build)
```

Você também pode apontar para outro caminho do vault:

```bash
VALGRIS_VAULT_PATH="/caminho/do/vault" npm run sync:vault
# ou
npm run sync:vault -- --vault "/caminho/do/vault"
```

## Modo Local vs. Supabase Realtime

- **Modo Local (padrão sem `.env`):** funciona imediatamente no navegador usando `localStorage` + `BroadcastChannel` para sincronizar abas ao vivo (chave DM local padrão: `valgris-mestre`). Use o botão **Acesso** na barra superior para copiar links individuais de jogador ou alternar papéis.
- **Supabase Realtime (produção/mesa remota):**
  1. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
  2. Cole e execute [`supabase/schema.sql`](supabase/schema.sql) no SQL Editor do projeto Supabase. O schema cria `campaigns` (privada com RLS sem policy SELECT) e `campaigns_public` (sanitizada automaticamente com Realtime), além das RPCs `security definer` (`create_campaign`, `get_gm_campaign`, `upsert_gm_campaign`, `verify_player_pin`, `update_player_sheet_state`, `append_roll_log`).
     Rode o arquivo inteiro de novo sempre que ele mudar: é idempotente.
     Para publicar uma segunda campanha no mesmo projeto, defina `creation_key` em `app_config` (veja o comentário no schema) e `VITE_SUPABASE_CREATION_KEY` no `.env`.
  3. Abra o app como Mestre e clique em **Acesso → Publicar no Supabase** para gerar o link privado do Mestre e os links com PIN opcional de cada jogador.
