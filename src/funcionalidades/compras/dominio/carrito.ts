import type { Producto } from '@/funcionalidades/catalogo/dominio/producto';
import { estaPublicado } from '@/funcionalidades/catalogo/dominio/publicacion';

export type LineaCarrito = Readonly<{ productoId: string; cantidad: number }>;

export type LineaPedido = LineaCarrito & Readonly<{
  nombre: string;
  precioCentavos: number;
  subtotalCentavos: number;
}>;

export type LineaCotizada =
  | (LineaPedido & { disponible: true })
  | (LineaCarrito & { disponible: false; nombre: string });

export function validarCantidad(cantidad: number) {
  if (!Number.isSafeInteger(cantidad) || cantidad < 0) throw new Error('Indica una cantidad entera válida.');
}

export function cotizarCarrito(lineas: readonly LineaCarrito[], productos: readonly Producto[]) {
  const indice = new Map(productos.map((producto) => [producto.id, producto]));
  const cotizadas: LineaCotizada[] = lineas.map((linea) => {
    const producto = indice.get(linea.productoId);
    if (!estaPublicado(producto)) {
      return { ...linea, nombre: producto?.nombre ?? 'Producto no disponible', disponible: false };
    }

    const subtotalCentavos = producto.precioCentavos * linea.cantidad;
    if (!Number.isSafeInteger(subtotalCentavos)) throw new Error('El subtotal supera el importe permitido.');
    return { ...linea, nombre: producto.nombre, precioCentavos: producto.precioCentavos, subtotalCentavos, disponible: true };
  });
  const disponibles = cotizadas.filter((linea) => linea.disponible);
  const totalCentavos = disponibles.reduce((total, { subtotalCentavos }) => total + subtotalCentavos, 0);
  if (!Number.isSafeInteger(totalCentavos)) throw new Error('El total supera el importe permitido.');
  const totalArticulos = cotizadas.reduce((total, { cantidad }) => total + cantidad, 0);
  if (!Number.isSafeInteger(totalArticulos)) throw new Error('El total de unidades supera la cantidad permitida.');
  return {
    lineas: cotizadas,
    disponibles,
    totalCentavos,
    totalArticulos,
    puedeConfirmar: cotizadas.length > 0 && disponibles.length === cotizadas.length,
  };
}
