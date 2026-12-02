import { fetch } from 'expo/fetch';

import type { ClienteSupabase } from '@/compartido/infraestructura/cliente-supabase';

export type IdentidadPuente = { id: string; token: string };
type SesionAppwrite = { usuarioId: string; sesionId: string; jwt: string; vence: string };

export function crearPuenteAppwrite(supabase: ClienteSupabase, url: string, clavePublica: string) {
  async function identidad(esperado?: string): Promise<IdentidadPuente> {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session || (esperado && esperado !== data.session.user.id)) {
      throw new Error('Inicia sesión para continuar.');
    }
    return { id: data.session.user.id, token: data.session.access_token };
  }

  async function peticion(
    metodo: 'POST' | 'GET' | 'PUT', sesion: IdentidadPuente,
    { referencia, tipo, cuerpo }: { referencia?: string; tipo?: string; cuerpo?: string | Uint8Array<ArrayBuffer> } = {},
  ) {
    const destino = new URL(`${url}/functions/v1/chat-appwrite`);
    if (referencia) destino.searchParams.set('referencia', referencia);
    const controlador = new AbortController();
    const tiempo = setTimeout(() => controlador.abort(), 20_000);
    const respuesta = await fetch(destino.toString(), {
      method: metodo, headers: {
        Authorization: `Bearer ${sesion.token}`, apikey: clavePublica,
        ...(tipo ? { 'Content-Type': tipo } : {}),
      }, body: cuerpo, signal: controlador.signal,
    }).finally(() => clearTimeout(tiempo));
    if (!respuesta.ok) {
      const detalle = await respuesta.json().catch(() => null);
      throw new Error(typeof detalle?.mensaje === 'string' ? detalle.mensaje : 'El servicio de chat no está disponible.');
    }
    return respuesta;
  }

  async function ordenar<T>(accion: string, datos: object, sesion: IdentidadPuente): Promise<T> {
    return (await peticion('POST', sesion, { tipo: 'application/json', cuerpo: JSON.stringify({ ...datos, accion }) })).json();
  }

  return {
    identidad,
    emitir: (sesion: IdentidadPuente) => ordenar<SesionAppwrite>('sesion', {}, sesion),
    async ordenar<T>(accion: string, datos: object, esperado?: string) {
      return ordenar<T>(accion, datos, await identidad(esperado));
    },
    async subir(referencia: string, bytes: ArrayBuffer, tipo: string, esperado: string) {
      const respuesta = await peticion('PUT', await identidad(esperado), { referencia, tipo, cuerpo: new Uint8Array(bytes) });
      return respuesta.json() as Promise<string>;
    },
    async descargar(referencia: string) {
      return peticion('GET', await identidad(), { referencia });
    },
  };
}

export type PuenteAppwrite = ReturnType<typeof crearPuenteAppwrite>;
