begin;

create table public.perfiles (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  rol text not null default 'cliente' check (rol in ('cliente','vendedor')),
  nombre text not null default '' check (char_length(nombre)<=60),
  telefono text not null default '' check (telefono='' or telefono ~ '^\+?[0-9\s-]{7,20}$'),
  biografia text not null default '' check (char_length(biografia)<=280),
  tipo_piel text check (tipo_piel in ('seca','grasa','mixta','normal','sensible')),
  avatar text check (avatar is null or split_part(avatar,'/',1)=usuario_id::text)
);

create function public.crear_perfil_auth() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.perfiles(usuario_id,nombre)
  values(new.id,left(btrim(coalesce(new.raw_user_meta_data->>'nombre','')),60));
  return new;
end $$;
revoke execute on function public.crear_perfil_auth() from public, anon, authenticated;
create trigger bloomé_perfil_auth after insert on auth.users
for each row execute function public.crear_perfil_auth();
insert into public.perfiles(usuario_id) select id from auth.users on conflict do nothing;

create function public.es_rol(p_rol text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.perfiles where usuario_id=(select auth.uid()) and rol=p_rol)
$$;
revoke execute on function public.es_rol(text) from public, anon, authenticated;
grant execute on function public.es_rol(text) to authenticated;

alter table public.perfiles enable row level security;
revoke all on public.perfiles from anon, authenticated;
grant select on public.perfiles to authenticated;
grant update(nombre,telefono,biografia,tipo_piel,avatar) on public.perfiles to authenticated;
create policy perfil_propio on public.perfiles for select to authenticated using (usuario_id=(select auth.uid()));
create policy editar_perfil_propio on public.perfiles for update to authenticated
  using (usuario_id=(select auth.uid())) with check (usuario_id=(select auth.uid()));

create table public.categorias (
  id text primary key,
  nombre text not null
);
insert into public.categorias values ('limpieza','Limpieza'),('tratamiento','Tratamiento'),
  ('hidratacion','Hidratación'),('proteccion','Protección');

create table public.productos (
  id text primary key check (id ~ '^[a-zA-Z0-9_-]{1,100}$'),
  vendedor_id uuid not null references public.perfiles(usuario_id),
  nombre text not null check (char_length(btrim(nombre)) between 1 and 120),
  marca text not null check (char_length(btrim(marca)) between 1 and 100),
  categoria text not null references public.categorias,
  precio_centavos integer not null check (precio_centavos>=0),
  tipos_piel text[] not null default '{}' check (
    tipos_piel <@ array['seca','grasa','mixta','normal','sensible']::text[]
    and array_position(tipos_piel,null) is null
  ),
  activo boolean not null default false,
  foto text check (foto is null or
    (split_part(foto,'/',1)=vendedor_id::text and split_part(foto,'/',2)=id))
);
create index productos_vendedor on public.productos(vendedor_id);
create index productos_publicados on public.productos(categoria,id) where activo;

create table public.fichas_producto (
  producto_id text primary key references public.productos(id) on delete cascade,
  descripcion text not null default '' check (char_length(descripcion)<=2000),
  ingredientes text[] not null default '{}' check (cardinality(ingredientes)<=100),
  modo_uso text not null default '' check (char_length(modo_uso)<=1500),
  contenido text not null default '' check (char_length(contenido)<=120)
);
alter table public.categorias enable row level security;
alter table public.productos enable row level security;
alter table public.fichas_producto enable row level security;
revoke all on public.categorias,public.productos,public.fichas_producto from anon, authenticated;
grant select on public.categorias,public.productos,public.fichas_producto to anon,authenticated;
grant insert,update on public.productos,public.fichas_producto to authenticated;
create policy ver_categorias on public.categorias for select to anon,authenticated using (true);
create policy ver_publicados on public.productos for select to anon,authenticated using (activo);
create policy ver_productos_propios on public.productos for select to authenticated using (vendedor_id=(select auth.uid()));
create policy crear_producto on public.productos for insert to authenticated
  with check (vendedor_id=(select auth.uid()) and (select public.es_rol('vendedor')));
create policy editar_producto on public.productos for update to authenticated
  using (vendedor_id=(select auth.uid()) and (select public.es_rol('vendedor')))
  with check (vendedor_id=(select auth.uid()) and (select public.es_rol('vendedor')));
create policy ver_ficha on public.fichas_producto for select to anon,authenticated using (
  exists(select 1 from public.productos p where p.id=producto_id and (p.activo or p.vendedor_id=(select auth.uid()))));
create policy crear_ficha on public.fichas_producto for insert to authenticated with check (
  (select public.es_rol('vendedor')) and exists(select 1 from public.productos p where p.id=producto_id and p.vendedor_id=(select auth.uid())));
create policy editar_ficha on public.fichas_producto for update to authenticated using (
  (select public.es_rol('vendedor')) and exists(select 1 from public.productos p where p.id=producto_id and p.vendedor_id=(select auth.uid())))
  with check ((select public.es_rol('vendedor')) and exists(select 1 from public.productos p where p.id=producto_id and p.vendedor_id=(select auth.uid())));
commit;
