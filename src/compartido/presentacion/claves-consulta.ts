export const clavesConsulta = {
  catalogo: ['catalogo'] as const,
  gestion: (vendedorId: string) => ['gestion', vendedorId] as const,
  ficha: (productoId: string) => ['ficha', productoId] as const,
  carritos: ['carrito'] as const,
  carrito: (clienteId: string) => ['carrito', clienteId] as const,
  pedidos: (clienteId: string) => ['pedidos', clienteId] as const,
  favoritos: (clienteId: string) => ['favoritos', clienteId] as const,
  conversaciones: (participanteId: string) => ['conversaciones', participanteId] as const,
  mensajes: (conversacionId: string, participanteId: string) => ['mensajes', conversacionId, participanteId] as const,
};
