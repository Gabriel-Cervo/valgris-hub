# Decisões — Valgris Hub

O **porquê** do projeto: escolhas fechadas com o Mestre e onde cada dado mora. Só muda quando uma decisão muda.

- **O que já foi feito:** `git log` (commits pequenos com prefixo de trilha).
- **Como está cada tela:** [`DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md) §8 e os prints em [`docs/design/`](./design/).
- **Como rodar, sincronizar e publicar:** [`README.md`](../README.md).
- **Regras para mexer no código:** [`AGENTS.md`](../AGENTS.md).
- Histórico da migração visual para a v5: [`docs/archive/`](./archive/).

---

## 1. Produto

App web único para a campanha *França Medieval* (Ordem Paranormal 2, Playtest Beta 1.2 + homebrews do vault), feito para **mesa presencial**: celulares dos jogadores e o notebook do Mestre na mesma mesa.

1. **Um app só.** `hexcrawl-3d` (mapa) e `valgris-press` (cartas) foram absorvidos como páginas nativas, com estado, papéis e tema em comum. Os projetos originais ficam como backup e não são alterados.
2. **Sem cadastro.** Jogador entra por link/PIN da própria ficha; Mestre, pela chave secreta. A senha da mesa na tela de boas-vindas (`2001`) é só um portão: no Supabase o Mestre ainda precisa da chave real, e a proteção de verdade é chave + RLS.
3. **Anti-spoiler no banco, não só na tela.** RLS e RPCs `security definer` (`supabase/schema.sql`), espelhadas no cliente em `src/lib/sanitize.ts`. O build publicado leva só a semente pública, e o `check:dist` falha se algum trecho do Mestre aparecer em `dist/`.
4. **Modo Local de reserva.** Sem `.env`, tudo funciona com `localStorage` + `BroadcastChannel` (é assim que rodam os testes e o e2e).
5. **O vault é a fonte.** `sync:vault` lê o Obsidian, `push:vault` funde o vault na campanha viva e o app exporta `.md` de volta. Quando o vault e o app divergem em dado do vault (ex.: pontos de interesse esgotados), vale o vault.
6. **Fichas OP2 Beta 1.2:** Físico/Mente/Emoção de d4 a d20, PV/PD/PA, 20 perícias + aptidões, dons, rituais, cartas com cargas, rolador com RA/RB, Pavor, lesões e traumas, PDF A4 que é um "print" da ficha digital.
7. **Caderno v5.2.** Tema escuro com a paleta A3 por padrão. O tema claro continua disponível. A barra lateral abre expandida no primeiro acesso. A estrela leva o módulo para **Na sessão**, na ordem de fixação. Mapa começa fixado para todos e Improviso também para o Mestre. As permissões de cada papel são aplicadas antes de montar a lista. Impressão e cartas de tamanho fixo preservam a paleta A3.

## 2. Fora de escopo (decisão da mesa)

Handouts digitais, mesa de Tarot digital, mural de pistas digital, SoundPad/áudio embutido, HUD de viagem ou régua no mapa para jogadores, relógios públicos e estado qualitativo de inimigos por hora. Na mesa, isso é papel, voz ou o Mestre (veja os anti-padrões em `DESIGN_SYSTEM.md` §12). Não há roadmap priorizado.

## 3. Onde mora cada dado (e por quê)

Regra geral: **evitar mudar o schema do Supabase.** Dado novo entra num campo JSON que já existe e que a sanitização já cobre.

| Dado | Onde | Por quê |
| --- | --- | --- |
| Tudo que é só do Mestre (tabelas, segredos, relógios, diário da sessão, NPCs, linha do tempo, regiões do mapa…) | `dm` (JSON) | A visão do jogador zera `dm` inteiro. Campo novo do Mestre: cubra em `sanitize.ts` e nos testes (veja `AGENTS.md`). |
| Recap "Na última sessão", próxima sessão, combate e controle da TV | `meta.recap`, `meta.vaultRecap`, `meta.nextSession`, `meta.tableCombat`, `meta.tableDisplay` | `meta` já passa pelo `sanitize_campaign_data`; nada de migração. |
| Cache offline da nuvem, fila do jogador, Wake Lock, log de vitais e calibração Duplex | `localStorage` (`valgris-hub:cloud-public:v1:*`, `valgris-hub:pending-patches:v1:*`, `valgris-hub:wake-lock:v1`, `valgris-hub:vital-log:v1`, `valgris-hub:duplex-offset:v1`); cópia do Mestre só em `sessionStorage` (`valgris-hub:cloud-dm:v1:*`), limpa ao trocar de papel | Resiliência a quedas de Wi-Fi na mesa sem vazar dados do Mestre em aparelhos compartilhados. |
| Rastro da jornada no mapa 3D e Meta da Base no Castelo | `hexcrawl.trail` (últimos 12 hexes; pontos ocultos somem na sanitização) e `castle.goalNodeId` (zerado na sanitização se apontar para ala oculta) | Sem migração de schema; ambos vivem em campos JSON existentes. |
| Desejos guardados para o preparo e contagem de Holofote por PJ | `dm.savedWishes[]` e `dm.spotlight` | Exclusivos do Mestre dentro de `dm`, zerados na visão pública. |
| Presença na próxima sessão | `sheets[].nextSessionRsvp` | Única exceção que pediu migração (`supabase/migrations-2026-12-12-presenca-na-sessao.sql`, aplicada). |
| Tema e atalhos da barra | `localStorage` do aparelho. `valgris-hub:theme:v1` guarda o tema, `valgris-hub:pins:v1:dm` e `valgris-hub:pins:v1:player` guardam os IDs dos módulos por papel. A prévia do jogador usa os atalhos de jogador. |
| Diário secreto e objetivos do jogador | `localStorage` do aparelho (`lib/private-diary.ts`) | Privado por construção: não vai ao Supabase, ao Resumo, ao `.md` nem ao PDF. Não sincroniza entre aparelhos. |
| Preenchimento das barras de dons (ex.: Ímpeto) | `cardChargesUsed['dom:<id>']`; o tamanho em `AbilityEntry.trackMax` | O RPC do jogador já aceita esse mapa. O vault declara o tamanho no nome (`Ímpeto (Perfil — 5 espaços)`). |
| Estrelas e Desejos | Canal privado dos sussurros (`blind_roll` com `skillHint` `estrela-desejo`) | Reaproveita um canal privado que já existe, sem schema novo. Janela de 16 h. |
| Relação negativa (bônus para agir contra o alvo, quadrados rosa) | `sheets[].clocks`, entrada `bond-neg:<id da relação>` | Junto dos pontos gastos (`bond-pips:`). O RPC do jogador descarta campos novos em `relations`; `clocks` passa inteiro, sem migração. |
| Descansos | `rollHistory` com `kind: 'rest'` | Aparecem no histórico e na atividade do PJ sem entrar nas estatísticas de rolagem. |
| Prata do grupo | `castle.silver` e `resources.silver`, juntos | A ficha guarda só a prata pessoal (`silver`). |
| Textos das alas do Castelo (descrição, subtítulo, custo/benefício/preparo do núcleo e da Biblioteca, morador, frase da carta) | Vault, `Gerenciamento de Base (Homebrew).md`: seção `#### Textos das alas no Valgris Hub` (`- **Ala:** descrição` + subitens `  - Campo: valor`) | O vault é a fonte do conteúdo. No `sync:vault` (`CASTLE_LAYOUT_BY_SLUG`) ficam só posição, ramo, ícone, elemento e estado inicial: aparência da árvore. |
| Requisitos de obra e reposição das alas | Vault, mesmo arquivo: subitens `  - Requisito (tipo): nome — formas` e `  - Reposição: texto` em `Textos das alas`; no app, `castle.nodes[].requirements` (`done` marcado na mesa), `upkeep` e `stalled` (ala parada) | O texto é do vault; a marca é da mesa. Ficam dentro do nó, então a sanitização já os apaga nas alas trancadas e desconhecidas (o SQL monta o nó oculto por lista fechada). Sem migração. |
| Notas do Mestre das alas do Castelo | Vault, mesmo arquivo: callout `> [!danger]- Notas do Mestre por instalação`, uma linha `> - **Ala:** texto`; no app, `castle.nodes[].secretNotes` | Segredo fica no callout recolhido, como manda o vault. |
| Cenas preparadas e desafios na cena | `dm.savedScenes[]` (retrato do encontro: oponentes com PV cheio, desafios, notas, modo e contagem) e `dm.encounter.poiIds` (ids de `dm.challenges`); `dm.encounter.savedSceneId` liga a cena atual à preparada | Preparo do Mestre antes da sessão, dentro de `dm`, sem schema novo. A Membrana não entra no retrato: é da campanha, não da cena. |
| Pista atrás de um desafio de acesso | `dm.challenges[].information[].lockedBy` (nome do desafio); no vault, `bloqueada_por:` na pista do statblock `OP2 - Ponto de Interesse` | Ligação por nome, que é o que o vault tem. Renomear ou apagar o desafio no editor leva as pistas junto; pista que aponta para desafio inexistente volta a ser livre. Dentro de `dm`, já zerado na visão do jogador. |
| Títulos das pistas e dos boatos | Pistas: rótulo no começo da linha (`- [ ] **Título:** texto`), lido também como `dm.secrets[].title`, fora do id. Boatos: coluna `Título` da tabela em `Tabela de Encontros.md` | Títulos fixos no script se desalinharam quando a lista do vault mudou. Elemento e ícone das cartas de pista e boato continuam no script, por título. |
| [Revisão dos itens](./ITENS.md) | `src/lib/item-public.json` (campanhas e semente) e `item-private.json` (opcional, ignorado pelo Git, somente na geração local da semente do Mestre) | `reviseItems` compara a assinatura do título, subtítulo, custo, efeito, descrição e cargas com a versão original e as edições publicadas em `anteriores`. Preserva edições e cartas personalizadas. Armadura Real, Armadura Simples, Arco Curto, Lança e Cavalo de trabalho mantêm os identificadores antigos para conservar vínculos e cargas. A Real tem 2 PA e o bônus em Emoção. Na ficha, `getSheetLinkedCards` acrescenta 1 PA à armadura equipada por quem tem Segredo do Aço, sem alterar a carta compartilhada. Nesta fase, os artefatos paranormais e a Bênção de Odile expirada saem também das fichas e das cargas ao carregar a campanha. O Bálsamo de Ervas Secas substitui o de Confrei nas fichas. Se ambos tinham registro de uso, vale o maior gasto. Texto nulo retira modelos e duplicatas sem vínculo ou uso. |

## 4. Decisões de comportamento

- **Perícias na ficha digital.** A lista abre por nome. Os títulos Perícia, Atributo e Dado ordenam e invertem a ordem da lista. Artes, Erudição, Folclore, Guerra, Nobreza e Religião substituem a linha genérica de Aptidão. Cada uma usa o valor salvo em `sheet.aptitudes` ou d4 se ausente. A busca por nome ou ação ignora acentos. Tocar na linha abre a descrição e o resumo para dados físicos na mesa; um botão discreto de dado à direita permite rolagem digital em 1 toque. O botão “Rolar teste” confirma a rolagem. Busca e ordenação ficam só na tela.
- **Modo sessão e Tela ativa.** O Modo sessão funciona no computador e no celular (ocultando agendamento, edição estrutural e exportação). A opção **Tela ativa** usa Screen Wake Lock API por aparelho.
- **Impressão econômica opcional.** O padrão de cartas, Prancha da Base e Folha A4 continua sendo a paleta A3; um botão opcional **Modo econômico** inverte o fundo escuro para provas em impressora doméstica sem alterar a paleta padrão.
- **Regras rápidas para jogadores.** `Cmd+K` e o item **Regras OP2** abrem para jogadores uma busca estritamente pública (`OP2_QUICK_RULES`, condições essenciais e perícias), sem nenhum dado do Mestre.
- **Cena atual = Encontro ao Vivo.** Desafios e pontos de interesse entram na cena por referência (o texto continua no desafio, que o vault atualiza). Dá para pôr um desafio direto numa cena preparada sem carregá-la; se ela for a que está carregada, a cena atual muda junto. Carregar uma cena preparada troca a cena atual inteira; se houver mudança não salva, o app pergunta antes. A lista de desafios recolhida ou à vista é preferência do aparelho (`localStorage`).
- **Ferramentas** é o nome do antigo Escudo DM, mas o endereço continua `?aba=escudo` para não quebrar links salvos.
- **Sync do Mestre:** `GmSyncQueue` agrupa cliques e manda a revisão-base. Se um jogador gravou no meio, o servidor recusa e a fila relê e reaplica. O selo de sync só aparece quando há problema.
- **Interlúdios** (Fogueira, Tempo no Castelo) seguem o homebrew do vault, mas o app não controla os limites de 1× por viagem/abrigo e 1 atividade por fase: isso fica com o Mestre.
- **Castelo:** os nós têm cinco estados (`unknown` desconhecida, `locked` trancada, `available` disponível, `building` em obra, `active` ativa). Desconhecida é a melhoria que o grupo nem sabe que existe, revelada pelo Mestre depois de conversarem com um NPC; some para o jogador como a trancada (`sanitize.ts` e `public.sanitize_castle_node`, migração `supabase/migrations-2026-12-12-castelo-em-obra-e-desconhecida.sql`). Restaurar pela prata continua levando direto a Ativa; Em obra vem ao marcar o 1º requisito (ou à mão, pelo Mestre).
- **Requisitos das alas:** cada obra tem requisitos (ferramenta, material, mão de obra ou outra ala). O `costSilver` gravado é o que **falta comprar** (soma dos pendentes com preço; some se algum pendente não se compra), porque é ele que a RPC do jogador usa para restaurar. O 1º requisito marcado leva a ala a Em obra; tudo cumprido, a Ativa. O jogador restaura pela prata só em Disponível e sem ala pedida pendente; o Mestre também fecha uma obra Em obra pagando o resto. A regra está em `lib/castle-requirements.ts`.
- **Dependências no celular.** “Requer” e “Libera” usam os requisitos do tipo `ala`. As demais conexões de `parentIds` aparecem como ligações, sem criar condições de restauração. O jogador vê a quantidade de alas ocultas por setor e um cartão anônimo para cada uma. Elas ficam fora dos atalhos de dependência até serem reveladas.
- **Castelo no `push:vault`:** a fusão (`mergeCastleNodes`) passou a levar o Castelo. O vault manda no texto, nos requisitos e na posição; a mesa, no estado da ala, nas marcas (casadas por tipo e nome) e em "parada". Ala do vault que sumiu do vault sai (ids `ala-…`); a criada no app (`ala-nova-…`) fica. As cartas das alas continuam sem fusão.
- **Carpintaria e cuidados no Castelo.** `src/lib/castle-layout.ts` adapta campanhas e importações antigas, preservando os IDs das cartas e as posições personalizadas. A Oficina e o Poço saem do núcleo. A mesa marca a madeira na lista de requisitos da obra beneficiada. A Enfermaria fica no Abrigo e ainda exige o Poço. Médico e Erveiro dependem respectivamente da Enfermaria e do Boticário.
- **Contatos no Castelo:** contato (morador com `status: 'contato'` e sem ala) fica no setor próprio `contatos`, ligado ao núcleo, e não pendurado numa ala. Morador que vive numa ala continua preso a ela.
- **Atenção do Castelo** saiu do app: fica no planejamento de sessão do Mestre, em papel. O campo `castle.attention` continua no dado (vault, `.md`, prancha A4) por compatibilidade.
- **Legibilidade** (tamanho de texto e contraste) é por aparelho. Cartas, folhas A4 e rótulos SVG do Castelo não crescem.

### Mapa e viagem (B1)

- O mapa completo de referência fica em `src/data/vosges-map.json`. Na próxima sincronização privada, `mergeVaultIntoCampaign` atualiza a descrição de cada local dos Vosges apenas quando posição, nome e texto anterior conferem. Visibilidade, rumores, anotações e edições da mesa ficam intactos. O build recebe só a semente sanitizada.
- **Suprimento por hex.** Cada deslocamento direto usa a distância axial, sem contar a origem. O app testa o dado uma vez por hex, inclusive na chegada a um ponto marcado. Em 1 ou 2, desce um passo antes do próximo teste. No d4, esgota e suspende os testes até a reposição. O dado inicial vem do castelo. O Mestre pode ajustar a reserva em `dm.travel.journeySupply` (nulo quando esgotada), sem alterar o castelo. Acampar não consome outra ração. A escala em km é apenas referência geográfica. O Mestre avança as vigílias manualmente ou acampa até a manhã seguinte.
- **Encontros em teste.** Na chegada sem ponto (nome, descrição, rumor ou miniatura), 1–2 no d6 sugere uma cena do terreno. Acampar em qualquer hex vai até as próximas 06h e sugere uma cena no 1. Descanso em abrigo continua separado. Os ganchos de `travel-scenes.ts` são propostas de improviso. A cena sorteada fica em `dm.travel.pendingOptions` até a escolha do Mestre. Só a cena aceita entra no diário, junto ao registro do trajeto. As tabelas manuais continuam disponíveis.
- A mesa resolve papéis, teste por trecho longo, pontos de ameaça por viagem, Fogueira e benefícios de papéis conforme o homebrew. Os encontros não disparam combate automaticamente.

## 5. Produção

- App: `https://valgris-hub.vercel.app`. Publica a cada push na `main`; as prévias ficam atrás do SSO da Vercel.
- Supabase: projeto `valgris-hub` (`dmzsiihbyzofeepaoibe`, `sa-east-1`). Para atualizar um banco que já existe, rode o `supabase/schema.sql` inteiro de novo (é idempotente).
- CI: GitHub Actions (`.github/workflows/main.yml`) roda lint, testes, build e e2e a cada push.
