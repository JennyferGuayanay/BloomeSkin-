export type Conversacion = Readonly<{
  id: string;
  productoId: string | null;
  clienteId: string;
  vendedorId: string;
}>;

export type ContenidoMensaje =
  | Readonly<{ tipo: 'texto'; texto: string }>
  | Readonly<{ tipo: 'imagen'; referencia: string; descripcion?: string }>;

export type Mensaje = Readonly<{
  id: string;
  conversacionId: string;
  autorId: string;
  creadoEn: string;
  contenido: ContenidoMensaje;
}>;
