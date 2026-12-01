import { type ClienteSupabase, comprobar } from '@/compartido/infraestructura/cliente-supabase';

import type { TransaccionesCompras } from '../aplicacion/compras';
import type { RepositorioCarrito } from '../aplicacion/repositorio-carrito';
import type { Pedido, RepositorioPedidos } from '../aplicacion/repositorio-pedidos';

type FilaLinea = { producto_id: string; nombre: string; cantidad: number; precio_centavos: number; subtotal_centavos: number };
type FilaPedido = { id: string; cliente_id: string; total_centavos: number; lineas_pedido: FilaLinea[] };

function aPedido(fila: FilaPedido): Pedido {
  return {
    id: fila.id, clienteId: fila.cliente_id, estado: 'simulado', totalCentavos: fila.total_centavos,
    lineas: fila.lineas_pedido.map((linea) => ({
      productoId: linea.producto_id, nombre: linea.nombre, cantidad: linea.cantidad,
      precioCentavos: linea.precio_centavos, subtotalCentavos: linea.subtotal_centavos,
    })),
  };
}

const columnas = 'id,cliente_id,total_centavos,lineas_pedido(producto_id,nombre,cantidad,precio_centavos,subtotal_centavos)';

export function crearRepositoriosComprasSupabase(cliente: ClienteSupabase) {
  const carrito: Pick<RepositorioCarrito, 'listar'> = {
    async listar(clienteId) {
      const { data, error } = await cliente.from('carrito').select('producto_id,cantidad').eq('cliente_id', clienteId).order('producto_id');
      comprobar(error);
      return (data ?? []).map(({ producto_id, cantidad }) => ({ productoId: producto_id as string, cantidad: cantidad as number }));
    },
  };

  const pedidos: Pick<RepositorioPedidos, 'listar'> = {
    async listar(clienteId) {
      const { data, error } = await cliente.from('pedidos').select(columnas).eq('cliente_id', clienteId).order('creado_en').order('id');
      comprobar(error);
      return (data ?? []).map(aPedido);
    },
  };

  const transacciones: TransaccionesCompras = {
    async cambiar(clienteId, productoId, cantidad, incrementar) {
      const { error } = await cliente.rpc('cambiar_carrito', {
        p_cliente: clienteId, p_producto: productoId, p_cantidad: cantidad, p_incrementar: incrementar,
      });
      comprobar(error);
    },
    async confirmar(clienteId) {
      const { data, error } = await cliente.rpc('confirmar_carrito', { p_cliente: clienteId });
      comprobar(error);
      return aPedido(data as FilaPedido);
    },
  };

  return { carrito, pedidos, transacciones };
}
