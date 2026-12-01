import type { Producto } from './producto';

export function estaPublicado(producto: Producto | undefined): producto is Producto & { activo: true } {
  return producto?.activo === true;
}
