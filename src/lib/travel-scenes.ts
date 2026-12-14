import type { HexTile } from '../types/hexcrawl';
import type { DieRoller } from './roll-tables';
import { newId } from './session-log';

const trails: Record<string, string[]> = {
  floresta: [
    'Uma javalina protege os filhotes no meio da trilha. Esperar que atravessem ou abrir caminho pela mata fechada?',
    'Um lobo preso num laço rosna quando alguém se aproxima. Outro responde entre as árvores. Quem fica de vigia enquanto o grupo decide o que fazer?',
    'Um cervo branco some entre as faias. No lugar das pegadas há marcas de pés descalços. Até onde vocês seguem o rastro?',
  ],
  estrada: [
    'Um carroceiro perdeu a roda e oferece carona até a próxima aldeia a quem ficar para ajudar. Quanto tempo podem perder?',
    'Uma peregrina pede companhia. Na curva seguinte, ela aponta para duas pessoas que a seguem desde o amanhecer. Onde vocês se escondem para observá-las?',
  ],
  montanha: [
    'Cascalho despenca da encosta. Uma cabra manca tenta alcançar o rebanho. Seguir as cabras pela crista ou procurar abrigo até as pedras pararem?',
    'A névoa abre por um instante e revela uma escada na rocha. Quem sobe para reconhecer o vale antes que a vista se feche?',
  ],
  campo: [
    'Um cavalo sem cavaleiro arrasta um alforje aberto. Tentar acalmá-lo ou seguir o rastro de objetos que deixou para trás?',
    'Um pastor oferece queijo por ajuda. As ovelhas se recusam a passar por um espantalho que se move contra o vento. Quem vai olhar de perto?',
  ],
  rio: [
    'Um bote vazio gira na correnteza. Alguém chama por socorro na outra margem. Tentar alcançar o bote ou correr até o vau?',
    'Uma lontra sai dos juncos com uma bolsa de couro. Segui-la pela lama ou procurar o dono na margem?',
  ],
  'pântano de morte': [
    'Uma voz pede ajuda no nevoeiro. A cada resposta, o chão cede um pouco mais. Como marcar o caminho de volta?',
    'As rãs se calam. Bolhas grandes cercam a única faixa de terra firme. Atravessar agora ou recuar até os juncos?',
  ],
};

const camp = [
  'Olhos brilham além da fogueira. Um lobo fareja o saco de provisões. Quem tenta afastá-lo sem acordar o resto do grupo?',
  'Uma viajante encharcada pede um lugar junto ao fogo. Ela oferece uma notícia da estrada. O que vocês perguntam antes de deixá-la entrar?',
  'O vento espalha brasas pela palha. Salvar as mantas ou apagar o fogo antes que alcance os alforjes?',
  'Na troca da guarda, há uma tigela a mais junto ao fogo. Quem se lembra de ter servido a última porção?',
  'Três batidas vêm do escuro. Quando a vigia se move, as batidas repetem o ritmo dos passos. Como testar o que está ouvindo?',
  'A chuva abre uma goteira sobre as provisões. Há abrigo adiante, mas alguém já acendeu uma luz lá dentro. Mudar de lugar ou dividir as capas?',
];

export function hasLandmark(hex: HexTile) {
  return Boolean(
    hex.poiModel ||
    hex.title.trim() ||
    hex.description.trim() ||
    hex.rumorTitle?.trim() ||
    hex.rumorDescription?.trim()
  );
}

export function drawScene(region: string, camping: boolean, roll: DieRoller) {
  const pool = camping ? camp : (trails[region] ?? trails.campo);
  return {
    id: newId('evt'),
    tableName: (camping ? 'Acampamento' : 'Travessia') + ' · ' + region,
    text: pool[roll(pool.length) - 1],
  };
}
