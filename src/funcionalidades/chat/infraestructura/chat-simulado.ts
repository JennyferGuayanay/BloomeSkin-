import type { ObservadorMensajes, RepositorioConversaciones, RepositorioMensajes } from '../aplicacion/repositorio-chat';
import type { Conversacion, Mensaje } from '../dominio/conversacion';

function copiarMensaje(mensaje: Mensaje): Mensaje {
  return { ...mensaje, contenido: { ...mensaje.contenido } };
}

export function crearChatSimulado(vendedorGeneral = 'vendedor-demo'): RepositorioConversaciones & RepositorioMensajes & ObservadorMensajes {
  const conversaciones: Conversacion[] = [];
  const mensajes = new Map<string, Map<string, Mensaje>>();
  const suscripciones = new Map<string, Set<(mensaje: Mensaje) => void>>();

  function esParticipante(conversacion: Conversacion, participanteId: string) {
    return conversacion.clienteId === participanteId || conversacion.vendedorId === participanteId;
  }

  function exigirAcceso(conversacionId: string, participanteId: string) {
    const conversacion = conversaciones.find(({ id }) => id === conversacionId);
    if (!conversacion || !esParticipante(conversacion, participanteId)) throw new Error('Conversación no disponible.');
  }

  async function abrir(datos: Omit<Conversacion, 'id'>) {
    const existente = conversaciones.find(({ productoId, clienteId, vendedorId }) =>
      productoId === datos.productoId && clienteId === datos.clienteId && vendedorId === datos.vendedorId);
    if (existente) return { ...existente };
    const conversacion = { ...datos, id: `conversacion-${conversaciones.length + 1}` };
    conversaciones.push(conversacion);
    mensajes.set(conversacion.id, new Map());
    return { ...conversacion };
  }

  return {
    async listarConversaciones(participanteId) {
      return conversaciones.filter((conversacion) => esParticipante(conversacion, participanteId))
        .map((conversacion) => ({ ...conversacion }));
    },
    abrirConversacion: abrir,
    async abrirConversacionGeneral(clienteId) {
      if (!clienteId || clienteId === vendedorGeneral) throw new Error('Inicia sesión como cliente.');
      return abrir({ clienteId, productoId: null, vendedorId: vendedorGeneral });
    },
    async listarMensajes(conversacionId, participanteId) {
      exigirAcceso(conversacionId, participanteId);
      return Array.from(mensajes.get(conversacionId)?.values() ?? [], copiarMensaje);
    },
    async enviarMensaje(mensaje) {
      exigirAcceso(mensaje.conversacionId, mensaje.autorId);
      const historial = mensajes.get(mensaje.conversacionId);
      if (!historial) throw new Error('Historial no disponible.');
      const existente = historial.get(mensaje.id);
      if (existente) {
        if (existente.autorId !== mensaje.autorId) throw new Error('Identificador de mensaje en uso.');
        return copiarMensaje(existente);
      }
      const guardado = copiarMensaje(mensaje);
      historial.set(guardado.id, guardado);
      for (const recibir of suscripciones.get(guardado.conversacionId) ?? []) recibir(copiarMensaje(guardado));
      return copiarMensaje(guardado);
    },
    observarMensajes(conversacionId, participanteId, recibir) {
      exigirAcceso(conversacionId, participanteId);
      const observadores = suscripciones.get(conversacionId) ?? new Set();
      const notificar = (mensaje: Mensaje) => recibir(mensaje);
      observadores.add(notificar);
      suscripciones.set(conversacionId, observadores);
      return () => {
        observadores.delete(notificar);
        if (!observadores.size && suscripciones.get(conversacionId) === observadores) {
          suscripciones.delete(conversacionId);
        }
      };
    },
  };
}
