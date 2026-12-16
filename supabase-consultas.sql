-- ============================================================
-- VERDUN AUTOMOTORES · CONSULTAS POR WHATSAPP
-- ============================================================
-- Cada clic en un botón de WhatsApp del sitio deja una fila acá.
-- El público solo puede insertar; solo el admin puede leer.
-- Idempotente: se puede volver a ejecutar.
-- ============================================================

create table if not exists public.consultas (
  id bigint generated always as identity primary key,
  origen text not null check (char_length(origen) <= 40),
  auto_slug text check (char_length(auto_slug) <= 120),
  created_at timestamptz not null default now()
);

create index if not exists consultas_created_at_idx
  on public.consultas (created_at desc);

alter table public.consultas enable row level security;

drop policy if exists "consultas_insert_public" on public.consultas;
create policy "consultas_insert_public"
  on public.consultas
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "consultas_select_admin" on public.consultas;
create policy "consultas_select_admin"
  on public.consultas
  for select
  to authenticated
  using (public.is_admin());

grant insert on public.consultas to anon, authenticated;
grant select on public.consultas to authenticated;
