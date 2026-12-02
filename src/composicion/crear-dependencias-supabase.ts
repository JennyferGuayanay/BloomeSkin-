import type { ClienteSupabase } from '@/compartido/infraestructura/cliente-supabase';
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
import { crearPersistenciaCola } from '@/funcionalidades/chat/infraestructura/cola-local';
import { crearSelectorImagenesExpo } from '@/funcionalidades/chat/infraestructura/selector-imagenes-expo';
import { crearCompras } from '@/funcionalidades/compras/aplicacion/compras';
import { crearRepositoriosComprasSupabase } from '@/funcionalidades/compras/infraestructura/compras-supabase';
import { crearEvaluacionPiel } from '@/funcionalidades/cuestionario/aplicacion/evaluar-piel';
import { crearResultadosSupabase } from '@/funcionalidades/cuestionario/infraestructura/resultados-supabase';
import { crearPerfiles } from '@/funcionalidades/perfil/aplicacion/perfiles';
import { crearPerfilesSupabase } from '@/funcionalidades/perfil/infraestructura/perfiles-supabase';
import { crearProveedorChat } from './crear-proveedor-chat';

export function crearDependenciasSupabase(cliente: ClienteSupabase) {
  const repositorioCatalogo = crearCatalogoSupabase(cliente);
  const fichas = crearFichasSupabase(cliente);
  const catalogo = crearConsultaPublica(repositorioCatalogo, fichas);
  const conexion = crearConexionExpo();
  const { repositorio: chat, lecturas, observarBandeja, adjuntos, presencia, nombreDe, reiniciarSesion, completarProductos } =
    crearProveedorChat(cliente, conexion);
  const autenticacion = crearAutenticacionSupabase(cliente);
  const autenticacionPersistente = reiniciarSesion ? {
    ...autenticacion,
    async cerrarSesion() {
      await reiniciarSesion();
      await autenticacion.cerrarSesion();
    },
    observarSesion(cambiar: Parameters<typeof autenticacion.observarSesion>[0]) {
      return autenticacion.observarSesion((sesion) => {
        if (!sesion) void reiniciarSesion();
        cambiar(sesion);
      });
    },
  } : autenticacion;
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
        conversaciones: chat, mensajes: chat, lecturas,
        catalogo: completarProductos ? { listar: async () => completarProductos(await repositorioCatalogo.listar()) } : repositorioCatalogo,
        nombreDe,
      }),
      presencia,
      lecturas, adjuntos, selectorImagenes: crearSelectorImagenesExpo(),
      simulacion: null,
      cola: crearColaChat(crearPersistenciaCola(), chat, adjuntos, conexion),
      observarBandeja,
    },
  };
}
