import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { buildSessionSummaryMarkdown } from '../src/lib/session-summary';
import type { CampaignState } from '../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_SLUG = 'franca-medieval';
const DEFAULT_BACKUP_PATH = path.resolve(REPO_ROOT, 'src/data/live-backup.json');

export interface PullCliOptions {
  help: boolean;
  slug?: string;
  gmSecret?: string;
  usePublic: boolean;
  outPath?: string;
  jsonPath?: string;
}

/**
 * Faz o parse de um arquivo `.env` simples (sem dependências externas).
 * Suporta comentários `#`, prefixo `export `, aspas simples/duplas e `\n`.
 */
export function parseEnvContent(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const withoutExport = line.startsWith('export ') ? line.slice(7).trim() : line;
    const eqIdx = withoutExport.indexOf('=');
    if (eqIdx <= 0) continue;

    const key = withoutExport.slice(0, eqIdx).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;

    let value = withoutExport.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      const quote = value[0];
      value = value.slice(1, -1);
      if (quote === '"') {
        value = value
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, '\r')
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, '\\');
      }
    } else {
      // Remove comentário inline não-quotado ("foo # bar")
      const commentIdx = value.indexOf(' #');
      if (commentIdx !== -1) {
        value = value.slice(0, commentIdx).trim();
      }
    }

    result[key] = value;
  }
  return result;
}

/**
 * Carrega `.env` e `.env.local` do repositório sem sobrescrever variáveis já definidas no ambiente.
 */
export function loadProjectEnv(repoRoot = REPO_ROOT): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const filename of ['.env', '.env.local']) {
    const fullPath = path.join(repoRoot, filename);
    if (!fs.existsSync(fullPath)) continue;
    try {
      const parsed = parseEnvContent(fs.readFileSync(fullPath, 'utf-8'));
      Object.assign(merged, parsed);
    } catch {
      // Ignora arquivo ilegível; erro será reportado se faltar variável obrigatória
    }
  }
  // Variáveis reais do ambiente têm precedência
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) {
      merged[key] = value;
    }
  }
  return merged;
}

export function parseCliArgs(argv: string[]): PullCliOptions {
  const opts: PullCliOptions = {
    help: false,
    usePublic: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--public') {
      opts.usePublic = true;
    } else if (arg === '--slug' && argv[i + 1]) {
      opts.slug = argv[++i];
    } else if (arg.startsWith('--slug=')) {
      opts.slug = arg.slice('--slug='.length);
    } else if (arg === '--gm' && argv[i + 1]) {
      opts.gmSecret = argv[++i];
    } else if (arg.startsWith('--gm=')) {
      opts.gmSecret = arg.slice('--gm='.length);
    } else if (arg === '--out' && argv[i + 1]) {
      opts.outPath = argv[++i];
    } else if (arg.startsWith('--out=')) {
      opts.outPath = arg.slice('--out='.length);
    } else if (arg === '--json' && argv[i + 1]) {
      opts.jsonPath = argv[++i];
    } else if (arg.startsWith('--json=')) {
      opts.jsonPath = arg.slice('--json='.length);
    } else if (arg.startsWith('-')) {
      throw new Error(`Opção desconhecida: ${arg}. Use --help para ver as opções aceitas.`);
    }
  }

  return opts;
}

export function formatHelpText(): string {
  return [
    'Valgris Hub — Pull Pós-Sessão do Supabase para o Vault Obsidian',
    '',
    'Uso:',
    '  npm run pull:supabase -- [opções]',
    '',
    'Opções:',
    '  --slug <slug>          Slug da campanha (padrão: VALGRIS_SLUG ou "franca-medieval")',
    '  --gm <segredo>         Segredo do Mestre para chamar RPC get_gm_campaign',
    '                         (padrão: variável VALGRIS_GM_SECRET do .env)',
    '  --public               Lê apenas a visão pública sanitizada (campaigns_public)',
    '                         sem exigir segredo do Mestre',
    '  --out <caminho.md>     Salva o relatório Markdown no arquivo indicado',
    '                         (se omitido, imprime o Markdown direto no stdout)',
    '  --json <caminho.json>  Caminho do backup JSON completo',
    '                         (padrão: src/data/live-backup.json — listado no .gitignore)',
    '  -h, --help             Exibe esta ajuda',
    '',
    'Variáveis lidas do .env / .env.local (nunca exibidas no console):',
    '  VITE_SUPABASE_URL      URL do projeto Supabase (obrigatória)',
    '  VITE_SUPABASE_ANON_KEY Chave pública anon do Supabase (obrigatória)',
    '  VALGRIS_SLUG           Slug padrão da campanha (opcional)',
    '  VALGRIS_GM_SECRET      Segredo do Mestre (opcional; evite passar no histórico do shell)',
    '',
    'Exemplos:',
    '  npm run pull:supabase -- --out "/caminho/do/vault/Resumo.md"',
    '  npm run pull:supabase -- --slug franca-medieval --public',
    '  npm run pull:supabase -- --json src/data/live-backup.json > resumo-sessao.md',
    '',
  ].join('\n');
}

function ensureParentDir(filePath: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function fetchCampaignState(params: {
  url: string;
  anonKey: string;
  slug: string;
  gmSecret?: string;
  usePublic: boolean;
}): Promise<{ state: CampaignState; source: 'gm' | 'public' }> {
  const supabase = createClient(params.url, params.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (params.usePublic && !params.gmSecret) {
    const { data: row, error } = await supabase
      .from('campaigns_public')
      .select('data')
      .eq('slug', params.slug)
      .maybeSingle();

    if (error) {
      throw new Error(`Falha ao consultar campaigns_public: ${error.message}`);
    }
    if (!row?.data) {
      throw new Error(`Campanha pública "${params.slug}" não encontrada no Supabase.`);
    }
    return { state: row.data as CampaignState, source: 'public' };
  }

  if (!params.gmSecret) {
    throw new Error(
      'Segredo do Mestre ausente. Defina VALGRIS_GM_SECRET no .env, passe --gm <segredo>, ou use --public para baixar apenas dados públicos.'
    );
  }

  const { data, error } = await supabase.rpc('get_gm_campaign', {
    p_slug: params.slug,
    p_gm_secret: params.gmSecret,
  });

  if (error) {
    throw new Error(`Falha na RPC get_gm_campaign: ${error.message}`);
  }
  if (!data) {
    throw new Error(
      `Campanha "${params.slug}" não encontrada ou segredo do Mestre inválido.`
    );
  }
  return { state: data as CampaignState, source: 'gm' };
}

async function main(): Promise<void> {
  const cli = parseCliArgs(process.argv.slice(2));
  if (cli.help) {
    process.stdout.write(formatHelpText());
    return;
  }

  const env = loadProjectEnv();
  const supabaseUrl = env.VITE_SUPABASE_URL?.trim();
  const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY precisam estar configuradas no .env ou ambiente.'
    );
  }

  const slug = cli.slug?.trim() || env.VALGRIS_SLUG?.trim() || DEFAULT_SLUG;
  const gmSecret = cli.gmSecret?.trim() || (cli.usePublic ? undefined : env.VALGRIS_GM_SECRET?.trim());
  const jsonBackupPath = cli.jsonPath
    ? path.resolve(cli.jsonPath)
    : DEFAULT_BACKUP_PATH;

  const { state, source } = await fetchCampaignState({
    url: supabaseUrl,
    anonKey: supabaseAnonKey,
    slug,
    gmSecret,
    usePublic: cli.usePublic,
  });

  ensureParentDir(jsonBackupPath);
  fs.writeFileSync(jsonBackupPath, `${JSON.stringify(state, null, 2)}\n`, 'utf-8');

  const markdown = buildSessionSummaryMarkdown(state, new Date());

  const relBackup = path.relative(REPO_ROOT, jsonBackupPath) || jsonBackupPath;
  process.stderr.write(
    `[pull:supabase] Campanha "${slug}" (${source === 'gm' ? 'visão completa do Mestre' : 'visão pública'}) salva em ${relBackup}.\n`
  );

  if (cli.outPath) {
    const outFullPath = path.resolve(cli.outPath);
    ensureParentDir(outFullPath);
    fs.writeFileSync(outFullPath, markdown, 'utf-8');
    process.stderr.write(`[pull:supabase] Relatório Markdown gravado em ${outFullPath}.\n`);
  } else {
    process.stdout.write(markdown);
  }
}

function isExecutedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return fs.realpathSync(entry) === fs.realpathSync(__filename);
  } catch {
    return path.resolve(entry) === path.resolve(__filename);
  }
}

if (isExecutedDirectly()) {
  main().catch((err: unknown) => {
    const message = err instanceof Error ? err.message : 'Erro inesperado ao consultar Supabase.';
    process.stderr.write(`[pull:supabase] Erro: ${message}\n`);
    process.exit(1);
  });
}
