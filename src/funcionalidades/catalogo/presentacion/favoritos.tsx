import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { useDependencias, useSesion } from '@/composicion/proveedores';

export function useFavoritos(productoId: string) {
  const { favoritos } = useDependencias();
  const { sesion } = useSesion();
  const clienteId = sesion?.rol === 'cliente' ? sesion.id : '';
  const consultas = useQueryClient();
  const clave = clavesConsulta.favoritos(clienteId);
  const marcados = useQuery({ queryKey: clave, queryFn: () => favoritos.listar(clienteId), enabled: !!clienteId });
  const marcar = useMutation({
    mutationFn: (marcado: boolean) => favoritos.marcar(clienteId, productoId, marcado),
    onSuccess: () => consultas.invalidateQueries({ queryKey: clave }),
  });
  return {
    activo: marcados.data?.includes(productoId) ?? false,
    ocupado: !clienteId || marcados.isPending || marcar.isPending,
    error: marcar.isError,
    alternar: marcar.mutateAsync,
  };
}
