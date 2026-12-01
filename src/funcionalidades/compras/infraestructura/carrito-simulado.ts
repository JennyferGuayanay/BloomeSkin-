import type { RepositorioCarrito } from '../aplicacion/repositorio-carrito';
import type { LineaCarrito } from '../dominio/carrito';

export function crearCarritoSimulado(): RepositorioCarrito {
  const carritos = new Map<string, readonly LineaCarrito[]>();
  return {
    async listar(clienteId) {
      return (carritos.get(clienteId) ?? []).map((linea) => ({ ...linea }));
    },
    async guardar(clienteId, lineas) {
      carritos.set(clienteId, lineas.map((linea) => ({ ...linea })));
    },
  };
}
