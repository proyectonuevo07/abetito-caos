-- ============================================================================
--  Abetito Caos · esquema para Supabase (Postgres + RLS + Realtime + RPCs)
-- ============================================================================
--  Cómo usarlo:
--    1. Entra a tu proyecto de Supabase → SQL Editor → New query.
--    2. Pega TODO este archivo y dale Run.
--    3. Listo: las tablas, permisos, funciones y Realtime quedan configurados.
--
--  Modelo de seguridad (resumen):
--    · trees y gifts son de lectura pública (sin datos secretos).
--    · tree_secrets y gift_secrets NO tienen acceso para anon/authenticated:
--      solo se leen a través de las funciones RPC (SECURITY DEFINER).
--    · El mensaje de un regalo solo se devuelve por open_gift() si ya pasó la
--      fecha de apertura del árbol o si quien llama trae el código de dueño.
--    · Todas las escrituras pasan por RPCs; el cliente nunca escribe directo.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tablas
-- ----------------------------------------------------------------------------

create table if not exists public.trees (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]{4,20}$'),
  title text not null default 'Mi árbol' check (char_length(title) between 1 and 40),
  message text not null default '' check (char_length(message) <= 200),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  open_at timestamptz not null default (now() + interval '4 days'),
  created_at timestamptz not null default now(),
  gifts_count integer not null default 0 check (gifts_count >= 0)
);

create table if not exists public.tree_secrets (
  tree_id uuid primary key references public.trees (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9]{8}$')
);

create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees (id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 24),
  gift_type text not null default 'normal'
    check (gift_type in ('normal', 'carta', 'musica', 'dorado', 'bomba', 'carbon')),
  wrap_color text not null default 'rojo' check (char_length(wrap_color) between 1 and 20),
  ribbon_color text not null default 'dorado' check (char_length(ribbon_color) between 1 and 20),
  song text check (song in ('navidad', 'lofi', 'caos')),
  created_at timestamptz not null default now(),
  opened_at timestamptz
);

create table if not exists public.gift_secrets (
  gift_id uuid primary key references public.gifts (id) on delete cascade,
  message text not null check (char_length(message) between 1 and 600)
);

create index if not exists gifts_tree_created_idx on public.gifts (tree_id, created_at);
create index if not exists gifts_tree_id_idx on public.gifts (tree_id);

-- ----------------------------------------------------------------------------
-- 2. Row Level Security + permisos
-- ----------------------------------------------------------------------------

alter table public.trees enable row level security;
alter table public.tree_secrets enable row level security;
alter table public.gifts enable row level security;
alter table public.gift_secrets enable row level security;

-- Lectura pública de las tablas sin secretos
drop policy if exists "trees_public_read" on public.trees;
create policy "trees_public_read" on public.trees
  for select to anon, authenticated using (true);

drop policy if exists "gifts_public_read" on public.gifts;
create policy "gifts_public_read" on public.gifts
  for select to anon, authenticated using (true);

-- Las tablas de secretos no tienen policies: nadie entra directo.
-- (Y además quitamos los privilegios de tabla para que ni siquiera lo intenten.)

revoke all on table public.trees from anon, authenticated, public;
revoke all on table public.tree_secrets from anon, authenticated, public;
revoke all on table public.gifts from anon, authenticated, public;
revoke all on table public.gift_secrets from anon, authenticated, public;

grant select on table public.trees to anon, authenticated;
grant select on table public.gifts to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Funciones auxiliares (privadas: solo las usan las RPCs de abajo)
-- ----------------------------------------------------------------------------

-- Normaliza un código: mayúsculas y sin guiones ni símbolos. "abcd-2345" -> "ABCD2345"
create or replace function public._norm_code(p_code text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

-- Genera un código de dueño único con formato "ABCD-2345" (sin caracteres ambiguos).
create or replace function public._new_code()
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_candidate text := '';
  i integer;
begin
  loop
    v_bytes := uuid_send(gen_random_uuid());
    v_candidate := '';
    for i in 0..7 loop
      v_candidate := v_candidate || substr(alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
    end loop;
    if not exists (select 1 from public.tree_secrets s where s.code = v_candidate) then
      return substr(v_candidate, 1, 4) || '-' || substr(v_candidate, 5, 4);
    end if;
  end loop;
end;
$$;

-- Genera un slug único, corto y fácil de leer (minúsculas, sin caracteres ambiguos).
create or replace function public._new_slug()
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  v_bytes bytea;
  v_candidate text;
  i integer;
begin
  loop
    v_bytes := uuid_send(gen_random_uuid());
    v_candidate := '';
    for i in 0..6 loop
      v_candidate := v_candidate || substr(alphabet, (get_byte(v_bytes, i) % 30) + 1, 1);
    end loop;
    if not exists (select 1 from public.trees t where t.slug = v_candidate) then
      return v_candidate;
    end if;
  end loop;
end;
$$;

-- ¿El código corresponde a este árbol?
create or replace function public._is_owner(p_tree_id uuid, p_code text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.tree_secrets s
    where s.tree_id = p_tree_id
      and s.code = public._norm_code(p_code)
      and public._norm_code(p_code) <> ''
  );
$$;

revoke all on function public._norm_code(text) from public, anon, authenticated;
revoke all on function public._new_code() from public, anon, authenticated;
revoke all on function public._new_slug() from public, anon, authenticated;
revoke all on function public._is_owner(uuid, text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. RPCs públicas (las que usa la app)
-- ----------------------------------------------------------------------------

-- 4.1 Crear árbol → { slug, code }
create or replace function public.create_tree(
  p_title text,
  p_message text,
  p_config jsonb,
  p_open_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
  v_slug text;
  v_code text;
  v_title text;
  v_message text;
  v_config jsonb;
begin
  v_title := left(coalesce(nullif(btrim(coalesce(p_title, '')), ''), 'Mi árbol'), 40);
  v_message := left(coalesce(p_message, ''), 200);
  v_config := case
    when p_config is not null and jsonb_typeof(p_config) = 'object' then p_config
    else '{}'::jsonb
  end;

  v_slug := public._new_slug();
  v_code := public._new_code();

  insert into public.trees (slug, title, message, config, open_at)
  values (v_slug, v_title, v_message, v_config, coalesce(p_open_at, now() + interval '4 days'))
  returning id into v_id;

  insert into public.tree_secrets (tree_id, code)
  values (v_id, public._norm_code(v_code));

  return jsonb_build_object('slug', v_slug, 'code', v_code);
end;
$$;

-- 4.2 Recuperar el árbol (y su slug) a partir del código de dueño.
create or replace function public.get_tree_by_code(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_clean text := public._norm_code(p_code);
  v_tree jsonb;
begin
  if v_clean = '' then
    return null;
  end if;

  select to_jsonb(t)
  into v_tree
  from public.trees t
  join public.tree_secrets s on s.tree_id = t.id
  where s.code = v_clean
  limit 1;

  return v_tree;
end;
$$;

-- 4.3 Editar árbol (requiere código de dueño) → fila del árbol
create or replace function public.update_tree(
  p_slug text,
  p_code text,
  p_title text,
  p_message text,
  p_config jsonb,
  p_open_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tree public.trees%rowtype;
  v_row public.trees%rowtype;
begin
  select * into v_tree from public.trees t where t.slug = p_slug;
  if not found then
    raise exception 'not_found: ese árbol no existe' using errcode = 'P0002';
  end if;

  if not public._is_owner(v_tree.id, p_code) then
    raise exception 'bad_code: código de dueño incorrecto' using errcode = '28000';
  end if;

  update public.trees t
  set title = left(coalesce(nullif(btrim(coalesce(p_title, '')), ''), v_tree.title, 'Mi árbol'), 40),
      message = left(coalesce(p_message, ''), 200),
      config = case
        when p_config is not null and jsonb_typeof(p_config) = 'object' then p_config
        else v_tree.config
      end,
      open_at = coalesce(p_open_at, v_tree.open_at)
  where t.id = v_tree.id
  returning t.* into v_row;

  return to_jsonb(v_row);
end;
$$;

-- 4.4 Agregar un regalo (mensaje secreto) → fila pública del regalo
create or replace function public.add_gift(
  p_slug text,
  p_author text,
  p_message text,
  p_type text,
  p_wrap text,
  p_ribbon text,
  p_song text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tree public.trees%rowtype;
  v_author text;
  v_message text;
  v_type text;
  v_wrap text;
  v_ribbon text;
  v_song text;
  v_count integer;
  v_recent integer;
  v_gift public.gifts%rowtype;
begin
  -- Bloquea la fila del árbol para que los límites sean exactos aunque entren
  -- varios regalos al mismo tiempo.
  select * into v_tree from public.trees t where t.slug = p_slug for update;
  if not found then
    raise exception 'not_found: ese árbol no existe' using errcode = 'P0002';
  end if;

  v_author := left(btrim(coalesce(p_author, '')), 24);
  if v_author = '' then
    raise exception 'invalid: falta tu nombre' using errcode = '22023';
  end if;

  v_message := left(btrim(coalesce(p_message, '')), 600);
  if v_message = '' then
    raise exception 'invalid: el mensaje está vacío' using errcode = '22023';
  end if;

  v_type := coalesce(nullif(btrim(coalesce(p_type, '')), ''), 'normal');
  if v_type not in ('normal', 'carta', 'musica', 'dorado', 'bomba', 'carbon') then
    raise exception 'invalid: tipo de regalo desconocido' using errcode = '22023';
  end if;

  v_wrap := left(coalesce(nullif(btrim(coalesce(p_wrap, '')), ''), 'rojo'), 20);
  v_ribbon := left(coalesce(nullif(btrim(coalesce(p_ribbon, '')), ''), 'dorado'), 20);
  v_song := case
    when v_type = 'musica' then
      case when p_song in ('navidad', 'lofi', 'caos') then p_song else 'navidad' end
    else null
  end;

  select count(*) into v_count from public.gifts g where g.tree_id = v_tree.id;
  if v_count >= 150 then
    raise exception 'too_many: máximo 150 regalos por árbol' using errcode = '23514';
  end if;

  select count(*) into v_recent
  from public.gifts g
  where g.tree_id = v_tree.id
    and g.created_at > now() - interval '20 seconds';
  if v_recent >= 12 then
    raise exception 'rate_limited: demasiados regalos seguidos, espera unos segundos' using errcode = '54000';
  end if;

  insert into public.gifts (tree_id, author_name, gift_type, wrap_color, ribbon_color, song)
  values (v_tree.id, v_author, v_type, v_wrap, v_ribbon, v_song)
  returning * into v_gift;

  insert into public.gift_secrets (gift_id, message)
  values (v_gift.id, v_message);

  update public.trees t
  set gifts_count = (select count(*) from public.gifts g where g.tree_id = v_tree.id)
  where t.id = v_tree.id;

  return to_jsonb(v_gift);
end;
$$;

-- 4.5 Abrir un regalo → { gift_id, message, opened_at, by_owner, just_opened }
--     Solo funciona si ya es la fecha de apertura o si traes el código de dueño.
create or replace function public.open_gift(
  p_slug text,
  p_gift_id uuid,
  p_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tree public.trees%rowtype;
  v_gift public.gifts%rowtype;
  v_owner boolean;
  v_message text;
  v_opened timestamptz;
  v_just_opened boolean := false;
begin
  select * into v_tree from public.trees t where t.slug = p_slug;
  if not found then
    raise exception 'not_found: ese árbol no existe' using errcode = 'P0002';
  end if;

  v_owner := public._is_owner(v_tree.id, p_code);

  if not v_owner and now() < v_tree.open_at then
    raise exception 'locked: los regalos todavía no se pueden abrir' using errcode = '42501';
  end if;

  select * into v_gift
  from public.gifts g
  where g.id = p_gift_id and g.tree_id = v_tree.id;
  if not found then
    raise exception 'not_found: ese regalo no existe' using errcode = 'P0002';
  end if;

  select s.message into v_message
  from public.gift_secrets s
  where s.gift_id = v_gift.id;
  if v_message is null then
    raise exception 'not_found: ese regalo no tiene mensaje' using errcode = 'P0002';
  end if;

  if v_gift.opened_at is null then
    update public.gifts g
    set opened_at = now()
    where g.id = v_gift.id
    returning g.opened_at into v_opened;
    v_just_opened := true;
  else
    v_opened := v_gift.opened_at;
  end if;

  return jsonb_build_object(
    'gift_id', v_gift.id,
    'message', v_message,
    'opened_at', v_opened,
    'by_owner', v_owner,
    'just_opened', v_just_opened
  );
end;
$$;

-- 4.6 Borrar un regalo (solo dueño) → boolean
create or replace function public.delete_gift(
  p_slug text,
  p_gift_id uuid,
  p_code text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tree public.trees%rowtype;
  v_deleted uuid;
begin
  select * into v_tree from public.trees t where t.slug = p_slug;
  if not found then
    raise exception 'not_found: ese árbol no existe' using errcode = 'P0002';
  end if;

  if not public._is_owner(v_tree.id, p_code) then
    raise exception 'bad_code: código de dueño incorrecto' using errcode = '28000';
  end if;

  delete from public.gifts g
  where g.id = p_gift_id and g.tree_id = v_tree.id
  returning g.id into v_deleted;

  if v_deleted is null then
    raise exception 'not_found: ese regalo no existe' using errcode = 'P0002';
  end if;

  update public.trees t
  set gifts_count = (select count(*) from public.gifts g where g.tree_id = v_tree.id)
  where t.id = v_tree.id;

  return true;
end;
$$;

-- Permisos de ejecución SOLO para las RPCs públicas
revoke all on function public.create_tree(text, text, jsonb, timestamptz) from public, anon, authenticated;
revoke all on function public.get_tree_by_code(text) from public, anon, authenticated;
revoke all on function public.update_tree(text, text, text, text, jsonb, timestamptz) from public, anon, authenticated;
revoke all on function public.add_gift(text, text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.open_gift(text, uuid, text) from public, anon, authenticated;
revoke all on function public.delete_gift(text, uuid, text) from public, anon, authenticated;

grant execute on function public.create_tree(text, text, jsonb, timestamptz) to anon, authenticated;
grant execute on function public.get_tree_by_code(text) to anon, authenticated;
grant execute on function public.update_tree(text, text, text, text, jsonb, timestamptz) to anon, authenticated;
grant execute on function public.add_gift(text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.open_gift(text, uuid, text) to anon, authenticated;
grant execute on function public.delete_gift(text, uuid, text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. Realtime: cambios en gifts (INSERT / UPDATE / DELETE) + réplica completa
--    Las reacciones (emojis) van por Broadcast y no necesitan tablas.
-- ----------------------------------------------------------------------------

alter table public.gifts replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'gifts'
    ) then
      alter publication supabase_realtime add table public.gifts;
    end if;
  else
    raise notice 'No existe la publicación supabase_realtime; salta este paso en Supabase.';
  end if;
end;
$$;

-- Hace que la API REST (PostgREST) vea las funciones nuevas de inmediato.
notify pgrst, 'reload schema';
