import { type ClienteSupabase, comprobar } from '@/compartido/infraestructura/cliente-supabase';

import type { LecturasConversacion, ObservadorMensajes, RepositorioConversaciones, RepositorioLecturas, RepositorioMensajes } from '../aplicacion/repositorio-chat';
import type { Mensaje } from '../dominio/conversacion';
import { aConversacion, aMensaje, type FilaConversacion, type FilaMensaje } from './mapeadores-chat-supabase';

const pagina = 200;
type FilaLectura = { participante_id: string; leido_hasta: string };

export function crearChatSupabase(cliente: ClienteSupabase) {
  let secuencia = 0;
  const canal = () => cliente.channel(`cambios-chat-${++secuencia}`);

  async function abrir(clienteId: string, productoId: string | null) {
    const { data, error } = await cliente.rpc('abrir_conversacion', { p_producto: productoId, p_cliente: clienteId });
    comprobar(error);
    return aConversacion(data as FilaConversacion);
  }

  async function verificarConversacion(conversacionId: string, participanteId: string) {
    const { data, error } = await cliente.from('conversaciones').select('cliente_id,vendedor_id').eq('id', conversacionId).maybeSingle();
    comprobar(error);
    if (!data || ![data.cliente_id, data.vendedor_id].includes(participanteId)) throw new Error('Conversación no disponible.');
  }

  // La marca superior fija evita que las inserciones durante la paginación desplacen el historial leído.
  async function listarMensajes(conversacionId: string, participanteId: string) {
    await verificarConversacion(conversacionId, participanteId);
    const marca = await cliente.from('mensajes').select('creado_en')
      .eq('conversacion_id', conversacionId).order('creado_en', { ascending: false }).limit(1).maybeSingle();
    comprobar(marca.error);
    if (!marca.data) return [];
    const historial: Mensaje[] = [];
    for (let inicio = 0; ; inicio += pagina) {
      const { data, error } = await cliente.from('mensajes').select('*')
        .eq('conversacion_id', conversacionId).lte('creado_en', marca.data.creado_en)
        .order('creado_en').order('id').range(inicio, inicio + pagina - 1);
      comprobar(error);
      historial.push(...(data ?? []).map(aMensaje));
      if ((data?.length ?? 0) < pagina) return historial;
    }
  }

  const repositorio: RepositorioConversaciones & RepositorioMensajes & ObservadorMensajes = {
    async listarConversaciones(participanteId) {
      const { data, error } = await cliente.from('conversaciones').select('*');
      comprobar(error);
      return (data ?? []).map(aConversacion).filter(({ clienteId, vendedorId }) => [clienteId, vendedorId].includes(participanteId));
    },
    abrirConversacion: ({ productoId, clienteId }) => abrir(clienteId, productoId),
    abrirConversacionGeneral: (clienteId) => abrir(clienteId, null),
    listarMensajes,
    async enviarMensaje(mensaje) {
      const contenido = mensaje.contenido;
      const { data, error } = await cliente.from('mensajes').insert({
        id: mensaje.id, conversacion_id: mensaje.conversacionId, tipo: contenido.tipo,
        texto: contenido.tipo === 'texto' ? contenido.texto : null,
        referencia: contenido.tipo === 'imagen' ? contenido.referencia : null,
        descripcion: contenido.tipo === 'imagen' ? contenido.descripcion : null,
      }).select('*').single();
      if (error?.code === '23505') {
        const anterior = await cliente.from('mensajes').select('*').eq('id', mensaje.id)
          .eq('conversacion_id', mensaje.conversacionId).eq('autor_id', mensaje.autorId).single();
        comprobar(anterior.error);
        return aMensaje(anterior.data as FilaMensaje);
      }
      comprobar(error);
      return aMensaje(data as FilaMensaje);
    },
    observarMensajes(conversacionId, participanteId, recibir) {
      let vigente = true;
      const vistos = new Set<string>();
      const entregar = (mensaje: Mensaje) => {
        if (vigente && !vistos.has(mensaje.id)) {
          vistos.add(mensaje.id);
          recibir(mensaje);
        }
      };
      const sincronizar = () => void listarMensajes(conversacionId, participanteId)
        .then((historial) => historial.forEach(entregar)).catch(() => {});
      const suscripcion = canal().on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'mensajes', filter: `conversacion_id=eq.${conversacionId}`,
      }, ({ new: fila }) => entregar(aMensaje(fila as FilaMensaje)))
        .subscribe((estado) => { if (estado === 'SUBSCRIBED') sincronizar(); });
      return () => {
        vigente = false;
        void cliente.removeChannel(suscripcion);
      };
    },
  };

  const lecturas: RepositorioLecturas = {
    async listarLecturas(conversacionId, participanteId) {
      await verificarConversacion(conversacionId, participanteId);
      const { data, error } = await cliente.from('lecturas').select('participante_id,leido_hasta').eq('conversacion_id', conversacionId);
      comprobar(error);
      return Object.fromEntries((data ?? []).map((fila: FilaLectura) =>
        [fila.participante_id, new Date(fila.leido_hasta).toISOString()])) as LecturasConversacion;
    },
    async marcarLeida(conversacionId, participanteId, leidoHasta) {
      const { error } = await cliente.rpc('marcar_leida', {
        p_conversacion: conversacionId, p_participante: participanteId, p_hasta: leidoHasta,
      });
      comprobar(error);
    },
    observarLecturas(conversacionId, participanteId, recibir) {
      let vigente = true;
      let revision = 0;
      const actualizar = () => {
        const turno = ++revision;
        void lecturas.listarLecturas(conversacionId, participanteId)
          .then((valor) => { if (vigente && turno === revision) recibir(valor); }).catch(() => {});
      };
      const suscripcion = canal().on('postgres_changes', {
        event: '*', schema: 'public', table: 'lecturas', filter: `conversacion_id=eq.${conversacionId}`,
      }, actualizar).subscribe((estado) => { if (estado === 'SUBSCRIBED') actualizar(); });
      return () => {
        vigente = false;
        void cliente.removeChannel(suscripcion);
      };
    },
  };

  function observarBandeja(actualizar: () => void) {
    let tarea: ReturnType<typeof setTimeout> | undefined;
    const programar = () => {
      clearTimeout(tarea);
      tarea = setTimeout(actualizar, 200);
    };
    const suscripcion = canal()
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversaciones' }, programar)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lecturas' }, programar)
      .subscribe((estado) => { if (estado === 'SUBSCRIBED') programar(); });
    return () => {
      clearTimeout(tarea);
      void cliente.removeChannel(suscripcion);
    };
  }

  return { repositorio, lecturas, observarBandeja };
}
