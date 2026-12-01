import type { ImageSource } from 'expo-image';

import { colores } from '@/compartido/diseno/colores';
import type { NombreIcono } from '@/compartido/presentacion/icono';
import type { TipoPiel } from '@/funcionalidades/cuestionario/dominio/tipo-piel';
import type { Producto } from '../dominio/producto';

type Categoria = Producto['categoria'];

export const categorias: Record<Categoria, { etiqueta: string; icono: NombreIcono; fondo: string; paso: string }> = {
  limpieza: { etiqueta: 'Limpieza', icono: 'espuma', fondo: colores.salviaClara, paso: 'Paso 1' },
  tratamiento: { etiqueta: 'Sérums', icono: 'ciencia', fondo: colores.petalo, paso: 'Paso 2' },
  hidratacion: { etiqueta: 'Hidratación', icono: 'gota', fondo: '#FBE7D9', paso: 'Paso 3' },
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
    { cuerpo: '#FFFDF9', tapa: colores.verdeProfundo, tinta: colores.verdeProfundo },
    { cuerpo: colores.melocoton, tapa: colores.crema, tinta: colores.verdeProfundo },
    { cuerpo: colores.petalo, tapa: colores.verdeProfundo, tinta: colores.verdeProfundo },
  ],
  tratamiento: [
    { cuerpo: colores.verdeProfundo, tapa: colores.melocoton, tinta: colores.crema },
    { cuerpo: '#FFFDF9', tapa: colores.petaloIntenso, tinta: colores.verdeProfundo },
    { cuerpo: colores.salvia, tapa: colores.crema, tinta: colores.verdeProfundo },
  ],
  hidratacion: [
    { cuerpo: '#FFFDF9', tapa: colores.salvia, tinta: colores.verdeProfundo },
    { cuerpo: colores.salvia, tapa: colores.verdeProfundo, tinta: colores.verdeProfundo },
    { cuerpo: colores.petalo, tapa: '#FFFDF9', tinta: colores.verdeProfundo },
  ],
  proteccion: [
    { cuerpo: colores.melocoton, tapa: colores.verdeProfundo, tinta: colores.verdeProfundo },
    { cuerpo: '#FFFDF9', tapa: colores.melocotonIntenso, tinta: colores.verdeProfundo },
    { cuerpo: colores.salvia, tapa: '#FFFDF9', tinta: colores.verdeProfundo },
  ],
};

export function paletaDe(producto: Producto): PaletaEnvase {
  const numero = Number(producto.id.replace(/\D/g, '')) || 0;
  const opciones = paletas[producto.categoria];
  return opciones[numero % opciones.length] ?? opciones[0];
}

// Fotografías autorizadas por producto. Mientras no existan, las tarjetas usan la ilustración de envase.
// Para activar una foto: añade el archivo en assets/productos y registra aquí
// 'producto-1': require('../../../../assets/productos/producto-1.webp'),
export const fotografias: Partial<Record<string, ImageSource>> = {};
