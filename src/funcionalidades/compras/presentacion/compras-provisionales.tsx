import { useMutation, useQuery } from '@tanstack/react-query';
import { View } from 'react-native';

import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { Accion, PantallaProvisional, Texto } from '@/compartido/presentacion/controles';
import { useDependencias, useSesion } from '@/composicion/proveedores';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';

import { useCarrito } from './carrito';

type Cambio = { productoId: string; cantidad: number };

export function ComprasProvisionales() {
  const { compras } = useDependencias();
  const { sesion } = useSesion();
  const clienteId = sesion?.rol === 'cliente' ? sesion.id : '';
  const carrito = useCarrito();
  const historial = useQuery({
    queryKey: clavesConsulta.pedidos(clienteId),
    queryFn: () => compras.listarPedidos(clienteId),
    enabled: !!clienteId,
  });
  const confirmar = useMutation({ mutationFn: carrito.confirmar });
  const editar = useMutation({
    mutationFn: ({ productoId, cantidad }: Cambio) => cantidad === 0
      ? carrito.quitar(productoId)
      : carrito.cambiarCantidad(productoId, cantidad),
  });
  const ocupado = confirmar.isPending || editar.isPending;
  const error = editar.error ?? confirmar.error;

  function editarLinea(productoId: string, cantidad: number) {
    confirmar.reset();
    editar.mutate({ productoId, cantidad });
  }

  return (
    <PantallaProvisional titulo="Carrito y pedidos">
      {carrito.consulta.isPending && <Texto>Cargando carrito…</Texto>}
      {carrito.consulta.isError && <Accion etiqueta="Reintentar carrito" ejecutar={() => void carrito.consulta.refetch()} />}
      {carrito.consulta.isSuccess && carrito.lineas.length === 0 && <Texto>Tu carrito está vacío.</Texto>}
      {carrito.lineas.map((linea) => (
        <View key={linea.productoId} className="gap-2 rounded-lg border border-salvia p-3">
          <Texto>{linea.nombre} · Cantidad {linea.cantidad}</Texto>
          {linea.disponible ? <>
            <Texto>{formatearPrecio(linea.precioCentavos)} por unidad · Subtotal {formatearPrecio(linea.subtotalCentavos)}</Texto>
            <Accion etiqueta={`Restar unidad de ${linea.nombre}`} deshabilitada={ocupado || linea.cantidad === 1}
              ejecutar={() => editarLinea(linea.productoId, linea.cantidad - 1)} />
            <Accion etiqueta={`Sumar unidad de ${linea.nombre}`} deshabilitada={ocupado}
              ejecutar={() => editarLinea(linea.productoId, linea.cantidad + 1)} />
          </> : <Texto>Producto no disponible. Quítalo para poder confirmar.</Texto>}
          <Accion etiqueta={`Quitar ${linea.nombre}`} deshabilitada={ocupado} ejecutar={() => editarLinea(linea.productoId, 0)} />
        </View>
      ))}
      {carrito.lineas.length > 0 && <Texto>Total disponible: {formatearPrecio(carrito.consulta.data?.totalCentavos ?? 0)}</Texto>}
      <Accion etiqueta="Confirmar pedido simulado" deshabilitada={ocupado || !carrito.consulta.data?.puedeConfirmar}
        ejecutar={() => { editar.reset(); confirmar.mutate(); }} />
      {error && <Texto accessibilityRole="alert" aria-live="polite">{error.message}</Texto>}
      {confirmar.data && <Texto accessibilityLiveRegion="polite" aria-live="polite">Pedido {confirmar.data.id} confirmado.</Texto>}
      <Texto>Historial de pedidos</Texto>
      {historial.isError && <Accion etiqueta="Reintentar historial" ejecutar={() => void historial.refetch()} />}
      {historial.data?.length === 0 && <Texto>Aún no tienes pedidos.</Texto>}
      {[...(historial.data ?? [])].reverse().map((pedido) => (
        <View key={pedido.id} className="gap-1 rounded-lg border border-salvia p-3">
          <Texto>{pedido.id} · {formatearPrecio(pedido.totalCentavos)}</Texto>
          {pedido.lineas.map((linea) => (
            <Texto key={linea.productoId}>{linea.cantidad} × {linea.nombre} · {formatearPrecio(linea.subtotalCentavos)}</Texto>
          ))}
        </View>
      ))}
    </PantallaProvisional>
  );
}
