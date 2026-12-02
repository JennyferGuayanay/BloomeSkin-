import { Client, Realtime, type RealtimeSubscription, TablesDB } from 'react-native-appwrite';

import type { MonitorConexion } from '@/compartido/aplicacion/monitor-conexion';

import type { PuenteAppwrite } from './puente-appwrite';

type Configuracion = { endpoint: string; proyecto: string; plataforma: string };
type Contexto = {
  usuarioId: string;
  sesionId: string;
  vence: number;
  tablas: TablesDB;
  realtime: Realtime;
  alReconectar: Set<() => void>;
};

export function crearRealtimeAppwrite(config: Configuracion, puente: PuenteAppwrite, red: MonitorConexion) {
  let vigente: Contexto | null = null;
  let enCurso: { usuarioId: string; promesa: Promise<Contexto> } | null = null;
  let revision = 0;

  async function cerrar(contexto: Contexto) {
    contexto.alReconectar.clear();
    await Promise.allSettled([
      contexto.realtime.disconnect(),
      puente.ordenar('revocar', { sesionId: contexto.sesionId }, contexto.usuarioId),
    ]);
  }

  async function reiniciar() {
    revision++;
    const anterior = vigente;
    vigente = null;
    enCurso = null;
    if (anterior) await cerrar(anterior);
  }

  async function obtener(esperado?: string): Promise<Contexto> {
    const identidad = await puente.identidad(esperado);
    if ((vigente && vigente.usuarioId !== identidad.id) || (enCurso && enCurso.usuarioId !== identidad.id)) void reiniciar();
    if (vigente && vigente.vence > Date.now() + 60_000) return vigente;
    if (enCurso) return enCurso.promesa;
    const turno = revision;
    const promesa = (async () => {
      const sesion = await puente.emitir(identidad);
      if (sesion.usuarioId !== identidad.id || !sesion.sesionId || !sesion.jwt || !(Date.parse(sesion.vence) > Date.now())) {
        throw new Error('Appwrite no devolvió una sesión válida.');
      }
      const cliente = new Client().setEndpoint(config.endpoint).setProject(config.proyecto).setPlatform(config.plataforma).setJWT(sesion.jwt);
      const realtime = new Realtime(cliente);
      const alReconectar = new Set<() => void>();
      const contexto: Contexto = {
        usuarioId: identidad.id, sesionId: sesion.sesionId, vence: Date.parse(sesion.vence),
        tablas: new TablesDB(cliente), realtime, alReconectar,
      };
      try {
        await puente.identidad(identidad.id);
        if (turno !== revision) throw new Error('La cuenta cambió durante la conexión.');
      } catch (error) {
        void cerrar(contexto);
        throw error;
      }
      realtime.onOpen(() => { for (const actualizar of alReconectar) actualizar(); });
      realtime.onError((_, codigo) => { if (codigo === 401 || codigo === 1008) contexto.vence = 0; });
      const anterior = vigente;
      vigente = contexto;
      if (anterior) void cerrar(anterior);
      return contexto;
    })();
    enCurso = { usuarioId: identidad.id, promesa };
    try { return await promesa; }
    finally { if (enCurso?.promesa === promesa) enCurso = null; }
  }

  function observar<T>(
    canales: string[], participanteId: string | undefined,
    recibir: (evento: { payload: T }) => void, reconciliar: () => void,
  ) {
    let activo = true;
    let ocupada = false;
    let contexto: Contexto | undefined;
    let identidad = participanteId;
    let suscripcion: RealtimeSubscription | undefined;
    let temporizador: ReturnType<typeof setTimeout> | undefined;

    const actualizar = () => {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => { if (activo) reconciliar(); }, 300);
    };

    async function conectar() {
      if (!activo || ocupada) return;
      ocupada = true;
      try {
        const destino = await obtener(identidad);
        if (!activo || (destino === contexto && suscripcion)) return;
        identidad = destino.usuarioId;
        contexto?.alReconectar.delete(actualizar);
        await suscripcion?.unsubscribe().catch(() => {});
        if (!activo) return;
        contexto = destino;
        suscripcion = undefined;
        destino.alReconectar.add(actualizar);
        const nueva = await destino.realtime.subscribe<T>(canales, (evento) => {
          if (activo && destino === vigente) recibir(evento);
        });
        if (!activo) await nueva.unsubscribe();
        else {
          suscripcion = nueva;
          actualizar();
        }
      } catch {
        // El siguiente intento de red o temporizador recupera la suscripción.
      } finally { ocupada = false; }
    }

    const cancelarRed = red.observar((conectado) => {
      if (conectado) { void conectar(); actualizar(); }
    });
    const reintento = setInterval(() => void conectar(), 10_000);
    void conectar();
    return () => {
      activo = false;
      clearInterval(reintento);
      clearTimeout(temporizador);
      cancelarRed();
      contexto?.alReconectar.delete(actualizar);
      void suscripcion?.unsubscribe().catch(() => {});
    };
  }

  return { obtener, observar, reiniciar };
}

export type RealtimeChatAppwrite = ReturnType<typeof crearRealtimeAppwrite>;
