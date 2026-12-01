import { type ClienteSupabase, comprobar } from '@/compartido/infraestructura/cliente-supabase';
import type { MonitorConexion } from '@/compartido/aplicacion/monitor-conexion';

import type { CanalPresencia, EstadoParticipante } from '../aplicacion/repositorio-chat';

type FilaActividad = { participante_id: string; escribiendo: boolean };

export function crearActividadSupabase(cliente: ClienteSupabase, monitor: MonitorConexion): CanalPresencia {
  type Cambio = (valor: boolean) => void;
  const activos = new Map<string, Cambio>();
  const clave = (conversacion: string, participante: string) => `${conversacion}/${participante}`;

  return {
    observarPresencia(conversacionId, participanteId, recibir) {
      const conexion = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const id = clave(conversacionId, participanteId);
      let vigente = true;
      let revision = 0;
      let enviando = Promise.resolve();

      function publicar(activo: boolean, escribiendo: boolean) {
        enviando = enviando.then(async () => {
          if (activo && !vigente) return;
          await cliente.rpc('publicar_actividad_chat', {
            p_conversacion: conversacionId, p_participante: participanteId,
            p_conexion: conexion, p_activo: activo, p_escribiendo: escribiendo,
          });
        }).catch(() => {});
      }

      function actualizar() {
        const turno = ++revision;
        void (async () => {
          const { data, error } = await cliente.rpc('leer_actividad_chat', { p_conversacion: conversacionId });
          comprobar(error);
          if (vigente && turno === revision) recibir((data ?? []).map((fila: FilaActividad): EstadoParticipante =>
            ({ participanteId: fila.participante_id, conectado: true, escribiendo: fila.escribiendo })));
        })().catch(() => {});
      }

      const cambio: Cambio = (escribiendo) => publicar(true, escribiendo);
      activos.set(id, cambio);
      const suscripcion = cliente.channel(`actividad-${conexion}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'actividad_chat', filter: `conversacion_id=eq.${conversacionId}` }, actualizar)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'actividad_chat', filter: `conversacion_id=eq.${conversacionId}` }, actualizar)
        .subscribe((estado) => {
          if (estado === 'SUBSCRIBED') {
            publicar(true, false);
            actualizar();
          }
        });
      const red = monitor.observar((conectado) => {
        if (conectado) { publicar(true, false); actualizar(); }
        else recibir([]);
      });
      const latido = setInterval(() => publicar(true, false), 15_000);
      const expirar = setInterval(actualizar, 5_000);
      actualizar();
      return () => {
        vigente = false;
        if (activos.get(id) === cambio) activos.delete(id);
        clearInterval(latido);
        clearInterval(expirar);
        red();
        publicar(false, false);
        void cliente.removeChannel(suscripcion);
      };
    },
    anunciarEscritura(conversacionId, participanteId, escribiendo) {
      activos.get(clave(conversacionId, participanteId))?.(escribiendo);
    },
  };
}
