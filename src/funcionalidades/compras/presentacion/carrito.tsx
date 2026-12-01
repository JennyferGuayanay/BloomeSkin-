import { useQuery, useQueryClient } from '@tanstack/react-query';

import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { useDependencias, useSesion } from '@/composicion/proveedores';

import type { LineaCotizada } from '../dominio/carrito';

const sinLineas: readonly LineaCotizada[] = [];

export function useCarrito() {
  const { compras } = useDependencias();
  const { sesion } = useSesion();
  const clienteId = sesion?.rol === 'cliente' ? sesion.id : '';
  const consultas = useQueryClient();
  const clave = clavesConsulta.carrito(clienteId);
  const carrito = useQuery({ queryKey: clave, queryFn: () => compras.cotizar(clienteId), enabled: !!clienteId });
  const lineas = carrito.data?.lineas ?? sinLineas;

  function clienteActual() {
    if (!clienteId) throw new Error('Inicia sesión como cliente.');
    return clienteId;
  }

  async function actualizar(operacion: (id: string) => ReturnType<typeof compras.cotizar>) {
    try {
      const cotizacion = await operacion(clienteActual());
      consultas.setQueryData(clave, cotizacion);
    } finally {
      void consultas.invalidateQueries({ queryKey: clave });
    }
  }

  return {
    consulta: carrito,
    lineas,
    totalArticulos: carrito.data?.totalArticulos ?? 0,
    cantidadDe: (productoId: string) => lineas.find((linea) => linea.productoId === productoId)?.cantidad ?? 0,
    agregar: (productoId: string) => actualizar((id) => compras.agregar(id, productoId)),
    cambiarCantidad: (productoId: string, cantidad: number) => actualizar((id) => compras.cambiarCantidad(id, productoId, cantidad)),
    quitar: (productoId: string) => actualizar((id) => compras.quitar(id, productoId)),
    async confirmar() {
      try {
        const pedido = await compras.confirmar(clienteActual());
        await consultas.invalidateQueries({ queryKey: clavesConsulta.pedidos(clienteId) });
        return pedido;
      } finally {
        await consultas.invalidateQueries({ queryKey: clave });
      }
    },
  };
}
