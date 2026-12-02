import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { useDependencias, useSesion } from '@/composicion/proveedores';
import type { EstadoParticipante, ImagenLocal, LecturasConversacion } from '../aplicacion/repositorio-chat';
import type { PendienteChat } from '../aplicacion/cola-chat';
import type { ContenidoMensaje, Mensaje } from '../dominio/conversacion';

export type EstadoEntrega = 'pendiente' | 'enviado' | 'leido' | 'error';
export type MensajeVista = Readonly<{
  mensaje: Mensaje;
  propio: boolean;
  estado: EstadoEntrega;
  // URI local de una imagen que aún no se subió (pendiente o con error).
  imagenLocal?: ImagenLocal;
  error?: string;
}>;

type Local = Readonly<{ mensaje: Mensaje; estado: 'pendiente' | 'error'; imagenLocal?: ImagenLocal; error?: string }>;

const sinMensajes: readonly Mensaje[] = [];

function nuevoId(autorId: string) {
  return `${autorId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function insertar(lista: readonly Mensaje[] | undefined, mensaje: Mensaje) {
  const actual = lista ?? [];
  return actual.some(({ id }) => id === mensaje.id) ? actual : [...actual, mensaje];
}

// Lógica de una conversación: historial, envío con cola local y reintento idempotente,
// presencia, escritura y lecturas. La pantalla solo presenta este estado.
export function useConversacion(conversacionId: string) {
  const { chat, conexion } = useDependencias();
  const { sesion } = useSesion();
  const consultas = useQueryClient();
  const enFoco = useIsFocused();
  const participanteId = sesion?.id ?? '';
  const claveMensajes = clavesConsulta.mensajes(conversacionId, participanteId);
  const [locales, cambiarLocales] = useState<ReadonlyMap<string, Local>>(new Map());
  const [pendientes, cambiarPendientes] = useState<readonly PendienteChat[]>([]);
  const [errorCola, cambiarErrorCola] = useState('');
  const [lecturas, cambiarLecturas] = useState<LecturasConversacion>({});
  const [presentes, cambiarPresentes] = useState<readonly EstadoParticipante[]>([]);
  const escritura = useRef<ReturnType<typeof setTimeout>>(undefined);

  const resumen = useQuery({
    queryKey: clavesConsulta.conversacion(conversacionId, participanteId),
    queryFn: () => chat.resumenes.obtener(conversacionId, participanteId),
    enabled: !!participanteId,
    refetchOnMount: 'always',
  });
  const mensajes = useQuery({
    queryKey: claveMensajes,
    queryFn: () => chat.listarMensajes(conversacionId, participanteId),
    enabled: !!participanteId,
  });
  const acceso = mensajes.isSuccess;
  const contraparteId = resumen.data?.contraparte.id ?? '';

  useEffect(() => {
    if (!participanteId || !enFoco || !chat.cola || acceso) return;
    return conexion.observar((conectado) => {
      if (!conectado) return;
      void consultas.invalidateQueries({ queryKey: clavesConsulta.mensajes(conversacionId, participanteId) });
      void consultas.invalidateQueries({ queryKey: clavesConsulta.conversacion(conversacionId, participanteId) });
    });
  }, [acceso, chat.cola, conexion, consultas, conversacionId, enFoco, participanteId]);

  useEffect(() => {
    if (!participanteId || !chat.cola) return;
    return chat.cola.observar(participanteId, conversacionId, cambiarPendientes, () => {
      cambiarErrorCola('No se pudieron recuperar los mensajes pendientes de este dispositivo.');
    });
  }, [chat.cola, conversacionId, participanteId]);

  // Mensajes nuevos en vivo: se insertan en la caché sin volver a pedir el historial.
  useEffect(() => {
    if (!acceso) return;
    return chat.observarMensajes(conversacionId, participanteId, (mensaje) => {
      consultas.setQueryData<readonly Mensaje[]>(claveMensajes, (lista) => insertar(lista, mensaje));
      void consultas.invalidateQueries({ queryKey: clavesConsulta.resumenes(participanteId) });
    });
    // claveMensajes se deriva de conversacionId y participanteId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acceso, chat, consultas, conversacionId, participanteId]);

  // Lecturas persistentes: carga inicial y cambios en vivo.
  useEffect(() => {
    if (!acceso) return;
    let vigente = true;
    chat.lecturas.listarLecturas(conversacionId, participanteId).then((valor) => vigente && cambiarLecturas(valor)).catch(() => {});
    const cancelar = chat.lecturas.observarLecturas(conversacionId, participanteId, cambiarLecturas);
    return () => {
      vigente = false;
      cancelar();
    };
  }, [acceso, chat, conversacionId, participanteId]);

  // Presencia solo mientras la pantalla está enfocada.
  useEffect(() => {
    if (!acceso || !enFoco) return;
    const cancelar = chat.presencia.observarPresencia(conversacionId, participanteId, cambiarPresentes);
    return () => {
      clearTimeout(escritura.current);
      cancelar();
    };
  }, [acceso, chat, conversacionId, enFoco, participanteId]);

  // Marca como leído lo recibido mientras la conversación está a la vista.
  const ultimoAjeno = (mensajes.data ?? sinMensajes)
    .filter(({ autorId }) => autorId !== participanteId)
    .reduce<string>((maximo, { creadoEn }) => (creadoEn > maximo ? creadoEn : maximo), '');
  useEffect(() => {
    if (!acceso || !enFoco || !ultimoAjeno) return;
    let confirmada = false;
    let enviando = false;
    function marcar() {
      if (confirmada || enviando) return;
      enviando = true;
      void chat.lecturas.marcarLeida(conversacionId, participanteId, ultimoAjeno).then(() => {
        confirmada = true;
        return consultas.invalidateQueries({ queryKey: clavesConsulta.resumenes(participanteId) });
      }).catch(() => {}).finally(() => { enviando = false; });
    }
    marcar();
    return conexion.observar((conectado) => { if (conectado) marcar(); });
  }, [acceso, chat, conexion, consultas, conversacionId, enFoco, participanteId, ultimoAjeno]);

  function anunciarEscritura(hayTexto: boolean) {
    if (!acceso) return;
    clearTimeout(escritura.current);
    chat.presencia.anunciarEscritura(conversacionId, participanteId, hayTexto);
    // La señal caduca si se deja de teclear.
    if (hayTexto) escritura.current = setTimeout(() => chat.presencia.anunciarEscritura(conversacionId, participanteId, false), 3000);
  }

  function fijarLocal(id: string, local: Local | null) {
    cambiarLocales((actuales) => {
      const siguientes = new Map(actuales);
      if (local) siguientes.set(id, local);
      else siguientes.delete(id);
      return siguientes;
    });
  }

  async function entregar(mensaje: Mensaje, imagenLocal?: ImagenLocal) {
    fijarLocal(mensaje.id, { mensaje, estado: 'pendiente', imagenLocal });
    try {
      if (chat.cola) {
        await chat.cola.encolar(mensaje, imagenLocal);
        fijarLocal(mensaje.id, null);
        return;
      }
      let definitivo = mensaje;
      if (imagenLocal && mensaje.contenido.tipo === 'imagen' && !mensaje.contenido.referencia) {
        const referencia = await chat.adjuntos.subirImagen(conversacionId, imagenLocal);
        definitivo = { ...mensaje, contenido: { ...mensaje.contenido, referencia } };
      }
      const guardado = await chat.enviarMensaje(definitivo);
      consultas.setQueryData<readonly Mensaje[]>(claveMensajes, (lista) => insertar(lista, guardado));
      fijarLocal(mensaje.id, null);
      void consultas.invalidateQueries({ queryKey: clavesConsulta.resumenes(participanteId) });
    } catch (causa) {
      hapticos.error();
      fijarLocal(mensaje.id, {
        mensaje, estado: 'error', imagenLocal, error: causa instanceof Error ? causa.message : 'No se pudo enviar.',
      });
    }
  }

  function enviar(contenido: ContenidoMensaje, imagenLocal?: ImagenLocal) {
    hapticos.ligero();
    anunciarEscritura(false);
    void entregar({
      id: nuevoId(participanteId),
      conversacionId,
      autorId: participanteId,
      creadoEn: new Date().toISOString(),
      contenido,
    }, imagenLocal);
  }

  // Reintento con el mismo identificador: el repositorio es idempotente por id.
  function reintentar(id: string) {
    const local = locales.get(id);
    if (local) void entregar(local.mensaje, local.imagenLocal);
    else void chat.cola?.reintentar(participanteId, id).catch(() => cambiarErrorCola('No se pudo reintentar el mensaje.'));
  }

  function descartar(id: string) {
    fijarLocal(id, null);
    void chat.cola?.descartar(participanteId, id).catch(() => cambiarErrorCola('No se pudo descartar el mensaje.'));
  }

  const confirmados = new Set((mensajes.data ?? sinMensajes).map(({ id }) => id));
  const visibles = new Map(locales);
  for (const pendiente of pendientes) {
    const { mensaje, imagenLocal, error } = pendiente;
    if (mensaje.autorId === participanteId && mensaje.conversacionId === conversacionId && !confirmados.has(mensaje.id)) {
      visibles.set(mensaje.id, { mensaje, imagenLocal, error, estado: error ? 'error' : 'pendiente' });
    }
  }
  const servidor = (mensajes.data ?? sinMensajes).filter(({ id }) => !visibles.has(id));
  const leidoPorContraparte = lecturas[contraparteId] ?? '';
  const vista: MensajeVista[] = [
    ...servidor.map((mensaje): MensajeVista => {
      const propio = mensaje.autorId === participanteId;
      return { mensaje, propio, estado: propio && leidoPorContraparte >= mensaje.creadoEn ? 'leido' : 'enviado' };
    }),
    ...Array.from(visibles.values(), ({ mensaje, estado, imagenLocal, error }): MensajeVista => ({
      mensaje, propio: true, estado, imagenLocal, error,
    })),
  ].sort((a, b) => a.mensaje.creadoEn.localeCompare(b.mensaje.creadoEn));

  const otro = presentes.find(({ participanteId: id }) => id === contraparteId);

  return {
    participanteId,
    resumen,
    mensajes,
    vista,
    contraparteConectada: !!otro?.conectado,
    contraparteEscribiendo: !!otro?.escribiendo,
    enviar,
    reintentar,
    descartar,
    anunciarEscritura,
    errorCola,
  };
}
