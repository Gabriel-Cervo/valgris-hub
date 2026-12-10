/**
 * Executa o `supabase/schema.sql` de verdade num Postgres em memória (PGlite) e testa as RPCs:
 * anti-spoiler, PIN com limite de tentativas, conflito de versão do mestre e funções fechadas.
 */
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '../lib/seed-campaign';

const schema = readFileSync(new URL('../../supabase/schema.sql', import.meta.url), 'utf8');

let db: PGlite;
let slug = '';
let gmSecret = '';
const sheetId = createInitialCampaignState().sheets[0].id;

async function rpc<T>(sql: string, params: unknown[] = []): Promise<T> {
  const res = await db.query<{ r: T }>(sql, params);
  return res.rows[0]?.r as T;
}

beforeAll(async () => {
  db = await PGlite.create({ extensions: { pgcrypto } });
  // O que o Supabase já traz pronto: papéis e a publicação do Realtime
  await db.exec(`
    create role anon; create role authenticated;
    create publication supabase_realtime;
  `);
  await db.exec(schema);
  // Reexecutar precisa funcionar (script idempotente)
  await db.exec(schema);

  const state = createInitialCampaignState();
  state.dm!.playerPins = { [sheetId]: '246810' };
  const res = await db.query<{ slug: string; gm_secret: string }>(
    'select * from public.create_campaign($1, $2::jsonb)',
    ['franca-medieval', JSON.stringify(state)]
  );
  slug = res.rows[0].slug;
  gmSecret = res.rows[0].gm_secret;
}, 60_000);

describe('schema.sql executado num Postgres real (PGlite)', () => {
  it('a tabela pública não tem nada do mestre', async () => {
    const pub = await rpc<Record<string, unknown>>(
      'select data as r from public.campaigns_public where slug = $1',
      [slug]
    );
    const text = JSON.stringify(pub);
    expect((pub as { dm: unknown }).dm).toBeNull();
    expect(text).not.toContain('dmNotes');
    expect(text).not.toContain('secretNotes');
    expect(text).not.toContain('246810');
  });

  it('PIN certo passa; 5 erros seguidos bloqueiam até o PIN certo', async () => {
    expect(await rpc('select public.verify_player_pin($1, $2, $3) as r', [slug, sheetId, '246810'])).toBe('ok');
    for (let i = 0; i < 4; i += 1) {
      expect(await rpc('select public.verify_player_pin($1, $2, $3) as r', [slug, sheetId, '000000'])).toBe('invalid');
    }
    expect(await rpc('select public.verify_player_pin($1, $2, $3) as r', [slug, sheetId, '000000'])).toBe('locked');
    expect(await rpc('select public.verify_player_pin($1, $2, $3) as r', [slug, sheetId, '246810'])).toBe('locked');
    await db.query('update public.pin_attempts set locked_until = now() - interval \'1 second\'');
    expect(await rpc('select public.verify_player_pin($1, $2, $3) as r', [slug, sheetId, '246810'])).toBe('ok');
  });

  it('jogador com PIN errado recebe erro, não grava', async () => {
    const res = await rpc<{ error?: string }>(
      'select public.update_player_sheet_state($1, $2, $3, $4::jsonb) as r',
      [slug, sheetId, '111111', JSON.stringify({ pv: { current: 1 } })]
    );
    expect(res.error).toMatch(/PIN/);
  });

  it('mestre gravando sobre versão antiga recebe conflito; sobre a atual, grava', async () => {
    const full = await rpc<{ meta: { revision: number } }>(
      'select public.get_gm_campaign($1, $2) as r',
      [slug, gmSecret]
    );
    const base = full.meta.revision;

    // Jogador grava no meio (nova versão)
    const after = await rpc<{ meta: { revision: number } }>(
      'select public.update_player_sheet_state($1, $2, $3, $4::jsonb) as r',
      [slug, sheetId, '246810', JSON.stringify({ pv: { current: 3 } })]
    );
    expect(after.meta.revision).toBe(base + 1);

    await expect(
      db.query('select public.upsert_gm_campaign($1, $2, $3::jsonb, $4)', [slug, gmSecret, JSON.stringify(full), base])
    ).rejects.toThrow(/conflito_de_versao/);

    const latest = await rpc<{ meta: { revision: number } }>('select public.get_gm_campaign($1, $2) as r', [slug, gmSecret]);
    const newRevision = await rpc<number>(
      'select public.upsert_gm_campaign($1, $2, $3::jsonb, $4) as r',
      [slug, gmSecret, JSON.stringify(latest), latest.meta.revision]
    );
    expect(Number(newRevision)).toBe(latest.meta.revision + 1);
  });

  it('append_roll_log exige o PIN da ficha', async () => {
    const entry = JSON.stringify({ id: 'r1', actorName: 'X', label: 'Teste', total: 7 });
    expect(await rpc('select public.append_roll_log($1, $2::jsonb, $3, $4) as r', [slug, entry, sheetId, 'errado'])).toBe(false);
    expect(await rpc('select public.append_roll_log($1, $2::jsonb, $3, $4) as r', [slug, entry, null, null])).toBe(false);
    expect(await rpc('select public.append_roll_log($1, $2::jsonb, $3, $4) as r', [slug, entry, sheetId, '246810'])).toBe(true);
  });

  it('create_campaign só cria a segunda campanha com a creation_key', async () => {
    const data = JSON.stringify(createInitialCampaignState());
    await expect(db.query('select * from public.create_campaign($1, $2::jsonb)', ['outra', data])).rejects.toThrow(
      /creation_key/
    );
    await db.query("insert into public.app_config (key, value) values ('creation_key', 'uma-frase-bem-longa')");
    const res = await db.query<{ slug: string }>('select * from public.create_campaign($1, $2::jsonb, $3)', [
      'outra',
      data,
      'uma-frase-bem-longa',
    ]);
    expect(res.rows[0].slug).toBe('outra');
  });

  it('anon não toca nas tabelas privadas', async () => {
    const grants = await db.query<{ table_name: string }>(
      `select table_name from information_schema.role_table_grants
       where grantee = 'anon' and table_name in ('campaigns', 'pin_attempts', 'app_config')`
    );
    expect(grants.rows).toEqual([]);
  });
});
