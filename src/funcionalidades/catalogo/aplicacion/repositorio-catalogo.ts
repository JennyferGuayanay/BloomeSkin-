import type { FichaProducto } from '../dominio/ficha-producto';
import type { Producto } from '../dominio/producto';

export interface ConsultaFichaProducto {
  // Rechaza la promesa si el producto no tiene ficha.
  obtenerFicha(productoId: string): Promise<FichaProducto>;
}

export interface GestionFichaProducto {
  guardarFicha(ficha: FichaProducto): Promise<void>;
}

export interface ConsultaCatalogo {
  listar(): Promise<readonly Producto[]>;
}

export interface GestionCatalogo {
  guardar(producto: Producto): Promise<void>;
}
