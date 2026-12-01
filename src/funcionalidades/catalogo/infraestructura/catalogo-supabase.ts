import { type ClienteSupabase, comprobar } from '@/compartido/infraestructura/cliente-supabase';

import type { ConsultaCatalogo, ConsultaFichaProducto, GestionCatalogo, GestionFichaProducto } from '../aplicacion/repositorio-catalogo';
import type { FichaProducto } from '../dominio/ficha-producto';
import type { Producto } from '../dominio/producto';

type FilaProducto = {
  id: string; vendedor_id: string; nombre: string; marca: string; categoria: Producto['categoria'];
  precio_centavos: number; tipos_piel: Producto['tiposPiel']; activo: boolean; foto: string | null;
};
type FilaFicha = {
  producto_id: string; descripcion: string; ingredientes: string[]; modo_uso: string; contenido: string;
};

function aProducto(fila: FilaProducto, fotoUri?: string): Producto {
  return {
    id: fila.id, vendedorId: fila.vendedor_id, nombre: fila.nombre, marca: fila.marca,
    categoria: fila.categoria, precioCentavos: fila.precio_centavos, tiposPiel: fila.tipos_piel,
    activo: fila.activo, fotoUri,
  };
}

function aFicha(fila: FilaFicha): FichaProducto {
  return {
    productoId: fila.producto_id, descripcion: fila.descripcion, ingredientes: fila.ingredientes,
    modoUso: fila.modo_uso, contenido: fila.contenido,
  };
}

export function crearCatalogoSupabase(cliente: ClienteSupabase): ConsultaCatalogo & GestionCatalogo {
  return {
    async listar() {
      const { data, error } = await cliente.from('productos').select('*').order('id');
      comprobar(error);
      return Promise.all((data ?? []).map(async (fila: FilaProducto) => {
        if (!fila.foto) return aProducto(fila);
        const foto = await cliente.storage.from('productos').createSignedUrl(fila.foto, 900);
        return aProducto(fila, foto.data?.signedUrl);
      }));
    },
    async guardar(producto) {
      const { error } = await cliente.from('productos').upsert({
        id: producto.id, vendedor_id: producto.vendedorId, nombre: producto.nombre,
        marca: producto.marca, categoria: producto.categoria, precio_centavos: producto.precioCentavos,
        tipos_piel: producto.tiposPiel, activo: producto.activo,
      });
      comprobar(error);
    },
  };
}

export function crearFichasSupabase(cliente: ClienteSupabase): ConsultaFichaProducto & GestionFichaProducto {
  return {
    async obtenerFicha(productoId) {
      const { data, error } = await cliente.from('fichas_producto').select('*').eq('producto_id', productoId).single();
      comprobar(error);
      return aFicha(data as FilaFicha);
    },
    async guardarFicha(ficha) {
      const { error } = await cliente.from('fichas_producto').upsert({
        producto_id: ficha.productoId, descripcion: ficha.descripcion, ingredientes: ficha.ingredientes,
        modo_uso: ficha.modoUso, contenido: ficha.contenido,
      });
      comprobar(error);
    },
  };
}
