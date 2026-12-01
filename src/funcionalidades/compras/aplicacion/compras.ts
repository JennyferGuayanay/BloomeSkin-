import type { ConsultaCatalogo } from '@/funcionalidades/catalogo/aplicacion/repositorio-catalogo';
import { estaPublicado } from '@/funcionalidades/catalogo/dominio/publicacion';

import { cotizarCarrito, validarCantidad } from '../dominio/carrito';
import type { RepositorioCarrito } from './repositorio-carrito';
import type { Pedido, RepositorioPedidos } from './repositorio-pedidos';

export interface TransaccionesCompras {
  cambiar(clienteId: string, productoId: string, cantidad: number, incrementar: boolean): Promise<void>;
  confirmar(clienteId: string): Promise<Pedido>;
}

type EntradasCompras =
  | [RepositorioCarrito, RepositorioPedidos, ConsultaCatalogo, undefined?]
  | [Pick<RepositorioCarrito, 'listar'>, Pick<RepositorioPedidos, 'listar'>, ConsultaCatalogo, TransaccionesCompras];

export function crearCompras(...[carrito, pedidos, catalogo, transacciones]: EntradasCompras) {
  const operaciones = new Map<string, Promise<unknown>>();

  function enOrden<T>(clienteId: string, ejecutar: () => Promise<T>): Promise<T> {
    const previa = operaciones.get(clienteId) ?? Promise.resolve();
    const actual = previa.then(ejecutar, ejecutar);
    operaciones.set(clienteId, actual);
    const limpiar = () => {
      if (operaciones.get(clienteId) === actual) operaciones.delete(clienteId);
    };
    void actual.then(limpiar, limpiar);
    return actual;
  }

  async function cotizar(clienteId: string) {
    const [lineas, productos] = await Promise.all([carrito.listar(clienteId), catalogo.listar()]);
    return cotizarCarrito(lineas, productos);
  }

  function cambiar(clienteId: string, productoId: string, unidades: number, incrementar = false) {
    return enOrden(clienteId, async () => {
      validarCantidad(unidades);
      if (transacciones) {
        await transacciones.cambiar(clienteId, productoId, unidades, incrementar);
        return cotizar(clienteId);
      }
      const [lineas, productos] = await Promise.all([carrito.listar(clienteId), catalogo.listar()]);
      const existente = lineas.find((linea) => linea.productoId === productoId);
      const cantidad = incrementar ? unidades + (existente?.cantidad ?? 0) : unidades;
      validarCantidad(cantidad);
      if (cantidad > 0 && !estaPublicado(productos.find(({ id }) => id === productoId))) {
        throw new Error('El producto ya no está disponible. Puedes quitarlo del carrito.');
      }
      const siguientes = cantidad === 0
        ? lineas.filter((linea) => linea.productoId !== productoId)
        : existente
          ? lineas.map((linea) => linea.productoId === productoId ? { productoId, cantidad } : linea)
          : [...lineas, { productoId, cantidad }];
      const resumen = cotizarCarrito(siguientes, productos);
      await carrito.guardar(clienteId, siguientes);
      return resumen;
    });
  }

  return {
    cotizar: (clienteId: string) => enOrden(clienteId, () => cotizar(clienteId)),
    agregar: (clienteId: string, productoId: string) => cambiar(clienteId, productoId, 1, true),
    cambiarCantidad: (clienteId: string, productoId: string, cantidad: number) => cambiar(clienteId, productoId, cantidad),
    quitar: (clienteId: string, productoId: string) => cambiar(clienteId, productoId, 0),
    listarPedidos: pedidos.listar,
    confirmar(clienteId: string) {
      return enOrden(clienteId, async () => {
        if (transacciones) return transacciones.confirmar(clienteId);
        const resumen = await cotizar(clienteId);
        if (!resumen.lineas.length) throw new Error('El carrito está vacío.');
        if (!resumen.puedeConfirmar) throw new Error('Quita los productos no disponibles antes de confirmar.');
        const pedido = await pedidos.crear(clienteId, resumen.disponibles.map(({ disponible: _disponible, ...linea }) => linea));
        await carrito.guardar(clienteId, []);
        return pedido;
      });
    },
  };
}
