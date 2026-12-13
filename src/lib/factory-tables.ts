/**
 * Tabelas de fábrica do Escudo (Improviso). Ficam no app para funcionar sem o vault;
 * o Mestre pode duplicá-las para editar e importar as próprias do Obsidian (bloco ```tabela).
 * Conteúdo genérico de ambientação (Alsácia/Vosges, séc. XIII), sem segredo de caso.
 */
import type { ElementType } from '../types/cards';
import type { RollTable, RollTableDice } from '../types/dm';
import { assignRanges } from './roll-tables';
import { normalizeText } from './text';

function lista(
  id: string,
  name: string,
  category: string,
  lines: readonly string[],
  extra: { dice?: RollTableDice; element?: ElementType; region?: string } = {}
): RollTable {
  const dice = extra.dice ?? 'lista';
  return {
    id,
    name,
    category,
    dice,
    ...(extra.element ? { element: extra.element } : {}),
    ...(extra.region ? { region: extra.region } : {}),
    origin: 'fabrica',
    entries: assignRanges(lines, dice),
  };
}

function faixas(
  id: string,
  name: string,
  category: string,
  dice: RollTableDice,
  rows: ReadonlyArray<readonly [number, number, string]>,
  extra: { element?: ElementType; region?: string } = {}
): RollTable {
  return {
    id,
    name,
    category,
    dice,
    ...(extra.element ? { element: extra.element } : {}),
    ...(extra.region ? { region: extra.region } : {}),
    origin: 'fabrica',
    entries: rows.map(([min, max, text]) => ({ min, max, text })),
  };
}

export const FACTORY_TABLES: readonly RollTable[] = [
  // ── Nomes ──
  lista('fab-nomes-masculinos', 'Nomes masculinos', 'nomes', [
    'Hans', 'Konrad', 'Gerold', 'Matthis', 'Odo', 'Anselm', 'Friedrich', 'Heinrich', 'Ulrich',
    'Werner', 'Rudolf', 'Dietrich', 'Lukas', 'Jakob', 'Berthold', 'Ruprecht', 'Wolfram',
    'Pierre', 'Jean', 'Étienne', 'Guillaume', 'Thibaut', 'Gautier', 'Aymeric', 'Benoît',
    'Raoul', 'Hugues', 'Thierry', 'Baudouin', 'Lambert', 'Arnaud', 'Girard',
  ]),
  lista('fab-nomes-femininos', 'Nomes femininos', 'nomes', [
    'Greta', 'Klara', 'Anneli', 'Adelheid', 'Gertrud', 'Mechthild', 'Ottilie', 'Hedwig',
    'Irmgard', 'Walburga', 'Liesel', 'Berta', 'Agnes', 'Kunigunde', 'Else', 'Sybille',
    'Marguerite', 'Jeanne', 'Isabeau', 'Aliénor', 'Mathilde', 'Odette', 'Perrette',
    'Colette', 'Ysabel', 'Blanche', 'Héloïse', 'Alix', 'Gisèle', 'Aude', 'Clémence', 'Éléonore',
  ]),
  lista('fab-sobrenomes', 'Sobrenomes e alcunhas', 'nomes', [
    'Müller', 'Schmitt', 'Weber', 'Bauer', 'Keller', 'Metzger', 'Fischer', 'Zimmermann',
    'Gerber', 'Koch', 'Lang', 'Roth', 'Hirt', 'Schneider', 'Faber', 'Wagner',
    'Lefèvre', 'Boulanger', 'Charpentier', 'Moreau', 'Dubois', 'Lenoir', 'Petit',
    'Marchand', 'Fournier', 'Roussel', 'de Colmar', 'de Wissembach', 'le Roux', 'le Bossu',
    'Mão-Torta', 'Barba-de-Palha', 'do Moinho', 'da Ponte',
  ]),

  // ── Rumores de estalagem ──
  lista(
    'fab-rumores',
    'Rumores de estalagem',
    'rumores',
    [
      'Ninguém mais passa pela ponte velha depois do pôr do sol. Dizem que ela conta os passos de quem atravessa.',
      'O carvoeiro jura que viu fumaça subindo da Mina Velha, mas ninguém nunca acendeu fogo lá.',
      'A viúva do moleiro paga em prata boa por qualquer notícia do marido, e já não pergunta se ele está vivo.',
      'Um mascate vendeu um sino sem badalo a metade da aldeia. Agora todos acordam à mesma hora, de madrugada.',
      'O padre mudou o sermão três vezes esta semana e não sabe dizer por quê.',
      'Os cães do castelo velho uivam virados para o norte, sempre para o mesmo ponto.',
      'Uma caravana de peles partiu para Estrasburgo e voltou só com os cavalos, mansos demais.',
      'Dizem que a neve não derrete sobre uma cova nova no adro. Ninguém lembra de quem é.',
      'O estalajadeiro anda servindo vinho de uma barrica que ele jura nunca ter comprado.',
      'Crianças brincam de uma cantiga que nenhum adulto ensinou e todos conhecem a melodia.',
      'O coletor de impostos ofereceu o dobro por um guia até os Vosges, e ninguém aceitou.',
      'A cada lua cheia, o rio carrega algo rio abaixo que boia contra a corrente.',
    ],
    { dice: '1d12' }
  ),

  // ── Clima por estação (1d6) ──
  faixas('fab-clima-primavera', 'Clima — primavera', 'clima', '1d6', [
    [1, 1, 'Chuva fria e miúda o dia todo; estradas viram lama.'],
    [2, 2, 'Névoa baixa na manhã, que se abre ao meio-dia.'],
    [3, 4, 'Céu limpo e ar fresco; bom tempo de viagem.'],
    [5, 5, 'Vento forte do oeste; fogueiras ao relento são difíceis.'],
    [6, 6, 'Tempestade rápida e violenta ao entardecer.'],
  ], { region: 'primavera' }),
  faixas('fab-clima-verao', 'Clima — verão', 'clima', '1d6', [
    [1, 1, 'Calor sufocante e abafado; sede dobrada.'],
    [2, 3, 'Sol firme e céu azul; poeira nas estradas.'],
    [4, 4, 'Nuvens pesadas, trovões ao longe, nada cai.'],
    [5, 5, 'Chuva de verão forte e curta; tudo cheira a terra.'],
    [6, 6, 'Granizo repentino; abrigo ou feridas.'],
  ], { region: 'verão' }),
  faixas('fab-clima-outono', 'Clima — outono', 'clima', '1d6', [
    [1, 1, 'Névoa grossa o dia inteiro; visão de poucos passos.'],
    [2, 2, 'Chuva constante e fria; roupa nunca seca.'],
    [3, 4, 'Dia nublado e ameno; folhas por toda parte.'],
    [5, 5, 'Vento cortante e folhas voando; sons ficam estranhos.'],
    [6, 6, 'Primeira geada forte; poças com gelo logo cedo.'],
  ], { region: 'outono' }),
  faixas('fab-clima-inverno', 'Clima — inverno', 'clima', '1d6', [
    [1, 1, 'Nevasca; visibilidade quase nula e frio de matar.'],
    [2, 2, 'Neve contínua, silenciosa; rastros somem em minutos.'],
    [3, 4, 'Frio seco e céu pálido; o bafo vira vapor.'],
    [5, 5, 'Geada dura, estrada de gelo; quedas e cavalos nervosos.'],
    [6, 6, 'Céu de aço, sem vento, silêncio estranho demais.'],
  ], { region: 'inverno' }),

  // ── Reação de NPC (2d6) ──
  faixas('fab-reacao-npc', 'Reação de NPC', 'reação', '2d6', [
    [2, 2, 'Hostil: ataca, chama a guarda ou foge para avisar.'],
    [3, 4, 'Desconfiado: recusa ajuda e vigia cada gesto.'],
    [5, 6, 'Frio: responde o mínimo; cobra por qualquer favor.'],
    [7, 8, 'Neutro: ouve, mas só ajuda se houver motivo claro.'],
    [9, 10, 'Receptivo: conversa, oferece informação pequena.'],
    [11, 11, 'Amistoso: ajuda de boa vontade e indica alguém.'],
    [12, 12, 'Prestativo: arrisca-se por eles e oferece abrigo.'],
  ]),

  // ── Complicação paranormal por elemento (1d6) ──
  faixas('fab-complicacao-sangue', 'Complicação paranormal — Sangue', 'complicação', '1d6', [
    [1, 1, 'Um animal por perto fica furioso e ataca o que cheira a ferida.'],
    [2, 2, 'Cortes antigos voltam a sangrar sem tocar em nada.'],
    [3, 3, 'Uma voz familiar pede ajuda de dentro das paredes, molhada e rouca.'],
    [4, 4, 'O cheiro de ferro invade o ar; qualquer ferimento chama algo.'],
    [5, 5, 'Alguém do grupo sente fome de carne crua, forte demais para ignorar.'],
    [6, 6, 'Marcas de mãos vermelhas aparecem nos lugares onde alguém passou há pouco.'],
  ], { element: 'sangue' }),
  faixas('fab-complicacao-morte', 'Complicação paranormal — Morte', 'complicação', '1d6', [
    [1, 1, 'A luz esfria e fica menor; velas e tochas gastam o dobro do tempo.'],
    [2, 2, 'Um morto recente é visto onde não devia, a distância, sem se aproximar.'],
    [3, 3, 'A terra não segura pegadas; o grupo parece deixar rastros de outras pessoas.'],
    [4, 4, 'Plantas murcham ao toque; alimentos estragam em minutos.'],
    [5, 5, 'Uma sensação de despedida pesa em alguém; perde ânimo e tem a voz baixa.'],
    [6, 6, 'Os ossos de algo enterrado afloram na superfície, arrumados como num altar.'],
  ], { element: 'morte' }),
  faixas('fab-complicacao-conhecimento', 'Complicação paranormal — Conhecimento', 'complicação', '1d6', [
    [1, 1, 'Alguém sabe algo que não deveria, e não sabe explicar de onde veio.'],
    [2, 2, 'Letras e símbolos aparecem escritos onde há pouco havia nada.'],
    [3, 3, 'Uma resposta chega antes da pergunta: alguém a repete em voz baixa.'],
    [4, 4, 'Um mapa ou caminho muda sozinho enquanto ninguém olha.'],
    [5, 5, 'O tempo escorrega: o grupo perde meia hora sem perceber.'],
    [6, 6, 'Um livro, carta ou página se abre sozinho na pista mais incômoda.'],
  ], { element: 'conhecimento' }),
  faixas('fab-complicacao-energia', 'Complicação paranormal — Energia', 'complicação', '1d6', [
    [1, 1, 'O ar estala; cabelos se arrepiam, metal fica quente ou frio demais.'],
    [2, 2, 'Fogo ou luz se comportam mal: chamas seguem alguém ou apagam sozinhas.'],
    [3, 3, 'Sons ecoam fora de hora, repetidos, como se o lugar guardasse o barulho.'],
    [4, 4, 'Objetos pequenos se movem um palmo, sempre na direção de uma pessoa.'],
    [5, 5, 'Uma presença invisível acompanha o grupo, curiosa e barulhenta.'],
    [6, 6, 'Uma explosão de luz ou calor, sem dano, marca o ponto onde algo passou.'],
  ], { element: 'energia' }),

  // ── Oráculo ──
  faixas('fab-oraculo', 'Oráculo sim ou não', 'oráculo', '1d6', [
    [1, 1, 'Não, e… (piora)'],
    [2, 2, 'Não'],
    [3, 3, 'Não, mas… (algo ajuda)'],
    [4, 4, 'Sim, mas… (com custo)'],
    [5, 5, 'Sim'],
    [6, 6, 'Sim, e… (melhor do que o esperado)'],
  ]),

  // ── Achados e espólio ──
  lista(
    'fab-achados',
    'Achados e espólio',
    'achados',
    [
      '1 moeda de prata, escondida num sapato velho',
      '2 moedas de prata, amarradas num pano',
      '3 moedas de prata, em uma bolsa de couro rachado',
      '4 moedas de prata, num cofrinho de madeira',
      'Faca de caça bem afiada',
      'Corda de cânhamo resistente (15 metros)',
      'Pederneira e isca em bom estado',
      'Frasco de aguardente de ameixa',
      'Unguento de ervas amargas (cura leve, 1 uso)',
      'Medalhão de latão com um retrato apagado',
      'Chave pequena de ferro, sem fechadura conhecida',
      'Relicário de prata com um dente dentro',
    ],
    { dice: '1d12' }
  ),

  // ── Lugares (C3): tipo, nome e detalhes marcantes ──
  lista('fab-lugar-tipo', 'Lugar — o quê', 'lugares', [
    'O Moinho', 'A Capela', 'A Estalagem', 'A Forja', 'O Poço', 'A Torre de Vigia',
    'A Ponte', 'O Celeiro', 'A Granja', 'A Casa do Carvoeiro', 'O Cemitério', 'A Ruína',
    'O Mosteiro', 'A Pedreira', 'O Cruzeiro', 'A Cabana',
  ]),
  lista('fab-lugar-nome', 'Lugar — nome', 'lugares', [
    'do Corvo Branco', 'dos Três Salgueiros', 'de Santa Odile', 'da Viúva', 'do Cervo Cego',
    'do Pé Torto', 'dos Esquecidos', 'do Sino Mudo', 'da Lua Baixa', 'do Velho Rudolf',
    'do Cordeiro', 'da Neblina', 'do Lobo Cinzento', 'da Fonte Seca', 'das Duas Irmãs',
    'do Último Pouso',
  ]),
  lista('fab-lugar-detalhes', 'Lugar — detalhes marcantes', 'lugares', [
    'Um cheiro forte de cera e fumaça velha',
    'Cada porta fecha com um estalo diferente',
    'Marcas de unhas na parte de dentro de uma porta',
    'Uma única janela, voltada para a parede de outro prédio',
    'Pássaros se recusam a pousar no telhado',
    'O chão é mais quente num canto específico',
    'Há uma mesa posta para uma pessoa a mais',
    'Alguém desenhou sempre o mesmo olho, em tamanhos diferentes',
    'Um relógio de sol dentro da casa',
    'Eco que responde com um atraso',
    'Cães nunca entram; ficam latindo à porta',
    'Um fio vermelho amarrado em tudo, de galho em galho',
    'Uma cantiga murmurada ao fundo, de ninguém',
    'Roupas penduradas para secar, sempre molhadas',
    'A lenha está empilhada em um padrão estranho',
    'Há pegadas pequenas no pó, em círculo',
  ]),

  // ── Ganchos de início forte (C3) ──
  lista(
    'fab-ganchos',
    'Ganchos de início forte',
    'ganchos',
    [
      'O sino da capela toca sozinho três vezes, e todos na aldeia olham para o grupo.',
      'Uma criança aparece na porta, descalça e calada, segurando algo que pertence a um dos PJs.',
      'Um cavaleiro ferido tomba diante deles e sussurra um nome antes de morrer.',
      'A estrada à frente está cheia de pegadas, todas indo na mesma direção, nenhuma voltando.',
      'Durante a refeição, a lareira apaga de uma vez e o cheiro de terra molhada toma a sala.',
      'Um mensageiro chega com uma carta lacrada, endereçada a alguém que ninguém conhece.',
      'A ponte desabou na noite passada. Do outro lado, alguém acena como se nada tivesse acontecido.',
      'Um corvo pousa no ombro de um dos PJs e deixa cair uma chave de ferro.',
      'A neve cai de baixo para cima por um instante, e o gado inteiro deita ao mesmo tempo.',
      'Gritos vêm do poço. Quando descem a corda, ela sobe molhada e puxada por mais de um peso.',
      'Um festival começa sem que ninguém o tenha convocado, com todos fantasiados, em silêncio.',
      'O grupo acorda em lugares diferentes do que se deitou, com a mesma marca na palma da mão.',
    ],
    { dice: '1d12' }
  ),

  // ── Peças do gerador de NPC (A2) ──
  lista('fab-npc-oficio', 'NPC — ofício', 'npc', [
    'Moleiro', 'Ferreiro', 'Carvoeiro', 'Estalajadeiro', 'Padre', 'Sineiro', 'Pescador',
    'Lenhador', 'Mascate', 'Curandeira', 'Parteira', 'Soldado de guarnição', 'Coletor de impostos',
    'Pastor', 'Copista', 'Caçador de lobos', 'Barqueiro', 'Tecelã', 'Coveiro', 'Cervejeiro',
  ]),
  lista('fab-npc-traco', 'NPC — traço de voz ou gesto', 'npc', [
    'Fala baixo e para o chão', 'Ri antes de terminar as frases', 'Repete a última palavra do outro',
    'Gagueja só ao dizer nomes', 'Cospe de lado antes de cada resposta', 'Nunca olha nos olhos',
    'Fala em provérbios que erra', 'Mexe num objeto o tempo todo', 'Sussurra no fim das frases',
    'Pigarreia antes de mentir', 'Aperta a mão por tempo demais', 'Faz o sinal da cruz sem perceber',
    'Fala alto demais, como se todos fossem surdos', 'Pausa longa antes de cada resposta',
    'Cantarola entre as falas', 'Chama todos pelo nome errado de propósito',
  ]),
  lista('fab-npc-quer', 'NPC — o que quer', 'npc', [
    'Pagar uma dívida antes do inverno', 'Reencontrar alguém que desapareceu',
    'Ser deixado em paz com um segredo', 'Vingar uma humilhação antiga',
    'Proteger a família a qualquer custo', 'Fugir da região antes que algo aconteça',
    'Subir de posição na aldeia', 'Ver alguém específico fracassar',
    'Provar que não é culpado', 'Conseguir prata rápida, sem perguntas',
    'Fazer as pazes com um parente', 'Receber a bênção ou o perdão de alguém',
  ]),
  lista('fab-npc-sabe', 'NPC — o que sabe', 'npc', [
    'Viu algo estranho na estrada, três noites atrás', 'Conhece um caminho que quase ninguém usa',
    'Sabe quem era a última pessoa vista com a vítima', 'Guarda uma carta ou objeto que não sabe ler',
    'Ouviu uma conversa que não devia', 'Lembra de uma lenda local com detalhes que ninguém mais tem',
    'Sabe onde o dinheiro de alguém é escondido', 'Conhece o ponto fraco de uma figura poderosa',
    'Presenciou um acordo sujo e nunca contou', 'Sabe de um lugar onde os animais não entram',
    'Reconhece um símbolo ou marca que o grupo mostra', 'Viu os PJs (ou alguém igual a eles) antes',
  ]),
  lista('fab-npc-esconde', 'NPC — o que esconde', 'npc', [
    'Faz tempo que não dorme por medo do que vem', 'Deve prata a gente perigosa',
    'Mentiu num juramento e sofre com isso', 'Abrigou alguém procurado em casa',
    'Já foi outra pessoa, em outra aldeia', 'Foi quem deixou a porta aberta naquela noite',
    'Guarda uma relíquia roubada', 'Está doente e esconde de todos',
    'Fez um pacto que não entendeu bem', 'Ama alguém proibido',
    'Sabe mais do paranormal do que admite', 'Traiu um amigo e foi perdoado sem saber',
  ]),
  lista('fab-npc-pressao', 'NPC — o que faz sob pressão', 'npc', [
    'Foge, sem olhar para trás', 'Mente com calma e muitos detalhes', 'Congela e para de responder',
    'Ataca primeiro, pergunta depois', 'Entrega tudo na mesma hora', 'Chora e culpa os outros',
    'Chama alguém mais forte para resolver', 'Faz uma oferta de prata',
    'Reza em voz alta, sem parar', 'Ri sem parar, histérico',
    'Fica estranhamente calmo e perigoso', 'Tenta distrair e barganhar',
  ]),

  // ── Presságios de relógio (B2) ──
  lista(
    'fab-pressagios',
    'Presságios de relógio',
    'relógio',
    [
      'Os animais da região andam inquietos e fogem em silêncio.',
      'Um cheiro estranho, de terra revirada, chega com o vento.',
      'Alguém na aldeia amanhece com uma marca que não tinha.',
      'O sino da capela toca uma batida a menos que o normal.',
      'A água do poço ficou turva e fria demais.',
      'Pessoas repetem a mesma frase sem perceber, em lugares diferentes.',
      'A neve ou a poeira recusa-se a cobrir um caminho específico.',
      'Uma estrela some do céu por uma noite inteira.',
      'Velas apagam sozinhas quando alguém menciona o nome do lugar.',
      'Uma criança desenha o que viu em sonho e todos reconhecem.',
      'O tempo pára por um instante, e todos pestanejam juntos.',
      'Um forasteiro pergunta o caminho para um lugar que não existe no mapa.',
    ],
    { dice: '1d12' }
  ),

  // ── Eventos de viagem por terreno (B1) ──
  faixas('fab-viagem-pantano', 'Viagem — pântano de morte', 'viagem', '1d8', [
    [1, 1, 'O lodo começa a subir pelas botas; é preciso sair já, ou perder equipamento.'],
    [2, 2, 'Uma carroça afundada, ainda com o cavalo preso, que não está nem vivo nem morto.'],
    [3, 3, 'Névoa verde e quieta; a ordem de marcha se perde e cada um vê um caminho diferente.'],
    [4, 4, 'Ossos de animais dispostos em círculo ao redor de uma poça preta.'],
    [5, 5, 'Rastros de crianças, pequenos e descalços, entrando no pântano.'],
    [6, 6, 'Um sapo grande demais, num toco, olha o grupo e coaxa uma sílaba parecida com um nome.'],
    [7, 7, 'Um sobrevivente da aldeia, coberto de lama, pede para não ser levado de volta.'],
    [8, 8, 'Nada acontece. O silêncio pesa e o lodo observa.'],
  ], { element: 'morte', region: 'pântano de morte' }),
  faixas('fab-viagem-floresta', 'Viagem — floresta', 'viagem', '1d6', [
    [1, 1, 'Um tronco cruzado na trilha, com marcas de garra novas.'],
    [2, 2, 'Fumaça de acampamento recente, abandonado às pressas, com a comida ainda quente.'],
    [3, 3, 'O canto dos pássaros cessa de repente, por tempo demais.'],
    [4, 4, 'Um lenhador perdido pede ajuda e oferece abrigo em troca de companhia.'],
    [5, 5, 'Um cervo branco observa de longe e some quando o grupo se aproxima.'],
    [6, 6, 'Nada acontece. A floresta apenas respira.'],
  ], { region: 'floresta' }),
  faixas('fab-viagem-estrada', 'Viagem — estrada', 'viagem', '1d6', [
    [1, 1, 'Um pedágio improvisado: homens armados cobram prata para passar.'],
    [2, 2, 'Uma caravana parada, com o eixo quebrado; precisam de ajuda e pagam bem.'],
    [3, 3, 'Peregrinos andam na mesma direção em silêncio, todos de olhos fechados.'],
    [4, 4, 'Um mensageiro apressado passa e deixa cair uma carta.'],
    [5, 5, 'Uma cruz de beira de estrada com flores frescas e ninguém por perto.'],
    [6, 6, 'Nada acontece. Só estrada e poeira.'],
  ], { region: 'estrada' }),
  faixas('fab-viagem-montanha', 'Viagem — montanha', 'viagem', '1d6', [
    [1, 1, 'Pedras rolam do alto; precisam de abrigo ou rapidez.'],
    [2, 2, 'Uma caverna rasa, com sinais de ocupação e cinzas ainda quentes.'],
    [3, 3, 'Vento forte traz sons de sino de algum lugar acima, onde não há nada.'],
    [4, 4, 'Uma trilha antiga, com degraus talhados, que ninguém recorda.'],
    [5, 5, 'Neve fresca com pegadas indo em uma só direção e terminando no meio do nada.'],
    [6, 6, 'Nada acontece. Só o vento e o frio.'],
  ], { region: 'montanha' }),
  faixas('fab-viagem-campo', 'Viagem — campos e aldeias', 'viagem', '1d6', [
    [1, 1, 'Uma festa de aldeia, animada, mas todos olham demais para os forasteiros.'],
    [2, 2, 'Um espantalho que não estava ali na ida.'],
    [3, 3, 'Camponeses discutem sobre uma cerca derrubada de dentro para fora.'],
    [4, 4, 'Uma criança vende ovos e conta um rumor, em troca de um doce ou de uma moeda.'],
    [5, 5, 'O sino toca fora de hora, e todos largam o trabalho e vão para a igreja.'],
    [6, 6, 'Nada acontece. Sol, grãos e silêncio.'],
  ], { region: 'campo' }),
  faixas('fab-viagem-rio', 'Viagem — rios e margens', 'viagem', '1d6', [
    [1, 1, 'A correnteza está forte demais para vadear; precisam de outro caminho.'],
    [2, 2, 'Um barqueiro oferece travessia por um preço estranho: uma lembrança.'],
    [3, 3, 'Lavadeiras param de cantar quando o grupo se aproxima.'],
    [4, 4, 'Algo grande se move debaixo d\'água, acompanhando o barco ou a margem.'],
    [5, 5, 'Um bote vazio preso nos juncos, ainda com uma lanterna acesa.'],
    [6, 6, 'Nada acontece. A água corre.'],
  ], { region: 'rio' }),
];

export const FACTORY_TABLE_IDS: ReadonlySet<string> = new Set(FACTORY_TABLES.map((t) => t.id));

export const TABLE_IDS = {
  nomesMasculinos: 'fab-nomes-masculinos',
  nomesFemininos: 'fab-nomes-femininos',
  sobrenomes: 'fab-sobrenomes',
  npcOficio: 'fab-npc-oficio',
  npcTraco: 'fab-npc-traco',
  npcQuer: 'fab-npc-quer',
  npcSabe: 'fab-npc-sabe',
  npcEsconde: 'fab-npc-esconde',
  npcPressao: 'fab-npc-pressao',
  lugarTipo: 'fab-lugar-tipo',
  lugarNome: 'fab-lugar-nome',
  lugarDetalhes: 'fab-lugar-detalhes',
  achados: 'fab-achados',
  pressagios: 'fab-pressagios',
} as const;

/** Junta as tabelas de fábrica com as do Mestre (a do Mestre vence quando o id é o mesmo). */
export function allTables(custom: readonly RollTable[] | undefined): RollTable[] {
  const byId = new Map<string, RollTable>();
  for (const t of FACTORY_TABLES) byId.set(t.id, t);
  for (const t of custom ?? []) byId.set(t.id, t);
  return Array.from(byId.values());
}

export function findTable(tables: readonly RollTable[], id: string): RollTable | undefined {
  return tables.find((t) => t.id === id);
}

// ── Tipos de tabela: agrupam a lista do Improviso (categoria livre -> rótulo e ordem) ──

const TABLE_TYPES: ReadonlyArray<{ type: string; label: string; categories: readonly string[] }> = [
  { type: 'clima', label: 'Clima', categories: ['clima'] },
  { type: 'npc', label: 'NPC', categories: ['npc', 'reacao'] },
  { type: 'nomes', label: 'Nomes', categories: ['nomes'] },
  { type: 'viagem', label: 'Viagem', categories: ['viagem'] },
  { type: 'lugares', label: 'Lugares', categories: ['lugares', 'lugar'] },
  { type: 'complicacao', label: 'Complicações paranormais', categories: ['complicacao', 'complicacoes'] },
  { type: 'rumores', label: 'Rumores', categories: ['rumores', 'rumor'] },
  { type: 'ganchos', label: 'Ganchos', categories: ['ganchos', 'gancho'] },
  { type: 'pressagios', label: 'Presságios', categories: ['relogio', 'pressagios', 'pressagio'] },
  { type: 'espolio', label: 'Espólio', categories: ['achados', 'espolio'] },
  { type: 'oraculo', label: 'Oráculo', categories: ['oraculo'] },
];

const OTHER_TYPE = { type: 'outras', label: 'Outras' } as const;

function categoryKey(category: string | undefined): string {
  return normalizeText((category ?? '').trim());
}

/** Tipo de uma tabela para o agrupamento: os conhecidos têm rótulo fixo; o resto usa a própria categoria. */
export function tableType(table: Pick<RollTable, 'category'>): { type: string; label: string } {
  const key = categoryKey(table.category);
  if (!key) return OTHER_TYPE;
  const known = TABLE_TYPES.find((t) => t.categories.includes(key));
  if (known) return { type: known.type, label: known.label };
  const raw = (table.category ?? '').trim();
  return { type: `cat:${key}`, label: capitalize(raw) };
}

// Compara rótulos ignorando acento, caixa e plural ("Lugar" ~ "Lugares", "Complicação paranormal" ~ "Complicações paranormais")
function sameLabel(a: string, b: string): boolean {
  const words = (s: string) => normalizeText(s.trim()).split(/\s+/).filter(Boolean);
  const wa = words(a);
  const wb = words(b);
  return wa.length > 0 && wa.length === wb.length && wa.every((w, i) => w.slice(0, 5) === wb[i].slice(0, 5));
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);
}

/**
 * Nome da tabela dentro do seu tipo, sem repetir o tipo: no grupo Clima, "Clima — primavera" vira
 * "Primavera"; no NPC, "Reação de NPC" vira "Reação"; no Oráculo, "Oráculo sim ou não" vira "Sim ou não".
 * Só para a lista do Improviso, onde o tipo já aparece; o resumo da sessão e o Cmd+K usam o nome inteiro.
 */
export function tableShortName(table: Pick<RollTable, 'name' | 'category'>): string {
  const name = table.name.trim();
  const { label } = tableType(table);
  const matches = (part: string) =>
    sameLabel(part, label) || (table.category ? sameLabel(part, table.category) : false);

  const dash = name.match(/^(.+?)\s+[—–-]\s+(.+)$/);
  if (dash && matches(dash[1])) return capitalize(dash[2]);

  const suffix = name.match(/^(.+?)\s+(?:de|do|da|dos|das)\s+(\S+)$/i);
  if (suffix && sameLabel(suffix[2], label)) return capitalize(suffix[1]);

  const prefix = name.match(/^(\S+)\s+(.+)$/);
  if (prefix && matches(prefix[1]) && !/^(?:de|do|da|dos|das|e)\s/i.test(prefix[2])) {
    return capitalize(prefix[2]);
  }
  return name;
}

export interface TableGroup {
  type: string;
  label: string;
  tables: RollTable[];
}

/** Agrupa as tabelas por tipo, na ordem de uso na mesa (conhecidos, depois os do Mestre, "Outras" por último). */
export function groupTablesByType(tables: readonly RollTable[]): TableGroup[] {
  const groups = new Map<string, TableGroup>();
  for (const t of tables) {
    const { type, label } = tableType(t);
    const group = groups.get(type) ?? { type, label, tables: [] };
    group.tables.push(t);
    groups.set(type, group);
  }
  const rank = (type: string) => {
    const i = TABLE_TYPES.findIndex((t) => t.type === type);
    if (i !== -1) return i;
    return type === OTHER_TYPE.type ? TABLE_TYPES.length + 1 : TABLE_TYPES.length;
  };
  return Array.from(groups.values()).sort(
    (a, b) => rank(a.type) - rank(b.type) || a.label.localeCompare(b.label, 'pt-BR')
  );
}
