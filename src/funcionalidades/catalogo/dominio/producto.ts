import type { TipoPiel } from '@/funcionalidades/cuestionario/dominio/tipo-piel';

export type Producto = Readonly<{
  id: string;
  nombre: string;
  marca: string;
  vendedorId: string;
  categoria: 'limpieza' | 'tratamiento' | 'hidratacion' | 'proteccion';
  precioCentavos: number;
  tiposPiel: readonly TipoPiel[];
  activo: boolean;
  fotoUri?: string;
}>;
