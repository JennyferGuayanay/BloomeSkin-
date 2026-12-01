export const clavesConsulta = {
  catalogo: ['catalogo'] as const,
  gestion: (vendedorId: string) => ['gestion', vendedorId] as const,
  ficha: (productoId: string) => ['ficha', productoId] as const,
  carritos: ['carrito'] as const,
  carrito: (clienteId: string) => ['carrito', clienteId] as const,
  pedidos: (clienteId: string) => ['pedidos', clienteId] as const,
  favoritos: (clienteId: string) => ['favoritos', clienteId] as const,
  conversaciones: (participanteId: string) => ['conversaciones', participanteId] as const,
  // Bajo el prefijo de conversaciones: invalidar conversaciones(participanteId) refresca también resúmenes.
  resumenes: (participanteId: string) => ['conversaciones', participanteId, 'resumen'] as const,
  conversacion: (conversacionId: string, participanteId: string) => ['conversaciones', participanteId, 'detalle', conversacionId] as const,
  perfil: (usuarioId: string) => ['perfil', usuarioId] as const,
  mensajes: (conversacionId: string, participanteId: string) => ['mensajes', conversacionId, participanteId] as const,
  imagenChat: (participanteId: string, referencia: string) => ['imagen-chat', participanteId, referencia] as const,
};
