begin;
create table public.conversaciones (
  id uuid primary key default gen_random_uuid(),
  producto_id text not null references public.productos(id),
  cliente_id uuid not null references public.perfiles(usuario_id),
  vendedor_id uuid not null references public.perfiles(usuario_id),
  check (cliente_id<>vendedor_id),
  unique(cliente_id,producto_id,vendedor_id)
);
create index conversaciones_vendedor on public.conversaciones(vendedor_id);
create index conversaciones_producto on public.conversaciones(producto_id);

create table public.mensajes (
  id text primary key check (char_length(id) between 1 and 100 and id ~ '^[a-zA-Z0-9_-]+$'),
  conversacion_id uuid not null references public.conversaciones(id),
  autor_id uuid not null references public.perfiles(usuario_id) default auth.uid(),
  creado_en timestamptz not null default clock_timestamp(),
  tipo text not null,
  texto text,
  referencia text,
  descripcion text check (char_length(descripcion)<=280),
  check (
    (tipo='texto' and texto is not null and char_length(btrim(texto)) between 1 and 4000 and referencia is null and descripcion is null)
    or (tipo='imagen' and texto is null and referencia=conversacion_id::text||'/'||autor_id::text||'/'||id)
  ),
  check (tipo<>'imagen' or referencia is not null)
);
create index mensajes_conversacion_fecha on public.mensajes(conversacion_id,creado_en,id);

create table public.lecturas (
  conversacion_id uuid not null references public.conversaciones(id),
  participante_id uuid not null references public.perfiles(usuario_id),
  leido_hasta timestamptz not null,
  primary key(conversacion_id,participante_id)
);

create function public.participa_conversacion(p_conversacion text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.conversaciones c where c.id::text=p_conversacion
    and (select auth.uid()) in (c.cliente_id,c.vendedor_id))
$$;
revoke execute on function public.participa_conversacion(text) from public,anon,authenticated;
grant execute on function public.participa_conversacion(text) to authenticated;

create function public.ordenar_mensaje() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if not public.participa_conversacion(new.conversacion_id::text) then raise exception 'Conversación no disponible'; end if;
  perform 1 from public.conversaciones where id=new.conversacion_id for update;
  select greatest(date_trunc('milliseconds',clock_timestamp()),max(creado_en)+interval '1 millisecond')
    into new.creado_en from public.mensajes where conversacion_id=new.conversacion_id;
  return new;
end $$;
revoke execute on function public.ordenar_mensaje() from public,anon,authenticated;
create trigger ordenar_mensaje_servidor before insert on public.mensajes for each row
  execute function public.ordenar_mensaje();

alter table public.conversaciones enable row level security;
alter table public.mensajes enable row level security;
alter table public.lecturas enable row level security;
revoke all on public.conversaciones,public.mensajes,public.lecturas from anon,authenticated;
grant select on public.conversaciones,public.mensajes,public.lecturas to authenticated;
grant insert(id,conversacion_id,tipo,texto,referencia,descripcion) on public.mensajes to authenticated;
create policy leer_conversaciones on public.conversaciones for select to authenticated
  using ((select auth.uid()) in (cliente_id,vendedor_id));
create policy leer_mensajes on public.mensajes for select to authenticated
  using (public.participa_conversacion(conversacion_id::text));
create policy enviar_mensajes on public.mensajes for insert to authenticated with check (
  autor_id=(select auth.uid()) and left(id,37)=autor_id::text||'-' and public.participa_conversacion(conversacion_id::text) and
  (tipo='texto' or exists(select 1 from storage.objects o where o.bucket_id='chat-adjuntos' and o.name=referencia)));
create policy leer_lecturas on public.lecturas for select to authenticated
  using (public.participa_conversacion(conversacion_id::text));
create policy ver_producto_en_conversacion on public.productos for select to authenticated using (
  exists(select 1 from public.conversaciones c where c.producto_id=productos.id and (select auth.uid()) in (c.cliente_id,c.vendedor_id)));

create function public.abrir_conversacion(p_producto text,p_cliente uuid) returns public.conversaciones
language plpgsql security definer set search_path='' as $$
declare v_usuario uuid:=auth.uid(); v_vendedor uuid; v_fila public.conversaciones;
begin
  if v_usuario is null or v_usuario is distinct from p_cliente or not public.es_rol('cliente') then raise exception 'Acceso de cliente requerido'; end if;
  select vendedor_id into v_vendedor from public.productos where id=p_producto and activo for share;
  if v_vendedor is null then raise exception 'El producto ya no está disponible'; end if;
  insert into public.conversaciones(producto_id,cliente_id,vendedor_id) values(p_producto,v_usuario,v_vendedor)
  on conflict(cliente_id,producto_id,vendedor_id) do nothing returning * into v_fila;
  if v_fila.id is null then
    select * into v_fila from public.conversaciones where cliente_id=v_usuario and producto_id=p_producto and vendedor_id=v_vendedor;
  end if;
  return v_fila;
end $$;

create function public.marcar_leida(p_conversacion uuid,p_participante uuid,p_hasta timestamptz) returns void
language plpgsql security definer set search_path='' as $$
declare v_usuario uuid:=auth.uid(); v_hasta timestamptz;
begin
  if v_usuario is null or v_usuario is distinct from p_participante or not public.participa_conversacion(p_conversacion::text) then raise exception 'Conversación no disponible'; end if;
  select max(creado_en) into v_hasta from public.mensajes
    where conversacion_id=p_conversacion and autor_id<>v_usuario and creado_en<=p_hasta;
  if v_hasta is null then return; end if;
  insert into public.lecturas values(p_conversacion,v_usuario,v_hasta)
    on conflict(conversacion_id,participante_id) do update set leido_hasta=greatest(public.lecturas.leido_hasta,excluded.leido_hasta);
end $$;

create function public.nombre_contraparte(p_usuario uuid) returns text
language sql stable security definer set search_path='' as $$
  select nombre from public.perfiles p where p.usuario_id=p_usuario and exists(
    select 1 from public.conversaciones c where (select auth.uid()) in (c.cliente_id,c.vendedor_id)
      and p_usuario in (c.cliente_id,c.vendedor_id))
$$;
revoke execute on function public.abrir_conversacion(text,uuid),public.marcar_leida(uuid,uuid,timestamptz),public.nombre_contraparte(uuid) from public,anon,authenticated;
grant execute on function public.abrir_conversacion(text,uuid),public.marcar_leida(uuid,uuid,timestamptz),public.nombre_contraparte(uuid) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
  ('chat-adjuntos','chat-adjuntos',false,8388608,array['image/jpeg','image/png','image/webp','image/heic','image/heif']),
  ('productos','productos',false,8388608,array['image/jpeg','image/png','image/webp']),
  ('perfiles','perfiles',false,4194304,array['image/jpeg','image/png','image/webp']);

create policy adjunto_subir on storage.objects for insert to authenticated with check (
  bucket_id='chat-adjuntos' and cardinality(storage.foldername(name))=2
  and (storage.foldername(name))[2]=(select auth.uid())::text
  and public.participa_conversacion((storage.foldername(name))[1]));
create policy adjunto_leer on storage.objects for select to authenticated using (
  bucket_id='chat-adjuntos' and public.participa_conversacion((storage.foldername(name))[1]) and
  ((storage.foldername(name))[2]=(select auth.uid())::text or exists(select 1 from public.mensajes m where m.referencia=name)));
create policy foto_producto_leer on storage.objects for select to anon,authenticated using (
  bucket_id='productos' and exists(select 1 from public.productos p where p.foto=name and (p.activo or p.vendedor_id=(select auth.uid()))));
create policy foto_producto_escribir on storage.objects for insert to authenticated with check (
  bucket_id='productos' and (storage.foldername(name))[1]=(select auth.uid())::text and (select public.es_rol('vendedor'))
  and exists(select 1 from public.productos p where p.id=(storage.foldername(name))[2] and p.vendedor_id=(select auth.uid())));
create policy avatar_subir on storage.objects for insert to authenticated with check (
  bucket_id='perfiles' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy avatar_leer on storage.objects for select to authenticated using (
  bucket_id='perfiles' and (storage.foldername(name))[1]=(select auth.uid())::text);

alter publication supabase_realtime add table public.conversaciones,public.mensajes,public.lecturas;
commit;
