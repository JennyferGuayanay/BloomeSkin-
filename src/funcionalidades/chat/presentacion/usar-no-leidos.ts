import { useQuery } from '@tanstack/react-query';

import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { useDependencias, useSesion } from '@/composicion/proveedores';

// Total de mensajes sin leer de la persona en sesión, para la insignia de la barra inferior.
export function useNoLeidos() {
  const { chat } = useDependencias();
  const { sesion } = useSesion();
  const participanteId = sesion?.id ?? '';
  const resumenes = useQuery({
    queryKey: clavesConsulta.resumenes(participanteId),
    queryFn: () => chat.resumenes.listar(participanteId),
    enabled: !!participanteId,
  });
  return resumenes.data?.reduce((total, { noLeidos }) => total + noLeidos, 0) ?? 0;
}
