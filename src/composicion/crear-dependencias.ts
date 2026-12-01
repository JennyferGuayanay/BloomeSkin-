import { crearConexionExpo } from '@/compartido/infraestructura/conexion-expo';
import { crearAutenticacionSimulada } from '@/funcionalidades/autenticacion/infraestructura/autenticacion-simulada';
import { crearFavoritos } from '@/funcionalidades/catalogo/aplicacion/favoritos';
import { crearConsultaPublica, crearGestionVendedor } from '@/funcionalidades/catalogo/aplicacion/publicacion-catalogo';
import { crearCatalogoSimulado } from '@/funcionalidades/catalogo/infraestructura/catalogo-simulado';
import { crearFavoritosSimulados } from '@/funcionalidades/catalogo/infraestructura/favoritos-simulados';
import { crearFichasSimuladas } from '@/funcionalidades/catalogo/infraestructura/fichas-simuladas';
import { crearConsultaProducto } from '@/funcionalidades/chat/aplicacion/iniciar-consulta';
import { crearResumenConversaciones } from '@/funcionalidades/chat/aplicacion/resumir-conversaciones';
import { crearChatSimulado } from '@/funcionalidades/chat/infraestructura/chat-simulado';
import { crearAdjuntosSimulados, crearEnvioConRed } from '@/funcionalidades/chat/infraestructura/red-simulada';
import { crearSelectorImagenesExpo } from '@/funcionalidades/chat/infraestructura/selector-imagenes-expo';
import { crearTiempoRealSimulado } from '@/funcionalidades/chat/infraestructura/tiempo-real-simulado';
import { crearCompras } from '@/funcionalidades/compras/aplicacion/compras';
import { crearCarritoSimulado } from '@/funcionalidades/compras/infraestructura/carrito-simulado';
import { crearPedidosSimulados } from '@/funcionalidades/compras/infraestructura/pedidos-simulados';
import { crearEvaluacionPiel } from '@/funcionalidades/cuestionario/aplicacion/evaluar-piel';
import { crearPerfiles } from '@/funcionalidades/perfil/aplicacion/perfiles';
import { crearPerfilesSimulados } from '@/funcionalidades/perfil/infraestructura/perfiles-simulados';

export function crearDependencias() {
  const repositorioCatalogo = crearCatalogoSimulado();
  const fichas = crearFichasSimuladas();
  const catalogo = crearConsultaPublica(repositorioCatalogo, fichas);
  const chat = crearChatSimulado();
  // Reales: estado de red y selector del sistema. Simulados: datos, envío, presencia y lecturas.
  const conexion = crearConexionExpo();
  const tiempoReal = crearTiempoRealSimulado(chat);
  const perfiles = crearPerfiles(crearPerfilesSimulados());
  return {
    autenticacion: crearAutenticacionSimulada(),
    catalogo,
    gestionVendedor: crearGestionVendedor(repositorioCatalogo, fichas),
    favoritos: crearFavoritos(crearFavoritosSimulados(), catalogo),
    compras: crearCompras(crearCarritoSimulado(), crearPedidosSimulados(), repositorioCatalogo),
    evaluarPiel: crearEvaluacionPiel(catalogo),
    perfiles,
    conexion,
    chat: {
      listarConversaciones: chat.listarConversaciones,
      listarMensajes: chat.listarMensajes,
      enviarMensaje: crearEnvioConRed(chat, conexion, tiempoReal.simulacion).enviarMensaje,
      observarMensajes: chat.observarMensajes,
      iniciarConsulta: crearConsultaProducto(catalogo, chat),
      resumenes: crearResumenConversaciones({
        conversaciones: chat,
        mensajes: chat,
        lecturas: tiempoReal.lecturas,
        catalogo: repositorioCatalogo,
        nombreDe: async (usuarioId) => (await perfiles.obtener(usuarioId)).nombre,
      }),
      presencia: tiempoReal.canal,
      lecturas: tiempoReal.lecturas,
      adjuntos: crearAdjuntosSimulados(conexion),
      selectorImagenes: crearSelectorImagenesExpo(),
      // null cuando la composición use proveedores reales.
      simulacion: tiempoReal.simulacion as typeof tiempoReal.simulacion | null,
    },
  };
}

export type Dependencias = ReturnType<typeof crearDependencias>;
