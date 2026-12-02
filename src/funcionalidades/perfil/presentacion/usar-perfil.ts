import { useQuery } from '@tanstack/react-query';

import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { useDependencias, useSesion } from '@/composicion/proveedores';
import { nombreVisible } from '../dominio/perfil';

export function usePerfil() {
  const { perfiles } = useDependencias();
  const { sesion } = useSesion();
  const usuarioId = sesion?.id ?? '';
  const consulta = useQuery({
    queryKey: clavesConsulta.perfil(usuarioId),
    queryFn: () => perfiles.obtener(usuarioId),
    enabled: !!usuarioId,
  });
  const nombre = nombreVisible(consulta.data?.nombre, sesion?.rol);
  return { consulta, perfil: consulta.data, nombre, sesion };
}
