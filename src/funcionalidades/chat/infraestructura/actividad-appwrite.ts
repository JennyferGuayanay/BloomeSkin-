import { randomUUID } from 'expo-crypto';
import { Query } from 'react-native-appwrite';

import type { MonitorConexion } from '@/compartido/aplicacion/monitor-conexion';
import type { CanalPresencia, EstadoParticipante } from '../aplicacion/repositorio-chat';
import { canalFilas, listarFilas } from './chat-appwrite';
import type { FilaActividadAppwrite } from './mapeadores-chat-appwrite';
import type { PuenteAppwrite } from './puente-appwrite';
import type { RealtimeChatAppwrite } from './realtime-appwrite';

export function crearActividadAppwrite(puente: PuenteAppwrite, realtime: RealtimeChatAppwrite, red: MonitorConexion): CanalPresencia {
  const activos = new Map<string, (escribiendo: boolean) => void>();
  const clave = (conversacionId: string, participanteId: string) => `${conversacionId}/${participanteId}`;

  return {
    observarPresencia(conversacionId, participanteId, recibir) {
      const dispositivo = randomUUID();
      const id = clave(conversacionId, participanteId);
      let vigente = true;
      let revision = 0;
      let escritura = false;
      let enviando = Promise.resolve<unknown>(undefined);
      let filas: readonly FilaActividadAppwrite[] = [];
      let expirar: ReturnType<typeof setTimeout> | undefined;

      function publicar(activo: boolean, escribiendo: boolean) {
        enviando = enviando.then(() => {
          if (activo && !vigente) return;
          return puente.ordenar('actividad', { conversacionId, dispositivo, activo, escribiendo }, participanteId);
        }).catch(() => {});
      }

      function proyectar() {
        clearTimeout(expirar);
        if (!vigente) return;
        const ahora = Date.now();
        const estados = new Map<string, EstadoParticipante>();
        let siguiente = Infinity;
        for (const fila of filas) {
          const vence = Date.parse(fila.vence);
          const escribeHasta = Date.parse(fila.escribeHasta);
          if (vence <= ahora) continue;
          const escribiendo = escribeHasta > ahora;
          const anterior = estados.get(fila.participanteId);
          estados.set(fila.participanteId, {
            participanteId: fila.participanteId, conectado: true, escribiendo: escribiendo || !!anterior?.escribiendo,
          });
          siguiente = Math.min(siguiente, vence, escribiendo ? escribeHasta : Infinity);
        }
        recibir([...estados.values()]);
        if (Number.isFinite(siguiente)) expirar = setTimeout(proyectar, siguiente - ahora + 20);
      }

      const actualizar = () => {
        const turno = ++revision;
        void realtime.obtener(participanteId).then(({ tablas }) => listarFilas<FilaActividadAppwrite>(tablas, 'actividad', [
          Query.equal('conversacionId', conversacionId), Query.greaterThan('vence', new Date().toISOString()), Query.orderAsc('vence'),
        ])).then((actuales) => {
          if (!vigente || turno !== revision) return;
          filas = actuales;
          proyectar();
        }).catch(() => {});
      };
      const cambio = (escribiendo: boolean) => {
        escritura = escribiendo;
        publicar(true, escribiendo);
      };
      activos.set(id, cambio);
      const cancelar = realtime.observar<FilaActividadAppwrite>([canalFilas('actividad')], participanteId,
        ({ payload }) => { if (payload.conversacionId === conversacionId) actualizar(); }, actualizar);
      const cancelarRed = red.observar((conectado) => {
        if (conectado) { publicar(true, escritura); actualizar(); }
        else { revision++; filas = []; proyectar(); }
      });
      const latido = setInterval(() => publicar(true, escritura), 15_000);
      publicar(true, false);
      return () => {
        vigente = false;
        if (activos.get(id) === cambio) activos.delete(id);
        clearTimeout(expirar);
        clearInterval(latido);
        cancelar();
        cancelarRed();
        publicar(false, false);
      };
    },
    anunciarEscritura(conversacionId, participanteId, escribiendo) {
      activos.get(clave(conversacionId, participanteId))?.(escribiendo);
    },
  };
}
