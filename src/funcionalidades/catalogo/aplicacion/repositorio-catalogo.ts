import type { Producto } from '../dominio/producto';

export interface ConsultaCatalogo {
  listar(): Promise<readonly Producto[]>;
}

export interface GestionCatalogo {
  guardar(producto: Producto): Promise<void>;
}
