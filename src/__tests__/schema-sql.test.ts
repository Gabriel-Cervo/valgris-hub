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
const initialSheets = createInitialCampaignState().sheets;
const sheetId = initialSheets[0].id;
const sheetBId = initialSheets[1].id;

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
  state.dm!.playerPins = { [sheetId]: '246810', [sheetBId]: '135790' };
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

  it('jogador confirma presença; resposta malformada é ignorada', async () => {
    const patch = (value: unknown) =>
      rpc<{ sheets: { id: string; nextSessionRsvp?: unknown }[] }>(
        'select public.update_player_sheet_state($1, $2, $3, $4::jsonb) as r',
        [slug, sheetId, '246810', JSON.stringify({ nextSessionRsvp: value })]
      );
    const answer = { at: '2026-12-19T19:30', going: true };
    const saved = await patch(answer);
    expect(saved.sheets.find((s) => s.id === sheetId)?.nextSessionRsvp).toEqual(answer);
    const after = await patch({ at: 'qualquer', going: true });
    expect(after.sheets.find((s) => s.id === sheetId)?.nextSessionRsvp).toEqual(answer);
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
       where grantee in ('anon', 'authenticated')
         and table_name in ('campaigns', 'pin_attempts', 'app_config', 'player_whispers')`
    );
    expect(grants.rows).toEqual([]);
  });

  it('SELECT direto em player_whispers é negado para anon e authenticated', async () => {
    await db.exec('begin;');
    try {
      await db.exec('set local role anon;');
      await expect(db.query('select * from public.player_whispers')).rejects.toThrow(
        /permission denied/i
      );
    } finally {
      await db.exec('rollback;');
    }

    await db.exec('begin;');
    try {
      await db.exec('set local role authenticated;');
      await expect(db.query('select * from public.player_whispers')).rejects.toThrow(
        /permission denied/i
      );
    } finally {
      await db.exec('rollback;');
    }
  });

  it('sussurros isolam Jogador A de Jogador B, ocultam blind_roll_result do jogador e entregam ao DM', async () => {
    // 1. DM sem chave certa não envia nem lê
    await expect(
      db.query(
        'select public.send_player_whisper($1, $2, $3, $4, $5)',
        [slug, 'chave-errada', sheetId, 'note', 'Tentativa inválida']
      )
    ).rejects.toThrow(/Chave de Mestre inválida/i);

    await expect(
      db.query('select public.get_dm_whispers($1, $2)', [slug, 'chave-errada'])
    ).rejects.toThrow(/Chave de Mestre inválida/i);

    // 2. DM envia um recado privado para A e uma rolagem cega para B
    const whisperA = await rpc<{
      id: string;
      targetSheetId: string;
      kind: string;
      text: string;
      dismissed: boolean;
    }>(
      'select public.send_player_whisper($1, $2, $3, $4, $5) as r',
      [slug, gmSecret, sheetId, 'note', 'SEGREDO_EXCLUSIVO_JOGADOR_A']
    );
    expect(whisperA.targetSheetId).toBe(sheetId);
    expect(whisperA.kind).toBe('note');
    expect(whisperA.dismissed).toBe(false);

    const beforeUpdatedAt = await rpc<string>(
      'select updated_at::text as r from public.campaigns_public where slug = $1',
      [slug]
    );

    const whisperB = await rpc<{
      id: string;
      targetSheetId: string;
      kind: string;
      text: string;
      skillHint?: string;
      attrHint?: string;
    }>(
      'select public.send_player_whisper($1, $2, $3, $4, $5, $6, $7) as r',
      [slug, gmSecret, sheetBId, 'blind_roll', 'SEGREDO_ROLAGEM_CEGA_B', 'percepcao', 'mente']
    );
    expect(whisperB.targetSheetId).toBe(sheetBId);
    expect(whisperB.kind).toBe('blind_roll');
    expect(whisperB.skillHint).toBe('percepcao');
    expect(whisperB.attrHint).toBe('mente');

    // 3. Nada vaza para campaigns_public
    const pubText = JSON.stringify(
      await rpc<Record<string, unknown>>(
        'select data as r from public.campaigns_public where slug = $1',
        [slug]
      )
    );
    expect(pubText).not.toContain('SEGREDO_EXCLUSIVO_JOGADOR_A');
    expect(pubText).not.toContain('SEGREDO_ROLAGEM_CEGA_B');

    // 4. Jogador A lê apenas seus próprios sussurros e NÃO consegue ler os de B
    const listA = await rpc<Array<{ id: string; text: string; targetSheetId: string }>>(
      'select public.get_player_whispers($1, $2, $3) as r',
      [slug, sheetId, '246810']
    );
    expect(listA).toHaveLength(1);
    expect(listA[0].id).toBe(whisperA.id);
    expect(JSON.stringify(listA)).not.toContain('SEGREDO_ROLAGEM_CEGA_B');

    // Jogador A tentando consultar a ficha de B usando o próprio PIN (ou sem PIN) recebe vazio
    const crossRead = await rpc<unknown[]>(
      'select public.get_player_whispers($1, $2, $3) as r',
      [slug, sheetBId, '246810']
    );
    expect(crossRead).toEqual([]);

    // Jogador B com PIN certo lê apenas o pedido dele
    const listB = await rpc<Array<{ id: string; text: string; blindRollResult?: unknown }>>(
      'select public.get_player_whispers($1, $2, $3) as r',
      [slug, sheetBId, '135790']
    );
    expect(listB).toHaveLength(1);
    expect(listB[0].id).toBe(whisperB.id);
    expect(listB[0]).not.toHaveProperty('blindRollResult');

    // 5. Jogador A não consegue resolver/adulterar o sussurro de B
    const blindPayload = {
      dice: [
        { sides: 10, value: 8 },
        { sides: 8, value: 6 },
      ],
      total: 14,
      label: 'SPOILER_BLIND_ROLL_MENTE_PERCEPCAO',
      rolledAt: '2026-12-11T03:30:00.000Z',
    };
    const forgedResolve = await rpc<boolean>(
      'select public.resolve_player_whisper($1, $2, $3, $4::uuid, $5::jsonb) as r',
      [slug, sheetId, '246810', whisperB.id, JSON.stringify(blindPayload)]
    );
    expect(forgedResolve).toBe(false);

    // 6. Jogador B envia o resultado da rolagem cega
    const resolvedB = await rpc<boolean>(
      'select public.resolve_player_whisper($1, $2, $3, $4::uuid, $5::jsonb) as r',
      [slug, sheetBId, '135790', whisperB.id, JSON.stringify(blindPayload)]
    );
    expect(resolvedB).toBe(true);

    // Acordou campaigns_public.updated_at para disparar Realtime
    const afterUpdatedAt = await rpc<string>(
      'select updated_at::text as r from public.campaigns_public where slug = $1',
      [slug]
    );
    expect(new Date(afterUpdatedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(beforeUpdatedAt).getTime()
    );

    // Após resolvido, sumiu da fila pendente de B
    const listBAfter = await rpc<unknown[]>(
      'select public.get_player_whispers($1, $2, $3) as r',
      [slug, sheetBId, '135790']
    );
    expect(listBAfter).toEqual([]);

    // Defesa em profundidade: mesmo se a linha ainda estivesse `dismissed = false` com resultado gravado,
    // `get_player_whispers` NUNCA devolve `blind_roll_result` ao jogador
    await db.query('update public.player_whispers set dismissed = false where id = $1::uuid', [
      whisperB.id,
    ]);
    const listBForced = await rpc<Array<Record<string, unknown>>>(
      'select public.get_player_whispers($1, $2, $3) as r',
      [slug, sheetBId, '135790']
    );
    expect(listBForced).toHaveLength(1);
    expect(listBForced[0]).not.toHaveProperty('blindRollResult');
    expect(listBForced[0]).not.toHaveProperty('blind_roll_result');
    expect(JSON.stringify(listBForced[0])).not.toContain('SPOILER_BLIND_ROLL_MENTE_PERCEPCAO');
    expect(JSON.stringify(listBForced[0])).not.toContain('rolledAt');
    expect(JSON.stringify(listBForced[0])).not.toContain('"total"');
    await db.query('update public.player_whispers set dismissed = true where id = $1::uuid', [
      whisperB.id,
    ]);

    // 7. DM recebe o resultado completo via get_dm_whispers
    const dmList = await rpc<
      Array<{
        id: string;
        targetSheetId: string;
        dismissed: boolean;
        blindRollResult?: {
          dice: Array<{ sides: number; value: number }>;
          total: number;
          label: string;
          rolledAt: string;
        };
      }>
    >('select public.get_dm_whispers($1, $2) as r', [slug, gmSecret]);

    const dmWhisperB = dmList.find((w) => w.id === whisperB.id);
    expect(dmWhisperB).toBeDefined();
    expect(dmWhisperB?.dismissed).toBe(true);
    expect(dmWhisperB?.blindRollResult).toEqual(blindPayload);

    const dmWhisperA = dmList.find((w) => w.id === whisperA.id);
    expect(dmWhisperA).toBeDefined();
    expect(dmWhisperA?.dismissed).toBe(false);
    expect(dmWhisperA?.blindRollResult).toBeUndefined();
  });
});
