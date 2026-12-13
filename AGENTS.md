# AGENTS.md — Valgris Hub

Regras operacionais para agentes de IA e contribuidores. Para o porquê das escolhas e onde cada dado mora, leia [`docs/DECISOES.md`](./docs/DECISOES.md); para qualquer UI, [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) (v5.1, paleta A3). Tudo em **português do Brasil** (UI, commits, docs).

## Antes de mexer

1. `docs/DECISOES.md` (decisões e onde mora cada dado) e `git log` recente (o que mudou). Não existe mais arquivo de "estado atual": não crie um; o histórico fica nos commits.
2. `DESIGN_SYSTEM.md` §0 (resumo), §3 (guia de cores) e §11 (checklist) se a mudança toca UI.
3. Tokens reais: `src/styles/theme.css`, `tailwind.config.js`, `src/features/sheets/sheet-utils.ts` (`PROFILE_ACCENTS`). **Código vence documento**; se divergirem, corrija o documento no mesmo commit.

## Design em 8 linhas

- Fundo `bg-z-black` (`#14110f`), painel `.z-panel`, tinta `text-z-paper` / `z-ink2` / `z-ink3`.
- Destaque fora da ficha: `z-app` (âmbar `#e8b83c`); secundário/alerta/"só o mestre vê": `z-app2` (rosa `#d65a6e`).
- Dentro da ficha: preto, papel e `--main` da atribuição; blocos funcionais trocam o `--main` por zona (`.zine-zone-life` rosa, `-paper`, `-gear` âmbar; `DESIGN_SYSTEM.md` §3.7).
- Texto sobre cor chapada: sempre `text-z-black`. Nunca `z-rule`/`z-empty` em texto.
- Raio `0`, sombra dura sem blur, nada de `font-bold`, `transition-all` ou `rounded-*`.
- Controles: `.z-btn`, `.z-btn-primary` (1 por visão), `.z-btn-ghost`, `.z-tag`, `.z-title`, `.z-panel`, `.z-input`. Não existe `.z-btn-danger`.
- **Nunca** use os hexes da paleta antiga (`#0b0b0b`, `#f2f2f2`, `#ffe600`, `#ff2fa0`, `#35e06a`, `#3ba3ff`) em UI nova. Cartas e impressão (`CardFace`, `CardBack`, `print.css`…) também usam a A3: nenhuma exceção.
- Novo token? Documente em `DESIGN_SYSTEM.md` §2 e adicione em `theme.css` **e** `tailwind.config.js` juntos.

## Segredos do Mestre

Nada que seja só do Mestre pode ir para o build público. O que for do Mestre mora em `dm` (JSON), que a visão do jogador zera. Ao criar campo novo do Mestre, cubra-o em `src/lib/sanitize.ts` e nos testes (`dm-prep-sanitize.test.ts`, `public-build.test.ts`); o `check:dist` falha o build se algo vazar.

## Validação (rode antes de empurrar)

```bash
npm run lint
npm test
VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build   # inclui check:dist
npx playwright test --trace off                              # axe WCAG 2.2 AA, sem rolagem horizontal
```

O Mestre nos testes entra com a senha da mesa (veja `e2e/helpers.ts`). O `.env` local aponta para o Supabase real; por isso o build de teste zera as variáveis `VITE_SUPABASE_*`.

## Armadilhas conhecidas

- Prettier (`.prettierrc.json`: aspas simples, `es5`, 100 colunas) vale para arquivos novos e para quem formata ao salvar. O código antigo ainda não passou por ele: não rode `npm run format` em arquivo existente num commit de funcionalidade (vira diff gigante); uma passada geral, se vier, é commit próprio.
- Tailwind v3: modificadores de opacidade só em múltiplos de 5 (`/85`, `/90`) ou `/[0.88]`.
- `theme.css`: não coloque `position`/`z-index` unlayered em `.dossier-backdrop > *` ou `.dossier-frame`; overlays usam `createPortal(..., document.body)`.
- `print.css`: preserve o isolamento entre `PrintableSheetA4` e o Ateliê.
- Store: o `CampaignProvider` só fala com `CampaignRepository` (`src/lib/campaign-repository.ts`; `resolveRepository(session)` escolhe local ou Supabase). Estado em `useCampaignState()`, ações estáveis em `useCampaignActions()`; `useCampaign()` junta os dois. Em teste com `vi.spyOn`, espione os três.
- `vite.config.ts` usa `manualChunks` em forma de função; confira que `dist/index.html` não referencia `three-vendor` nem `supabase-vendor`.
- Vault Obsidian (`/Users/gabrielcervo/local-documents/Obsidian/RPG/Ordem-2`): siga o `AGENTS.md` **do vault** (não inventar fatos canônicos; segredos em `> [!danger]-`). Para ler ou escrever no vault, use o plugin `obsidian` do Claude Code (skills `obsidian:obsidian-cli`, `obsidian:obsidian-markdown`, `obsidian:obsidian-bases`, `obsidian:json-canvas`) e o CLI `obsidian vault=Ordem-2 …` com o app aberto; mover e renomear só por `obsidian move`/`rename`, nunca `mv`. Comandos e cuidados na seção "Ferramentas do Obsidian" do `AGENTS.md` do vault. Os projetos `hexcrawl-3d` e `valgris-press` são backup, não altere.

## Git

- Commits **pequenos**, um assunto cada, mensagem em português com prefixo de trilha (`D1: …`, `B3: …`).
- Empurre na `main` (o Vercel publica a cada push). Não force-push. Não commite `.env` nem o snapshot completo do vault em artefatos públicos.
- Atualizou uma tela? Regenere o print em `docs/design/` (`DESIGN_SYSTEM.md` §9) e a linha do módulo em §8.
- Mudou uma decisão ou criou um lugar novo para guardar dado? Atualize `docs/DECISOES.md` no mesmo commit.
