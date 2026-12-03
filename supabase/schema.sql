-- ============================================================
-- Muro del campus · esquema para Supabase
-- Pegalo completo en Supabase > SQL Editor > New query > Run
-- Es seguro ejecutarlo mas de una vez.
-- ============================================================

-- 1) Tabla de post-its --------------------------------------
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  text        text        not null default ''
                check (char_length(text) <= 180),
  color       text        not null
                check (color in ('sun', 'rose', 'mint', 'sky', 'lilac', 'peach')),
  rotation    real        not null default 0
                check (rotation between -6 and 6),
  drawing     text
                check (drawing is null
                       or (drawing like 'data:image/png;base64,%'
                           and char_length(drawing) < 200000)),
  x           real,                         -- posicion en el corcho
  y           real,
  z           bigint,                       -- orden de capas (marca de tiempo del ultimo movimiento)
  reactions   jsonb       not null default '{}'::jsonb,
  cid         text        not null default ''
                check (char_length(cid) <= 64),   -- id anonimo del navegador que lo creo
  created_at  timestamptz not null default now(),
  constraint notes_no_vacio
    check (char_length(btrim(text)) > 0 or drawing is not null)
);

create index if not exists notes_created_at_idx on public.notes (created_at);

-- 2) Reacciones: suma/resta atomica (evita pisarse entre usuarios)
create or replace function public.bump_reaction(p_id uuid, p_key text, p_delta int)
returns void
language sql
as $$
  update public.notes
     set reactions = jsonb_set(
           coalesce(reactions, '{}'::jsonb),
           array[p_key],
           to_jsonb(greatest(0,
             coalesce((reactions ->> p_key)::int, 0)
             + case when p_delta > 0 then 1 else -1 end))
         )
   where id = p_id
     and p_key in ('heart', 'clap', 'smile', 'hug');
$$;

-- 3) Seguridad (Row Level Security) -------------------------
alter table public.notes enable row level security;

drop policy if exists notes_select on public.notes;
drop policy if exists notes_insert on public.notes;
drop policy if exists notes_update on public.notes;
drop policy if exists notes_delete on public.notes;

-- Cualquiera puede leer
create policy notes_select on public.notes
  for select to anon, authenticated using (true);

-- Cualquiera puede crear, pero sin reacciones ni posicion inventadas
create policy notes_insert on public.notes
  for insert to anon, authenticated
  with check (reactions = '{}'::jsonb and x is null and y is null and z is null);

-- Cualquiera puede mover post-its y reaccionar (ver permisos de columnas abajo)
create policy notes_update on public.notes
  for update to anon, authenticated using (true) with check (true);

-- Cualquiera puede borrar.
-- Si NO quieres que se pueda borrar, elimina esta politica:
--   drop policy notes_delete on public.notes;
create policy notes_delete on public.notes
  for delete to anon, authenticated using (true);

-- Permisos por columna: el texto y el dibujo NO se pueden editar despues de crearse
revoke all on public.notes from anon, authenticated;
grant select, insert, delete on public.notes to anon, authenticated;
grant update (x, y, z, reactions) on public.notes to anon, authenticated;
grant execute on function public.bump_reaction(uuid, text, int) to anon, authenticated;

-- 4) Tiempo real (para que los post-its aparezcan al instante)
do $$
begin
  alter publication supabase_realtime add table public.notes;
exception
  when duplicate_object then null;
end
$$;
