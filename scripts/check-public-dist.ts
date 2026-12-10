/**
 * Guarda do build publicado. Falha (exit 1) se:
 *  1. algum texto que só o mestre pode ver aparecer em `dist/` (anti-spoiler);
 *  2. `dist/index.html` pré-carregar o Three.js ou o SDK do Supabase (peso na abertura).
 *
 * Os textos do mestre são calculados, não listados à mão: tudo o que existe no estado completo
 * da campanha e some depois de `sanitizeCampaignForPlayer`.
 *
 *   npm run check:dist   (roda sozinho no fim de `npm run build`)
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInitialCampaignState } from '../src/lib/seed-campaign';
import { sanitizeCampaignForPlayer } from '../src/lib/sanitize';

const distDir = fileURLToPath(new URL('../dist', import.meta.url));

function collectStrings(value: unknown, out: Set<string>): void {
  if (typeof value === 'string') {
    out.add(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectStrings(item, out);
  }
}

/** Trecho de 24+ caracteres "simples" (letras, números, espaço), que sobrevive ao escape do bundler. */
function probeOf(text: string): string | null {
  const runs = text.match(/[\p{L}\p{N} ,]{24,}/gu);
  if (!runs) return null;
  const longest = runs.sort((a, b) => b.length - a.length)[0].trim();
  return longest.length >= 24 ? longest.slice(0, 48) : null;
}

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

const full = createInitialCampaignState();
const pub = sanitizeCampaignForPlayer(full);

const fullStrings = new Set<string>();
const publicStrings = new Set<string>();
collectStrings(full, fullStrings);
collectStrings(pub, publicStrings);
const publicBlob = [...publicStrings].join('\n');

// Texto escrito no próprio código do app (regras do OP2, rótulos) é público por natureza:
// só conta como vazamento o que vem do vault e só o mestre pode ver.
const srcDir = fileURLToPath(new URL('../src', import.meta.url));
const appSourceBlob = listFiles(srcDir)
  // `seed-campaign.ts` fica de fora: ele traz alas e segredos padrão do mestre e nunca pode ir para o build público
  .filter(
    (f) =>
      /\.(ts|tsx)$/.test(f) &&
      !f.includes(join('src', 'data')) &&
      !f.endsWith('seed-campaign.ts') &&
      !f.includes('__tests__')
  )
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');

const probes = new Map<string, string>();
for (const text of fullStrings) {
  if (publicStrings.has(text)) continue;
  const probe = probeOf(text);
  // Um trecho que também aparece em texto público ou no código do app não prova vazamento
  if (probe && !publicBlob.includes(probe) && !appSourceBlob.includes(probe)) probes.set(probe, text);
}

const textFiles = listFiles(distDir).filter((f) => /\.(js|html|json|css|webmanifest)$/.test(f));
const contents = textFiles.map((f) => ({ file: f, text: readFileSync(f, 'utf8') }));

const leaks: string[] = [];
for (const [probe, source] of probes) {
  const hit = contents.find((c) => c.text.includes(probe));
  if (hit) {
    leaks.push(`  "${probe}…" em ${hit.file.replace(distDir, 'dist')}  (de: ${source.slice(0, 80)}…)`);
  }
}

const problems: string[] = [];
if (leaks.length > 0) {
  problems.push(`Dados do mestre encontrados no build publicado (${leaks.length}):\n${leaks.slice(0, 15).join('\n')}`);
}

const indexHtml = readFileSync(join(distDir, 'index.html'), 'utf8');
for (const heavy of ['three-vendor', 'supabase-vendor']) {
  if (indexHtml.includes(heavy)) {
    problems.push(`dist/index.html pré-carrega ${heavy}: ele deveria vir só sob demanda.`);
  }
}

if (problems.length > 0) {
  console.error(`\n✗ check:dist falhou\n\n${problems.join('\n\n')}\n`);
  process.exit(1);
}

console.log(`✓ check:dist: ${probes.size} trechos do mestre conferidos em ${textFiles.length} arquivos, nenhum vazou.`);
