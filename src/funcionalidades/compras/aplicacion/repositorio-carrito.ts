import type { LineaCarrito } from '../dominio/carrito';

export interface RepositorioCarrito {
  listar(clienteId: string): Promise<readonly LineaCarrito[]>;
  guardar(clienteId: string, lineas: readonly LineaCarrito[]): Promise<void>;
}
