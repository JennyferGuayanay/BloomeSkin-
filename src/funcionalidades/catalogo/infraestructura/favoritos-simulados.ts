import type { RepositorioFavoritos } from '../aplicacion/favoritos';

export function crearFavoritosSimulados(): RepositorioFavoritos {
  const porCliente = new Map<string, Set<string>>();
  return {
    async listar(clienteId) {
      return Array.from(porCliente.get(clienteId) ?? []);
    },
    async guardar(clienteId, productoId, marcado) {
      const favoritos = porCliente.get(clienteId) ?? new Set<string>();
      if (marcado) favoritos.add(productoId);
      else favoritos.delete(productoId);
      porCliente.set(clienteId, favoritos);
    },
  };
}
