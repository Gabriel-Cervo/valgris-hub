import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  applyReputation,
  cleanWikiLinks,
  extractCardsFromMarkdown,
  extractSecretsFromMarkdown,
  extractTablesFromMarkdown,
  parseCharacterMarkdown,
  parseFrontmatter,
  parseMarkdownTableRows,
  parseNpcMarkdown,
  parsePointOfInterestMarkdown,
  parseReputationRows,
  parseThreatMarkdown,
  parseTimelineMarkdown,
  sliceSection,
  slugify,
  sortNpcs,
  splitSecretLabel,
  sortTimeline,
  stripAccents,
} from '../src/lib/obsidian-parser';
import type { PartyResources, VaultSnapshot } from '../src/types/campaign';
import type { ArcanaEntry, CardData, ElementType } from '../src/types/cards';
import type {
  CastleNode,
  CastleNodeBranch,
  CastleNodeStatus,
  CastleRequirement,
  CastleResident,
  CastleState,
} from '../src/types/castle';
import { upgradeCastle } from '../src/lib/castle-layout';
import { parseRequirementLine, withRequirementCost } from '../src/lib/castle-requirements';
import type {
  CaseSecret,
  NpcEntry,
  PointOfInterestEntry,
  RollTable,
  ThreatEntry,
  TimelineEntry,
} from '../src/types/dm';
import type { CharacterSheet } from '../src/types/sheet';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_VAULT_PATH = '/Users/gabrielcervo/local-documents/Obsidian/RPG/Ordem-2';
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/vault-snapshot.json');

const IGNORE_DIRS = new Set([
  '.obsidian',
  '.agents',
  '99 - Arquivo',
  '90 - Templates',
  '98 - Anexos',
]);

function resolveVaultPath(): string {
  const idx = process.argv.indexOf('--vault');
  if (idx !== -1 && process.argv[idx + 1]) {
    return path.resolve(process.argv[idx + 1]);
  }
  return process.env.VALGRIS_VAULT_PATH || DEFAULT_VAULT_PATH;
}

function readSafe(filePath: string): string {
  if (!fs.existsSync(filePath)) return '';
  return fs.readFileSync(filePath, 'utf-8');
}

function stripOuterEmphasis(text: string): string {
  return text.replace(/^\*+|\*+$/g, '').trim();
}

function walkMarkdownFiles(dir: string, ignoreDirs: Set<string>): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || ignoreDirs.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkMarkdownFiles(fullPath, ignoreDirs));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

function inferItemIcon(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('astrolábio') || lower.includes('bússola')) return 'compass';
  if (lower.includes('lente') || lower.includes('espelho')) return 'eye';
  if (lower.includes('sino') || lower.includes('turíbulo')) return 'bell';
  if (lower.includes('corneta')) return 'sparkles';
  if (lower.includes('correntes')) return 'swords';
  if (lower.includes('utensílio')) return 'hammer';
  if (lower.includes('vestimenta')) return 'shield';
  if (lower.includes('bálsamo') || lower.includes('tônico')) return 'flask';
  if (lower.includes('vespa')) return 'flame';
  if (lower.includes('medalha')) return 'crown';
  if (lower.includes('bênção')) return 'sun';
  return 'flask';
}

function inferItemElement(title: string, desc: string): ElementType {
  const combined = `${title} ${desc}`.toLowerCase();
  if (combined.includes('conhecimento')) return 'conhecimento';
  if (combined.includes('energia')) return 'energia';
  if (combined.includes('sangue')) return 'sangue';
  if (combined.includes('morte')) return 'morte';
  if (combined.includes('medo') || combined.includes('membrana')) return 'medo';
  return 'mundano';
}

function parseItems(vaultPath: string): CardData[] {
  const cards: CardData[] = [];
  const ferramentasRel = '06 - Sistema/Ferramentas e Itens Paranormais (Homebrew).md';
  const ferramentasMd = readSafe(path.join(vaultPath, ferramentasRel));

  const paraSec = sliceSection(ferramentasMd, /## Itens paranormais[^\n]*\n/, /\n## /);
  for (const row of parseMarkdownTableRows(paraSec)) {
    if (row.length < 4) continue;
    const rawName = cleanWikiLinks(row[0]);
    const boldMatch = rawName.match(/\*\*([^*]+)\*\*/);
    const titulo = boldMatch ? boldMatch[1].trim() : stripOuterEmphasis(rawName);
    const descMatch = rawName.match(/\*\(([^)]+)\)\*/);
    const flavor = descMatch ? descMatch[1].trim() : undefined;
    const custo = cleanWikiLinks(row[2]);
    const efeito = cleanWikiLinks(row[3]);
    cards.push({
      id: `item-${slugify(titulo)}`,
      tipo: 'item',
      titulo,
      subtitulo: 'Artefato Paranormal',
      elemento: inferItemElement(titulo, `${rawName} ${efeito}`),
      icone: inferItemIcon(titulo),
      custo,
      efeito,
      flavor,
      tamanho: 'poker',
      visibility: 'public',
      origem: 'Ferramentas e Itens Paranormais (Homebrew)',
      sourceFile: ferramentasRel,
    });
  }

  const opSec = sliceSection(ferramentasMd, /## Itens operacionais medievais[^\n]*\n/, /\n## /);
  for (const row of parseMarkdownTableRows(opSec)) {
    if (row.length < 3) continue;
    const rawName = cleanWikiLinks(row[0]);
    const boldMatch = rawName.match(/\*\*([^*]+)\*\*/);
    const titulo = boldMatch ? boldMatch[1].trim() : stripOuterEmphasis(rawName);
    const descMatch = rawName.match(/\*\(([^)]+)\)\*/);
    const flavor = descMatch ? descMatch[1].trim() : undefined;
    const custo = cleanWikiLinks(row[1]);
    const efeito = cleanWikiLinks(row[2]);
    const isSingleUse = /uso único/i.test(custo);
    cards.push({
      id: `item-${slugify(titulo)}`,
      tipo: 'item',
      titulo,
      subtitulo: isSingleUse ? 'Consumível Medieval' : 'Equipamento Operacional',
      elemento: 'mundano',
      icone: inferItemIcon(titulo),
      custo,
      cargas: isSingleUse ? 'unico' : undefined,
      efeito,
      flavor,
      tamanho: 'poker',
      visibility: 'public',
      origem: 'Ferramentas e Itens Paranormais (Homebrew)',
      sourceFile: ferramentasRel,
    });
  }

  const groupItems: CardData[] = [
    {
      id: 'item-balsamo-de-ervas-secas',
      tipo: 'item',
      titulo: 'Bálsamo de Ervas Secas',
      subtitulo: 'Consumível do Grupo',
      elemento: 'mundano',
      icone: 'flask',
      custo: '1 ação · Alcance curto',
      cargas: 'unico',
      efeito: 'Recupera **2d4 PV** em si mesmo ou em um aliado em alcance curto.',
      flavor: 'Encontrado nos aposentos do mordomo Henri, no Castelo de Valgris.',
      tamanho: 'poker',
      visibility: 'public',
      origem: 'Recursos e Relações do Grupo',
      sourceFile: '01 - O Grupo/Recursos e Relações do Grupo.md',
    },
    {
      id: 'item-medalha-de-wissembach',
      tipo: 'item',
      titulo: 'Medalha de Wissembach',
      subtitulo: 'Insígnia · Cidadão Honorário',
      elemento: 'mundano',
      icone: 'crown',
      custo: 'Passivo · Social',
      efeito:
        'Símbolo público de reconhecimento por salvar as crianças de Wissembach. Abre portas, facilita **escambo** e concede credibilidade diante de autoridades e aldeões dos Vosges.',
      flavor: 'Um peso leve no peito — e a lembrança silenciosa de Anneli.',
      tamanho: 'poker',
      visibility: 'public',
      origem: 'Recursos e Relações do Grupo',
      sourceFile: '01 - O Grupo/Recursos e Relações do Grupo.md',
    },
    {
      id: 'item-bencao-de-odile',
      tipo: 'item',
      titulo: 'Bênção de Odile',
      subtitulo: 'Amuleto · Jacques',
      elemento: 'conhecimento',
      icone: 'sun',
      custo: '1 ação · Uso único',
      cargas: 'unico',
      efeito: 'Ao invocar a bênção em um momento crítico, recupera **1d10 PV** ou **1d10 PD**.',
      flavor: 'A vidente cega tocou o ombro de Jacques antes da partida na praça.',
      tamanho: 'poker',
      visibility: 'public',
      ownerSheetId: 'pj-jacques',
      origem: 'Jacques',
      sourceFile: '04 - Mundo/Pessoas/Jacques.md',
    },
    {
      id: 'item-pote-de-vespa',
      tipo: 'item',
      titulo: 'Pote de Vespa',
      subtitulo: 'Arsenal de Herborista · Louis',
      elemento: 'mundano',
      icone: 'flame',
      custo: '1 ação (À distância)',
      cargas: 'unico',
      efeito:
        'Ataque à distância com **Mente + Sobrevivência** (`d8 + d6`), dano **RA + 1**. Se o alvo sobreviver, **perde a próxima ação** espantando as vespas.',
      flavor: 'Barro selado com cera de abelha e um zumbido furioso lá dentro.',
      tamanho: 'poker',
      visibility: 'public',
      ownerSheetId: 'pj-louis',
      origem: 'Louis',
      sourceFile: '01 - O Grupo/Louis.md',
    },
    {
      id: 'item-tonico-de-urtiga-feroz',
      tipo: 'item',
      titulo: 'Tônico de Urtiga-Feroz',
      subtitulo: 'Arsenal de Herborista · Louis',
      elemento: 'mundano',
      icone: 'leaf',
      custo: '1 ação · Uso único',
      cargas: 'unico',
      efeito:
        'Ao beber o preparado amargo, recebe **+1 aumento de passo em Físico** até o fim da cena.',
      flavor: 'Queima a garganta como fogo frio e acorda músculos exaustos.',
      tamanho: 'poker',
      visibility: 'public',
      ownerSheetId: 'pj-louis',
      origem: 'Louis',
      sourceFile: '01 - O Grupo/Louis.md',
    },
    {
      id: 'item-balsamo-de-confrei',
      tipo: 'item',
      titulo: 'Bálsamo de Confrei',
      subtitulo: 'Arsenal de Herborista · Louis',
      elemento: 'mundano',
      icone: 'bandage',
      custo: '1 ação · Uso único',
      cargas: 'unico',
      efeito:
        'Recupera **2d4 PV** em si mesmo ou num aliado (outro alvo precisa permanecer parado nesta rodada).',
      flavor: 'Folhas maceradas em banha e resina de pinheiro dos Vosges.',
      tamanho: 'poker',
      visibility: 'public',
      ownerSheetId: 'pj-louis',
      origem: 'Louis',
      sourceFile: '01 - O Grupo/Louis.md',
    },
  ];

  const seen = new Set(cards.map((c) => c.id));
  for (const item of groupItems) {
    if (!seen.has(item.id)) {
      cards.push(item);
      seen.add(item.id);
    }
  }

  return cards;
}

function parseConditionsLesionsTraumas(vaultPath: string): CardData[] {
  const cards: CardData[] = [];
  const danoRel = '06 - Sistema/Dano, Lesões e Traumas.md';
  const ameacasRel = '06 - Sistema/Criação de Ameaças (Homebrew).md';
  const danoMd = readSafe(path.join(vaultPath, danoRel));
  const ameacasMd = readSafe(path.join(vaultPath, ameacasRel));

  cards.push({
    id: 'condicao-moribundo',
    tipo: 'condicao',
    titulo: 'Moribundo',
    subtitulo: 'Condição Crítica · 0 PV',
    elemento: 'sangue',
    icone: 'skull',
    custo: 'Fim de toda rodada',
    codigo: 'DT 7 (+3/teste)',
    categoriaCondicao: 'essencial',
    efeito:
      'Inconsciente com **0 PV**. No fim de cada rodada (exceto naquela em que caiu), faz **Teste de Lesão** (`Físico + Vigor`, DT 7 +3 por teste anterior). **Primeiros Socorros** (`Medicina DT 7`) estabiliza e devolve **1 PV**.',
    flavor: 'O frio sobe pelas mãos enquanto o som da batalha fica distante.',
    tamanho: 'poker',
    visibility: 'public',
    origem: 'Dano, Lesões e Traumas',
    sourceFile: danoRel,
  });

  const condSec = sliceSection(ameacasMd, /## Condições de referência[^\n]*\n/, /\n## /);
  const essentialIcons: Record<string, { icon: string; el: ElementType; code: string }> = {
    'dano continuo': { icon: 'flame', el: 'sangue', code: 'Acumulável' },
    vulneravel: { icon: 'shield', el: 'sangue', code: 'Acumulável' },
    cansado: { icon: 'hourglass', el: 'morte', code: 'Desgaste' },
    desprevenido: { icon: 'eye', el: 'conhecimento', code: 'Surpresa' },
    doente: { icon: 'droplet', el: 'morte', code: 'Graus 1–4' },
  };

  const bulletMatches = [...condSec.matchAll(/^- \*\*([^*:]+):\*\*\s*(.+)$/gm)];
  for (const m of bulletMatches) {
    const titulo = m[1].trim();
    const efeito = cleanWikiLinks(m[2]);
    const key = slugify(titulo).replace(/-/g, ' ');
    const meta = essentialIcons[key] ?? {
      icon: 'alert',
      el: 'mundano' as ElementType,
      code: 'Condição',
    };
    cards.push({
      id: `condicao-${slugify(titulo)}`,
      tipo: 'condicao',
      titulo,
      subtitulo: 'Condição Essencial',
      elemento: meta.el,
      icone: meta.icon,
      codigo: meta.code,
      categoriaCondicao: 'essencial',
      efeito,
      tamanho: 'poker',
      visibility: 'public',
      origem: 'Criação de Ameaças (Homebrew)',
      sourceFile: ameacasRel,
    });
  }

  const lesaoSec = sliceSection(danoMd, /### Teste de lesão\n/, /### Primeiros socorros/);
  const lesaoTableMatch = lesaoSec.match(/\| d20 \| Lesão \|[\s\S]*$/);
  if (lesaoTableMatch) {
    for (const row of parseMarkdownTableRows(lesaoTableMatch[0])) {
      if (row.length < 2) continue;
      const roll = row[0].trim();
      const num = Number.parseInt(roll, 10);
      if (Number.isNaN(num) || num < 10 || num > 19) continue;

      const rawCell = cleanWikiLinks(row[1]);
      const match = rawCell.match(/\*\*([^*]+?)\.?\*\*\s*(.*)$/);
      const titulo = match ? match[1].replace(/\.$/, '').trim() : rawCell;
      const efeito = match ? match[2].trim() : rawCell;
      const isPermanent = num >= 10 && num <= 18;

      cards.push({
        id: `lesao-${slugify(titulo)}`,
        tipo: 'condicao',
        titulo,
        subtitulo: isPermanent ? 'Lesão Permanente' : 'Lesão (Cena)',
        elemento: 'sangue',
        icone: num === 11 ? 'eye' : num === 19 ? 'bandage' : 'heart',
        codigo: `d20: ${roll}`,
        categoriaCondicao: 'lesao',
        efeito,
        flavor: isPermanent
          ? 'Pode ser adaptada no Castelo (Relógio de 3–4 fatias em Superar Lesão).'
          : 'Passa ao fim da cena.',
        tamanho: 'poker',
        visibility: 'public',
        origem: 'Dano, Lesões e Traumas',
        sourceFile: danoRel,
      });
    }
  }

  const traumaSec = sliceSection(danoMd, /### Teste de trauma\n/, /## Pontos de armadura/);
  const traumaTableMatch = traumaSec.match(/\| d20 \| Trauma \|[\s\S]*$/);
  if (traumaTableMatch) {
    for (const row of parseMarkdownTableRows(traumaTableMatch[0])) {
      if (row.length < 2) continue;
      const roll = row[0].trim();
      const startNum = Number.parseInt(roll.split('-')[0], 10);
      if (Number.isNaN(startNum) || startNum < 5 || startNum > 19) continue;

      const rawCell = cleanWikiLinks(row[1]);
      const match = rawCell.match(/\*\*([^*]+?)\.?\*\*\s*(.*)$/);
      const titulo = match ? match[1].replace(/\.$/, '').trim() : rawCell;
      const efeito = match ? match[2].trim() : rawCell;
      const isCurable = startNum >= 5 && startNum <= 14;

      cards.push({
        id: `trauma-${slugify(titulo)}`,
        tipo: 'condicao',
        titulo,
        subtitulo: isCurable ? 'Trauma (Até Curar)' : 'Trauma (Cena)',
        elemento: startNum >= 15 && startNum <= 17 ? 'medo' : 'conhecimento',
        icone: startNum >= 15 && startNum <= 17 ? 'ghost' : 'brain',
        codigo: `d20: ${roll}`,
        categoriaCondicao: 'trauma',
        efeito,
        flavor: isCurable
          ? 'Pode ser tratado durante a Fase de Abrigo no Castelo de Valgris.'
          : 'Efeito agudo durante o confronto.',
        tamanho: 'poker',
        visibility: 'public',
        origem: 'Dano, Lesões e Traumas',
        sourceFile: danoRel,
      });
    }
  }

  return cards;
}

interface CastleNodeLayoutConfig {
  branch: CastleNodeBranch;
  status: CastleNodeStatus;
  parentIds: string[];
  position: { x: number; y: number };
  icon: string;
  element?: ElementType;
  level?: number;
}

/**
 * Notas do Mestre por ala: callout `> [!danger]- Notas do Mestre por instalação` logo depois do
 * catálogo, uma linha `> - **Nome da ala:** texto` por ala. Chave: slug do nome.
 */
function parseCastleSecretNotes(catalogSection: string): Map<string, string> {
  const notes = new Map<string, string>();
  const lines = catalogSection.split('\n');
  const start = lines.findIndex((l) => /^>\s*\[!danger\]-?\s*Notas do Mestre por instala/i.test(l));
  if (start === -1) return notes;
  for (const line of lines.slice(start + 1)) {
    if (!line.startsWith('>')) break;
    const m = line.match(/^>\s*-\s*\*\*([^*]+?):?\*\*:?\s*(.+)$/);
    if (m) notes.set(slugify(m[1].trim()), cleanWikiLinks(m[2].trim()));
  }
  return notes;
}

interface CastleText {
  description?: string;
  fields: Partial<
    Record<'subtitulo' | 'custo' | 'beneficio' | 'preparo' | 'efeito' | 'morador' | 'frase' | 'reposicao', string>
  >;
  /** Linhas `Requisito (tipo): nome — formas`, na ordem do vault */
  requirements: Array<{ kind: string; rest: string }>;
}

const CASTLE_TEXT_FIELDS: Record<string, keyof CastleText['fields']> = {
  subtitulo: 'subtitulo',
  custo: 'custo',
  beneficio: 'beneficio',
  preparo: 'preparo',
  efeito: 'efeito',
  morador: 'morador',
  frase: 'frase',
  reposicao: 'reposicao',
};

/**
 * Textos das alas: seção `#### Textos das alas no Valgris Hub` do catálogo. Cada ala é
 * `- **Nome:** descrição curta`, com subitens opcionais `  - Campo: valor` (veja `CASTLE_TEXT_FIELDS`).
 * Posição, ramo, ícone e estado inicial ficam no `CASTLE_LAYOUT_BY_SLUG` (aparência da árvore).
 */
function parseCastleTexts(catalogSection: string): Map<string, CastleText> {
  const texts = new Map<string, CastleText>();
  const sec = sliceSection(catalogSection, /#### Textos das alas[^\n]*\n/, /\n>|\n#/);
  let current: CastleText | null = null;
  for (const line of sec.split('\n')) {
    const top = line.match(/^-\s*\*\*([^*]+?):?\*\*:?\s*(.*)$/);
    if (top) {
      current = { description: cleanWikiLinks(top[2].trim()) || undefined, fields: {}, requirements: [] };
      texts.set(slugify(top[1].trim()), current);
      continue;
    }
    const req = line.match(/^\s+-\s*Requisito\s*\(([^)]+)\)\s*:\s*(.+)$/i);
    if (req && current) {
      current.requirements.push({ kind: req[1].trim(), rest: cleanWikiLinks(req[2].trim()) });
      continue;
    }
    const sub = line.match(/^\s+-\s*([^:]+):\s*(.+)$/);
    if (sub && current) {
      const key = CASTLE_TEXT_FIELDS[stripAccents(sub[1].trim().toLowerCase())];
      if (key) current.fields[key] = cleanWikiLinks(sub[2].trim());
    }
  }
  return texts;
}

const CASTLE_LAYOUT_BY_SLUG: Record<string, CastleNodeLayoutConfig> = {
  'cozinha-e-despensa': {
    branch: 'sustento',
    status: 'active',
    parentIds: ['castelo-coracao'],
    position: { x: -200, y: 20 },
    icon: 'flame',
  },
  poco: {
    branch: 'sustento',
    status: 'available',
    parentIds: ['ala-cozinha-e-despensa'],
    position: { x: -335, y: 65 },
    icon: 'well',
  },
  horta: {
    branch: 'sustento',
    status: 'available',
    parentIds: ['ala-poco'],
    position: { x: -380, y: -105 },
    icon: 'wheat',
  },
  galinheiro: {
    branch: 'sustento',
    status: 'available',
    parentIds: ['ala-cozinha-e-despensa'],
    position: { x: -290, y: -50 },
    icon: 'hen',
  },
  enfermaria: {
    branch: 'sustento',
    status: 'available',
    parentIds: ['ala-poco'],
    position: { x: -450, y: 150 },
    icon: 'bandage',
  },
  boticario: {
    branch: 'sustento',
    status: 'available',
    parentIds: ['ala-poco'],
    position: { x: -295, y: 200 },
    icon: 'mortar',
  },
  'salao-comunal-e-alojamentos': {
    branch: 'abrigo',
    status: 'available',
    parentIds: ['castelo-coracao'],
    position: { x: 0, y: 165 },
    icon: 'crown',
  },
  'estabulo-nv-1': {
    branch: 'guerra',
    status: 'available',
    parentIds: ['castelo-coracao'],
    position: { x: 200, y: 20 },
    icon: 'paw',
    level: 1,
  },
  'estabulo-nv-2': {
    branch: 'guerra',
    status: 'unknown',
    parentIds: ['ala-estabulo-nv-1'],
    position: { x: 400, y: -40 },
    icon: 'paw',
    level: 2,
  },
  forja: {
    branch: 'guerra',
    status: 'unknown',
    parentIds: ['ala-estabulo-nv-1'],
    position: { x: 390, y: 95 },
    icon: 'hammer',
  },
  capela: {
    branch: 'arcano',
    status: 'available',
    parentIds: ['castelo-coracao'],
    position: { x: 160, y: -130 },
    icon: 'sun',
    element: 'medo',
    level: 1,
  },
  'capela-abencoada': {
    branch: 'arcano',
    status: 'unknown',
    parentIds: ['ala-capela'],
    position: { x: 40, y: -245 },
    icon: 'sun',
    element: 'medo',
    level: 2,
  },
  oficina: {
    branch: 'abrigo',
    status: 'available',
    parentIds: ['castelo-coracao'],
    position: { x: 138, y: 165 },
    icon: 'hammer',
    element: 'mundano',
  },
  'oficina-estudio': {
    branch: 'arcano',
    status: 'available',
    parentIds: ['ala-biblioteca-infinita'],
    position: { x: -340, y: -185 },
    icon: 'compass',
    element: 'conhecimento',
  },
  'muralha-e-portao': {
    branch: 'guerra',
    status: 'available',
    parentIds: ['ala-capela', 'ala-estabulo-nv-1'],
    position: { x: 320, y: -195 },
    icon: 'shield',
  },
};

const ARCANA_ORDER: Record<string, number> = {
  'o louco': 0,
  'o mago': 1,
  'a sacerdotisa': 2,
  'a imperatriz': 3,
  'o imperador': 4,
  'o hierofante': 5,
  'os enamorados': 6,
  'o carro': 7,
  'a forca': 8,
  'o eremita': 9,
  'a roda da fortuna': 10,
  'a justica': 11,
  'o enforcado': 12,
  'a morte': 13,
  'a temperanca': 14,
  'o diabo': 15,
  'a torre': 16,
  'a estrela': 17,
  'a lua': 18,
  'o sol': 19,
  'o julgamento': 20,
  'o mundo': 21,
};

function extractNumericSilver(costText: string): number | undefined {
  const m = costText.match(/(\d+)(?:–(\d+))?\s*pratas?/i);
  if (!m) return undefined;
  return Number.parseInt(m[1], 10);
}

// Preserva o ID da Oficina nas campanhas e nas cartas anteriores à mudança de nome.
function wingSlug(title: string) {
  const slug = slugify(title);
  return slug === 'oficina' ? 'oficina-estudio' : slug;
}

function parseAlasAndCastle(vaultPath: string): {
  alaCards: CardData[];
  castle: CastleState;
  resources: PartyResources;
} {
  const baseRel = '06 - Sistema/Gerenciamento de Base (Homebrew).md';
  const recursosRel = '01 - O Grupo/Recursos e Relações do Grupo.md';
  const baseMd = readSafe(path.join(vaultPath, baseRel));
  const recursosMd = readSafe(path.join(vaultPath, recursosRel));

  const alaCards: CardData[] = [];
  const nodes: CastleNode[] = [];

  const catSec = sliceSection(baseMd, /### Catálogo de instalações\n/, /\n### Moradores/);
  const secretNotesByTitle = parseCastleSecretNotes(catSec);
  const textsBySlug = parseCastleTexts(catSec);
  const textOf = (titulo: string): CastleText =>
    textsBySlug.get(slugify(titulo)) ?? { fields: {}, requirements: [] };
  const requirementsOf = (text: CastleText): CastleRequirement[] | undefined =>
    text.requirements.length > 0
      ? text.requirements.map((r, i) =>
          parseRequirementLine(r.kind, r.rest, i, (title) => `ala-${wingSlug(title)}`)
        )
      : undefined;

  // Núcleo: textos em "#### Textos das alas no Valgris Hub" (Gerenciamento de Base)
  const castelo = textOf('Castelo de Valgris');
  nodes.push({
    id: 'castelo-coracao',
    title: 'Castelo de Valgris',
    subtitle: castelo.fields.subtitulo,
    branch: 'nucleo',
    icon: 'castle',
    status: 'active',
    parentIds: [],
    position: { x: 0, y: 0 },
    costSilver: 0,
    costText: castelo.fields.custo ?? '',
    description: castelo.description ?? '',
    benefit: castelo.fields.beneficio ?? '',
    prepAdvantage: castelo.fields.preparo ?? '',
    resident: castelo.fields.morador,
  });

  // Ala especial fora da tabela do catálogo: A Biblioteca Infinita
  const biblioteca = textOf('A Biblioteca Infinita');
  alaCards.push({
    id: 'ala-biblioteca-infinita',
    tipo: 'ala',
    titulo: 'A Biblioteca Infinita',
    subtitulo: biblioteca.fields.subtitulo,
    elemento: 'conhecimento',
    icone: 'book',
    custo: biblioteca.fields.custo,
    ativa: true,
    beneficio: biblioteca.fields.beneficio,
    preparo: biblioteca.fields.preparo,
    relogio: 4,
    efeito: biblioteca.fields.efeito ?? biblioteca.description ?? '',
    flavor: biblioteca.fields.frase,
    tamanho: 'tarot',
    visibility: 'public',
    origem: 'Gerenciamento de Base (Homebrew)',
    sourceFile: baseRel,
  });

  nodes.push({
    id: 'ala-biblioteca-infinita',
    title: 'A Biblioteca Infinita',
    subtitle: biblioteca.fields.subtitulo,
    branch: 'arcano',
    icon: 'book',
    status: 'active',
    parentIds: ['castelo-coracao'],
    position: { x: -160, y: -130 },
    costSilver: 0,
    costText: biblioteca.fields.custo ?? '',
    description: biblioteca.description ?? '',
    benefit: biblioteca.fields.beneficio ?? '',
    prepAdvantage: biblioteca.fields.preparo ?? '',
    element: 'conhecimento',
  });

  // Instalações da tabela do catálogo
  const rows = parseMarkdownTableRows(catSec);

  for (const row of rows) {
    if (row.length < 4) continue;
    const rawName = cleanWikiLinks(row[0]);
    const boldMatch = rawName.match(/\*\*([^*]+)\*\*/);
    const titulo = boldMatch ? boldMatch[1].trim() : stripOuterEmphasis(rawName);
    const slug = wingSlug(titulo);
    const custo = cleanWikiLinks(row[1]);
    const beneficio = cleanWikiLinks(row[2]);
    const preparo = cleanWikiLinks(row[3]);
    const text = textOf(titulo);

    const layout = CASTLE_LAYOUT_BY_SLUG[slugify(titulo)] ?? {
      branch: 'abrigo' as CastleNodeBranch,
      status: 'locked' as CastleNodeStatus,
      parentIds: ['castelo-coracao'],
      position: { x: 0, y: 220 },
      icon: 'castle',
    };

    alaCards.push({
      id: `ala-${slug}`,
      tipo: 'ala',
      titulo,
      subtitulo: text.fields.subtitulo ?? 'Instalação do Castelo',
      elemento: layout.element ?? 'mundano',
      icone: layout.icon,
      custo,
      ativa: layout.status === 'active',
      beneficio,
      preparo,
      relogio: 4,
      efeito: text.fields.efeito ?? beneficio,
      flavor: text.fields.frase,
      tamanho: 'tarot',
      visibility: layout.status === 'locked' || layout.status === 'unknown' ? 'dm_only' : 'public',
      origem: 'Gerenciamento de Base (Homebrew)',
      sourceFile: baseRel,
    });

    nodes.push({
      id: `ala-${slug}`,
      title: titulo,
      subtitle: text.fields.subtitulo ?? 'Instalação de Valgris',
      branch: layout.branch,
      icon: layout.icon,
      status: layout.status,
      level: layout.level,
      parentIds: layout.parentIds,
      position: layout.position,
      costSilver: extractNumericSilver(custo),
      costText: custo,
      description: text.description ?? beneficio,
      benefit: beneficio,
      prepAdvantage: preparo,
      resident: text.fields.morador,
      element: layout.element,
    });
    const node = nodes[nodes.length - 1];
    if (text.fields.reposicao) node.upkeep = text.fields.reposicao;
    const requirements = requirementsOf(text);
    if (requirements) {
      // Com requisitos, o preço é o que falta comprar (veja `castle-requirements.ts`).
      const { costSilver: _total, ...rest } = node;
      nodes[nodes.length - 1] = withRequirementCost({ ...rest, requirements });
    }
  }

  for (const node of nodes) {
    const note = secretNotesByTitle.get(slugify(node.title));
    if (note) node.secretNotes = note;
  }

  // Parse 22 Major Arcana
  const colaSec = sliceSection(baseMd, /#### Cola rápida[^\n]*\n/, /\n## Instalações/);
  const tarotArcana: ArcanaEntry[] = [];
  const groups: Array<{ grupo: 'luz' | 'ambigua' | 'perda'; re: RegExp; endRe: RegExp }> = [
    { grupo: 'luz', re: /\*\*Luz \/ Guia[^\n]*\n/, endRe: /\*\*Ambíguas \/ Enigma/ },
    { grupo: 'ambigua', re: /\*\*Ambíguas \/ Enigma[^\n]*\n/, endRe: /\*\*Preço \/ Perda/ },
    { grupo: 'perda', re: /\*\*Preço \/ Perda[^\n]*\n/, endRe: /$/ },
  ];

  for (const g of groups) {
    const sec = sliceSection(colaSec, g.re, g.endRe);
    for (const row of parseMarkdownTableRows(sec)) {
      if (row.length < 2) continue;
      const nome = cleanWikiLinks(row[0]).replace(/\*\*/g, '').trim();
      const foco = cleanWikiLinks(row[1]).replace(/\*\*/g, '').trim();
      if (nome && nome !== 'Carta') {
        const normKey = stripAccents(nome.toLowerCase());
        const numero = ARCANA_ORDER[normKey];
        tarotArcana.push({
          id: `arcano-${slugify(nome)}`,
          numero,
          nome,
          grupo: g.grupo,
          foco,
        });
      }
    }
  }
  tarotArcana.sort((a, b) => (a.numero ?? 99) - (b.numero ?? 99));

  // Parse silver, attention, balms, and contacts from Recursos e Relações do Grupo.md
  let silver = 10;
  const pratasMatch = recursosMd.match(/\*\*Moedas de prata\*\*\s*\|\s*(\d+)/i);
  if (pratasMatch) silver = Number.parseInt(pratasMatch[1], 10);

  let attention = 0;
  const atencaoMatch = recursosMd.match(/Atenção\s*`?(\d+)`?/i);
  if (atencaoMatch) attention = Number.parseInt(atencaoMatch[1], 10);

  let balms = 1;
  const balmMatch = recursosMd.match(/\*\*Bálsamo de ervas secas\*\*\s*\|\s*(\d+)/i);
  if (balmMatch) balms = Number.parseInt(balmMatch[1], 10);

  const residents: CastleResident[] = [];
  const repSec = sliceSection(recursosMd, /## Reputação e vínculos\n/, /$/);
  for (const row of parseMarkdownTableRows(repSec)) {
    if (row.length < 3) continue;
    const name = cleanWikiLinks(row[0]);
    const role = cleanWikiLinks(row[1]);
    const notes = cleanWikiLinks(row[2]);
    const lowerName = stripAccents(name.toLowerCase());
    const lowerRole = stripAccents(role.toLowerCase());
    // Odile fica em Wissembach e não entra na árvore do Castelo
    if (lowerName.includes('odile')) continue;
    if (lowerRole.includes('contato') || lowerRole.includes('aliad')) {
      residents.push({
        id: `contact-${slugify(name)}`,
        name,
        role,
        status: 'contato',
        notes,
      });
    }
  }

  const castle: CastleState = {
    name: 'Castelo de Valgris',
    silver,
    attention,
    supplyDie: 'd6',
    membraneState: 'estavel',
    nodes,
    residents,
    tarotArcana,
    tarotLog: [],
    clocks: [],
  };

  const resources: PartyResources = {
    silver,
    balms,
    medals: 'Medalhas de cidadãos honorários de Wissembach (1 por PJ)',
    notes:
      'Chaves de ferro do Castelo de Valgris (Cozinha arrumada por Pierre; Biblioteca Infinita aberta por Louis e Jacques).',
  };

  const updated = upgradeCastle({ castle, cards: alaCards });
  return { alaCards: updated.cards, castle: updated.castle, resources };
}

function parseBoatos(vaultPath: string): CardData[] {
  const cards: CardData[] = [];
  const encontrosRel = '05 - Biblioteca/Tabela de Encontros.md';
  const encontrosMd = readSafe(path.join(vaultPath, encontrosRel));
  const boatosSec = sliceSection(
    encontrosMd,
    /## 3\. Gerador de boatos[^\n]*\n/,
    /\n\^boatos|\n---/
  );
  const boatoRows = parseMarkdownTableRows(boatosSec);
  // Colunas: d6 | Título | Sujeito | Reviravolta. Elemento e ícone são aparência da carta.
  const rumorLook: Record<string, ElementType> = {
    'agua-escura-na-encosta': 'morte',
    'a-cantiga-do-juramento': 'conhecimento',
  };

  boatoRows.forEach((row, idx) => {
    if (row.length < 4) return;
    const titulo = cleanWikiLinks(row[1]).trim() || `Boato da Estrada #${idx + 1}`;
    const sujeito = cleanWikiLinks(row[2]).replace(/\.{3}$/, '').trim();
    const reviravolta = cleanWikiLinks(row[3]).replace(/^\.{3}/, '').trim();
    cards.push({
      id: `boato-estrada-${idx + 1}`,
      tipo: 'boato',
      titulo,
      subtitulo: 'Boato dos Vosges',
      elemento: rumorLook[slugify(titulo)] ?? 'mundano',
      icone: 'scroll',
      efeito: `${sujeito} ${reviravolta}`,
      flavor: 'Ouvido entre taças e carvoeiros — metade superstição, metade aviso.',
      tamanho: 'mini',
      visibility: 'public',
      origem: 'Tabela de Encontros',
      sourceFile: encontrosRel,
    });
  });

  const yuleRel = '02 - Casos/A Noite de Yule/A Noite de Yule.md';
  const yuleMd = readSafe(path.join(vaultPath, yuleRel));
  const pistasSec = sliceSection(
    yuleMd,
    /## 5\. Segredos e Pistas Flutuantes[^\n]*\n/,
    /> \[!tip\] Regra de ouro|\n---/
  );
  // Título vem do vault (`- [ ] **Título:** texto`); elemento e ícone são aparência da carta.
  const pistaLook: Record<string, { elemento: ElementType; icone: string }> = {
    'a-linha-na-torre': { elemento: 'conhecimento', icone: 'book' },
    'a-guirlanda-dos-vosges': { elemento: 'sangue', icone: 'leaf' },
    'o-escambo-de-gautier': { elemento: 'mundano', icone: 'coins' },
    'laranjas-e-especiarias': { elemento: 'mundano', icone: 'sun' },
    'contar-as-abelhas': { elemento: 'mundano', icone: 'wheat' },
    'o-olhar-dos-animais': { elemento: 'conhecimento', icone: 'paw' },
    'o-nicho-da-cachoeira': { elemento: 'mundano', icone: 'droplet' },
    'carvalho-de-raio': { elemento: 'mundano', icone: 'zap' },
    'fumaca-na-mina-velha': { elemento: 'sangue', icone: 'flame' },
    'o-sino-de-monet': { elemento: 'morte', icone: 'skull' },
  };

  const pistaLines = [...pistasSec.matchAll(/^- \[[ xX]\]\s*(.+)$/gm)];
  pistaLines.forEach((m, idx) => {
    const { title, text } = splitSecretLabel(m[1].trim());
    const titulo = title ?? `Pista de Yule #${idx + 1}`;
    const look = pistaLook[slugify(titulo)];
    cards.push({
      id: `boato-yule-${idx + 1}`,
      tipo: 'boato',
      titulo,
      subtitulo: 'A Noite de Yule · Pista',
      elemento: look?.elemento ?? 'mundano',
      icone: look?.icone ?? 'scroll',
      efeito: cleanWikiLinks(text),
      flavor: 'Solstício de Inverno · 21 de dezembro.',
      tamanho: 'mini',
      visibility: 'dm_only',
      origem: 'A Noite de Yule',
      sourceFile: yuleRel,
    });
  });

  return cards;
}

function createExampleRituals(): CardData[] {
  return [
    {
      id: 'ritual-exemplo-sussurro-da-membrana',
      tipo: 'ritual',
      titulo: 'Sussurro da Membrana',
      subtitulo: 'Exemplo Editável · Moldura OP2',
      elemento: 'conhecimento',
      icone: 'eye',
      circulo: '1º Círculo',
      dt: 'DT 7',
      custo: '3 PD',
      execucao: '2 ações (1 c/ símbolo)',
      alcance: 'Curto',
      duracao: 'Cena',
      efeito:
        'Traça sigilos dourados sobre um objeto ou soleira. Recebe **+1 aumento de passo** em `Inspecionar` ou `Bruxaria` na cena e ouve um eco breve da última emoção forte ligada ao lugar.',
      flavor:
        'Exemplo editável aguardando seu catálogo homebrew. Duplique ou edite livremente.',
      tamanho: 'tarot',
      visibility: 'public',
      exemplo: true,
      origem: 'Exemplo Editável (Rituais Homebrew)',
    },
    {
      id: 'ritual-exemplo-toque-de-cinza-fria',
      tipo: 'ritual',
      titulo: 'Toque de Cinza Fria',
      subtitulo: 'Exemplo Editável · Moldura OP2',
      elemento: 'morte',
      icone: 'hourglass',
      circulo: '1º Círculo',
      dt: 'DT 7',
      custo: '3 PD',
      execucao: '2 ações (1 c/ símbolo)',
      alcance: 'Toque',
      duracao: 'Instantânea',
      efeito:
        'A entropia murcha carne e ferro. Causa **RA + 2 de dano de Morte** em 1 ser tocado (`Físico + Vigor` oposto reduz à metade). Contra criaturas de **Sangue**, recebe **+1 passo** e ignora RD paranormal.',
      flavor:
        'Exemplo editável aguardando seu catálogo homebrew. Duplique ou edite livremente.',
      tamanho: 'tarot',
      visibility: 'public',
      exemplo: true,
      origem: 'Exemplo Editável (Rituais Homebrew)',
    },
    {
      id: 'ritual-exemplo-chama-de-sao-elmo',
      tipo: 'ritual',
      titulo: 'Chama de São Elmo',
      subtitulo: 'Exemplo Editável · Moldura OP2',
      elemento: 'energia',
      icone: 'zap',
      circulo: '2º Círculo',
      dt: 'DT 10',
      custo: '5 PD',
      execucao: '2 ações (1 c/ símbolo)',
      alcance: 'Longo',
      duracao: 'Cena',
      efeito:
        'Faíscas azul-violeta saltam em até 2 armas ou tochas. Causam **+d4 de dano de Energia** e iluminam a névoa sobrenatural (contra **Morte**, ignora RD paranormal). Requer Membrana *Danificada* ou pior.',
      flavor:
        'Exemplo editável aguardando seu catálogo homebrew. Duplique ou edite livremente.',
      tamanho: 'tarot',
      visibility: 'public',
      exemplo: true,
      origem: 'Exemplo Editável (Rituais Homebrew)',
    },
  ];
}

function inferOwnerFromPathOrSubtitle(
  relPath: string,
  card: CardData,
  sheets: CharacterSheet[]
): string | null | undefined {
  if (card.ownerSheetId) return card.ownerSheetId;

  const lowerRel = stripAccents(relPath.toLowerCase());
  const lowerSub = stripAccents((card.subtitulo ?? '').toLowerCase());

  for (const sheet of sheets) {
    const sheetSlug = stripAccents(sheet.name.toLowerCase());
    const aliasSlug = sheet.alias ? stripAccents(sheet.alias.toLowerCase()) : '';
    if (
      lowerRel.includes(`01 - o grupo/${sheetSlug}.md`) ||
      lowerSub.includes(sheetSlug) ||
      (aliasSlug && lowerSub.includes(aliasSlug))
    ) {
      return sheet.id;
    }
  }
  return undefined;
}

export function buildVaultSnapshot(vaultPath: string): VaultSnapshot {
  const allFiles = walkMarkdownFiles(vaultPath, IGNORE_DIRS);

  const sheets: CharacterSheet[] = [];
  const threats: ThreatEntry[] = [];
  const challenges: PointOfInterestEntry[] = [];
  const explicitCards: CardData[] = [];
  const tableList: RollTable[] = [];
  const secretList: CaseSecret[] = [];
  const npcList: NpcEntry[] = [];
  const timelineList: TimelineEntry[] = [];

  for (const file of allFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const rel = path.relative(vaultPath, file).replace(/\\/g, '/');
    const { frontmatter } = parseFrontmatter(content);
    const tipo = stripAccents(String(frontmatter.tipo ?? '').trim().toLowerCase());

    if (tipo === 'pj' && rel.startsWith('01 - O Grupo/')) {
      const parsed = parseCharacterMarkdown(content, rel);
      if (parsed) sheets.push(parsed);
    } else if (tipo === 'criatura') {
      const parsed = parseThreatMarkdown(content, rel);
      if (parsed) threats.push(parsed);
    } else if (tipo === 'ponto de interesse') {
      const parsed = parsePointOfInterestMarkdown(content, rel);
      if (parsed) challenges.push(parsed);
    }

    const npc = parseNpcMarkdown(content, rel);
    if (npc) npcList.push(npc);
    const entry = parseTimelineMarkdown(content, rel);
    if (entry) timelineList.push(entry);

    if (content.includes('```tabela')) {
      tableList.push(...extractTablesFromMarkdown(content, rel));
    }
    if (/segredos? e pistas/i.test(content) && !rel.startsWith('90 - Templates/')) {
      secretList.push(...extractSecretsFromMarkdown(content, rel));
    }

    if (content.includes('```card')) {
      const found = extractCardsFromMarkdown(content, rel);
      const isYuleSpoiler = rel.includes('A Noite de Yule/Itens e Recompensas de Yule.md');
      for (const c of found) {
        if (isYuleSpoiler) {
          c.visibility = 'dm_only';
        }
        explicitCards.push(c);
      }
    }
  }

  // Sort PJs alphabetically by name
  sheets.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  // Sort threats & challenges cleanly
  threats.sort((a, b) =>
    `${a.caseName ?? ''}-${a.name}`.localeCompare(`${b.caseName ?? ''}-${b.name}`, 'pt-BR')
  );
  challenges.sort((a, b) =>
    `${a.caseName ?? ''}-${a.order ?? ''}-${a.name}`.localeCompare(
      `${b.caseName ?? ''}-${b.order ?? ''}-${b.name}`,
      'pt-BR'
    )
  );

  // Extract auto-generated decks & castle
  const autoItems = parseItems(vaultPath);
  const autoConditions = parseConditionsLesionsTraumas(vaultPath);
  const { alaCards, castle, resources } = parseAlasAndCastle(vaultPath);
  const autoBoatos = parseBoatos(vaultPath);
  const exampleRituals = createExampleRituals();

  // Merge cards: explicit ```card blocks override auto-parsed cards with the same ID
  const byId = new Map<string, CardData>();
  for (const c of [
    ...autoItems,
    ...autoConditions,
    ...exampleRituals,
    ...alaCards,
    ...autoBoatos,
  ]) {
    byId.set(c.id, c);
  }
  for (const c of explicitCards) {
    const owner = inferOwnerFromPathOrSubtitle(c.sourceFile ?? '', c, sheets);
    if (owner) c.ownerSheetId = owner;
    byId.set(c.id, c);
  }

  const cards = Array.from(byId.values());

  // Ensure sheet.assignedCardIds includes all cards owned by each PJ
  for (const sheet of sheets) {
    const ownedIds = cards
      .filter((c) => c.ownerSheetId === sheet.id)
      .map((c) => c.id);
    const merged = new Set([...sheet.assignedCardIds, ...ownedIds]);
    sheet.assignedCardIds = Array.from(merged);
  }

  const reputation = parseReputationRows(
    readSafe(path.join(vaultPath, '01 - O Grupo/Recursos e Relações do Grupo.md'))
  );
  const npcs = sortNpcs(applyReputation(uniqueById(npcList), reputation));
  const timeline = sortTimeline(uniqueById(timelineList));

  return {
    generatedAt: new Date().toISOString(),
    vaultPath,
    sheets,
    cards,
    castle,
    threats,
    challenges,
    tables: uniqueById(tableList),
    secrets: uniqueById(secretList),
    npcs,
    timeline,
    resources,
    counts: {
      sheets: sheets.length,
      cards: cards.length,
      castleNodes: castle.nodes.length,
      threats: threats.length,
      challenges: challenges.length,
      tables: uniqueById(tableList).length,
      secrets: uniqueById(secretList).length,
    },
  };
}

function uniqueById<T extends { id: string }>(list: T[]): T[] {
  const byId = new Map<string, T>();
  for (const item of list) byId.set(item.id, item);
  return Array.from(byId.values());
}

function main() {
  const vaultPath = resolveVaultPath();
  if (!fs.existsSync(vaultPath)) {
    console.error(`[valgris-hub] Vault não encontrado em: ${vaultPath}`);
    process.exit(1);
  }

  const snapshot = buildVaultSnapshot(vaultPath);
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(snapshot, null, 2) + '\n', 'utf-8');

  const cardsByType = snapshot.cards.reduce<Record<string, number>>((acc, c) => {
    acc[c.tipo] = (acc[c.tipo] ?? 0) + 1;
    return acc;
  }, {});

  console.log(`[valgris-hub] Snapshot sincronizado -> ${OUTPUT_PATH}`);
  console.log(
    `  PJs: ${snapshot.counts.sheets} (${snapshot.sheets
      .map((s) => (s.alias ? `${s.name} (${s.alias})` : s.name))
      .join(', ')})`
  );
  console.log(`  Criaturas: ${snapshot.counts.threats}`);
  console.log(`  Pontos de Interesse: ${snapshot.counts.challenges}`);
  console.log(`  Tabelas: ${snapshot.counts.tables ?? 0} · Segredos soltos: ${snapshot.counts.secrets ?? 0}`);
  console.log(`  NPCs: ${snapshot.npcs?.length ?? 0} · Linha do tempo: ${snapshot.timeline?.length ?? 0}`);
  console.log(`  Cards: ${snapshot.counts.cards}`, cardsByType);
  console.log(
    `  Castelo: ${snapshot.counts.castleNodes} nós (${snapshot.castle.nodes.filter((n) => n.status === 'active').length} ativos, ${snapshot.castle.nodes.filter((n) => n.status === 'available').length} disponíveis, ${snapshot.castle.nodes.filter((n) => n.status === 'locked').length} bloqueados) · ${snapshot.castle.tarotArcana.length} arcanos · ${snapshot.castle.silver} pratas · Atenção ${snapshot.castle.attention}`
  );
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  main();
}
