import { crearChatSimulado } from '../infraestructura/chat-simulado';
import { probarContratoChat } from './escenarios-contrato-chat';

probarContratoChat('repositorio simulado', () => {
  const chat = crearChatSimulado('vendedor-1');
  return {
    cliente: chat, vendedor: chat, tercero: chat,
    datos: { productoId: 'producto-1', clienteId: 'cliente-1', vendedorId: 'vendedor-1' },
    otroProducto: 'producto-2',
    terceroId: 'otro',
    idMensaje: (orden) => `mensaje-${orden}`,
    prepararImagen: async () => 'imagenes/producto-1.png',
  };
});
