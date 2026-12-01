import { estaPublicado } from '../dominio/publicacion';
import type { Producto } from '../dominio/producto';
import type { FichaProducto } from '../dominio/ficha-producto';
import type { ConsultaCatalogo, ConsultaFichaProducto, GestionCatalogo, GestionFichaProducto } from './repositorio-catalogo';

export function crearConsultaPublica(catalogo: ConsultaCatalogo, fichas: ConsultaFichaProducto) {
  async function exigirPublicado(productoId: string) {
    const producto = (await catalogo.listar()).find(({ id }) => id === productoId);
    if (!estaPublicado(producto)) throw new Error('El producto ya no está disponible.');
    return producto;
  }

  return {
    async listar() {
      return (await catalogo.listar()).filter(estaPublicado);
    },
    exigirPublicado,
    async obtenerFicha(productoId: string) {
      await exigirPublicado(productoId);
      return fichas.obtenerFicha(productoId);
    },
  };
}

export type ConsultaPublica = Pick<ReturnType<typeof crearConsultaPublica>, 'listar' | 'exigirPublicado'>;

export type BorradorProducto = Omit<Producto, 'vendedorId'>;

export function crearGestionVendedor(
  catalogo: ConsultaCatalogo & GestionCatalogo,
  fichas: ConsultaFichaProducto & GestionFichaProducto,
) {
  async function buscarProducto(productoId: string) {
    return (await catalogo.listar()).find(({ id }) => id === productoId);
  }

  async function exigirPropietario(vendedorId: string, productoId: string) {
    const producto = await buscarProducto(productoId);
    if (!producto || producto.vendedorId !== vendedorId) throw new Error('Producto no disponible para este vendedor.');
    return producto;
  }

  return {
    async listar(vendedorId: string) {
      return (await catalogo.listar()).filter((producto) => producto.vendedorId === vendedorId);
    },
    async cambiarPublicacion(vendedorId: string, productoId: string, activo: boolean) {
      const producto = await exigirPropietario(vendedorId, productoId);
      await catalogo.guardar({ ...producto, activo });
    },
    async guardarProducto(vendedorId: string, borrador: BorradorProducto) {
      const id = borrador.id.trim();
      const nombre = borrador.nombre.trim();
      const marca = borrador.marca.trim();
      if (!vendedorId || !id || !nombre || !marca ||
        !Number.isSafeInteger(borrador.precioCentavos) || borrador.precioCentavos < 0) {
        throw new Error('Completa el identificador, nombre, marca y precio del producto.');
      }
      const anterior = await buscarProducto(id);
      if (anterior && anterior.vendedorId !== vendedorId) throw new Error('Producto no disponible para este vendedor.');
      const producto = { ...borrador, id, nombre, marca, vendedorId };
      await catalogo.guardar(producto);
      return producto;
    },
    async obtenerFicha(vendedorId: string, productoId: string) {
      await exigirPropietario(vendedorId, productoId);
      return fichas.obtenerFicha(productoId);
    },
    async guardarFicha(vendedorId: string, ficha: FichaProducto) {
      await exigirPropietario(vendedorId, ficha.productoId);
      await fichas.guardarFicha(ficha);
    },
  };
}
