begin;
create table public.favoritos (
  cliente_id uuid not null references public.perfiles(usuario_id) on delete cascade,
  producto_id text not null references public.productos(id) on delete cascade,
  primary key(cliente_id,producto_id)
);
create table public.carrito (
  cliente_id uuid not null references public.perfiles(usuario_id) on delete cascade,
  producto_id text not null references public.productos(id),
  cantidad integer not null check (cantidad between 1 and 9999),
  primary key(cliente_id,producto_id)
);
create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.perfiles(usuario_id),
  creado_en timestamptz not null default clock_timestamp(),
  total_centavos bigint not null check (total_centavos>=0)
);
create index pedidos_cliente_fecha on public.pedidos(cliente_id,creado_en,id);
create table public.lineas_pedido (
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  producto_id text not null references public.productos(id),
  nombre text not null,
  cantidad integer not null check (cantidad between 1 and 9999),
  precio_centavos integer not null check (precio_centavos>=0),
  subtotal_centavos bigint generated always as (cantidad::bigint*precio_centavos) stored,
  primary key(pedido_id,producto_id)
);
alter table public.favoritos enable row level security;
alter table public.carrito enable row level security;
alter table public.pedidos enable row level security;
alter table public.lineas_pedido enable row level security;
revoke all on public.favoritos,public.carrito,public.pedidos,public.lineas_pedido from anon,authenticated;
grant select on public.favoritos,public.carrito,public.pedidos,public.lineas_pedido to authenticated;
grant insert,delete on public.favoritos to authenticated;
create policy ver_favoritos on public.favoritos for select to authenticated using (cliente_id=(select auth.uid()));
create policy quitar_favorito on public.favoritos for delete to authenticated using (cliente_id=(select auth.uid()));
create policy agregar_favorito on public.favoritos for insert to authenticated with check (
  cliente_id=(select auth.uid()) and (select public.es_rol('cliente')) and exists(
    select 1 from public.productos p where p.id=producto_id and p.activo));
create policy ver_carrito on public.carrito for select to authenticated using (cliente_id=(select auth.uid()));
create policy ver_pedidos on public.pedidos for select to authenticated using (cliente_id=(select auth.uid()));
create policy ver_lineas on public.lineas_pedido for select to authenticated using (
  exists(select 1 from public.pedidos p where p.id=pedido_id and p.cliente_id=(select auth.uid())));
create policy ver_producto_carrito on public.productos for select to authenticated using (exists(
  select 1 from public.carrito c where c.producto_id=productos.id and c.cliente_id=(select auth.uid())));

create function public.cambiar_carrito(p_cliente uuid,p_producto text,p_cantidad integer,p_incrementar boolean)
returns void language plpgsql security definer set search_path='' as $$
declare v_usuario uuid:=auth.uid(); v_cantidad integer:=p_cantidad;
begin
  if v_usuario is null or v_usuario is distinct from p_cliente or not public.es_rol('cliente') then raise exception 'Acceso de cliente requerido'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_usuario::text,19));
  if p_incrementar then
    v_cantidad:=p_cantidad+coalesce((select cantidad from public.carrito where cliente_id=v_usuario and producto_id=p_producto),0);
  end if;
  if v_cantidad is null or v_cantidad not between 0 and 9999 then raise exception 'Cantidad inválida'; end if;
  if v_cantidad=0 then
    delete from public.carrito where cliente_id=v_usuario and producto_id=p_producto;
  else
    perform 1 from public.productos where id=p_producto and activo for share;
    if not found then raise exception 'El producto ya no está disponible'; end if;
    insert into public.carrito values(v_usuario,p_producto,v_cantidad)
    on conflict(cliente_id,producto_id) do update set cantidad=excluded.cantidad;
  end if;
end $$;

create function public.confirmar_carrito(p_cliente uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_usuario uuid:=auth.uid(); v_pedido uuid; v_total bigint;
begin
  if v_usuario is null or v_usuario is distinct from p_cliente or not public.es_rol('cliente') then raise exception 'Acceso de cliente requerido'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_usuario::text,19));
  perform p.id from public.productos p join public.carrito c on c.producto_id=p.id
    where c.cliente_id=v_usuario order by p.id for share of p;
  if exists(select 1 from public.carrito c join public.productos p on p.id=c.producto_id
    where c.cliente_id=v_usuario and not p.activo) then raise exception 'Quita los productos no disponibles'; end if;
  select sum(c.cantidad::bigint*p.precio_centavos) into v_total from public.carrito c
    join public.productos p on p.id=c.producto_id where c.cliente_id=v_usuario;
  if v_total is null then raise exception 'El carrito está vacío'; end if;
  if v_total>9007199254740991 then raise exception 'El pedido supera el importe permitido'; end if;
  insert into public.pedidos(cliente_id,total_centavos) values(v_usuario,v_total) returning id into v_pedido;
  insert into public.lineas_pedido(pedido_id,producto_id,nombre,cantidad,precio_centavos)
    select v_pedido,p.id,p.nombre,c.cantidad,p.precio_centavos from public.carrito c
    join public.productos p on p.id=c.producto_id where c.cliente_id=v_usuario;
  delete from public.carrito where cliente_id=v_usuario;
  return jsonb_build_object('id',v_pedido,'cliente_id',v_usuario,'total_centavos',v_total,'lineas_pedido',
    (select jsonb_agg(to_jsonb(l) order by l.producto_id) from public.lineas_pedido l where l.pedido_id=v_pedido));
end $$;
revoke execute on function public.cambiar_carrito(uuid,text,integer,boolean), public.confirmar_carrito(uuid) from public,anon,authenticated;
grant execute on function public.cambiar_carrito(uuid,text,integer,boolean), public.confirmar_carrito(uuid) to authenticated;
commit;
