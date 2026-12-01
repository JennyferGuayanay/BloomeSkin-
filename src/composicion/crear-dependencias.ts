import { crearAutenticacionSimulada } from '@/funcionalidades/autenticacion/infraestructura/autenticacion-simulada';
import { crearFavoritos } from '@/funcionalidades/catalogo/aplicacion/favoritos';
import { crearConsultaPublica, crearGestionVendedor } from '@/funcionalidades/catalogo/aplicacion/publicacion-catalogo';
import { crearCatalogoSimulado } from '@/funcionalidades/catalogo/infraestructura/catalogo-simulado';
import { crearFavoritosSimulados } from '@/funcionalidades/catalogo/infraestructura/favoritos-simulados';
import { crearFichasSimuladas } from '@/funcionalidades/catalogo/infraestructura/fichas-simuladas';
import { crearConsultaProducto } from '@/funcionalidades/chat/aplicacion/iniciar-consulta';
import { crearChatSimulado } from '@/funcionalidades/chat/infraestructura/chat-simulado';
import { crearCompras } from '@/funcionalidades/compras/aplicacion/compras';
import { crearCarritoSimulado } from '@/funcionalidades/compras/infraestructura/carrito-simulado';
import { crearPedidosSimulados } from '@/funcionalidades/compras/infraestructura/pedidos-simulados';
import { crearEvaluacionPiel } from '@/funcionalidades/cuestionario/aplicacion/evaluar-piel';

export function crearDependencias() {
  const repositorioCatalogo = crearCatalogoSimulado();
  const fichas = crearFichasSimuladas();
  const catalogo = crearConsultaPublica(repositorioCatalogo, fichas);
  const chat = crearChatSimulado();
  return {
    autenticacion: crearAutenticacionSimulada(),
    catalogo,
    gestionVendedor: crearGestionVendedor(repositorioCatalogo, fichas),
    favoritos: crearFavoritos(crearFavoritosSimulados(), catalogo),
    compras: crearCompras(crearCarritoSimulado(), crearPedidosSimulados(), repositorioCatalogo),
    evaluarPiel: crearEvaluacionPiel(catalogo),
    chat: {
      listarConversaciones: chat.listarConversaciones,
      listarMensajes: chat.listarMensajes,
      enviarMensaje: chat.enviarMensaje,
      observarMensajes: chat.observarMensajes,
      iniciarConsulta: crearConsultaProducto(catalogo, chat),
    },
  };
}

export type Dependencias = ReturnType<typeof crearDependencias>;
