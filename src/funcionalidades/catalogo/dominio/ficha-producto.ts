// Contenido editorial del detalle. Se consulta aparte para mantener ligero el listado.
export type FichaProducto = Readonly<{
  productoId: string;
  descripcion: string;
  ingredientes: readonly string[];
  modoUso: string;
  contenido: string;
}>;
