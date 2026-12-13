-- ============================================================================
-- Valgris Hub — Schema Supabase (Multiplayer em Tempo Real + Anti-Spoiler)
-- Campanha: França Medieval (Ordem Paranormal 2 — Playtest Beta 1.2 + Homebrews)
-- Cole este arquivo inteiro no SQL Editor do seu projeto Supabase e execute.
-- Script 100% idempotente: pode ser reexecutado com segurança para atualizar RPCs.
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TABELAS & ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Tabela privada com o estado COMPLETO da campanha (acessível APENAS via RPCs security definer)
create table if not exists public.campaigns (
  slug text primary key,
  gm_secret text not null,
  player_pins jsonb not null default '{}'::jsonb,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tabela pública espelhada com a versão SANITIZADA (zero spoilers de fichas, cartas, Castelo, mapa 3D ou Escudo DM)
-- Jogadores lêem daqui e escutam mudanças instantaneamente via Supabase Realtime.
create table if not exists public.campaigns_public (
  slug text primary key references public.campaigns(slug) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Tentativas de PIN por personagem (limite contra força bruta). Só as RPCs tocam nesta tabela.
create table if not exists public.pin_attempts (
  slug text not null,
  sheet_id text not null,
  failures integer not null default 0,
  locked_until timestamptz,
  primary key (slug, sheet_id)
);

-- Configuração privada do app. `creation_key` libera `create_campaign` depois da primeira campanha:
--   insert into public.app_config (key, value) values ('creation_key', '<uma frase longa>')
--   on conflict (key) do update set value = excluded.value;
create table if not exists public.app_config (
  key text primary key,
  value text not null
);

-- Sussurros privados e pedidos de rolagem cega (Mestre <-> 1 Jogador; zero acesso direto)
create table if not exists public.player_whispers (
  id uuid default gen_random_uuid() primary key,
  slug text not null references public.campaigns(slug) on delete cascade,
  target_sheet_id text not null,
  kind text not null check (kind in ('note', 'blind_roll')),
  text text not null,
  skill_hint text,
  attr_hint text,
  dismissed boolean not null default false,
  blind_roll_result jsonb,
  created_at timestamptz not null default now()
);

create index if not exists player_whispers_slug_created_idx
  on public.player_whispers (slug, created_at desc);

create index if not exists player_whispers_slug_target_idx
  on public.player_whispers (slug, target_sheet_id, dismissed);

alter table public.campaigns enable row level security;
alter table public.campaigns_public enable row level security;
alter table public.pin_attempts enable row level security;
alter table public.app_config enable row level security;
alter table public.player_whispers enable row level security;
revoke all on table public.pin_attempts from anon, authenticated;
revoke all on table public.app_config from anon, authenticated;
revoke all on table public.player_whispers from anon, authenticated;

-- Bloqueio total de acesso direto à tabela privada `campaigns` (defesa em profundidade)
revoke all on table public.campaigns from anon, authenticated;

-- Apenas SELECT público liberado em `campaigns_public`; escrita restrita a RPCs security definer
revoke insert, update, delete, truncate, references, trigger on table public.campaigns_public from anon, authenticated;
grant select on table public.campaigns_public to anon, authenticated;

drop policy if exists "Public read sanitized campaigns" on public.campaigns_public;
create policy "Public read sanitized campaigns"
  on public.campaigns_public
  for select
  to anon, authenticated
  using (true);

-- Habilita Supabase Realtime na tabela pública sanitizada
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'campaigns_public'
  ) then
    alter publication supabase_realtime add table public.campaigns_public;
  end if;
end $$;

-- ============================================================================
-- 2. FUNÇÕES DE SANITIZAÇÃO ANTI-SPOILER (espelham 100% src/lib/sanitize.ts)
-- ============================================================================

-- 2.1 Sanitiza um único hexágono do mapa Hexcrawl 3D (4 estados: hidden, rumored, terrain, populated)
create or replace function public.sanitize_hex_tile(h jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select case (h->>'visibility')
    when 'hidden' then jsonb_build_object(
      'q', (h->'q'),
      'r', (h->'r'),
      'elevationMeters', 0,
      'heightLevel', 1,
      'baseTile', 'grass',
      'baseRotation', 0,
      'terrainFeature', null,
      'terrainRotation', 0,
      'poiModel', null,
      'poiRotation', 0,
      'visibility', 'hidden',
      'title', '',
      'description', ''
    )
    when 'rumored' then jsonb_build_object(
      'q', (h->'q'),
      'r', (h->'r'),
      'elevationMeters', (h->'elevationMeters'),
      'heightLevel', (h->'heightLevel'),
      'baseTile', (h->'baseTile'),
      'baseRotation', (h->'baseRotation'),
      'terrainFeature', (h->'terrainFeature'),
      'terrainRotation', (h->'terrainRotation'),
      'poiModel', null,
      'poiRotation', 0,
      'visibility', 'rumored',
      'title', coalesce(nullif(h->>'rumorTitle', ''), 'Local Desconhecido'),
      'description', coalesce(nullif(h->>'rumorDescription', ''), 'Rumores apontam que há algo nesta região.'),
      'rumorTitle', coalesce(h->>'rumorTitle', ''),
      'rumorDescription', coalesce(h->>'rumorDescription', '')
    )
    when 'terrain' then jsonb_build_object(
      'q', (h->'q'),
      'r', (h->'r'),
      'elevationMeters', (h->'elevationMeters'),
      'heightLevel', (h->'heightLevel'),
      'baseTile', (h->'baseTile'),
      'baseRotation', (h->'baseRotation'),
      'terrainFeature', (h->'terrainFeature'),
      'terrainRotation', (h->'terrainRotation'),
      'poiModel', null,
      'poiRotation', 0,
      'visibility', 'terrain',
      'title', '',
      'description', ''
    )
    else (h - 'secretNotes')
  end;
$$;

-- 2.2 Sanitiza o mapa Hexcrawl 3D completo
create or replace function public.sanitize_hex_map(raw_map jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select case
    when raw_map is null or jsonb_typeof(raw_map) <> 'object' then null
    else jsonb_set(
      raw_map,
      '{hexes}',
      coalesce(
        (
          select jsonb_agg(public.sanitize_hex_tile(h))
          from jsonb_array_elements(
            case
              when jsonb_typeof(raw_map->'hexes') = 'array' then raw_map->'hexes'
              else '[]'::jsonb
            end
          ) as h
        ),
        '[]'::jsonb
      )
    )
  end;
$$;

-- 2.3 Sanitiza um nó da árvore do Castelo de Valgris
--     - `locked`: exibe apenas "Necessário desbloquear" e geometria do grafo, sem revelar título/custo/benefício/residente/elemento/segredos
--     - `unknown`: mesma ocultação, com "Melhoria desconhecida" (revelada depois de falar com NPCs)
--     - `available` / `building` / `active`: mantém prévia/benefícios públicos e remove `secretNotes`
create or replace function public.sanitize_castle_node(n jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select case
    when (n->>'status') in ('locked', 'unknown') then
      jsonb_strip_nulls(
        jsonb_build_object(
          'id', (n->'id'),
          'title', to_jsonb(
            case when (n->>'status') = 'unknown' then 'Melhoria desconhecida' else 'Necessário desbloquear' end
          ),
          'branch', (n->'branch'),
          'icon', to_jsonb(case when (n->>'status') = 'unknown' then 'unknown' else 'lock' end),
          'status', (n->'status'),
          'level', (n->'level'),
          'parentIds', coalesce(n->'parentIds', '[]'::jsonb),
          'position', (n->'position'),
          'costText', to_jsonb(''::text),
          'description', to_jsonb(''::text),
          'benefit', to_jsonb(''::text),
          'prepAdvantage', to_jsonb(''::text)
        )
      )
    else
      (n - 'secretNotes')
  end;
$$;

-- 2.4 Sanitiza o estado completo do Castelo
create or replace function public.sanitize_castle_state(raw_castle jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select case
    when raw_castle is null or jsonb_typeof(raw_castle) <> 'object' then null
    else jsonb_set(
      raw_castle,
      '{nodes}',
      coalesce(
        (
          select jsonb_agg(public.sanitize_castle_node(n))
          from jsonb_array_elements(
            case
              when jsonb_typeof(raw_castle->'nodes') = 'array' then raw_castle->'nodes'
              else '[]'::jsonb
            end
          ) as n
        ),
        '[]'::jsonb
      )
    )
  end;
$$;

-- 2.5 Filtra cartas removendo qualquer uma com `visibility = 'dm_only'` ou `hidden = true`
create or replace function public.sanitize_cards(raw_cards jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select coalesce(
    (
      select jsonb_agg(c)
      from jsonb_array_elements(
        case
          when jsonb_typeof(raw_cards) = 'array' then raw_cards
          else '[]'::jsonb
        end
      ) as c
      where coalesce(c->>'visibility', 'public') <> 'dm_only'
        and coalesce((c->>'hidden')::boolean, false) is not true
    ),
    '[]'::jsonb
  );
$$;

-- 2.6 Sanitiza uma ficha de PJ removendo `dmNotes`, `secretNotes` e IDs de cartas ocultas
create or replace function public.sanitize_sheet(s jsonb, hidden_card_ids text[] default '{}'::text[])
returns jsonb
language sql
immutable
set search_path = public
as $$
  select jsonb_set(
    jsonb_set(
      (s - 'dmNotes' - 'secretNotes' - 'whispers'),
      '{assignedCardIds}',
      coalesce(
        (
          select jsonb_agg(cid)
          from jsonb_array_elements_text(
            case
              when jsonb_typeof(s->'assignedCardIds') = 'array' then s->'assignedCardIds'
              else '[]'::jsonb
            end
          ) as cid
          where not (cid = any(coalesce(hidden_card_ids, '{}'::text[])))
        ),
        '[]'::jsonb
      )
    ),
    '{cardChargesUsed}',
    (
      case
        when jsonb_typeof(s->'cardChargesUsed') = 'object' then s->'cardChargesUsed'
        else '{}'::jsonb
      end
    ) - coalesce(hidden_card_ids, '{}'::text[])
  );
$$;

-- 2.7 Filtra o histórico de rolagens removendo rolagens secretas do DM (`secret = true`)
create or replace function public.sanitize_roll_history(raw_rolls jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select coalesce(
    (
      select jsonb_agg(r)
      from jsonb_array_elements(
        case
          when jsonb_typeof(raw_rolls) = 'array' then raw_rolls
          else '[]'::jsonb
        end
      ) as r
      where coalesce((r->>'secret')::boolean, false) is not true
    ),
    '[]'::jsonb
  );
$$;

-- 2.8 Função principal: sanitiza um CampaignState inteiro antes de publicar em `campaigns_public`
--     Usa allow-list explícita dos 9 campos públicos de `CampaignState` e força `dm = null`.
create or replace function public.sanitize_campaign_data(raw_data jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  v_hidden_card_ids text[];
  v_sheets jsonb;
begin
  if raw_data is null or jsonb_typeof(raw_data) <> 'object' then
    return null;
  end if;

  select coalesce(array_agg(c->>'id'), '{}'::text[])
  into v_hidden_card_ids
  from jsonb_array_elements(
    case
      when jsonb_typeof(raw_data->'cards') = 'array' then raw_data->'cards'
      else '[]'::jsonb
    end
  ) as c
  where coalesce(c->>'visibility', 'public') = 'dm_only'
     or coalesce((c->>'hidden')::boolean, false) is true;

  select coalesce(
    jsonb_agg(public.sanitize_sheet(s, v_hidden_card_ids)),
    '[]'::jsonb
  )
  into v_sheets
  from jsonb_array_elements(
    case
      when jsonb_typeof(raw_data->'sheets') = 'array' then raw_data->'sheets'
      else '[]'::jsonb
    end
  ) as s;

  return jsonb_build_object(
    'version', coalesce(raw_data->'version', '1'::jsonb),
    'meta', coalesce(raw_data->'meta', '{}'::jsonb),
    'resources', coalesce(raw_data->'resources', '{}'::jsonb),
    'sheets', v_sheets,
    'cards', public.sanitize_cards(raw_data->'cards'),
    'castle', public.sanitize_castle_state(raw_data->'castle'),
    'hexcrawl', public.sanitize_hex_map(raw_data->'hexcrawl'),
    'dm', 'null'::jsonb,
    'rollHistory', public.sanitize_roll_history(raw_data->'rollHistory')
  );
end;
$$;

-- ============================================================================
-- 3. HELPERS INTERNOS (HASH DE PIN + ALLOW-LIST DE PATCH DE JOGADOR)
-- ============================================================================

-- 3.1 Gera/reutiliza hashes bcrypt dos PINs configurados pelo DM em `dm.playerPins`
create or replace function public.hash_player_pins(
  raw_pins jsonb,
  existing_hashes jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
set search_path = public, extensions
as $$
declare
  v_result jsonb := '{}'::jsonb;
  v_key text;
  v_val text;
  v_prev text;
begin
  if raw_pins is null or jsonb_typeof(raw_pins) <> 'object' then
    return '{}'::jsonb;
  end if;

  for v_key, v_val in
    select key, value
    from jsonb_each_text(raw_pins)
  loop
    v_val := trim(coalesce(v_val, ''));
    if v_val = '' then
      continue;
    end if;

    v_prev := existing_hashes ->> v_key;
    if v_prev is not null and v_prev like '$2%' and crypt(v_val, v_prev) = v_prev then
      v_result := jsonb_set(v_result, array[v_key], to_jsonb(v_prev));
    elsif v_val like '$2%' then
      v_result := jsonb_set(v_result, array[v_key], to_jsonb(v_val));
    else
      v_result := jsonb_set(v_result, array[v_key], to_jsonb(crypt(v_val, gen_salt('bf', 6))));
    end if;
  end loop;

  return v_result;
end;
$$;

-- 3.2 Verifica se `p_pin` corresponde ao PIN configurado para `p_sheet_id`
--     Retorna TRUE se o DM deixou o PJ sem PIN; valida via crypt() caso exista PIN.
create or replace function public.check_player_pin(
  p_hashed_pins jsonb,
  p_dm_pins jsonb,
  p_sheet_id text,
  p_pin text
)
returns boolean
language plpgsql
set search_path = public, extensions
as $$
declare
  v_expected text;
  v_provided text;
begin
  v_expected := nullif(trim(coalesce(p_hashed_pins ->> p_sheet_id, '')), '');
  if v_expected is null then
    v_expected := nullif(trim(coalesce(p_dm_pins ->> p_sheet_id, '')), '');
  end if;

  -- DM não configurou PIN para este PJ: acesso livre ao próprio PJ
  if v_expected is null then
    return true;
  end if;

  v_provided := nullif(trim(coalesce(p_pin, '')), '');
  if v_provided is null then
    return false;
  end if;

  if v_expected like '$2%' then
    return crypt(v_provided, v_expected) = v_expected;
  end if;

  return v_expected = v_provided;
end;
$$;

-- 3.2.1 Checa o PIN com limite de tentativas: 5 erros seguidos bloqueiam o personagem por 5 minutos.
--       Devolve 'ok', 'invalid' ou 'locked'. Não lança exceção, para que a contagem de erros seja gravada.
create or replace function public.check_pin_with_limit(
  p_slug text,
  p_sheet_id text,
  p_hashed_pins jsonb,
  p_dm_pins jsonb,
  p_pin text
)
returns text
language plpgsql
set search_path = public, extensions
as $$
declare
  v_locked_until timestamptz;
  v_failures integer;
begin
  select a.locked_until
  into v_locked_until
  from public.pin_attempts a
  where a.slug = p_slug
    and a.sheet_id = p_sheet_id;

  if v_locked_until is not null and v_locked_until > now() then
    return 'locked';
  end if;

  if public.check_player_pin(p_hashed_pins, p_dm_pins, p_sheet_id, p_pin) then
    delete from public.pin_attempts a where a.slug = p_slug and a.sheet_id = p_sheet_id;
    return 'ok';
  end if;

  insert into public.pin_attempts as a (slug, sheet_id, failures, locked_until)
  values (p_slug, p_sheet_id, 1, null)
  on conflict (slug, sheet_id) do update
  set failures = case when a.locked_until is not null then 1 else a.failures + 1 end,
      locked_until = null
  returning a.failures into v_failures;

  if v_failures >= 5 then
    update public.pin_attempts a
    set locked_until = now() + interval '5 minutes',
        failures = 0
    where a.slug = p_slug
      and a.sheet_id = p_sheet_id;
    return 'locked';
  end if;

  return 'invalid';
end;
$$;

-- 3.2.2 Marca uma nova versão da campanha (`meta.revision` + `meta.updatedAt`) a cada escrita.
--       O mestre grava dizendo sobre qual versão editou; se ela mudou no meio, a gravação é recusada.
create or replace function public.bump_campaign_revision(p_data jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  v_data jsonb := p_data;
  v_revision bigint;
begin
  if not (v_data ? 'meta') or jsonb_typeof(v_data->'meta') <> 'object' then
    v_data := jsonb_set(v_data, '{meta}', '{}'::jsonb, true);
  end if;
  v_revision := coalesce((v_data->'meta'->>'revision')::bigint, 0) + 1;
  v_data := jsonb_set(v_data, '{meta,revision}', to_jsonb(v_revision), true);
  return v_data;
end;
$$;

-- 3.3 Aplica estritamente a allow-list `PlayerSheetPatch` sobre uma ficha de PJ
--     Nunca permite alterar atributos, perícias, ataques, dmNotes, secretNotes ou assignedCardIds.
create or replace function public.apply_player_sheet_patch(
  p_sheet jsonb,
  p_patch jsonb,
  p_hidden_card_ids text[] default '{}'::text[]
)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  v_next jsonb := p_sheet;
  v_pool jsonb;
  v_charges jsonb;
  v_preserved_hidden jsonb;
  v_k text;
  v_v jsonb;
begin
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then
    return v_next;
  end if;

  -- PV (current, max, nonLethal)
  if (p_patch ? 'pv') and jsonb_typeof(p_patch->'pv') = 'object' then
    v_pool := coalesce(v_next->'pv', '{}'::jsonb);
    if (p_patch->'pv' ? 'current') and jsonb_typeof(p_patch->'pv'->'current') = 'number' then
      v_pool := jsonb_set(v_pool, '{current}', p_patch->'pv'->'current');
    end if;
    if (p_patch->'pv' ? 'max') and jsonb_typeof(p_patch->'pv'->'max') = 'number' then
      v_pool := jsonb_set(v_pool, '{max}', p_patch->'pv'->'max');
    end if;
    if (p_patch->'pv' ? 'nonLethal') and jsonb_typeof(p_patch->'pv'->'nonLethal') = 'number' then
      v_pool := jsonb_set(v_pool, '{nonLethal}', p_patch->'pv'->'nonLethal');
    end if;
    v_next := jsonb_set(v_next, '{pv}', v_pool);
  end if;

  -- PD (current, max)
  if (p_patch ? 'pd') and jsonb_typeof(p_patch->'pd') = 'object' then
    v_pool := coalesce(v_next->'pd', '{}'::jsonb);
    if (p_patch->'pd' ? 'current') and jsonb_typeof(p_patch->'pd'->'current') = 'number' then
      v_pool := jsonb_set(v_pool, '{current}', p_patch->'pd'->'current');
    end if;
    if (p_patch->'pd' ? 'max') and jsonb_typeof(p_patch->'pd'->'max') = 'number' then
      v_pool := jsonb_set(v_pool, '{max}', p_patch->'pd'->'max');
    end if;
    v_next := jsonb_set(v_next, '{pd}', v_pool);
  end if;

  -- PA (current, max)
  if (p_patch ? 'pa') and jsonb_typeof(p_patch->'pa') = 'object' then
    v_pool := coalesce(v_next->'pa', '{}'::jsonb);
    if (p_patch->'pa' ? 'current') and jsonb_typeof(p_patch->'pa'->'current') = 'number' then
      v_pool := jsonb_set(v_pool, '{current}', p_patch->'pa'->'current');
    end if;
    if (p_patch->'pa' ? 'max') and jsonb_typeof(p_patch->'pa'->'max') = 'number' then
      v_pool := jsonb_set(v_pool, '{max}', p_patch->'pa'->'max');
    end if;
    v_next := jsonb_set(v_next, '{pa}', v_pool);
  end if;

  -- Dado de Pavor
  if (p_patch ? 'dreadDie') then
    if (p_patch->'dreadDie') = 'null'::jsonb then
      v_next := jsonb_set(v_next, '{dreadDie}', 'null'::jsonb);
    elsif (p_patch->>'dreadDie') in ('d4', 'd6', 'd8', 'd10', 'd12', 'd20') then
      v_next := jsonb_set(v_next, '{dreadDie}', p_patch->'dreadDie');
    end if;
  end if;

  -- Contadores de Lesão e Trauma na cena
  if (p_patch ? 'lesionTestsInScene') and jsonb_typeof(p_patch->'lesionTestsInScene') = 'number' then
    v_next := jsonb_set(v_next, '{lesionTestsInScene}', p_patch->'lesionTestsInScene');
  end if;
  if (p_patch ? 'traumaTestsInScene') and jsonb_typeof(p_patch->'traumaTestsInScene') = 'number' then
    v_next := jsonb_set(v_next, '{traumaTestsInScene}', p_patch->'traumaTestsInScene');
  end if;

  -- Condições, Lesões, Traumas e Relógios
  if (p_patch ? 'conditions') and jsonb_typeof(p_patch->'conditions') = 'array' then
    v_next := jsonb_set(v_next, '{conditions}', p_patch->'conditions');
  end if;
  if (p_patch ? 'lesions') and jsonb_typeof(p_patch->'lesions') = 'array' then
    v_next := jsonb_set(v_next, '{lesions}', p_patch->'lesions');
  end if;
  if (p_patch ? 'traumas') and jsonb_typeof(p_patch->'traumas') = 'array' then
    v_next := jsonb_set(v_next, '{traumas}', p_patch->'traumas');
  end if;
  if (p_patch ? 'clocks') and jsonb_typeof(p_patch->'clocks') = 'array' then
    v_next := jsonb_set(v_next, '{clocks}', p_patch->'clocks');
  end if;

  -- Relações e vínculos (o jogador cria e remove os próprios): até 30, só objetos com id e target em texto
  if (p_patch ? 'relations') and jsonb_typeof(p_patch->'relations') = 'array' then
    select coalesce(jsonb_agg(
             jsonb_strip_nulls(jsonb_build_object(
               'id', left(r->>'id', 80),
               'target', left(r->>'target', 600),
               'bond', left(coalesce(r->>'bond', ''), 600),
               'bonus', nullif(left(coalesce(r->>'bonus', ''), 600), '')
             )) order by ord
           ), '[]'::jsonb)
    into v_pool
    from (
      select r, ord
      from jsonb_array_elements(p_patch->'relations') with ordinality as t(r, ord)
      where jsonb_typeof(r) = 'object'
        and jsonb_typeof(r->'id') = 'string' and length(r->>'id') > 0
        and jsonb_typeof(r->'target') = 'string' and length(btrim(r->>'target')) > 0
      order by ord
      limit 30
    ) rel;
    v_next := jsonb_set(v_next, '{relations}', v_pool);
  end if;

  -- Cargas usadas de cartas atribuídas (preserva entradas de cartas ocultas do DM)
  if (p_patch ? 'cardChargesUsed') and jsonb_typeof(p_patch->'cardChargesUsed') = 'object' then
    select coalesce(jsonb_object_agg(key, value), '{}'::jsonb)
    into v_preserved_hidden
    from jsonb_each(coalesce(v_next->'cardChargesUsed', '{}'::jsonb))
    where key = any(coalesce(p_hidden_card_ids, '{}'::text[]));

    v_charges := v_preserved_hidden;
    for v_k, v_v in
      select key, value
      from jsonb_each(p_patch->'cardChargesUsed')
    loop
      if not (v_k = any(coalesce(p_hidden_card_ids, '{}'::text[])))
         and jsonb_typeof(v_v) = 'number'
         and (v_v::text)::numeric >= 0 then
        v_charges := jsonb_set(v_charges, array[v_k], v_v);
      end if;
    end loop;

    v_next := jsonb_set(v_next, '{cardChargesUsed}', v_charges);
  end if;

  -- Vantagem de Preparação, equipamento e anotações públicas do jogador
  -- Retrato (o jogador pode trocar o próprio): imagem embutida ou link https, até 400 mil caracteres
  if (p_patch ? 'avatarUrl') then
    if (p_patch->'avatarUrl') = 'null'::jsonb or (p_patch->>'avatarUrl') = '' then
      v_next := v_next - 'avatarUrl';
    elsif jsonb_typeof(p_patch->'avatarUrl') = 'string'
      and length(p_patch->>'avatarUrl') <= 400000
      and ((p_patch->>'avatarUrl') ~ '^data:image/(png|jpeg|webp|gif);base64,'
        or (p_patch->>'avatarUrl') ~ '^https://') then
      v_next := jsonb_set(v_next, '{avatarUrl}', p_patch->'avatarUrl');
    end if;
  end if;

  if (p_patch ? 'prepAdvantage') and jsonb_typeof(p_patch->'prepAdvantage') = 'string' then
    v_next := jsonb_set(v_next, '{prepAdvantage}', p_patch->'prepAdvantage');
  end if;
  if (p_patch ? 'equipmentNotes') and jsonb_typeof(p_patch->'equipmentNotes') = 'string' then
    v_next := jsonb_set(v_next, '{equipmentNotes}', p_patch->'equipmentNotes');
  end if;
  if (p_patch ? 'publicNotes') and jsonb_typeof(p_patch->'publicNotes') = 'string' then
    v_next := jsonb_set(v_next, '{publicNotes}', p_patch->'publicNotes');
  end if;

  -- Moedas de prata pessoais do PJ (0 a 99999); a prata do grupo é `partySilver`, tratada na RPC
  if (p_patch ? 'silver') and jsonb_typeof(p_patch->'silver') = 'number'
     and (p_patch->>'silver')::numeric between 0 and 99999 then
    v_next := jsonb_set(v_next, '{silver}', to_jsonb(floor((p_patch->>'silver')::numeric)::int));
  end if;

  -- Presença na próxima sessão: data `AAAA-MM-DDTHH:mm` + vai/não vai
  if (p_patch ? 'nextSessionRsvp') and jsonb_typeof(p_patch->'nextSessionRsvp') = 'object'
     and jsonb_typeof(p_patch->'nextSessionRsvp'->'at') = 'string'
     and (p_patch->'nextSessionRsvp'->>'at') ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$'
     and jsonb_typeof(p_patch->'nextSessionRsvp'->'going') = 'boolean' then
    v_next := jsonb_set(v_next, '{nextSessionRsvp}', jsonb_build_object(
      'at', p_patch->'nextSessionRsvp'->'at',
      'going', p_patch->'nextSessionRsvp'->'going'
    ));
  end if;

  -- Status da ficha
  if (p_patch ? 'status') and (p_patch->>'status') in ('ativo', 'ferido', 'moribundo', 'inativo') then
    v_next := jsonb_set(v_next, '{status}', p_patch->'status');
  end if;

  return v_next;
end;
$$;

-- ============================================================================
-- 4. RPCs SECURITY DEFINER
-- ============================================================================

-- 4.1 Criar nova campanha online (gera gm_secret, inicializa `campaigns` + `campaigns_public`)
--     A primeira campanha é livre. Depois dela, só com a `creation_key` de `app_config`
--     (sem a chave configurada, ninguém cria outra: impede que estranhos encham o banco).
drop function if exists public.create_campaign(text, jsonb);
create or replace function public.create_campaign(
  p_slug text,
  p_data jsonb,
  p_creation_key text default null
)
returns table(slug text, gm_secret text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_clean_slug text;
  v_secret text;
  v_now_iso text;
  v_data jsonb;
  v_hashed_pins jsonb;
begin
  if exists (select 1 from public.campaigns) and not exists (
    select 1
    from public.app_config cfg
    where cfg.key = 'creation_key'
      and length(cfg.value) >= 12
      and cfg.value = coalesce(p_creation_key, '')
  ) then
    raise exception 'Já existe uma campanha publicada. Para criar outra, configure a creation_key (veja app_config no schema).';
  end if;

  v_clean_slug := trim(both '-' from lower(regexp_replace(trim(coalesce(p_slug, '')), '[^a-z0-9-]+', '-', 'g')));
  if v_clean_slug = '' then
    v_clean_slug := 'valgris-' || encode(gen_random_bytes(3), 'hex');
  end if;

  if exists (select 1 from public.campaigns c where c.slug = v_clean_slug) then
    v_clean_slug := v_clean_slug || '-' || encode(gen_random_bytes(2), 'hex');
  end if;

  v_secret := encode(gen_random_bytes(16), 'hex');
  v_now_iso := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');

  v_data := p_data;
  if not (v_data ? 'meta') or jsonb_typeof(v_data->'meta') <> 'object' then
    v_data := jsonb_set(v_data, '{meta}', '{}'::jsonb, true);
  end if;
  v_data := jsonb_set(v_data, '{meta,slug}', to_jsonb(v_clean_slug), true);
  v_data := jsonb_set(v_data, '{meta,updatedAt}', to_jsonb(v_now_iso), true);
  if (v_data ? 'hexcrawl') and jsonb_typeof(v_data->'hexcrawl') = 'object' then
    v_data := jsonb_set(v_data, '{hexcrawl,slug}', to_jsonb(v_clean_slug), true);
  end if;

  v_data := jsonb_set(v_data, '{meta,revision}', '1'::jsonb, true);
  v_hashed_pins := public.hash_player_pins(v_data->'dm'->'playerPins', '{}'::jsonb);

  insert into public.campaigns (slug, gm_secret, player_pins, data)
  values (v_clean_slug, v_secret, v_hashed_pins, v_data);

  insert into public.campaigns_public (slug, data)
  values (v_clean_slug, public.sanitize_campaign_data(v_data));

  return query select v_clean_slug, v_secret;
end;
$$;

-- 4.2 Ler estado completo da campanha como Mestre (exige gm_secret válido)
create or replace function public.get_gm_campaign(
  p_slug text,
  p_gm_secret text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_data jsonb;
begin
  select c.data
  into v_data
  from public.campaigns c
  where c.slug = p_slug
    and c.gm_secret = p_gm_secret;

  if v_data is null then
    raise exception 'Chave de Mestre inválida ou campanha não encontrada';
  end if;

  return v_data;
end;
$$;

-- 4.3 Salvar alterações do Mestre e republicar versão sanitizada em tempo real
--     `p_base_revision` = versão sobre a qual o mestre editou. Se um jogador gravou no meio,
--     recusa com 'conflito_de_versao' e o app relê, reaplica as edições e tenta de novo.
--     Devolve a nova versão.
drop function if exists public.upsert_gm_campaign(text, text, jsonb);
create or replace function public.upsert_gm_campaign(
  p_slug text,
  p_gm_secret text,
  p_data jsonb,
  p_base_revision bigint default null
)
returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_existing_pins jsonb;
  v_current_revision bigint;
  v_hashed_pins jsonb;
  v_now_iso text;
  v_data jsonb;
begin
  select c.player_pins, coalesce((c.data->'meta'->>'revision')::bigint, 0)
  into v_existing_pins, v_current_revision
  from public.campaigns c
  where c.slug = p_slug
    and c.gm_secret = p_gm_secret
  for update;

  if not found then
    raise exception 'Chave de Mestre inválida ou campanha não encontrada';
  end if;

  if p_base_revision is not null and p_base_revision <> v_current_revision then
    raise exception 'conflito_de_versao: base % mas o servidor está em %', p_base_revision, v_current_revision;
  end if;

  v_now_iso := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_data := p_data;
  if not (v_data ? 'meta') or jsonb_typeof(v_data->'meta') <> 'object' then
    v_data := jsonb_set(v_data, '{meta}', '{}'::jsonb, true);
  end if;
  v_data := jsonb_set(v_data, '{meta,slug}', to_jsonb(p_slug), true);
  v_data := jsonb_set(v_data, '{meta,updatedAt}', to_jsonb(v_now_iso), true);
  v_data := jsonb_set(v_data, '{meta,revision}', to_jsonb(v_current_revision), true);
  v_data := public.bump_campaign_revision(v_data);

  v_hashed_pins := public.hash_player_pins(v_data->'dm'->'playerPins', v_existing_pins);

  update public.campaigns
  set data = v_data,
      player_pins = v_hashed_pins,
      updated_at = now()
  where slug = p_slug
    and gm_secret = p_gm_secret;

  insert into public.campaigns_public (slug, data, updated_at)
  values (p_slug, public.sanitize_campaign_data(v_data), now())
  on conflict (slug) do update
  set data = excluded.data,
      updated_at = excluded.updated_at;

  return (v_data->'meta'->>'revision')::bigint;
end;
$$;

-- 4.4 Verificar PIN de jogador sem expor segredos (útil para tela de AccessGate)
--     Devolve 'ok', 'invalid', 'locked' (5 erros seguidos = 5 min de bloqueio) ou 'not_found'.
drop function if exists public.verify_player_pin(text, text, text);
create or replace function public.verify_player_pin(
  p_slug text,
  p_sheet_id text,
  p_pin text default null
)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_data jsonb;
  v_pins jsonb;
  v_sheet_exists boolean;
begin
  select c.data, c.player_pins
  into v_data, v_pins
  from public.campaigns c
  where c.slug = p_slug;

  if not found then
    return 'not_found';
  end if;

  select exists (
    select 1
    from jsonb_array_elements(coalesce(v_data->'sheets', '[]'::jsonb)) as s
    where s->>'id' = p_sheet_id
  )
  into v_sheet_exists;

  if not v_sheet_exists then
    return 'not_found';
  end if;

  return public.check_pin_with_limit(p_slug, p_sheet_id, v_pins, v_data->'dm'->'playerPins', p_pin);
end;
$$;

-- 4.5 Atualizar APENAS campos editáveis do próprio PJ (com validação de PIN e republicação sanitizada)
create or replace function public.update_player_sheet_state(
  p_slug text,
  p_sheet_id text,
  p_pin text,
  p_patch jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_data jsonb;
  v_pins jsonb;
  v_sheet_exists boolean;
  v_hidden_card_ids text[];
  v_updated_sheets jsonb;
  v_rolls jsonb;
  v_roll_entry jsonb;
  v_now_iso text;
  v_public jsonb;
  v_pin_status text;
begin
  select c.data, c.player_pins
  into v_data, v_pins
  from public.campaigns c
  where c.slug = p_slug
  for update;

  if not found then
    raise exception 'Campanha não encontrada';
  end if;

  select exists (
    select 1
    from jsonb_array_elements(coalesce(v_data->'sheets', '[]'::jsonb)) as s
    where s->>'id' = p_sheet_id
  )
  into v_sheet_exists;

  if not v_sheet_exists then
    raise exception 'Ficha de personagem não encontrada';
  end if;

  -- Sem exceção aqui: a contagem de tentativas erradas precisa ser gravada
  v_pin_status := public.check_pin_with_limit(p_slug, p_sheet_id, v_pins, v_data->'dm'->'playerPins', p_pin);
  if v_pin_status = 'locked' then
    return jsonb_build_object('error', 'Muitas tentativas erradas. Espere 5 minutos e tente de novo.');
  elsif v_pin_status <> 'ok' then
    return jsonb_build_object('error', 'PIN inválido para esta ficha.');
  end if;

  select coalesce(array_agg(c->>'id'), '{}'::text[])
  into v_hidden_card_ids
  from jsonb_array_elements(coalesce(v_data->'cards', '[]'::jsonb)) as c
  where coalesce(c->>'visibility', 'public') = 'dm_only'
     or coalesce((c->>'hidden')::boolean, false) is true;

  select coalesce(
    jsonb_agg(
      case
        when s->>'id' = p_sheet_id then public.apply_player_sheet_patch(s, p_patch, v_hidden_card_ids)
        else s
      end
    ),
    '[]'::jsonb
  )
  into v_updated_sheets
  from jsonb_array_elements(coalesce(v_data->'sheets', '[]'::jsonb)) as s;

  v_data := jsonb_set(v_data, '{sheets}', v_updated_sheets, true);

  -- Cartas de item do jogador: cartas rápidas novas e vínculo de cartas existentes liberadas pelo Mestre
  if p_patch is not null and ((p_patch ? 'addCardIds') or (p_patch ? 'newCards')) then
    declare
      v_el jsonb;
      v_id text;
      v_ids text[] := '{}';
      v_cards jsonb := coalesce(v_data->'cards', '[]'::jsonb);
      v_owned int;
    begin
      if jsonb_typeof(p_patch->'newCards') = 'array' then
        for v_el in select value from jsonb_array_elements(p_patch->'newCards') limit 5 loop
          v_id := v_el->>'id';
          if jsonb_typeof(v_el) = 'object'
             and v_id ~ '^[a-z0-9-]{6,60}$'
             and length(btrim(coalesce(v_el->>'titulo', ''))) between 1 and 60
             and length(coalesce(v_el->>'efeito', '')) <= 600
             and not exists (select 1 from jsonb_array_elements(v_cards) c where c->>'id' = v_id) then
            select count(*) into v_owned
            from jsonb_array_elements(v_cards) c
            where c->>'ownerSheetId' = p_sheet_id
              and coalesce((c->>'custom')::boolean, false);
            if v_owned < 40 then
              v_cards := v_cards || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
                'id', v_id,
                'tipo', 'item',
                'titulo', btrim(v_el->>'titulo'),
                'elemento', 'mundano',
                'icone', 'sparkles',
                'cargas', case
                  when v_el->'cargas' = '"unico"'::jsonb then to_jsonb('unico'::text)
                  when jsonb_typeof(v_el->'cargas') = 'number'
                       and (v_el->>'cargas')::numeric between 1 and 10
                    then to_jsonb(floor((v_el->>'cargas')::numeric)::int)
                  else null
                end,
                'efeito', btrim(coalesce(v_el->>'efeito', '')),
                'tamanho', 'poker',
                'visibility', 'public',
                'hidden', false,
                'ownerSheetId', p_sheet_id,
                'custom', true,
                'origem', 'jogador'
              )));
              v_ids := v_ids || v_id;
            end if;
          end if;
        end loop;
      end if;

      if jsonb_typeof(p_patch->'addCardIds') = 'array' then
        for v_id in select value #>> '{}' from jsonb_array_elements(p_patch->'addCardIds') limit 10 loop
          if exists (
            select 1 from jsonb_array_elements(coalesce(v_data->'cards', '[]'::jsonb)) c
            where c->>'id' = v_id
              and c->>'tipo' = 'item'
              and coalesce(c->>'visibility', 'public') <> 'dm_only'
              and coalesce((c->>'hidden')::boolean, false) = false
              and coalesce(c->>'ownerSheetId', '') = ''
          ) then
            v_ids := v_ids || v_id;
          end if;
        end loop;
      end if;

      if coalesce(array_length(v_ids, 1), 0) > 0 then
        v_data := jsonb_set(v_data, '{cards}', v_cards, true);
        select coalesce(jsonb_agg(
          case when s->>'id' = p_sheet_id then
            jsonb_set(
              s,
              '{assignedCardIds}',
              coalesce(s->'assignedCardIds', '[]'::jsonb) || (
                select coalesce(jsonb_agg(to_jsonb(d.i)), '[]'::jsonb)
                from (select distinct i from unnest(v_ids) as i) d
                where not (coalesce(s->'assignedCardIds', '[]'::jsonb) ? d.i)
              ),
              true
            )
          else s end
        ), '[]'::jsonb)
        into v_updated_sheets
        from jsonb_array_elements(coalesce(v_data->'sheets', '[]'::jsonb)) as s;
        v_data := jsonb_set(v_data, '{sheets}', v_updated_sheets, true);
      end if;
    end;
  end if;

  -- Restaurar nó do castelo: o jogador ativa um nó `available` gastando o custo em prata do cofre
  if p_patch is not null and (p_patch ? 'restoreNodeId')
     and jsonb_typeof(p_patch->'restoreNodeId') = 'string' then
    declare
      v_node_id text := p_patch->>'restoreNodeId';
      v_cost int;
      v_silver int := coalesce((v_data->'castle'->>'silver')::numeric, 0)::int;
    begin
      select floor((n->>'costSilver')::numeric)::int
      into v_cost
      from jsonb_array_elements(coalesce(v_data->'castle'->'nodes', '[]'::jsonb)) as n
      where n->>'id' = v_node_id
        and n->>'status' = 'available'
        and jsonb_typeof(n->'costSilver') = 'number'
      limit 1;

      if v_cost is not null and v_cost > 0 and v_silver >= v_cost then
        v_data := jsonb_set(
          v_data,
          '{castle,nodes}',
          (
            select jsonb_agg(
              case when n->>'id' = v_node_id then jsonb_set(n, '{status}', to_jsonb('active'::text)) else n end
            )
            from jsonb_array_elements(v_data->'castle'->'nodes') as n
          ),
          true
        );
        v_data := jsonb_set(v_data, '{castle,silver}', to_jsonb(v_silver - v_cost), true);
        v_data := jsonb_set(v_data, '{resources,silver}', to_jsonb(v_silver - v_cost), true);
      end if;
    end;
  end if;

  -- Cofre do castelo: o jogador pode ajustar a prata guardada no castelo (0 a 99999)
  if p_patch is not null and (p_patch ? 'partySilver')
     and jsonb_typeof(p_patch->'partySilver') = 'number'
     and (p_patch->>'partySilver')::numeric between 0 and 99999 then
    v_data := jsonb_set(v_data, '{castle,silver}', to_jsonb(floor((p_patch->>'partySilver')::numeric)::int), true);
    v_data := jsonb_set(v_data, '{resources,silver}', to_jsonb(floor((p_patch->>'partySilver')::numeric)::int), true);
  end if;

  -- Suporte opcional a `rollEntry` enviado junto no patch do jogador (sempre marcado como não secreto)
  if p_patch is not null and (p_patch ? 'rollEntry') and jsonb_typeof(p_patch->'rollEntry') = 'object' then
    v_roll_entry := jsonb_set(p_patch->'rollEntry', '{secret}', 'false'::jsonb, true);
    v_roll_entry := jsonb_set(v_roll_entry, '{sheetId}', to_jsonb(p_sheet_id), true);

    select coalesce(jsonb_agg(elem), '[]'::jsonb)
    into v_rolls
    from (
      select elem
      from jsonb_array_elements(
        jsonb_build_array(v_roll_entry) || coalesce(v_data->'rollHistory', '[]'::jsonb)
      ) with ordinality as t(elem, ord)
      order by ord
      limit 100
    ) sub;

    v_data := jsonb_set(v_data, '{rollHistory}', v_rolls, true);
  end if;

  v_now_iso := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_data := jsonb_set(v_data, '{meta,updatedAt}', to_jsonb(v_now_iso), true);
  v_data := public.bump_campaign_revision(v_data);

  update public.campaigns
  set data = v_data,
      updated_at = now()
  where slug = p_slug;

  v_public := public.sanitize_campaign_data(v_data);

  insert into public.campaigns_public (slug, data, updated_at)
  values (p_slug, v_public, now())
  on conflict (slug) do update
  set data = excluded.data,
      updated_at = excluded.updated_at;

  return v_public;
end;
$$;

-- 4.6 Adicionar uma rolagem pública ao histórico compartilhado da mesa (máximo 100 entradas)
--     Só o jogador de uma ficha (com o PIN dela) registra rolagens por aqui; as do mestre vão
--     por upsert_gm_campaign. Devolve false se o PIN não confere ou está bloqueado.
drop function if exists public.append_roll_log(text, jsonb);
create or replace function public.append_roll_log(
  p_slug text,
  p_entry jsonb,
  p_sheet_id text,
  p_pin text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_data jsonb;
  v_pins jsonb;
  v_clean_entry jsonb;
  v_rolls jsonb;
  v_now_iso text;
begin
  if p_entry is null or jsonb_typeof(p_entry) <> 'object' then
    raise exception 'Entrada de rolagem inválida';
  end if;

  if not ((p_entry ? 'id') and (p_entry ? 'actorName') and (p_entry ? 'label') and (p_entry ? 'total')) then
    raise exception 'Entrada de rolagem incompleta';
  end if;

  select c.data, c.player_pins
  into v_data, v_pins
  from public.campaigns c
  where c.slug = p_slug
  for update;

  if not found then
    raise exception 'Campanha não encontrada';
  end if;

  if p_sheet_id is null or not exists (
    select 1
    from jsonb_array_elements(coalesce(v_data->'sheets', '[]'::jsonb)) as s
    where s->>'id' = p_sheet_id
  ) then
    return false;
  end if;

  if public.check_pin_with_limit(p_slug, p_sheet_id, v_pins, v_data->'dm'->'playerPins', p_pin) <> 'ok' then
    return false;
  end if;

  -- Força `secret = false` e prende a rolagem à ficha do PIN (rolagens secretas do DM passam por upsert_gm_campaign)
  v_clean_entry := jsonb_set(p_entry, '{secret}', 'false'::jsonb, true);
  v_clean_entry := jsonb_set(v_clean_entry, '{sheetId}', to_jsonb(p_sheet_id), true);

  select coalesce(jsonb_agg(elem), '[]'::jsonb)
  into v_rolls
  from (
    select elem
    from jsonb_array_elements(
      jsonb_build_array(v_clean_entry) || coalesce(v_data->'rollHistory', '[]'::jsonb)
    ) with ordinality as t(elem, ord)
    order by ord
    limit 100
  ) sub;

  v_now_iso := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_data := jsonb_set(v_data, '{rollHistory}', v_rolls, true);
  v_data := jsonb_set(v_data, '{meta,updatedAt}', to_jsonb(v_now_iso), true);
  v_data := public.bump_campaign_revision(v_data);

  update public.campaigns
  set data = v_data,
      updated_at = now()
  where slug = p_slug;

  insert into public.campaigns_public (slug, data, updated_at)
  values (p_slug, public.sanitize_campaign_data(v_data), now())
  on conflict (slug) do update
  set data = excluded.data,
      updated_at = excluded.updated_at;

  return true;
end;
$$;

-- 4.7 Enviar sussurro privado ou pedido de rolagem cega para 1 PJ (exclusivo do Mestre)
create or replace function public.send_player_whisper(
  p_slug text,
  p_gm_secret text,
  p_target_sheet_id text,
  p_kind text,
  p_text text,
  p_skill_hint text default null,
  p_attr_hint text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_row public.player_whispers%rowtype;
  v_clean_text text;
  v_clean_target text;
begin
  if not exists (
    select 1
    from public.campaigns c
    where c.slug = p_slug
      and c.gm_secret = p_gm_secret
  ) then
    raise exception 'Chave de Mestre inválida ou campanha não encontrada';
  end if;

  if p_kind not in ('note', 'blind_roll') then
    raise exception 'Tipo de sussurro inválido';
  end if;

  v_clean_target := trim(coalesce(p_target_sheet_id, ''));
  if v_clean_target = '' then
    raise exception 'Personagem destinatário obrigatório';
  end if;

  v_clean_text := trim(coalesce(p_text, ''));
  if v_clean_text = '' then
    raise exception 'Texto do sussurro não pode estar vazio';
  end if;

  insert into public.player_whispers (
    slug,
    target_sheet_id,
    kind,
    text,
    skill_hint,
    attr_hint
  )
  values (
    p_slug,
    v_clean_target,
    p_kind,
    v_clean_text,
    nullif(trim(coalesce(p_skill_hint, '')), ''),
    nullif(trim(coalesce(p_attr_hint, '')), '')
  )
  returning * into v_row;

  -- Acorda assinantes Realtime em `campaigns_public` sem vazar o sussurro no payload público
  update public.campaigns_public
  set updated_at = now()
  where slug = p_slug;

  return jsonb_strip_nulls(
    jsonb_build_object(
      'id', v_row.id::text,
      'targetSheetId', v_row.target_sheet_id,
      'kind', v_row.kind,
      'text', v_row.text,
      'skillHint', v_row.skill_hint,
      'attrHint', v_row.attr_hint,
      'dismissed', v_row.dismissed,
      'blindRollResult', v_row.blind_roll_result,
      'createdAt', to_char(v_row.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    )
  );
end;
$$;

-- 4.8 Ler todos os sussurros recentes da campanha, incluindo `blindRollResult` (exclusivo do Mestre)
create or replace function public.get_dm_whispers(
  p_slug text,
  p_gm_secret text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_result jsonb;
begin
  if not exists (
    select 1
    from public.campaigns c
    where c.slug = p_slug
      and c.gm_secret = p_gm_secret
  ) then
    raise exception 'Chave de Mestre inválida ou campanha não encontrada';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_strip_nulls(
        jsonb_build_object(
          'id', sub.id::text,
          'targetSheetId', sub.target_sheet_id,
          'kind', sub.kind,
          'text', sub.text,
          'skillHint', sub.skill_hint,
          'attrHint', sub.attr_hint,
          'dismissed', sub.dismissed,
          'blindRollResult', sub.blind_roll_result,
          'createdAt', to_char(sub.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
        )
      )
      order by sub.created_at desc, sub.id desc
    ),
    '[]'::jsonb
  )
  into v_result
  from (
    select *
    from public.player_whispers w
    where w.slug = p_slug
    order by w.created_at desc, w.id desc
    limit 60
  ) sub;

  return v_result;
end;
$$;

-- 4.9 Ler APENAS sussurros pendentes do próprio PJ, com verificação de PIN e SEM `blindRollResult`
create or replace function public.get_player_whispers(
  p_slug text,
  p_sheet_id text,
  p_pin text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_data jsonb;
  v_pins jsonb;
  v_pin_status text;
  v_result jsonb;
begin
  if p_sheet_id is null or trim(p_sheet_id) = '' then
    return '[]'::jsonb;
  end if;

  select c.data, c.player_pins
  into v_data, v_pins
  from public.campaigns c
  where c.slug = p_slug;

  if not found then
    return '[]'::jsonb;
  end if;

  if not exists (
    select 1
    from jsonb_array_elements(coalesce(v_data->'sheets', '[]'::jsonb)) as s
    where s->>'id' = p_sheet_id
  ) then
    return '[]'::jsonb;
  end if;

  v_pin_status := public.check_pin_with_limit(p_slug, p_sheet_id, v_pins, v_data->'dm'->'playerPins', p_pin);
  if v_pin_status <> 'ok' then
    return '[]'::jsonb;
  end if;

  -- Anti-spoiler estrito: NUNCA seleciona nem devolve `blind_roll_result`
  select coalesce(
    jsonb_agg(
      jsonb_strip_nulls(
        jsonb_build_object(
          'id', sub.id::text,
          'targetSheetId', sub.target_sheet_id,
          'kind', sub.kind,
          'text', sub.text,
          'skillHint', sub.skill_hint,
          'attrHint', sub.attr_hint,
          'dismissed', sub.dismissed,
          'createdAt', to_char(sub.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
        )
      )
      order by sub.created_at asc, sub.id asc
    ),
    '[]'::jsonb
  )
  into v_result
  from (
    select id, target_sheet_id, kind, text, skill_hint, attr_hint, dismissed, created_at
    from public.player_whispers w
    where w.slug = p_slug
      and w.target_sheet_id = p_sheet_id
      and w.dismissed = false
    order by w.created_at asc, w.id asc
    limit 20
  ) sub;

  return v_result;
end;
$$;

-- 4.10 Dispensar sussurro ou enviar resultado de rolagem cega (com PIN do PJ destinatário)
create or replace function public.resolve_player_whisper(
  p_slug text,
  p_sheet_id text,
  p_pin text,
  p_whisper_id uuid,
  p_blind_roll jsonb default null
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_data jsonb;
  v_pins jsonb;
  v_pin_status text;
  v_kind text;
  v_updated_id uuid;
begin
  if p_sheet_id is null or trim(p_sheet_id) = '' or p_whisper_id is null then
    return false;
  end if;

  select c.data, c.player_pins
  into v_data, v_pins
  from public.campaigns c
  where c.slug = p_slug;

  if not found then
    return false;
  end if;

  if not exists (
    select 1
    from jsonb_array_elements(coalesce(v_data->'sheets', '[]'::jsonb)) as s
    where s->>'id' = p_sheet_id
  ) then
    return false;
  end if;

  v_pin_status := public.check_pin_with_limit(p_slug, p_sheet_id, v_pins, v_data->'dm'->'playerPins', p_pin);
  if v_pin_status <> 'ok' then
    return false;
  end if;

  select w.kind
  into v_kind
  from public.player_whispers w
  where w.id = p_whisper_id
    and w.slug = p_slug
    and w.target_sheet_id = p_sheet_id
  for update;

  if not found then
    return false;
  end if;

  update public.player_whispers w
  set dismissed = true,
      blind_roll_result = case
        when v_kind = 'blind_roll' and p_blind_roll is not null and jsonb_typeof(p_blind_roll) = 'object'
          then p_blind_roll
        else w.blind_roll_result
      end
  where w.id = p_whisper_id
    and w.slug = p_slug
    and w.target_sheet_id = p_sheet_id
  returning w.id into v_updated_id;

  if v_updated_id is null then
    return false;
  end if;

  -- Acorda o Mestre via Realtime em `campaigns_public` para buscar o resultado secreto imediatamente
  update public.campaigns_public
  set updated_at = now()
  where slug = p_slug;

  return true;
end;
$$;

-- ============================================================================
-- 5. PERMISSÕES DE EXECUÇÃO
-- ============================================================================

revoke all on function public.hash_player_pins(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.check_player_pin(jsonb, jsonb, text, text) from public, anon, authenticated;
revoke all on function public.check_pin_with_limit(text, text, jsonb, jsonb, text) from public, anon, authenticated;
revoke all on function public.bump_campaign_revision(jsonb) from public, anon, authenticated;

grant execute on function public.create_campaign(text, jsonb, text) to anon, authenticated;
grant execute on function public.get_gm_campaign(text, text) to anon, authenticated;
grant execute on function public.upsert_gm_campaign(text, text, jsonb, bigint) to anon, authenticated;
grant execute on function public.verify_player_pin(text, text, text) to anon, authenticated;
grant execute on function public.update_player_sheet_state(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.append_roll_log(text, jsonb, text, text) to anon, authenticated;
grant execute on function public.send_player_whisper(text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.get_dm_whispers(text, text) to anon, authenticated;
grant execute on function public.get_player_whispers(text, text, text) to anon, authenticated;
grant execute on function public.resolve_player_whisper(text, text, text, uuid, jsonb) to anon, authenticated;
