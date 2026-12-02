begin;

update public.perfiles p
set nombre = left(btrim(u.raw_user_meta_data->>'nombre'), 60)
from auth.users u
where u.id = p.usuario_id and btrim(p.nombre) = ''
  and jsonb_typeof(u.raw_user_meta_data->'nombre') = 'string'
  and nullif(btrim(u.raw_user_meta_data->>'nombre'), '') is not null;

alter table public.conversaciones alter column producto_id drop not null;
create unique index if not exists conversaciones_generales_participantes
  on public.conversaciones(cliente_id, vendedor_id) where producto_id is null;

create or replace function public.abrir_conversacion(p_producto text, p_cliente uuid)
returns public.conversaciones
language plpgsql security definer set search_path='' as $$
declare
  v_usuario uuid := auth.uid();
  v_vendedor uuid;
  v_fila public.conversaciones;
begin
  if v_usuario is null or v_usuario is distinct from p_cliente or not public.es_rol('cliente') then
    raise exception 'Acceso de cliente requerido';
  end if;

  if p_producto is null then
    -- Serializar la asignación general de esta cuenta.
    perform 1 from public.perfiles where usuario_id = v_usuario for no key update;
    -- Reabrir la primera consulta con un vendedor vigente aunque cambie el catálogo.
    select c.* into v_fila from public.conversaciones c
      join public.perfiles p on p.usuario_id = c.vendedor_id and p.rol = 'vendedor'
      where c.cliente_id = v_usuario and c.producto_id is null
      order by c.id limit 1;
    if v_fila.id is not null then return v_fila; end if;

    select p.usuario_id into v_vendedor from public.perfiles p
      where p.rol = 'vendedor'
      order by exists(
        select 1 from public.productos pr where pr.vendedor_id = p.usuario_id and pr.activo
      ) desc, p.usuario_id
      limit 1 for share;
    if v_vendedor is null then raise exception 'No hay un vendedor disponible para la consulta general'; end if;

    insert into public.conversaciones(producto_id, cliente_id, vendedor_id)
      values (null, v_usuario, v_vendedor)
      on conflict (cliente_id, vendedor_id) where producto_id is null do nothing
      returning * into v_fila;
  else
    select vendedor_id into v_vendedor from public.productos where id = p_producto and activo for share;
    if v_vendedor is null then raise exception 'El producto ya no está disponible'; end if;
    insert into public.conversaciones(producto_id, cliente_id, vendedor_id)
      values (p_producto, v_usuario, v_vendedor)
      on conflict (cliente_id, producto_id, vendedor_id) do nothing returning * into v_fila;
  end if;

  if v_fila.id is null then
    select * into v_fila from public.conversaciones
      where cliente_id = v_usuario and producto_id is not distinct from p_producto
        and vendedor_id = v_vendedor;
  end if;
  return v_fila;
end $$;

commit;
