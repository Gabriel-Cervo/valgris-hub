import type {
  ArcanaEntry,
  AttributeKey,
  CombatPhase,
  DieStep,
  ElementType,
  MembraneState,
  RollResult,
  RolledDie,
  SkillId,
  TierType,
} from '../types';

/** Passos humanos padrão (d4..d12) e teto paranormal (d20) — Beta 1.2 */
export const DIE_STEPS: readonly DieStep[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'] as const;
export const HUMAN_DIE_STEPS: readonly DieStep[] = ['d4', 'd6', 'd8', 'd10', 'd12'] as const;

export const DIE_SIDES: Record<DieStep, number> = {
  d4: 4,
  d6: 6,
  d8: 8,
  d10: 10,
  d12: 12,
  d20: 20,
};

export const DIE_LEVEL_LABELS: Record<DieStep, string> = {
  d4: 'Destreinado / Abaixo da média',
  d6: 'Treinado / Média humana',
  d8: 'Especialista / Acima da média',
  d10: 'Mestre / Muito acima da média',
  d12: 'Grão-mestre / Ápice humano',
  d20: 'Limiar paranormal',
};

export function stepDie(die: DieStep, delta: number, allowParanormal = false): DieStep {
  const ladder = allowParanormal ? DIE_STEPS : HUMAN_DIE_STEPS;
  const currentIdx = DIE_STEPS.indexOf(die);
  if (currentIdx === -1) return 'd4';
  if (!allowParanormal && die === 'd20' && delta >= 0) return 'd20';
  const maxIdx = ladder.length - 1;
  const nextIdx = Math.max(0, Math.min(maxIdx, currentIdx + delta));
  return DIE_STEPS[nextIdx];
}

export function parseDieStep(raw: string | undefined, fallback: DieStep = 'd4'): DieStep {
  if (!raw) return fallback;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'd4' || cleaned === 'd6' || cleaned === 'd8' || cleaned === 'd10' || cleaned === 'd12' || cleaned === 'd20') {
    return cleaned;
  }
  return fallback;
}

export const ATTRIBUTES: Record<AttributeKey, { key: AttributeKey; label: string; short: string; desc: string }> = {
  fisico: {
    key: 'fisico',
    label: 'Físico',
    short: 'FÍS',
    desc: 'Força muscular, coordenação motora, velocidade e fôlego.',
  },
  mente: {
    key: 'mente',
    label: 'Mente',
    short: 'MEN',
    desc: 'Velocidade de raciocínio, educação e percepção.',
  },
  emocao: {
    key: 'emocao',
    label: 'Emoção',
    short: 'EMO',
    desc: 'Força de vontade, magnetismo social e instintos.',
  },
};

export interface SkillDefinition {
  id: SkillId;
  label: string;
  attribute: AttributeKey;
  desc: string;
  hasSpecializations?: boolean;
}

/** 20 perícias oficiais do Ordem Paranormal 2 — Playtest Beta 1.2 */
export const SKILLS: readonly SkillDefinition[] = [
  { id: 'acrobacia', label: 'Acrobacia', attribute: 'fisico', desc: 'Movimentos ágeis, piruetas, equilibrar-se e Defender-se.' },
  { id: 'animais', label: 'Animais', attribute: 'emocao', desc: 'Manejar animais, acalmar feras, cavalgar.' },
  { id: 'aptidao', label: 'Aptidão', attribute: 'mente', desc: 'Conhecimento específico (Artes, Erudição, Folclore, Guerra, Nobreza, Religião).', hasSpecializations: true },
  { id: 'atletismo', label: 'Atletismo', attribute: 'fisico', desc: 'Correr, escalar, nadar, remar, saltar.' },
  { id: 'bruxaria', label: 'Bruxaria | Ocultismo', attribute: 'mente', desc: 'Conhecimento sobre magia, rituais e o Outro Lado.' },
  { id: 'crime', label: 'Crime', attribute: 'fisico', desc: 'Furtar objetos, abrir fechaduras, falsificar pergaminhos.' },
  { id: 'disciplina', label: 'Disciplina', attribute: 'emocao', desc: 'Estudar, meditar, resistir a traumas, pavor e sustos.' },
  { id: 'enganacao', label: 'Enganação', attribute: 'emocao', desc: 'Mentir, disfarçar-se, espalhar boatos, fintar.' },
  { id: 'furtividade', label: 'Furtividade', attribute: 'fisico', desc: 'Esconder-se, andar sem ser visto ou ouvido, emboscar.' },
  { id: 'inspecionar', label: 'Inspecionar', attribute: 'mente', desc: 'Pesquisar selos e pergaminhos, analisar evidências.' },
  { id: 'intimidar', label: 'Intimidar', attribute: 'emocao', desc: 'Assustar pessoas, coagi-las a fazer o que você quer.' },
  { id: 'intuicao', label: 'Intuição', attribute: 'emocao', desc: 'Sexto sentido para analisar pessoas e ambientes.' },
  { id: 'luta', label: 'Luta', attribute: 'fisico', desc: 'Atacar desarmado ou com armas corpo a corpo; manobras.' },
  { id: 'medicina', label: 'Medicina', attribute: 'mente', desc: 'Primeiros socorros, ervas curativas, tratamentos.' },
  { id: 'oficio', label: 'Ofício', attribute: 'mente', desc: 'Fabricar e consertar itens (Alquimia, Carpintaria, Metalurgia).', hasSpecializations: true },
  { id: 'percepcao', label: 'Percepção', attribute: 'mente', desc: 'Notar coisas pela visão, audição e olfato; revistar lugares.' },
  { id: 'persuasao', label: 'Persuasão', attribute: 'emocao', desc: 'Convencer pessoas com retórica e argumentos.' },
  { id: 'pontaria', label: 'Pontaria', attribute: 'fisico', desc: 'Atacar com armas de arremesso ou de disparo.' },
  { id: 'sobrevivencia', label: 'Sobrevivência', attribute: 'mente', desc: 'Montar acampamento, rastrear presas, guiar-se pelas estrelas.' },
  { id: 'vigor', label: 'Vigor', attribute: 'fisico', desc: 'Manter o fôlego, resistir a venenos, testes de lesão.' },
] as const;

export const SKILL_MAP: Record<SkillId, SkillDefinition> = Object.fromEntries(
  SKILLS.map((s) => [s.id, s])
) as Record<SkillId, SkillDefinition>;

export function createDefaultSkills(): Record<SkillId, DieStep> {
  return Object.fromEntries(SKILLS.map((s) => [s.id, 'd4'])) as Record<SkillId, DieStep>;
}

/** 3 fases oficiais de combate do Playtest Beta 1.2 (sem iniciativa) */
export const COMBAT_PHASES: readonly {
  id: CombatPhase;
  order: number;
  label: string;
  shortLabel: string;
  desc: string;
}[] = [
  {
    id: 'geral',
    order: 1,
    label: '1. Fase Geral',
    shortLabel: 'Geral',
    desc: 'Qualquer ação exceto ataques: Defender-se, Fintar, Mirar, Atrapalhar, Preparar, habilidades, itens ou mudar de zona.',
  },
  {
    id: 'distancia',
    order: 2,
    label: '2. Ataques à Distância',
    shortLabel: 'Distância',
    desc: 'Disparos e arremessos (Físico + Pontaria vs DT 7; alcance longo +3 DT). Acontecem simultaneamente dentro da fase.',
  },
  {
    id: 'corpo-a-corpo',
    order: 3,
    label: '3. Ataques Corpo a Corpo',
    shortLabel: 'Corpo a Corpo',
    desc: 'Golpes (Físico + Luta vs DT 7 ou teste oposto) e manobras: Agarrar, Derrubar, Desarmar, Empurrar, Quebrar.',
  },
] as const;

export const TIER_BONUS: Record<TierType, { label: string; tableBonus: number }> = {
  iniciante: { label: 'Iniciante', tableBonus: 0 },
  veterano: { label: 'Veterano (+1)', tableBonus: 1 },
  elite: { label: 'Elite (+2)', tableBonus: 2 },
  lenda: { label: 'Lenda (+3)', tableBonus: 3 },
};

export interface TableOutcome {
  min: number;
  max: number;
  name: string;
  effect: string;
  severity: 'fatal' | 'permanent' | 'temporary' | 'relief';
}

/** Tabela oficial de Lesões (d20 + patamar) — Beta 1.2 */
export const LESION_TABLE: readonly TableOutcome[] = [
  { min: 1, max: 4, name: 'Morte súbita', effect: 'Morre imediatamente.', severity: 'fatal' },
  { min: 5, max: 9, name: 'Morte lenta', effect: 'Recupera 1 PV e acorda; age na próxima rodada e morre ao fim dela (nada impede).', severity: 'fatal' },
  { min: 10, max: 10, name: 'Laceração profunda', effect: 'Perde 2 PV máximos permanentemente. Acumula.', severity: 'permanent' },
  { min: 11, max: 11, name: 'Sem olho', effect: '–1 em Percepção e Pontaria (permanente).', severity: 'permanent' },
  { min: 12, max: 12, name: 'Sem mão', effect: 'Só empunha um item; tarefas de duas mãos sofrem redução de passo ou falham.', severity: 'permanent' },
  { min: 13, max: 13, name: 'Sem pé', effect: 'Duas reduções de passo em testes de movimentar-se e perseguições a pé.', severity: 'permanent' },
  { min: 14, max: 14, name: 'Tendão comprometido', effect: '–2 em Acrobacia (permanente).', severity: 'permanent' },
  { min: 15, max: 15, name: 'Músculo comprometido', effect: '–2 em Atletismo (permanente).', severity: 'permanent' },
  { min: 16, max: 16, name: 'Órgão interno comprometido', effect: '–2 em Vigor (permanente).', severity: 'permanent' },
  { min: 17, max: 17, name: 'Órgão sensorial comprometido', effect: '–2 em Percepção (permanente).', severity: 'permanent' },
  { min: 18, max: 18, name: 'Cicatriz assustadora', effect: '–2 em Persuasão, +1 em Intimidar (permanente).', severity: 'permanent' },
  { min: 19, max: 19, name: 'Contusão', effect: 'Físico –1 passo até o fim da cena.', severity: 'temporary' },
  { min: 20, max: 99, name: 'Surto de adrenalina', effect: 'Sem sequelas; recupera 1 PV.', severity: 'relief' },
] as const;

/** Tabela oficial de Traumas (d20 + patamar) — Beta 1.2 */
export const TRAUMA_TABLE: readonly TableOutcome[] = [
  { min: 1, max: 4, name: 'Colapso total', effect: 'A mente sucumbe; o corpo vira uma casca oca. Personagem perdido.', severity: 'fatal' },
  { min: 5, max: 6, name: 'Transtorno de estresse pós-traumático', effect: 'Dano emocional sofrido +1 (dura até ser curado).', severity: 'permanent' },
  { min: 7, max: 8, name: 'Degradação cognitiva', effect: '–1 em Mente (dura até ser curado).', severity: 'permanent' },
  { min: 9, max: 10, name: 'Mácula psíquica', effect: '–1 em Emoção (dura até ser curado).', severity: 'permanent' },
  { min: 11, max: 12, name: 'Chaga da alma', effect: 'Perde 2 PD máximos (dura até ser curado).', severity: 'permanent' },
  { min: 13, max: 14, name: 'Retração defensiva', effect: '–2 em Persuasão e Intuição (dura até ser curado).', severity: 'permanent' },
  { min: 15, max: 17, name: 'Pânico', effect: 'Recebe um Dado de Pavor (d6; se já tiver, sobe 1 passo).', severity: 'temporary' },
  { min: 18, max: 19, name: 'Estupor catatônico', effect: 'Perde a ação na próxima rodada.', severity: 'temporary' },
  { min: 20, max: 99, name: 'Injeção de ânimo', effect: 'Sem sequelas; recupera 1 PD.', severity: 'relief' },
] as const;

export function lookupTableOutcome(table: readonly TableOutcome[], roll: number): TableOutcome {
  return table.find((entry) => roll >= entry.min && roll <= entry.max) ?? table[table.length - 1];
}

/** 5 elementos + mundano + Ciclo Direcional de Opressão (Homebrew OP1 -> Beta 1.2) */
export const ELEMENTS: Record<
  ElementType,
  {
    id: ElementType;
    label: string;
    motto: string;
    color: string;
    oppresses?: ElementType;
    oppressedBy?: ElementType;
  }
> = {
  mundano: {
    id: 'mundano',
    label: 'Mundano',
    motto: 'Aço, pedra, pão e coragem humana.',
    color: '#968f84',
  },
  sangue: {
    id: 'sangue',
    label: 'Sangue',
    motto: 'Tudo começa pelo Sangue.',
    color: '#d65a6e',
    oppresses: 'conhecimento',
    oppressedBy: 'morte',
  },
  morte: {
    id: 'morte',
    label: 'Morte',
    motto: 'Tudo tem um começo e um fim.',
    color: '#bfb3a0',
    oppresses: 'sangue',
    oppressedBy: 'energia',
  },
  conhecimento: {
    id: 'conhecimento',
    label: 'Conhecimento',
    motto: 'Saber tudo é perder tudo.',
    color: '#e8b83c',
    oppresses: 'energia',
    oppressedBy: 'sangue',
  },
  energia: {
    id: 'energia',
    label: 'Energia',
    motto: 'O caos é inevitável.',
    color: '#5a9ec4',
    oppresses: 'morte',
    oppressedBy: 'conhecimento',
  },
  medo: {
    id: 'medo',
    label: 'Medo',
    motto: 'O Medo é infinito.',
    color: '#eee4d2',
  },
};

export const MEMBRANE_STATES: readonly {
  id: MembraneState;
  label: string;
  ruleSummary: string;
}[] = [
  { id: 'intacta', label: '1. Intacta', ruleSummary: 'Zero paranormal. Nenhum ritual ou poder funciona.' },
  { id: 'estavel', label: '2. Estável', ruleSummary: 'Sem manifestação espontânea. Apenas rituais de 1º círculo (sem Medo).' },
  { id: 'danificada', label: '3. Danificada', ruleSummary: 'Regras padrão. Todos os círculos funcionam; criaturas surgem do medo local.' },
  { id: 'arruinada', label: '4. Arruinada', ruleSummary: 'Rituais do elemento +1 passo, mas 1 dispara Contrafluxo. Disciplina –1 passo.' },
  { id: 'rompida', label: '5. Rompida', ruleSummary: 'Leis físicas falham. Entrar exige Emoção + Disciplina DT 10 ou Dado de Pavor.' },
] as const;

export const ESSENTIAL_CONDITIONS: readonly { name: string; category: 'combate' | 'essencial'; effect: string }[] = [
  { name: 'Atordoado', category: 'combate', effect: 'Consciente, mas incapaz de agir nesta rodada.' },
  { name: 'Caído', category: 'combate', effect: '–1 passo em testes físicos. Corpo a corpo contra ele +1 passo; distância +3 DT.' },
  { name: 'Imóvel', category: 'combate', effect: 'Não consegue se mover na mesma zona nem mudar de zona.' },
  { name: 'Inconsciente', category: 'combate', effect: 'Desacordado e incapaz de agir.' },
  { name: 'Sobrecarregado', category: 'combate', effect: 'Gasta 1 ação para se mover na mesma zona; não muda de zona.' },
  { name: 'Dano contínuo', category: 'essencial', effect: 'Sofre d4 por rodada (ignora PA; novo acúmulo sobe o dado 1 passo e +1 rodada).' },
  { name: 'Vulnerável', category: 'essencial', effect: 'Sofre +d4 de dano de todos os efeitos (cada acúmulo sobe 1 passo).' },
  { name: 'Cansado', category: 'essencial', effect: 'Habilidades e esforços custam +2 PD.' },
  { name: 'Desprevenido', category: 'essencial', effect: '–3 na DT para ser acertado; –1 passo em testes opostos e resistências.' },
] as const;

/** 22 Arcanos Maiores da Biblioteca Infinita (Gerenciamento de Base Homebrew) */
export const TAROT_ARCANA: readonly ArcanaEntry[] = [
  // Luz / Guia (7)
  { numero: 1, nome: 'O Mago', grupo: 'luz', foco: 'Resposta prática e direta: ferramenta, método ou fraqueza utilizável agora.' },
  { numero: 2, nome: 'A Sacerdotisa', grupo: 'luz', foco: 'Segredo oculto revelado com clareza; mostra o que estava atrás das aparências.' },
  { numero: 9, nome: 'O Eremita', grupo: 'luz', foco: 'Pista precisa de quem já passou por ali (diário, atalho, nome antigo ou mapa).' },
  { numero: 14, nome: 'A Temperança', grupo: 'luz', foco: 'Conecta duas pistas soltas; aponta como conter o problema sem força bruta.' },
  { numero: 17, nome: 'A Estrela', grupo: 'luz', foco: 'Achado raro ou sinal favorável: recurso valioso, abrigo seguro ou esperança real.' },
  { numero: 19, nome: 'O Sol', grupo: 'luz', foco: 'Verdade inteira às claras; desfaz mentiras, enganos ou meias-verdades.' },
  { numero: 21, nome: 'O Mundo', grupo: 'luz', foco: 'Visão completa do quadro (origem, mapa inteiro ou ciclo completo do mistério).' },
  // Ambíguas / Enigma (9)
  { numero: 0, nome: 'O Louco', grupo: 'ambigua', foco: 'Pista verdadeira misturada a um passo no escuro: mostra o destino, omite o risco.' },
  { numero: 3, nome: 'A Imperatriz', grupo: 'ambigua', foco: 'Resposta farta em detalhes, coberta de símbolos; exige tempo extra para filtrar.' },
  { numero: 4, nome: 'O Imperador', grupo: 'ambigua', foco: 'Fato exato sob condição: exige ordem, regra da Torre ou deixar pequeno tributo.' },
  { numero: 5, nome: 'O Hierofante', grupo: 'ambigua', foco: 'Resposta em rito, doutrina ou língua antiga; pede confirmação em campo.' },
  { numero: 6, nome: 'Os Enamorados', grupo: 'ambigua', foco: 'Duas rotas possíveis — aprofundar uma fecha a outra ou expõe um vínculo.' },
  { numero: 7, nome: 'O Carro', grupo: 'ambigua', foco: 'Aponta direção e urgência: o caminho existe, mas o relógio já está correndo.' },
  { numero: 8, nome: 'A Força', grupo: 'ambigua', foco: 'Volume acorrentado: entrega metade agora e o resto só enfrentando o perigo.' },
  { numero: 10, nome: 'A Roda da Fortuna', grupo: 'ambigua', foco: 'Verdade instável — vale hoje, mas a situação muda rápido lá fora.' },
  { numero: 11, nome: 'A Justiça', grupo: 'ambigua', foco: 'Troca exata: entrega uma verdade precisa se o leitor escrever uma verdade própria.' },
  // Preço / Perda (6)
  { numero: 12, nome: 'O Enforcado', grupo: 'perda', foco: 'Verdade invertida ou incômoda; a Torre leva um pedaço de memória.' },
  { numero: 13, nome: 'A Morte', grupo: 'perda', foco: 'Rastro de uma perda ou fim inevitável; arranca calma e calor do leitor.' },
  { numero: 15, nome: 'O Diabo', grupo: 'perda', foco: 'Atalho perigoso ou segredo proibido revelado junto com seu custo.' },
  { numero: 16, nome: 'A Torre', grupo: 'perda', foco: 'Revelação brusca que desmonta uma certeza do caso ou do personagem.' },
  { numero: 18, nome: 'A Lua', grupo: 'perda', foco: 'Verdade real envolta em medo ou distorção que continua ecoando ao sair.' },
  { numero: 20, nome: 'O Julgamento', grupo: 'perda', foco: 'Responde expondo junto uma verdade implacável sobre o passado de quem perguntou.' },
] as const;

export function rollSingleDie(sides: number): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return (buf[0] % sides) + 1;
  }
  return Math.floor(Math.random() * sides) + 1;
}

export interface Op2RollInput {
  actorName: string;
  sheetId?: string;
  label: string;
  dice: DieStep[];
  dreadDie?: DieStep | null;
  dt?: number;
  secret?: boolean;
  /** Limiar de crítico (padrão Beta 1.2 = 6; habilidade Crítico Superior = 5) */
  critThreshold?: number;
}

/**
 * Motor oficial de testes do Ordem Paranormal 2 — Playtest Beta 1.2:
 * - Rola até 4 dados (e soma no máximo os 3 maiores).
 * - Dado de Pavor não soma; anula para a soma todos os dados com valor < resultado do Pavor.
 *   Se anular todos, resulta em 0 e Falha Crítica. Se o Pavor rolar 1, o efeito termina.
 * - RA e RB usam os valores individuais mesmo se anulados pelo Pavor.
 * - Sucesso Crítico: 2+ dados mantidos (após descartar o menor quando há 4) com o mesmo valor >= 6.
 * - Falha Crítica: todos os dados rolaram 1, ou o Pavor anulou todos os dados.
 */
export function executeOp2Roll(input: Op2RollInput): RollResult {
  const critMin = input.critThreshold ?? 6;
  const clampedDice = input.dice.slice(0, 4);

  const rolled: RolledDie[] = clampedDice.map((step, idx) => {
    const sides = DIE_SIDES[step];
    return {
      sides,
      value: rollSingleDie(sides),
      kind: idx < 2 ? 'normal' : 'bonus',
    };
  });

  // Se rolou 4 dados, descarta o menor valor para soma e determinação de crítico
  if (rolled.length === 4) {
    let minIdx = 0;
    for (let i = 1; i < rolled.length; i++) {
      if (rolled[i].value < rolled[minIdx].value) minIdx = i;
    }
    rolled[minIdx].dropped = true;
  }

  let dreadDieValue: number | null = null;
  let dreadCleared = false;
  if (input.dreadDie) {
    const dSides = DIE_SIDES[input.dreadDie];
    dreadDieValue = rollSingleDie(dSides);
    dreadCleared = dreadDieValue === 1;
    for (const d of rolled) {
      if (!d.dropped && d.value < dreadDieValue) {
        d.cancelled = true;
      }
    }
  }

  const keptForCrit = rolled.filter((d) => !d.dropped);
  const keptForSum = keptForCrit.filter((d) => !d.cancelled);

  const allValues = rolled.map((d) => d.value);
  const ra = allValues.length > 0 ? Math.max(...allValues) : 0;
  const rb = allValues.length > 0 ? Math.min(...allValues) : 0;
  const total = keptForSum.reduce((acc, d) => acc + d.value, 0);

  // Sucesso crítico: 2+ dados (entre os não descartados e não anulados) iguais e >= critMin
  const counts = new Map<number, number>();
  for (const d of keptForSum) {
    counts.set(d.value, (counts.get(d.value) ?? 0) + 1);
  }
  let isCritSuccess = false;
  for (const [val, count] of counts.entries()) {
    if (val >= critMin && count >= 2) {
      isCritSuccess = true;
      break;
    }
  }

  const allOnes = rolled.length > 0 && rolled.every((d) => d.value === 1);
  const allCancelledByDread = dreadDieValue !== null && keptForSum.length === 0;
  const isCritFailure = allOnes || allCancelledByDread;

  const success =
    input.dt !== undefined
      ? isCritSuccess
        ? true
        : isCritFailure
          ? false
          : total >= input.dt
      : undefined;

  const fullDiceList: RolledDie[] = [...rolled];
  if (input.dreadDie && dreadDieValue !== null) {
    fullDiceList.push({
      sides: DIE_SIDES[input.dreadDie],
      value: dreadDieValue,
      kind: 'dread',
    });
  }

  return {
    id: `roll-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actorName: input.actorName,
    sheetId: input.sheetId,
    label: input.label,
    dice: fullDiceList,
    dreadDieValue,
    dreadCleared,
    total,
    ra,
    rb,
    dt: input.dt,
    success,
    isCritSuccess,
    isCritFailure,
    secret: input.secret,
  };
}
