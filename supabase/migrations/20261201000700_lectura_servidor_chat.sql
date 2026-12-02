begin;

-- La migración a Appwrite lee el historial y el puente consulta los dos recursos de la tienda.
grant select on public.conversaciones, public.mensajes, public.lecturas,
  public.perfiles, public.productos to service_role;

commit;
