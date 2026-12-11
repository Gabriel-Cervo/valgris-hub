-- Jogadores: restaurar nó do Castelo e adicionar cartas de item (existentes liberadas ou cartas rápidas).
-- Aplicar no SQL Editor do Supabase. Substitui a função update_player_sheet_state (inclui o que já havia na migração de restaurar nó).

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

grant execute on function public.update_player_sheet_state(text, text, text, jsonb) to anon, authenticated;
