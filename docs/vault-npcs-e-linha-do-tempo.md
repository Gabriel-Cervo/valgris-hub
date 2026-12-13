# NPCs recorrentes e linha do tempo: convenção do vault

O Escudo do Mestre mostra as abas **NPCs** e **Linha do Tempo**, somente leitura. A fonte é o vault; não há editor no app. As notas que já seguem os templates funcionam sem mudança.

## Como atualizar

1. `npm run sync:vault`
2. Abrir a versão local (`npm run dev`) como Mestre, ir ao Escudo e usar **Atualizar do vault** em qualquer uma das duas abas. Só as listas de NPCs e da linha do tempo são substituídas; fichas, cartas e Castelo não mudam. Com o `.env` do Supabase, o resultado vale também para o app publicado.

Sem a versão local: arrastar as notas no botão **Obsidian** do Escudo (soma e atualiza, não apaga).

O vault é lido fora de `90 - Templates`, `98 - Anexos` e `99 - Arquivo`. Tudo isto fica em `dm` e nunca chega ao jogador nem ao build público. A única exceção é o trecho que você marcar como público (abaixo).

## NPC (`tipo: npc`)

O nome é o nome do arquivo.

| Frontmatter | Obrigatório | Uso |
|---|---|---|
| `tipo: npc` | sim | Marca a nota como NPC |
| `papel`, `local`, `status`, `caso` | não | Cabeçalho do cartão |
| `atitude` | não | Atitude para com o grupo (texto livre: `aliada`, `hostil`, `neutro`…) |
| `relações` | não | Lista de vínculos, `"[[Nome]]: observação"` |

```yaml
---
tipo: npc
local: "[[Castelo de Valgris]]"
papel: carvoeiro
status: vivo
atitude: desconfiado, mas cordial
relações:
  - "[[Mestre Henri]]: viu o fantasma no portão"
  - "[[Louis]]: fez escambo"
---
```

A visão **Relações** (aba NPCs) desenha o grupo no centro, liga cada NPC a ele pela atitude e aos alvos de `relações`. O alvo do wikilink (nome do arquivo) casa com a nota do NPC; quem não é NPC aparece tracejado. A cor é um palpite pelo texto: palavras como `hostil`, `tensão`, `desconfiado` ou `não …` ficam rosa; `aliado`, `amigo`, `contato`, `cordial`, `em paz` ficam âmbar; o resto, cinza. No celular aparece só a lista.

**Sem `atitude`**, vale a coluna "Relação atual" de `01 - O Grupo/Recursos e Relações do Grupo.md` → `## Reputação e vínculos` (a "Observação" aparece como "Com o grupo").

Do corpo da nota saem, quando existem: callout `[!quote] Descrição`, `**Maneirismo / voz:**`, `**O que quer:**`, `**O que faz sob pressão:**`, e as seções `## Papel na …`, `## O que sabe…` (tabela ou lista), `## Falas`, `## Estado persistente` e o callout `[!danger]` (contexto do mestre).

## Linha do tempo (`tipo: sessão` e `tipo: evento`)

Ordem cronológica por `data`; sem data vai para o fim.

- **Sessões**: nada a fazer. Saem de `data`, `sessão`, `caso`, `status`, da seção `Resumo` / `Resumo canônico` e das listas em `Mudanças…` e `NPCs e relações alterados`. Callouts (ganchos, checklist) ficam de fora.
- **Comentários `%% … %%`** (as instruções dos templates do vault) não entram em nenhum campo de NPC nem da linha do tempo, como no modo leitura do Obsidian.
- **Eventos** (o que aconteceu fora de uma sessão, ou na história do mundo): nota nova, em qualquer pasta.

```markdown
---
tipo: evento
data: 2026-12-11        # ordena a linha do tempo
quando: Inverno de 1243 # opcional, texto mostrado ao lado
---

# Jacques fica no castelo

Jacques deixa o grupo e passa a morar em Valgris.
```

## Parte pública: "Na última sessão…"

**Por padrão, nada é público.** Só o texto dentro deste callout, numa nota `tipo: sessão` ou `tipo: evento`, chega ao jogador (verso da ficha):

```markdown
> [!quote] Na última sessão
> Vocês libertaram Arnaud e Marguerite na capela.
> Henri entregou as chaves do castelo.
```

- O título tem de ser exatamente `Na última sessão`. Outros `[!quote]` (`Descrição`, `Para os jogadores`) não são publicados.
- Resumo, mudanças, ganchos e o resto da nota continuam só do Mestre. Dentro do callout, ficam de fora comentários `%% %%`, anexos `![[…]]` e callouts aninhados.
- Sessão: só com `status: concluída`. Evento: qualquer status. Os dois precisam de `data`.
- O jogador vê a última sessão marcada e os eventos marcados desde a data dela (sem sessão marcada, o último evento marcado).
- O recap escrito no app (Improviso → Recap) continua valendo, até o vault trazer um trecho com data posterior à publicação dele.
- Vale depois de **Atualizar do vault** (ou de importar as notas). Apagou a marca, atualize de novo e o trecho sai.
- Cuidado: o que estiver marcado no vault na hora do `sync:vault` entra também no pacote publicado do app.
