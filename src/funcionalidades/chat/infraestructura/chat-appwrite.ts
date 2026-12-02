import { Channel, type Models, Query, type TablesDB } from 'react-native-appwrite';

import type { Producto } from '@/funcionalidades/catalogo/dominio/producto';
import type { ObservadorMensajes, RepositorioConversaciones, RepositorioLecturas, RepositorioMensajes } from '../aplicacion/repositorio-chat';
import type { Mensaje } from '../dominio/conversacion';
import {
  aConversacionAppwrite, aMensajeAppwrite, type FilaConversacionAppwrite, type FilaLecturaAppwrite, type FilaMensajeAppwrite,
} from './mapeadores-chat-appwrite';
import type { PuenteAppwrite } from './puente-appwrite';
import type { RealtimeChatAppwrite } from './realtime-appwrite';

export const baseChatAppwrite = 'bloomeskin-chat';
const pagina = 100;
export const canalFilas = (tabla: string) => Channel.tablesdb(baseChatAppwrite).table(tabla).row().toString();

export async function listarFilas<T extends Models.Row>(tablas: TablesDB, tabla: string, filtros: string[]) {
  const filas: T[] = [];
  let cursor: string | undefined;
  do {
    const consultas = [...filtros, Query.limit(pagina)];
    if (cursor) consultas.push(Query.cursorAfter(cursor));
    const respuesta: Models.RowList<T> = await tablas.listRows<T>({ databaseId: baseChatAppwrite, tableId: tabla, queries: consultas });
    filas.push(...respuesta.rows);
    cursor = respuesta.rows.length === pagina ? respuesta.rows.at(-1)?.$id : undefined;
  } while (cursor);
  return filas;
}

export function crearChatAppwrite(puente: PuenteAppwrite, realtime: RealtimeChatAppwrite) {
  async function abrir(productoId: string | null, clienteId: string) {
    return aConversacionAppwrite(await puente.ordenar<FilaConversacionAppwrite>('abrir', { productoId }, clienteId));
  }

  async function exigirConversacion(conversacionId: string, participanteId: string) {
    const { tablas } = await realtime.obtener(participanteId);
    const fila = await tablas.getRow<FilaConversacionAppwrite>({
      databaseId: baseChatAppwrite, tableId: 'conversaciones', rowId: conversacionId,
    }).catch(() => null);
    if (!fila || ![fila.clienteId, fila.vendedorId].includes(participanteId)) throw new Error('Conversación no disponible.');
    return { tablas, fila };
  }

  async function listarMensajes(conversacionId: string, participanteId: string) {
    const { tablas } = await exigirConversacion(conversacionId, participanteId);
    return (await listarFilas<FilaMensajeAppwrite>(tablas, 'mensajes', [
      Query.equal('conversacionId', conversacionId), Query.orderAsc('creadoEn'),
    ])).map(aMensajeAppwrite);
  }

  const repositorio: RepositorioConversaciones & RepositorioMensajes & ObservadorMensajes = {
    async listarConversaciones(participanteId) {
      const { tablas } = await realtime.obtener(participanteId);
      const [cliente, vendedor] = await Promise.all(['clienteId', 'vendedorId'].map((campo) =>
        listarFilas<FilaConversacionAppwrite>(tablas, 'conversaciones', [Query.equal(campo, participanteId), Query.orderAsc('$id')])));
      return [...cliente, ...vendedor].map(aConversacionAppwrite);
    },
    abrirConversacion: ({ productoId, clienteId }) => abrir(productoId, clienteId),
    abrirConversacionGeneral: (clienteId) => abrir(null, clienteId),
    listarMensajes,
    async enviarMensaje({ id, conversacionId, autorId, contenido }) {
      const fila = await puente.ordenar<FilaMensajeAppwrite>('mensaje', { id, conversacionId, ...contenido }, autorId);
      return aMensajeAppwrite(fila);
    },
    observarMensajes(conversacionId, participanteId, recibir) {
      let vigente = true;
      const vistos = new Set<string>();
      const entregar = (mensaje: Mensaje) => {
        if (!vigente || vistos.has(mensaje.id)) return;
        vistos.add(mensaje.id);
        recibir(mensaje);
      };
      const cancelar = realtime.observar<FilaMensajeAppwrite>([canalFilas('mensajes')], participanteId, ({ payload }) => {
        if (payload.conversacionId === conversacionId) entregar(aMensajeAppwrite(payload));
      }, () => void listarMensajes(conversacionId, participanteId).then((mensajes) => mensajes.forEach(entregar)).catch(() => {}));
      return () => { vigente = false; cancelar(); };
    },
  };

  const lecturas: RepositorioLecturas = {
    async listarLecturas(conversacionId, participanteId) {
      const { tablas, fila } = await exigirConversacion(conversacionId, participanteId);
      const lecturas = await Promise.all([fila.clienteId, fila.vendedorId].map(async (id) => {
        const resultado = await tablas.listRows<FilaLecturaAppwrite>({
          databaseId: baseChatAppwrite, tableId: 'lecturas',
          queries: [Query.equal('conversacionId', conversacionId), Query.equal('participanteId', id), Query.orderDesc('leidoHasta'), Query.limit(1)],
        });
        return resultado.rows[0];
      }));
      return Object.fromEntries(lecturas.filter(Boolean).map((lectura) =>
        [lectura.participanteId, new Date(lectura.leidoHasta).toISOString()]));
    },
    async marcarLeida(conversacionId, participanteId, leidoHasta) {
      await puente.ordenar('lectura', { conversacionId, leidoHasta }, participanteId);
    },
    observarLecturas(conversacionId, participanteId, recibir) {
      let vigente = true;
      let revision = 0;
      const actualizar = () => {
        const turno = ++revision;
        void lecturas.listarLecturas(conversacionId, participanteId)
          .then((valor) => { if (vigente && turno === revision) recibir(valor); }).catch(() => {});
      };
      const cancelar = realtime.observar<FilaLecturaAppwrite>([canalFilas('lecturas')], participanteId,
        ({ payload }) => { if (payload.conversacionId === conversacionId) actualizar(); }, actualizar);
      return () => { vigente = false; cancelar(); };
    },
  };

  function observarBandeja(actualizar: () => void) {
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const programar = () => {
      clearTimeout(temporizador);
      temporizador = setTimeout(actualizar, 200);
    };
    const cancelar = realtime.observar(['conversaciones', 'mensajes', 'lecturas'].map(canalFilas), undefined, programar, programar);
    return () => { clearTimeout(temporizador); cancelar(); };
  }

  return {
    repositorio, lecturas, observarBandeja,
    nombreDe: (usuarioId: string) => puente.ordenar<string>('nombre', { usuarioId }),
    async completarProductos(productos: readonly Producto[]) {
      const ocultos = await puente.ordenar<readonly Producto[]>('productos-consultados', {
        publicados: productos.map(({ id }) => id),
      }).catch(() => []);
      return [...productos, ...ocultos];
    },
  };
}
