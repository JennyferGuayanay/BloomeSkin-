import type { ClienteSupabase } from '@/compartido/infraestructura/cliente-supabase';
import { comprobar } from '@/compartido/infraestructura/cliente-supabase';
import { crearConexionExpo } from '@/compartido/infraestructura/conexion-expo';
import { crearMultimediaSupabase } from '@/compartido/infraestructura/multimedia-supabase';
import { crearAutenticacionSupabase } from '@/funcionalidades/autenticacion/infraestructura/autenticacion-supabase';
import { crearFavoritos } from '@/funcionalidades/catalogo/aplicacion/favoritos';
import { crearConsultaPublica, crearGestionVendedor } from '@/funcionalidades/catalogo/aplicacion/publicacion-catalogo';
import { crearCatalogoSupabase, crearFichasSupabase } from '@/funcionalidades/catalogo/infraestructura/catalogo-supabase';
import { crearFavoritosSupabase } from '@/funcionalidades/catalogo/infraestructura/favoritos-supabase';
import { crearColaChat } from '@/funcionalidades/chat/aplicacion/cola-chat';
import { crearConsultaProducto } from '@/funcionalidades/chat/aplicacion/iniciar-consulta';
import { crearResumenConversaciones } from '@/funcionalidades/chat/aplicacion/resumir-conversaciones';
import { crearActividadSupabase } from '@/funcionalidades/chat/infraestructura/actividad-supabase';
import { crearAdjuntosSupabase } from '@/funcionalidades/chat/infraestructura/adjuntos-supabase';
import { crearChatSupabase } from '@/funcionalidades/chat/infraestructura/chat-supabase';
import { crearPersistenciaCola } from '@/funcionalidades/chat/infraestructura/cola-local';
import { crearSelectorImagenesExpo } from '@/funcionalidades/chat/infraestructura/selector-imagenes-expo';
import { crearCompras } from '@/funcionalidades/compras/aplicacion/compras';
import { crearRepositoriosComprasSupabase } from '@/funcionalidades/compras/infraestructura/compras-supabase';
import { crearEvaluacionPiel } from '@/funcionalidades/cuestionario/aplicacion/evaluar-piel';
import { crearResultadosSupabase } from '@/funcionalidades/cuestionario/infraestructura/resultados-supabase';
import { crearPerfiles } from '@/funcionalidades/perfil/aplicacion/perfiles';
import { crearPerfilesSupabase } from '@/funcionalidades/perfil/infraestructura/perfiles-supabase';

export function crearDependenciasSupabase(cliente: ClienteSupabase) {
  const repositorioCatalogo = crearCatalogoSupabase(cliente);
  const fichas = crearFichasSupabase(cliente);
  const catalogo = crearConsultaPublica(repositorioCatalogo, fichas);
  const conexion = crearConexionExpo();
  const { repositorio: chat, lecturas, observarBandeja } = crearChatSupabase(cliente);
  const adjuntos = crearAdjuntosSupabase(cliente);
  const autenticacionPersistente = crearAutenticacionSupabase(cliente);
  const { carrito, pedidos, transacciones } = crearRepositoriosComprasSupabase(cliente);

  return {
    autenticacion: autenticacionPersistente,
    autenticacionPersistente,
    multimedia: crearMultimediaSupabase(cliente),
    catalogo,
    gestionVendedor: crearGestionVendedor(repositorioCatalogo, fichas),
    favoritos: crearFavoritos(crearFavoritosSupabase(cliente), catalogo),
    compras: crearCompras(carrito, pedidos, repositorioCatalogo, transacciones),
    evaluarPiel: crearEvaluacionPiel(catalogo),
    resultadosPiel: crearResultadosSupabase(cliente),
    perfiles: crearPerfiles(crearPerfilesSupabase(cliente)),
    conexion,
    chat: {
      listarConversaciones: chat.listarConversaciones,
      listarMensajes: chat.listarMensajes,
      enviarMensaje: chat.enviarMensaje,
      observarMensajes: chat.observarMensajes,
      iniciarConsulta: crearConsultaProducto(catalogo, chat),
      iniciarConversacionGeneral: chat.abrirConversacionGeneral,
      resumenes: crearResumenConversaciones({
        conversaciones: chat, mensajes: chat, lecturas, catalogo: repositorioCatalogo,
        async nombreDe(usuarioId) {
          const { data, error } = await cliente.rpc('nombre_contraparte', { p_usuario: usuarioId });
          comprobar(error);
          return typeof data === 'string' ? data : '';
        },
      }),
      presencia: crearActividadSupabase(cliente, conexion),
      lecturas, adjuntos, selectorImagenes: crearSelectorImagenesExpo(),
      simulacion: null,
      cola: crearColaChat(crearPersistenciaCola(), chat, adjuntos, conexion),
      observarBandeja,
    },
  };
}
