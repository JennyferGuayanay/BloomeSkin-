import type { ImageSource } from 'expo-image';

import { colores } from '@/compartido/diseno/colores';
import type { NombreIcono } from '@/compartido/presentacion/icono';
import type { TipoPiel } from '@/funcionalidades/cuestionario/dominio/tipo-piel';
import type { Producto } from '../dominio/producto';

type Categoria = Producto['categoria'];

export const categorias: Record<Categoria, { etiqueta: string; icono: NombreIcono; fondo: string; paso: string }> = {
  limpieza: { etiqueta: 'Limpieza', icono: 'espuma', fondo: colores.salviaClara, paso: 'Paso 1' },
  tratamiento: { etiqueta: 'Sérums', icono: 'ciencia', fondo: colores.petalo, paso: 'Paso 2' },
  hidratacion: { etiqueta: 'Hidratación', icono: 'gota', fondo: colores.rosaPastel, paso: 'Paso 3' },
  proteccion: { etiqueta: 'Protección', icono: 'sol', fondo: colores.cremaProfunda, paso: 'Paso 4' },
};

export const ordenCategorias = Object.keys(categorias) as Categoria[];

export const etiquetasPiel: Record<TipoPiel, string> = {
  seca: 'Piel seca',
  grasa: 'Piel grasa',
  mixta: 'Piel mixta',
  normal: 'Piel normal',
  sensible: 'Piel sensible',
};

export type PaletaEnvase = Readonly<{ cuerpo: string; tapa: string; tinta: string }>;

// Paletas por categoría, elegidas para contrastar con el fondo de su tarjeta.
const paletas: Record<Categoria, readonly PaletaEnvase[]> = {
  limpieza: [
    { cuerpo: colores.tarjeta, tapa: colores.verdeProfundo, tinta: colores.verdeProfundo },
    { cuerpo: colores.melocoton, tapa: colores.crema, tinta: colores.verdeProfundo },
    { cuerpo: colores.petalo, tapa: colores.verdeProfundo, tinta: colores.verdeProfundo },
  ],
  tratamiento: [
    { cuerpo: colores.verdeProfundo, tapa: colores.melocoton, tinta: colores.crema },
    { cuerpo: colores.tarjeta, tapa: colores.petaloIntenso, tinta: colores.verdeProfundo },
    { cuerpo: colores.salvia, tapa: colores.crema, tinta: colores.verdeProfundo },
  ],
  hidratacion: [
    { cuerpo: colores.tarjeta, tapa: colores.salvia, tinta: colores.verdeProfundo },
    { cuerpo: colores.salvia, tapa: colores.verdeProfundo, tinta: colores.verdeProfundo },
    { cuerpo: colores.petalo, tapa: colores.tarjeta, tinta: colores.verdeProfundo },
  ],
  proteccion: [
    { cuerpo: colores.melocoton, tapa: colores.verdeProfundo, tinta: colores.verdeProfundo },
    { cuerpo: colores.tarjeta, tapa: colores.melocotonIntenso, tinta: colores.verdeProfundo },
    { cuerpo: colores.salvia, tapa: colores.tarjeta, tinta: colores.verdeProfundo },
  ],
};

export function paletaDe(producto: Producto): PaletaEnvase {
  const numero = Number(producto.id.replace(/\D/g, '')) || 0;
  const opciones = paletas[producto.categoria];
  return opciones[numero % opciones.length] ?? opciones[0];
}

// Fotografías empaquetadas por identificador real del catálogo (producto-1 … producto-12).
// Metro necesita rutas estáticas, por eso cada entrada usa su propio require.
export const fotografias: Partial<Record<string, ImageSource>> = {
  'producto-1': require('@/assets/images/productos/producto-1.webp'),
  'producto-2': require('@/assets/images/productos/producto-2.jpg'),
  'producto-3': require('@/assets/images/productos/producto-3.jpg'),
  'producto-4': require('@/assets/images/productos/producto-4.webp'),
  'producto-5': require('@/assets/images/productos/producto-5.jpg'),
  'producto-6': require('@/assets/images/productos/producto-6.jpg'),
  'producto-7': require('@/assets/images/productos/producto-7.jpg'),
  'producto-8': require('@/assets/images/productos/producto-8.jpg'),
  'producto-9': require('@/assets/images/productos/producto-9.jpg'),
  'producto-10': require('@/assets/images/productos/producto-10.jpg'),
  'producto-11': require('@/assets/images/productos/producto-11.jpg'),
  'producto-12': require('@/assets/images/productos/producto-12.jpg'),
};

// Fotografías de la presentación.
export const imagenesInicio = {
  agua: require('@/assets/images/inicio/hero-agua.webp') as ImageSource,
  productos: require('@/assets/images/inicio/hero-productos.webp') as ImageSource,
};
