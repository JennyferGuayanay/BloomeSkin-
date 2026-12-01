import type { ConsultaPublica } from './publicacion-catalogo';

export interface RepositorioFavoritos {
  listar(clienteId: string): Promise<readonly string[]>;
  guardar(clienteId: string, productoId: string, marcado: boolean): Promise<void>;
}

export function crearFavoritos(repositorio: RepositorioFavoritos, catalogo: ConsultaPublica) {
  return {
    listar: repositorio.listar,
    async listarProductos(clienteId: string) {
      const [ids, productos] = await Promise.all([repositorio.listar(clienteId), catalogo.listar()]);
      const favoritos = new Set(ids);
      return productos.filter(({ id }) => favoritos.has(id));
    },
    async marcar(clienteId: string, productoId: string, marcado: boolean) {
      if (marcado) await catalogo.exigirPublicado(productoId);
      await repositorio.guardar(clienteId, productoId, marcado);
      return repositorio.listar(clienteId);
    },
  };
}
