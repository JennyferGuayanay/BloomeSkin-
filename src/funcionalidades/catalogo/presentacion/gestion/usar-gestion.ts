import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { useDependencias, useSesion } from '@/composicion/proveedores';

export function useGestion() {
  const { gestionVendedor } = useDependencias();
  const { sesion } = useSesion();
  const consultas = useQueryClient();
  const vendedorId = sesion?.rol === 'vendedor' ? sesion.id : '';
  const clave = clavesConsulta.gestion(vendedorId);
  const productos = useQuery({ queryKey: clave, queryFn: () => gestionVendedor.listar(vendedorId), enabled: !!vendedorId });

  // Un cambio de publicación afecta al catálogo público, la ficha, el inventario y los carritos.
  async function invalidar(productoId: string) {
    await Promise.all([
      consultas.invalidateQueries({ queryKey: clave }),
      consultas.invalidateQueries({ queryKey: clavesConsulta.catalogo }),
      consultas.invalidateQueries({ queryKey: clavesConsulta.ficha(productoId) }),
      consultas.invalidateQueries({ queryKey: clavesConsulta.carritos }),
    ]);
  }

  const publicacion = useMutation({
    mutationFn: ({ productoId, activo }: { productoId: string; activo: boolean }) =>
      gestionVendedor.cambiarPublicacion(vendedorId, productoId, activo),
    onSuccess: (_, { productoId }) => {
      hapticos.exito();
      return invalidar(productoId);
    },
    onError: () => hapticos.error(),
  });

  return { vendedorId, productos, publicacion, invalidar };
}
