-- Valgris Hub — migração de 2026-12-12
-- Castelo: estados novos dos nós, `building` (em obra) e `unknown` (desconhecida).
-- `unknown` precisa ficar escondido do jogador como `locked`; sem esta função nova, o RPC do jogador
-- devolveria o nó inteiro. `building` passa como `available`/`active` (só remove `secretNotes`).
-- A função abaixo é cópia exata da de `supabase/schema.sql`; `create or replace` mantém os grants.
-- Pode ser reexecutada.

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
