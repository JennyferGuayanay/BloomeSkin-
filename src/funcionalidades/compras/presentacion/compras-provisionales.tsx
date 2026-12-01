import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Accion, PantallaProvisional, Texto } from '@/compartido/presentacion/controles';
import { useDependencias, useSesion } from '@/composicion/proveedores';

export function ComprasProvisionales() {
  const { pedidos, catalogo } = useDependencias();
  const { sesion } = useSesion();
  const consultas = useQueryClient();
  const clienteId = sesion?.id ?? '';
  const clavePedidos = ['pedidos', clienteId];
  const historial = useQuery({ queryKey: clavePedidos, queryFn: () => pedidos.listar(clienteId), enabled: !!clienteId });
  const productos = useQuery({ queryKey: ['catalogo'], queryFn: catalogo.listar });
  const muestra = productos.data?.find(({ activo }) => activo);
  const crear = useMutation({
    mutationFn: (productoId: string) => pedidos.crear(clienteId, [{ productoId, cantidad: 1 }]),
    onSuccess: () => consultas.invalidateQueries({ queryKey: clavePedidos }),
  });
  return (
    <PantallaProvisional titulo="Pedidos simulados">
      {muestra && clienteId && <Accion etiqueta={`Simular pedido de ${muestra.nombre}`}
        deshabilitada={crear.isPending} ejecutar={() => crear.mutate(muestra.id)} />}
      {historial.data?.length === 0 && <Texto>Aún no tienes pedidos.</Texto>}
      {(historial.isError || crear.isError || productos.isError) && <Texto>No se pudo completar la solicitud.</Texto>}
      {historial.data?.map((pedido) => <Texto key={pedido.id}>{pedido.id} · {pedido.estado}</Texto>)}
    </PantallaProvisional>
  );
}
