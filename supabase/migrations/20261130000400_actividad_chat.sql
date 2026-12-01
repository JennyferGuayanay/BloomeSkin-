begin;
create table public.actividad_chat (
  conversacion_id uuid not null references public.conversaciones(id),
  participante_id uuid not null references public.perfiles(usuario_id),
  conexion text not null check (conexion ~ '^[a-z0-9-]{1,80}$'),
  activo_hasta timestamptz not null,
  escribiendo_hasta timestamptz not null,
  primary key(conversacion_id,participante_id,conexion)
);
alter table public.actividad_chat enable row level security;
revoke all on public.actividad_chat from anon,authenticated;
grant select on public.actividad_chat to authenticated;
create policy actividad_participantes on public.actividad_chat for select to authenticated
  using (public.participa_conversacion(conversacion_id::text));

create function public.publicar_actividad_chat(p_conversacion uuid,p_participante uuid,p_conexion text,p_activo boolean,p_escribiendo boolean)
returns void language plpgsql security definer set search_path='' as $$
declare v_ahora timestamptz:=clock_timestamp();
begin
  if auth.uid() is null or auth.uid()<>p_participante or not public.participa_conversacion(p_conversacion::text)
  then raise exception 'Conversación no disponible'; end if;
  delete from public.actividad_chat where conversacion_id=p_conversacion and participante_id=p_participante
    and conexion<>p_conexion and activo_hasta<v_ahora;
  insert into public.actividad_chat values(p_conversacion,p_participante,p_conexion,
    case when p_activo then v_ahora+interval '35 seconds' else v_ahora end,
    case when p_activo and p_escribiendo then v_ahora+interval '5 seconds' else v_ahora end)
  on conflict(conversacion_id,participante_id,conexion) do update
    set activo_hasta=excluded.activo_hasta,escribiendo_hasta=excluded.escribiendo_hasta;
end $$;

create function public.leer_actividad_chat(p_conversacion uuid)
returns table(participante_id uuid,escribiendo boolean)
language sql stable security invoker set search_path='' as $$
  select a.participante_id,bool_or(a.escribiendo_hasta>now())
  from public.actividad_chat a where a.conversacion_id=p_conversacion and a.activo_hasta>now()
  group by a.participante_id
$$;
revoke execute on function public.publicar_actividad_chat(uuid,uuid,text,boolean,boolean), public.leer_actividad_chat(uuid)
  from public,anon,authenticated;
grant execute on function public.publicar_actividad_chat(uuid,uuid,text,boolean,boolean), public.leer_actividad_chat(uuid)
  to authenticated;
alter publication supabase_realtime add table public.actividad_chat;
commit;
