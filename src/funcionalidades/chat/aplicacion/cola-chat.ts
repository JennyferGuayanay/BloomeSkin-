import type { MonitorConexion } from '@/compartido/aplicacion/monitor-conexion';

import type { Mensaje } from '../dominio/conversacion';
import type { AlmacenAdjuntos, ImagenLocal, RepositorioMensajes } from './repositorio-chat';

export type PendienteChat = Readonly<{
  mensaje: Mensaje;
  imagenLocal?: ImagenLocal;
  intentos: number;
  siguiente: number;
  error?: string;
}>;

export interface PersistenciaColaChat {
  listar(autorId: string): Promise<readonly PendienteChat[]>;
  guardar(pendiente: PendienteChat): Promise<void>;
  quitar(autorId: string, id: string): Promise<void>;
  conservarImagen(imagen: ImagenLocal, id: string): Promise<ImagenLocal>;
  borrarImagen(imagen: ImagenLocal): Promise<void>;
}

export function crearColaChat(
  persistencia: PersistenciaColaChat,
  repositorio: Pick<RepositorioMensajes, 'enviarMensaje'>,
  adjuntos: Pick<AlmacenAdjuntos, 'subirImagen'>,
  red: MonitorConexion,
) {
  type Activacion = { autorId: string; enviado: (mensaje: Mensaje) => void };
  const oyentes = new Set<{ autorId: string; recibir: (lista: readonly PendienteChat[]) => void }>();
  let activacion: Activacion | null = null;
  let ocupado: Promise<void> | null = null;
  let enVuelo: string | null = null;
  let volverAProcesar = false;
  let forzarPendientes = false;

  async function notificar(autorId: string) {
    const lista = await persistencia.listar(autorId);
    for (const oyente of oyentes) {
      if (oyente.autorId === autorId) oyente.recibir(lista);
    }
  }

  async function quitar(autorId: string, pendiente: PendienteChat) {
    await persistencia.quitar(autorId, pendiente.mensaje.id);
    if (pendiente.imagenLocal) await persistencia.borrarImagen(pendiente.imagenLocal).catch(() => {});
  }

  function procesar(forzar = false): Promise<void> {
    if (ocupado) {
      volverAProcesar = true;
      forzarPendientes ||= forzar;
      return ocupado;
    }
    const actual = activacion;
    if (!actual) return Promise.resolve();
    const { autorId } = actual;
    ocupado = (async () => {
      if (!await red.estaConectado()) return;
      for (const { mensaje: candidato } of await persistencia.listar(autorId)) {
        if (activacion !== actual) return;
        const pendiente = (await persistencia.listar(autorId)).find(({ mensaje }) => mensaje.id === candidato.id);
        if (activacion !== actual) return;
        if (!pendiente) continue;
        if (!forzar && pendiente.siguiente > Date.now()) continue;
        enVuelo = pendiente.mensaje.id;
        let mensaje = pendiente.mensaje;
        try {
          if (mensaje.contenido.tipo === 'imagen' && pendiente.imagenLocal && !mensaje.contenido.referencia) {
            const referencia = await adjuntos.subirImagen(mensaje.conversacionId, pendiente.imagenLocal, mensaje);
            mensaje = { ...mensaje, contenido: { ...mensaje.contenido, referencia } };
            await persistencia.guardar({ ...pendiente, mensaje });
          }
          if (activacion !== actual) return;
          const guardado = await repositorio.enviarMensaje(mensaje);
          await quitar(autorId, pendiente);
          if (activacion === actual) actual.enviado(guardado);
        } catch (causa) {
          const intentos = pendiente.intentos + 1;
          await persistencia.guardar({
            ...pendiente, mensaje, intentos,
            siguiente: Date.now() + Math.min(60_000, 1000 * 2 ** Math.min(intentos, 6)),
            error: causa instanceof Error ? causa.message : 'No se pudo enviar.',
          });
        } finally {
          enVuelo = null;
          await notificar(autorId);
        }
      }
    })().finally(() => {
      ocupado = null;
      if (volverAProcesar) {
        const priorizar = forzarPendientes;
        volverAProcesar = false;
        forzarPendientes = false;
        void procesar(priorizar).catch(() => {});
      }
    });
    return ocupado;
  }

  return {
    activar(autorId: string, enviado: Activacion['enviado']) {
      const actual = { autorId, enviado };
      activacion = actual;
      const intentar = (forzar = false) => void procesar(forzar).catch(() => {});
      let conectadoAntes: boolean | undefined;
      const cancelar = red.observar((conectado) => {
        if (conectado && !conectadoAntes) intentar(true);
        conectadoAntes = conectado;
      });
      const temporizador = setInterval(intentar, 3_000);
      intentar(true);
      return () => {
        if (activacion === actual) activacion = null;
        cancelar();
        clearInterval(temporizador);
      };
    },
    observar(autorId: string, conversacionId: string, recibir: (lista: readonly PendienteChat[]) => void, alFallar: (error: unknown) => void) {
      const oyente = { autorId, recibir: (lista: readonly PendienteChat[]) =>
        recibir(lista.filter(({ mensaje }) => mensaje.conversacionId === conversacionId)) };
      oyentes.add(oyente);
      void notificar(autorId).catch((error) => { if (oyentes.has(oyente)) alFallar(error); });
      return () => { oyentes.delete(oyente); };
    },
    async encolar(mensaje: Mensaje, imagen?: ImagenLocal) {
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(mensaje.id)) throw new Error('Identificador de mensaje inválido.');
      const imagenLocal = imagen ? await persistencia.conservarImagen(imagen, mensaje.id) : undefined;
      try {
        await persistencia.guardar({ mensaje, imagenLocal, intentos: 0, siguiente: 0 });
      } catch (error) {
        if (imagenLocal) await persistencia.borrarImagen(imagenLocal).catch(() => {});
        throw error;
      }
      await notificar(mensaje.autorId);
      void procesar().catch(() => {});
    },
    async reintentar(autorId: string, id: string) {
      if (id === enVuelo) return;
      const pendiente = (await persistencia.listar(autorId)).find(({ mensaje }) => mensaje.id === id);
      if (!pendiente || id === enVuelo) return;
      await persistencia.guardar({ ...pendiente, siguiente: 0, error: undefined });
      await notificar(autorId);
      void procesar().catch(() => {});
    },
    async descartar(autorId: string, id: string) {
      if (id === enVuelo) return;
      const pendiente = (await persistencia.listar(autorId)).find(({ mensaje }) => mensaje.id === id);
      if (!pendiente || id === enVuelo) return;
      await quitar(autorId, pendiente);
      await notificar(autorId);
    },
  };
}

export type ColaChat = ReturnType<typeof crearColaChat>;
