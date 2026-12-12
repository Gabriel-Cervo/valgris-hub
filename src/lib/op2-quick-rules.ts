import { COMBAT_PHASES, DIE_STEPS, ELEMENTS, ESSENTIAL_CONDITIONS, MEMBRANE_STATES } from './op2-rules';

export interface QuickRuleRow {
  label: string;
  value: string;
  note?: string;
}

export interface QuickRuleEntry {
  id: string;
  title: string;
  subtitle: string;
  source: 'OP2 Beta 1.2' | 'Homebrew';
  keywords: string[];
  summary: string;
  rows: QuickRuleRow[];
  tip?: string;
}

const OPPRESSION_CHAIN = `${ELEMENTS.sangue.label} → ${ELEMENTS.conhecimento.label} → ${ELEMENTS.energia.label} → ${ELEMENTS.morte.label} → ${ELEMENTS.sangue.label}`;

export const OP2_QUICK_RULES: readonly QuickRuleEntry[] = [
  {
    id: 'rule-dts-passos',
    title: 'DTs 7 / 10 / 13, Passos & Críticos',
    subtitle: 'Testes básicos, ajuda, RA/RB e limites de dados',
    source: 'OP2 Beta 1.2',
    keywords: [
      'dt',
      'dt 7',
      'dt 10',
      'dt 13',
      'dificuldade',
      'teste',
      'passos',
      'critico',
      'falha critica',
      'ajuda',
      'ra',
      'rb',
      'dados extras',
    ],
    summary:
      'Role 1 dado de atributo + 1 dado de perícia e some. Igual ou maior que a DT passa. Limite absoluto: role no máximo 4 dados e some no máximo 3.',
    rows: [
      { label: 'DT 7 — Padrão', value: 'Ação arriscada comum', note: 'Ataques curtos, 1º círculo, Lesão/Trauma inicial.' },
      { label: 'DT 10 — Difícil', value: 'Pressão ou distância', note: 'Alcance longo (+3), 2º círculo, Recapitular/Compartilhar, Membrana Rompida.' },
      { label: 'DT 13 — Extremo', value: 'Feito quase impossível', note: 'Condições severas ou múltiplos agravantes (+3 cumulativo em Lesão/Trauma).' },
      { label: 'Escada de passos', value: DIE_STEPS.slice(0, 5).join(' < '), note: 'Nunca cai abaixo de d4; d20 só por efeito paranormal raro.' },
      { label: 'RA / RB', value: 'Maior / Menor dado', note: 'Valores individuais (mesmo se anulados pelo Pavor).' },
      { label: 'Ajuda (1 ação)', value: 'Perícia ≥ d6', note: 'd6/d8 = +1 passo · d10/d12 = +2 passos.' },
      { label: 'Sucesso crítico', value: '2+ dados iguais ≥ 6', note: 'Passa automático; em ataque ou estendido, soma as 2 maiores rolagens.' },
      { label: 'Falha crítica', value: 'Todos os dados = 1', note: 'Falha automática + penalidade (1d8: vexame, –1 passo, –d4 PV/PD ou perda).' },
    ],
    tip: 'Só peça teste quando a falha trouxer consequência real; caso contrário, a cena segue pela ficção.',
  },
  {
    id: 'rule-combat-phases',
    title: '3 Fases de Combate (Sem Iniciativa)',
    subtitle: 'Geral · Distância · Corpo a Corpo + manobras e PA',
    source: 'OP2 Beta 1.2',
    keywords: [
      'combate',
      'fases',
      'fase geral',
      'distancia',
      'corpo a corpo',
      'iniciativa',
      'dano',
      'armadura',
      'pa',
      'defender',
      'fintar',
      'mirar',
      'cobertura',
      'ocultacao',
    ],
    summary:
      'A rodada não usa iniciativa fixa: todos declaram e resolvem simultaneamente em três fases ordenadas.',
    rows: [
      ...COMBAT_PHASES.map((phase) => ({
        label: phase.label,
        value: phase.shortLabel,
        note: phase.desc,
      })),
      { label: 'Dano de ataque', value: 'RA + mod. da arma', note: 'Crítico soma as 2 maiores rolagens. Não letal com arma letal: –2 passos.' },
      { label: 'Pontos de Armadura (PA)', value: '1 PA → –10 dano', note: 'Ação livre ao sofrer dano físico (não reduz dano contínuo).' },
      { label: 'Defender-se / Mirar / Fintar', value: 'Fase Geral', note: 'Defender: Acrobacia/Luta +d6 oposto · Mirar: +d6 à distância · Fintar: Enganação vs Intuição (+2 passos).' },
      { label: 'Cobertura / Ocultação', value: '+3 DT / –1 a –2 passos', note: 'Cobertura leve ou Caído à distância: DT +3. Ocultação leve/total: –1 / –2 passos.' },
    ],
    tip: 'Ataques corpo a corpo mútuos viram teste oposto (maior acerta; empate ambos acertam se ≥ 7).',
  },
  {
    id: 'rule-conditions',
    title: 'Condições Essenciais & Combate',
    subtitle: '9 condições oficiais + regra de transtorno pela ficção',
    source: 'OP2 Beta 1.2',
    keywords: [
      'condicoes',
      'condicao',
      'atordoado',
      'caido',
      'imovel',
      'inconsciente',
      'sobrecarregado',
      'dano continuo',
      'vulneravel',
      'cansado',
      'desprevenido',
      'doente',
    ],
    summary:
      'Lista enxuta de condições em mesa: cinco estados táticos de combate e quatro condições essenciais de desgaste.',
    rows: [
      ...ESSENTIAL_CONDITIONS.map((cond) => ({
        label: cond.name,
        value: cond.category === 'combate' ? 'Combate' : 'Essencial',
        note: cond.effect,
      })),
      {
        label: 'Doente / Outros transtornos',
        value: 'Homebrew',
        note: 'Redução de –1 passo em testes afetados pela ficção até receber tratamento ou descanso.',
      },
    ],
    tip: 'Dano contínuo ignora PA; novo acúmulo sobe o dado 1 passo e acrescenta +1 rodada.',
  },
  {
    id: 'rule-membrane',
    title: 'Membrana em 5 Estados & Opressão',
    subtitle: 'Intacta → Estável → Danificada → Arruinada → Rompida',
    source: 'Homebrew',
    keywords: [
      'membrana',
      'intacta',
      'estavel',
      'danificada',
      'arruinada',
      'rompida',
      'elementos',
      'opressao',
      'sangue',
      'morte',
      'conhecimento',
      'energia',
      'medo',
      'outro lado',
    ],
    summary:
      'Histórias contadas com medo afinam a Membrana e moldam criaturas do Outro Lado. O estado local regula rituais e terror.',
    rows: [
      ...MEMBRANE_STATES.map((m) => ({
        label: m.label,
        value: m.id.toUpperCase(),
        note: m.ruleSummary,
      })),
      {
        label: 'Ciclo de Opressão',
        value: OPPRESSION_CHAIN,
        note: 'Ataque/ritual opressor: +1 passo e ignora RD paranormal. Proteção opressora: RD 10 ou +1 passo em resistências.',
      },
    ],
    tip: 'Em Valgris, a Membrana é Estável fora da Torre/Biblioteca Infinita.',
  },
  {
    id: 'rule-rest-supply',
    title: 'Descanso, Interlúdio & Dado de Suprimento',
    subtitle: 'Recuperação de PV/PD, Fogueira e provisões de viagem',
    source: 'Homebrew',
    keywords: [
      'descanso',
      'acampamento',
      'estalagem',
      'castelo',
      'valgris',
      'suprimento',
      'dado de suprimento',
      'interludio',
      'fogueira',
      'viagem',
      'economia',
      'prata',
      'escambo',
    ],
    summary:
      'A qualidade do abrigo define quanto o grupo recupera. Em viagem, o Dado de Suprimento controla rações e fadiga sem contabilidade miúda.',
    rows: [
      { label: 'Acampamento (ermo)', value: '+1d4 PV e +1d4 PD', note: 'Exige vigia ou risco de encontro; zera contadores de Lesão/Trauma da cena.' },
      { label: 'Estalagem / Abrigo seguro', value: 'Metade de PV e PD', note: 'Reativa tatuagens rituais; remove Exaustão paranormal.' },
      { label: 'Castelo de Valgris', value: 'Total de PV (+ alas)', note: 'Recupera PV totais, reativa tatuagens e permite ações de Tempo no Castelo (Relógios).' },
      { label: 'Interlúdio de Fogueira', value: '1×/viagem ou abrigo', note: 'História de 1 min na fogueira → +1d4 PD ou +d4 bônus na próxima cena.' },
      { label: 'Tempo no Castelo', value: '1 atividade/PJ', note: 'Superar lesão, treinar perícia, fabricar/consertar, estudar ritual, tratar trauma ou fortalecer relação.' },
      { label: 'Dado de Suprimento', value: 'd4 / d6 / d8 / d10', note: 'd4 a pé · d6 com Cozinha · +1 passo com Estábulo · d8 carroça (d10 com Cozinha). Cai 1 passo ao rolar 1–2.' },
      { label: 'Fadiga & Economia', value: 'Mín. 1 PV/PD · Pratas', note: 'Fadiga de suprimento nunca reduz PV/PD abaixo de 1. Comércio em moedas de prata ou escambo.' },
    ],
    tip: 'Na Fase de Abrigo em Valgris, role 1d12 ≤ Atenção para checar complicações na região.',
  },
  {
    id: 'rule-pay-with-life',
    title: 'Rituais & Pagar com a Vida',
    subtitle: 'Círculos, conjuração e Tabela O Preço do Outro Lado (1d10)',
    source: 'Homebrew',
    keywords: [
      'ritual',
      'rituais',
      'pagar com a vida',
      'preco do outro lado',
      'pd',
      'circulo',
      'simbolo',
      'componentes',
      'contrafluxo',
      'bruxaria',
      'ocultismo',
    ],
    summary:
      'Sem PD suficiente, o conjurador zera os PD atuais e paga cada PD faltante em 1 PV — forçando a Membrana pela própria carne.',
    rows: [
      { label: '1º / 2º / 3º Círculo', value: 'DT 7 (3 PD) · DT 10 (5 PD) · DT 12 (7 PD)', note: 'Teste: Mente + Bruxaria/Ocultismo. Sem componentes do elemento: –2 passos.' },
      { label: 'Ações & Símbolo', value: '2 ações (1 se pronto)', note: 'Desenhar + Executar (Fase Geral). Página de caderno ou tatuagem ativa = 1 ação.' },
      { label: 'Falha / Falha crítica', value: '–1 PD / Contrafluxo (d8)', note: 'Falha consome símbolo e custa 1 PD. Crítico: sem custo em PD (ou soma 2 maiores se usar RA).' },
      { label: 'Pagar com a Vida', value: 'Zera PD + resto em PV', note: 'Rola 1d10 (–1 cumulativo por uso anterior na campanha, mín. 1) em O Preço do Outro Lado. Medo sempre rola.' },
      { label: 'Preço 1–4 (Permanente)', value: '–1 PD máx · –1 PV máx · Memória · Mácula', note: '1: –1 PD máx · 2: –1 PV máx · 3: arranca memória/Relação · 4: marca elemental (–1 passo social).' },
      { label: 'Preço 5–10 (Imediato/Cena)', value: 'Trauma · Pavor · Contrafluxo · Eco', note: '5: Trauma direto · 6: Pavor d6 + d4 · 7: Contrafluxo · 8: Membrana afina · 9: –1 passo físico até abrigo · 10: só eco.' },
    ],
    tip: 'Zerar PD pagando um ritual não dispara Trauma na hora, mas qualquer dano emocional seguinte já exige teste.',
  },
  {
    id: 'rule-dread-escalation',
    title: 'Dado de Pavor, Lesão/Trauma & Escalada',
    subtitle: 'Anulação pelo medo, 0 PV/PD, Dado de Escalada e Tigela de Tensão',
    source: 'OP2 Beta 1.2',
    keywords: [
      'pavor',
      'dado de pavor',
      'controlar',
      'abracar',
      'lesao',
      'trauma',
      'morrendo',
      '0 pv',
      '0 pd',
      'primeiros socorros',
      'escalada',
      'dado de escalada',
      'tigela de tensao',
    ],
    summary:
      'O Dado de Pavor corroi rolagens normais; chegar a 0 PV ou 0 PD dispara testes com DT crescente; Escalada acelera combates longos.',
    rows: [
      { label: 'Dado de Pavor (d6)', value: 'Anula dados < Pavor', note: 'Não entra na soma. Anulou tudo = Falha Crítica. Rolar 1 no Pavor encerra o efeito.' },
      { label: 'Controlar / Abraçar', value: '1 PD / 5 PD', note: 'Controlar (1 PD): –1 passo no Pavor antes do teste. Abraçar (5 PD): converte Pavor em dado bônus.' },
      { label: 'Teste de Lesão (0 PV)', value: 'Físico + Vigor · DT 7 (+3/vez)', note: 'Sucesso: inconsciente e moribundo · Crítico: +1 PV · Falha: 1d20 + patamar na Tabela de Lesões · Falha crítica: morre.' },
      { label: 'Primeiros Socorros', value: 'Mente + Medicina · DT 7 (+3)', note: 'Sem maleta ou em si mesmo: –2 passos.' },
      { label: 'Teste de Trauma (0 PD)', value: 'Emoção + Disciplina · DT 7 (+3/vez)', note: 'Falha: 1d20 + patamar na Tabela de Traumas (1–4 Colapso total).' },
      { label: 'Dado de Escalada (HB)', value: 'Rodada 2+: d6 sobe 1→6', note: 'Visível na mesa: 2–3 concede +1 passo nos ataques; 4+ concede +d4 nos ataques.' },
      { label: 'Tigela de Tensão (HB)', value: 'Até 6d6 na exploração', note: 'Ação demorada/barulho soma 1d6; role ao fechar 6 ou imprudência — cada 1 gera complicação.' },
    ],
    tip: 'RA e RB ainda consideram os valores individuais mesmo quando anulados pelo Dado de Pavor.',
  },
  {
    id: 'rule-investigation-flow',
    title: 'Investigação, Acesso & Fail Forward',
    subtitle: 'Fluxo de cena investigativa, Recapitular, Desafios e Acordo do Diabo',
    source: 'OP2 Beta 1.2',
    keywords: [
      'investigacao',
      'investigar',
      'observar',
      'examinar',
      'recapitular',
      'compartilhar',
      'pista',
      'acesso',
      'destrancar',
      'arrombar',
      'escalar',
      'sucesso com custo',
      'fail forward',
      'acordo do diabo',
      'flashback',
    ],
    summary:
      'Estrutura rápida para Pontos de Interesse sem travar pistas essenciais, somada às ferramentas de ritmo da mesa.',
    rows: [
      { label: 'Investigar um Ponto', value: 'Passivo (≤ dado) + 2ª etapa', note: '1) Escolhe perícia e ganha tudo com DT ≤ dado. 2) Escolhe Observar (outra perícia passiva) ou Examinar (rola 1ª; sem info nova = –1 PD).' },
      { label: 'Recapitular / Compartilhar', value: 'DT 10 (1 sucesso/cena)', note: 'Recapitular: Intuição DT 10 → pista nova. Compartilhar: aliado faz Inspecionar DT 10 sem ação.' },
      { label: 'Desafios de Acesso', value: 'Crime / Atletismo / Acrobacia', note: 'Destrancar: d4=1..d12=5 tentativas · Arrombar: 1 PV + Atletismo acumula RA até PA · Escalar (meta 10): rápida DT 8 (+RA) ou cautelosa DT 6 (+RB).' },
      { label: 'Sucesso com Custo (HB)', value: 'Falha por 1–2 pontos', note: 'Fora de combate, ofereça sucesso pagando Tempo (+1 Contagem), Desgaste (1d4 PV/PD), Recurso, Atenção ou Posição.' },
      { label: 'Acordo do Diabo & Flashback (HB)', value: '+1 passo/+d6 · 1×/jornada', note: 'Acordo: bônus antes da rolagem em troca de complicação garantida. Flashback: 1×/jornada (ou 2 PD / 1 prata).' },
    ],
    tip: 'Pistas essenciais nunca ficam presas em uma única rolagem falha — use Observar, Recapitular ou Sucesso com Custo.',
  },
] as const;
