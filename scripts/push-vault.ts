/**
 * Empurra o vault para a campanha viva no Supabase (sem abrir o app).
 *
 *   npm run push:vault -- [--vault <pasta>] [--dry-run]
 *
 * Roda o mesmo leitor do `sync:vault`, lê a campanha como Mestre, funde só o que o vault escreve
 * (veja `src/lib/vault-merge.ts`) e grava de volta com checagem de versão. É o que o GitHub Action
 * do repositório do vault chama a cada push.
 *
 * Variáveis: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VALGRIS_GM_SECRET e, opcional, VALGRIS_SLUG.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import type { CampaignState } from '../src/types';
import { mergeVaultIntoCampaign, vaultFingerprint } from '../src/lib/vault-merge';
import { loadProjectEnv } from './pull-supabase';
import { buildVaultSnapshot } from './sync-vault';

const DEFAULT_SLUG = 'franca-medieval';
const MAX_TRIES = 4;

function argValue(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

async function main(): Promise<void> {
  const env = { ...loadProjectEnv(), ...process.env } as Record<string, string | undefined>;
  const url = env.VITE_SUPABASE_URL?.trim();
  const anon = env.VITE_SUPABASE_ANON_KEY?.trim();
  const gm = env.VALGRIS_GM_SECRET?.trim();
  const slug = env.VALGRIS_SLUG?.trim() || DEFAULT_SLUG;
  if (!url || !anon || !gm) {
    throw new Error('Defina VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY e VALGRIS_GM_SECRET.');
  }

  const vaultPath = path.resolve(argValue('--vault') ?? env.VALGRIS_VAULT_PATH ?? '');
  if (!argValue('--vault') && !env.VALGRIS_VAULT_PATH) throw new Error('Passe --vault <pasta>.');
  if (!fs.existsSync(vaultPath)) throw new Error(`Vault não encontrado em: ${vaultPath}`);
  const dryRun = process.argv.includes('--dry-run');

  const snapshot = buildVaultSnapshot(vaultPath);
  const supabase = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });

  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    const { data, error } = await supabase.rpc('get_gm_campaign', { p_slug: slug, p_gm_secret: gm });
    if (error) throw new Error(`get_gm_campaign: ${error.message}`);
    if (!data) throw new Error(`Campanha "${slug}" não encontrada ou chave do Mestre inválida.`);
    const current = data as CampaignState;
    if (!current.dm) throw new Error('A campanha não tem dados do Mestre; nada a sincronizar.');

    const next = mergeVaultIntoCampaign(current, snapshot);
    if (vaultFingerprint(next) === vaultFingerprint(current)) {
      console.log('[push:vault] Nada mudou no vault; campanha já está em dia.');
      return;
    }
    if (dryRun) {
      console.log('[push:vault] --dry-run: há mudanças, nada foi gravado.');
      return;
    }
    const base = Number(current.meta.revision ?? 0);
    const { data: rev, error: upErr } = await supabase.rpc('upsert_gm_campaign', {
      p_slug: slug,
      p_gm_secret: gm,
      p_data: next,
      p_base_revision: base,
    });
    if (!upErr) {
      console.log(
        `[push:vault] Campanha "${slug}" atualizada (versão ${String(rev)}): ` +
          `${snapshot.threats.length} criaturas, ${snapshot.challenges.length} pontos, ` +
          `${snapshot.npcs?.length ?? 0} NPCs, ${snapshot.timeline?.length ?? 0} eventos.`
      );
      return;
    }
    if (!upErr.message?.includes('conflito_de_versao')) throw new Error(`upsert_gm_campaign: ${upErr.message}`);
    console.log(`[push:vault] Alguém gravou no meio (tentativa ${attempt}); relendo.`);
  }
  throw new Error('Não consegui gravar: a campanha mudou a cada tentativa.');
}

main().catch((err: unknown) => {
  console.error(`[push:vault] Erro: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
