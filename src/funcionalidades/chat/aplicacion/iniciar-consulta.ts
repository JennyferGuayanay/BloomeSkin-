import type { ConsultaPublica } from '@/funcionalidades/catalogo/aplicacion/publicacion-catalogo';

import type { RepositorioConversaciones } from './repositorio-chat';

export function crearConsultaProducto(
  catalogo: Pick<ConsultaPublica, 'exigirPublicado'>,
  conversaciones: Pick<RepositorioConversaciones, 'abrirConversacion'>,
) {
  return async function iniciarConsulta(clienteId: string, productoId: string) {
    if (!clienteId) throw new Error('Inicia sesión como cliente.');
    const producto = await catalogo.exigirPublicado(productoId);
    return conversaciones.abrirConversacion({ clienteId, productoId, vendedorId: producto.vendedorId });
  };
}
