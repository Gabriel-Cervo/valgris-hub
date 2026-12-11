-- Valgris Hub — migração de 2026-12-11 (parte 2)
-- Prata pessoal na ficha ('silver'). Esta versão INCLUI a migração anterior
-- (relações e cofre do castelo), então pode ser rodada sozinha no SQL Editor do Supabase.
-- As funções abaixo são cópias exatas das de `supabase/schema.sql`; `create or replace` mantém os grants.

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

  -- Status da ficha
  if (p_patch ? 'status') and (p_patch->>'status') in ('ativo', 'ferido', 'moribundo', 'inativo') then
    v_next := jsonb_set(v_next, '{status}', p_patch->'status');
  end if;

  return v_next;
end;
$$;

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
