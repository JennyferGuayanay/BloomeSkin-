import { crearAutenticacionSimulada } from '@/funcionalidades/autenticacion/infraestructura/autenticacion-simulada';
import { crearCatalogoSimulado } from '@/funcionalidades/catalogo/infraestructura/catalogo-simulado';
import { crearChatSimulado } from '@/funcionalidades/chat/infraestructura/chat-simulado';
import { crearPedidosSimulados } from '@/funcionalidades/compras/infraestructura/pedidos-simulados';

export function crearDependencias() {
  return {
    autenticacion: crearAutenticacionSimulada(),
    catalogo: crearCatalogoSimulado(),
    chat: crearChatSimulado(),
    pedidos: crearPedidosSimulados(),
  };
}

export type Dependencias = ReturnType<typeof crearDependencias>;
