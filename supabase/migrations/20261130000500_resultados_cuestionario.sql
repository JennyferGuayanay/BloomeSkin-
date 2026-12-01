begin;
create table public.resultados_piel (
  cliente_id uuid primary key references public.perfiles(usuario_id) on delete cascade,
  tipos text[] not null check (cardinality(tipos) between 1 and 5
    and tipos <@ array['seca','grasa','mixta','normal','sensible']::text[]
    and array_position(tipos,null) is null),
  tipo_principal text not null check (tipo_principal=any(tipos)),
  actualizado_en timestamptz not null default now()
);
alter table public.resultados_piel enable row level security;
revoke all on public.resultados_piel from anon,authenticated;
grant select on public.resultados_piel to authenticated;
create policy resultado_propio on public.resultados_piel for select to authenticated using (cliente_id=(select auth.uid()));

create function public.guardar_resultado_piel(p_cliente uuid,p_tipos text[],p_principal text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or auth.uid() is distinct from p_cliente or not public.es_rol('cliente') then
    raise exception 'Acceso de cliente requerido';
  end if;
  insert into public.resultados_piel(cliente_id,tipos,tipo_principal) values(p_cliente,p_tipos,p_principal)
    on conflict(cliente_id) do update set tipos=excluded.tipos,tipo_principal=excluded.tipo_principal,actualizado_en=now();
  update public.perfiles set tipo_piel=p_principal where usuario_id=p_cliente;
end $$;
revoke execute on function public.guardar_resultado_piel(uuid,text[],text) from public,anon,authenticated;
grant execute on function public.guardar_resultado_piel(uuid,text[],text) to authenticated;
commit;
