import { useQuery } from '@tanstack/react-query';

import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { useDependencias, useSesion } from '@/composicion/proveedores';

export function usePedidos() {
  const { compras } = useDependencias();
  const { sesion } = useSesion();
  const clienteId = sesion?.rol === 'cliente' ? sesion.id : '';
  return useQuery({
    queryKey: clavesConsulta.pedidos(clienteId),
    queryFn: () => compras.listarPedidos(clienteId),
    enabled: !!clienteId,
  });
}

// «pedido-3» → «3». El identificador es el único dato de orden que guarda el pedido.
export function numeroPedido(id: string) {
  return id.replace(/^pedido-/, '');
}
