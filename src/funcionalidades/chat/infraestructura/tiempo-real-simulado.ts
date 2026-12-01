import type {
  CanalPresencia,
  EstadoParticipante,
  LecturasConversacion,
  RepositorioConversaciones,
  RepositorioLecturas,
} from '../aplicacion/repositorio-chat';
import type { SimulacionChat } from '../aplicacion/simulacion-chat';

type Observador<T> = (valor: T) => void;

// Presencia, escritura y lecturas en memoria. Supabase Realtime reemplazará este adaptador
// con Presence, Broadcast y una tabla de lecturas protegida por RLS.
export function crearTiempoRealSimulado(conversaciones: Pick<RepositorioConversaciones, 'listarConversaciones'>) {
  const presencia = new Map<string, Map<string, EstadoParticipante>>();
  const observadoresPresencia = new Map<string, Set<Observador<readonly EstadoParticipante[]>>>();
  const lecturas = new Map<string, Record<string, string>>();
  const observadoresLecturas = new Map<string, Set<Observador<LecturasConversacion>>>();
  let falloEnvio = false;

  async function exigirAcceso(conversacionId: string, participanteId: string) {
    const lista = await conversaciones.listarConversaciones(participanteId);
    if (!lista.some(({ id }) => id === conversacionId)) throw new Error('Conversación no disponible.');
  }

  function estados(conversacionId: string) {
    return Array.from(presencia.get(conversacionId)?.values() ?? [], (estado) => ({ ...estado }));
  }

  function fijarEstado(conversacionId: string, estado: EstadoParticipante) {
    const sala = presencia.get(conversacionId) ?? new Map<string, EstadoParticipante>();
    if (estado.conectado) sala.set(estado.participanteId, estado);
    else sala.delete(estado.participanteId);
    presencia.set(conversacionId, sala);
    for (const recibir of observadoresPresencia.get(conversacionId) ?? []) recibir(estados(conversacionId));
  }

  function suscribir<T>(mapa: Map<string, Set<Observador<T>>>, clave: string, recibir: Observador<T>) {
    const conjunto = mapa.get(clave) ?? new Set<Observador<T>>();
    conjunto.add(recibir);
    mapa.set(clave, conjunto);
    return () => {
      conjunto.delete(recibir);
      if (!conjunto.size && mapa.get(clave) === conjunto) mapa.delete(clave);
    };
  }

  const canal: CanalPresencia = {
    observarPresencia(conversacionId, participanteId, recibir) {
      const cancelar = suscribir(observadoresPresencia, conversacionId, recibir);
      fijarEstado(conversacionId, { participanteId, conectado: true, escribiendo: false });
      return () => {
        cancelar();
        fijarEstado(conversacionId, { participanteId, conectado: false, escribiendo: false });
      };
    },
    anunciarEscritura(conversacionId, participanteId, escribiendo) {
      const actual = presencia.get(conversacionId)?.get(participanteId);
      if (!actual || actual.escribiendo === escribiendo) return;
      fijarEstado(conversacionId, { ...actual, escribiendo });
    },
  };

  const repositorioLecturas: RepositorioLecturas = {
    async listarLecturas(conversacionId, participanteId) {
      await exigirAcceso(conversacionId, participanteId);
      return { ...lecturas.get(conversacionId) };
    },
    async marcarLeida(conversacionId, participanteId, leidoHasta) {
      await exigirAcceso(conversacionId, participanteId);
      const actuales = lecturas.get(conversacionId) ?? {};
      // Las lecturas solo avanzan.
      if ((actuales[participanteId] ?? '') >= leidoHasta) return;
      const siguientes = { ...actuales, [participanteId]: leidoHasta };
      lecturas.set(conversacionId, siguientes);
      for (const recibir of observadoresLecturas.get(conversacionId) ?? []) recibir({ ...siguientes });
    },
    // Sin comprobación síncrona en memoria; en Supabase la suscripción la filtra RLS.
    observarLecturas(conversacionId, _participanteId, recibir) {
      return suscribir(observadoresLecturas, conversacionId, recibir);
    },
  };

  const simulacion: SimulacionChat = {
    simularContraparte(conversacionId, participanteId, { conectado, escribiendo }) {
      fijarEstado(conversacionId, { participanteId, conectado, escribiendo: conectado && escribiendo });
    },
    cambiarFalloEnvio(activo) {
      falloEnvio = activo;
    },
    falloEnvioActivo: () => falloEnvio,
  };

  return { canal, lecturas: repositorioLecturas, simulacion };
}
