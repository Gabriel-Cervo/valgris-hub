import { describe, expect, it } from 'vitest';
import { exportSecretsToMarkdown, exportTableToMarkdown } from '../lib/obsidian-exporter';
import {
  extractSecretsFromMarkdown,
  extractTablesFromMarkdown,
  parseObsidianMarkdown,
  parseTableBlock,
} from '../lib/obsidian-parser';
import { FACTORY_TABLES, groupTablesByType, tableShortName, tableType } from '../lib/factory-tables';
import { mergeSecrets, mergeTables } from '../lib/prep-merge';
import {
  diceRange,
  rollDistinct,
  rollTable,
  tableFromLines,
  tablesMatching,
  uncoveredRolls,
} from '../lib/roll-tables';

const fixed = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe('bloco ```tabela```', () => {
  it('lê nome, dado, metadados e faixas', () => {
    const t = parseTableBlock(
      [
        'nome: Rumores de estalagem',
        'dado: 1d6',
        'categoria: Rumores',
        'elemento: sangue',
        'regiao: pântano',
        '1: Um moinho parou.',
        '2-3: A ponte range.',
        '4-6: O padre sumiu.',
      ].join('\n')
    );
    expect(t).not.toBeNull();
    expect(t!.id).toBe('tabela-rumores-de-estalagem');
    expect(t!.dice).toBe('1d6');
    expect(t!.element).toBe('sangue');
    expect(t!.region).toBe('pântano');
    expect(t!.entries).toEqual([
      { min: 1, max: 1, text: 'Um moinho parou.' },
      { min: 2, max: 3, text: 'A ponte range.' },
      { min: 4, max: 6, text: 'O padre sumiu.' },
    ]);
    expect(uncoveredRolls(t!)).toEqual([]);
  });

  it('aceita lista simples (cada linha é uma entrada) como sorteio', () => {
    const t = parseTableBlock('nome: Nomes\n- Hans\n- Greta\n- Konrad')!;
    expect(t.dice).toBe('lista');
    expect(t.entries.map((e) => e.text)).toEqual(['Hans', 'Greta', 'Konrad']);
    // sorteio simples: o dado é o tamanho da lista
    expect(rollTable(t, fixed(2)).text).toBe('Greta');
  });

  it('lista com dado e contagem certa vira uma linha por número', () => {
    const t = parseTableBlock('nome: Clima\ndado: 1d4\n- Sol\n- Névoa\n- Chuva\n- Geada')!;
    expect(t.dice).toBe('1d4');
    expect(rollTable(t, fixed(3)).text).toBe('Chuva');
    const curta = parseTableBlock('nome: Curta\ndado: 1d6\n- A\n- B')!;
    expect(curta.dice).toBe('lista');
  });

  it('usa o cabeçalho acima como nome e infere o dado pelas faixas', () => {
    const md = '# Oráculos\n\n## Reação de NPC\n\n```tabela\n2-4: Hostil\n5-9: Neutro\n10-12: Prestativo\n```\n';
    const [t] = extractTablesFromMarkdown(md, '06 - Sistema/Oráculos.md');
    expect(t.name).toBe('Reação de NPC');
    expect(t.dice).toBe('2d6');
    expect(t.sourceFile).toBe('06 - Sistema/Oráculos.md');
  });

  it('rola 2d6 e d66', () => {
    const t = parseTableBlock('nome: R\ndado: 2d6\n2-6: Mal\n7-12: Bem')!;
    expect(rollTable(t, fixed(3, 4))).toMatchObject({ roll: 7, label: '2d6 = 7', text: 'Bem' });
    const d = parseTableBlock('nome: D\ndado: d66\n11-36: Baixo\n41-66: Alto')!;
    expect(rollTable(d, fixed(5, 2))).toMatchObject({ roll: 52, label: 'd66 = 52', text: 'Alto' });
    expect(diceRange('d66')).toEqual({ min: 11, max: 66 });
  });

  it('descarta bloco sem nome ou sem entradas', () => {
    expect(parseTableBlock('dado: 1d6\n1: x')).toBeNull();
    expect(parseTableBlock('nome: Vazia')).toBeNull();
  });

  it('exporta e relê a mesma tabela (ida e volta)', () => {
    const original = parseTableBlock(
      'nome: Achados\ndado: 1d6\ncategoria: achados\n1-2: Nada\n3-5: Prata\n6: Relíquia'
    )!;
    const md = exportTableToMarkdown(original);
    const [back] = extractTablesFromMarkdown(md);
    expect(back).toMatchObject({ name: 'Achados', dice: '1d6', category: 'achados' });
    expect(back.entries).toEqual(original.entries);
    const lista = tableFromLines('t', 'Nomes', ['Ana', 'Beto']);
    expect(extractTablesFromMarkdown(exportTableToMarkdown(lista))[0].entries).toHaveLength(2);
  });

  it('sorteia sem repetir e filtra por categoria/região', () => {
    const t = tableFromLines('t', 'T', ['a', 'b', 'c']);
    const rolls = rollDistinct(t, 2, fixed(1, 1, 2, 3));
    expect(rolls.map((r) => r.text)).toEqual(['a', 'b']);
    const tables = [
      { ...t, category: 'Viagem', region: 'Pântano' },
      { ...t, id: 'u', category: 'nomes' },
    ];
    expect(tablesMatching(tables, { category: 'viagem', region: 'pantano' })).toHaveLength(1);
  });
});

describe('segredos e pistas soltos', () => {
  const note = [
    '---',
    'tipo: missão',
    '---',
    '## 5. Segredos e Pistas Flutuantes (3)',
    '',
    'Pistas de 1 linha.',
    '',
    '- [ ] O livro da [[Torre Pequena|torre]] escreveu uma linha nova.',
    '- [x] **Gautier** guarda um pão de açúcar.',
    '- [ ] *(Fato sobre o culpado)*',
    '',
    '## 6. Outra seção',
    '- [ ] Isto não é segredo.',
  ].join('\n');

  it('lê só a seção, ignora linhas-modelo e marca os já entregues', () => {
    const list = extractSecretsFromMarkdown(note, '02 - Casos/A Noite de Yule/A Noite de Yule.md');
    expect(list).toHaveLength(2);
    expect(list[0].text).toBe('O livro da torre escreveu uma linha nova.');
    expect(list[0].caseName).toBe('A Noite de Yule');
    expect(list[0].revealed).toBe(false);
    expect(list[1].revealed).toBe(true);
    expect(list[0].id).toMatch(/^segredo-a-noite-de-yule-/);
  });

  it('rótulo **Título:** vira title e não muda texto nem id', () => {
    const plain = extractSecretsFromMarkdown(note, 'Caso.md')[0];
    const labeled = extractSecretsFromMarkdown(
      note.replace('- [ ] O livro', '- [ ] **A Linha na Torre:** O livro'),
      'Caso.md'
    )[0];
    expect(labeled).toMatchObject({ title: 'A Linha na Torre', text: plain.text, id: plain.id });
    expect(plain.title).toBeUndefined();
    expect(exportSecretsToMarkdown([labeled])).toContain(
      '- [ ] **A Linha na Torre:** O livro da torre escreveu uma linha nova.'
    );
  });

  it('o merge preserva o que o Mestre revelou no app', () => {
    const [a] = extractSecretsFromMarkdown(note, 'Caso.md');
    const revealed = { ...a, revealed: true, revealedTo: ['Céline'], revealedAt: '2026-12-13' };
    const merged = mergeSecrets([revealed], [a]);
    expect(merged.updated).toBe(1);
    expect(merged.list[0]).toMatchObject({ revealed: true, revealedTo: ['Céline'] });
    expect(mergeTables([], [tableFromLines('x', 'X', ['a'])]).added).toBe(1);
  });

  it('exporta a seção de volta em checklist', () => {
    const [a, b] = extractSecretsFromMarkdown(note, 'Caso.md');
    const md = exportSecretsToMarkdown([{ ...a, revealed: true, revealedTo: ['Louis'] }, b], 'Caso');
    expect(md).toContain('- [x] O livro da torre escreveu uma linha nova. *(revelado a Louis)*');
    expect(md).toContain('## Segredos e Pistas Flutuantes');
  });

  it('a importação reconhece nota só com tabelas/segredos como "prep"', () => {
    const parsed = parseObsidianMarkdown(note, 'Caso.md');
    expect(parsed.kind).toBe('prep');
  });
});

describe('tipos de tabela (agrupamento do Improviso)', () => {
  it('dá rótulo claro às categorias de fábrica e junta reação com NPC', () => {
    expect(tableType({ category: 'complicação' }).label).toBe('Complicações paranormais');
    expect(tableType({ category: 'reação' }).type).toBe(tableType({ category: 'npc' }).type);
    expect(tableType({ category: 'relógio' }).label).toBe('Presságios');
    expect(tableType({ category: undefined }).label).toBe('Outras');
    expect(tableType({ category: 'feras da floresta' }).label).toBe('Feras da floresta');
  });

  it('agrupa todas as tabelas de fábrica sem perder nenhuma, com Clima primeiro', () => {
    const groups = groupTablesByType(FACTORY_TABLES);
    expect(groups.reduce((n, g) => n + g.tables.length, 0)).toBe(FACTORY_TABLES.length);
    expect(groups[0].label).toBe('Clima');
    expect(groups.map((g) => g.label)).toContain('Viagem');
    expect(groups.some((g) => g.type === 'outras')).toBe(false);
  });

  it('põe as categorias do Mestre depois das conhecidas e "Outras" por último', () => {
    const base = FACTORY_TABLES[0];
    const groups = groupTablesByType([
      { ...base, id: 'a', category: undefined },
      { ...base, id: 'b', category: 'feras' },
      { ...base, id: 'c', category: 'clima' },
    ]);
    expect(groups.map((g) => g.label)).toEqual(['Clima', 'Feras', 'Outras']);
  });
});

describe('nome curto da tabela (sem repetir o tipo)', () => {
  it('tira o tipo do começo, do fim ou antes do travessão', () => {
    expect(tableShortName({ name: 'Clima — primavera', category: 'clima' })).toBe('Primavera');
    expect(tableShortName({ name: 'Lugar — detalhes marcantes', category: 'lugar' })).toBe('Detalhes marcantes');
    expect(tableShortName({ name: 'Complicação paranormal — Sangue', category: 'complicacao' })).toBe('Sangue');
    expect(tableShortName({ name: 'Reação de NPC', category: 'reacao' })).toBe('Reação');
    expect(tableShortName({ name: 'Nomes masculinos', category: 'nomes' })).toBe('Masculinos');
    expect(tableShortName({ name: 'Oráculo sim ou não', category: 'oraculo' })).toBe('Sim ou não');
  });

  it('mantém o nome quando cortar perderia o sentido ou o tipo não se repete', () => {
    expect(tableShortName({ name: 'Rumores de estalagem', category: 'rumores' })).toBe('Rumores de estalagem');
    expect(tableShortName({ name: 'Presságios de relógio', category: 'relogio' })).toBe('Presságios de relógio');
    expect(tableShortName({ name: 'Achados e espólio', category: 'achados' })).toBe('Achados e espólio');
    expect(tableShortName({ name: 'Feras — lobos', category: 'clima' })).toBe('Feras — lobos');
  });

  it('toda tabela de fábrica tem nome curto não vazio', () => {
    for (const t of FACTORY_TABLES) expect(tableShortName(t).length).toBeGreaterThan(0);
  });
});
