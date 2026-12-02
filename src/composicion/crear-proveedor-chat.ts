import { Platform } from 'react-native';

import type { MonitorConexion } from '@/compartido/aplicacion/monitor-conexion';
import { type ClienteSupabase, comprobar } from '@/compartido/infraestructura/cliente-supabase';
import { crearActividadAppwrite } from '@/funcionalidades/chat/infraestructura/actividad-appwrite';
import { crearActividadSupabase } from '@/funcionalidades/chat/infraestructura/actividad-supabase';
import { crearAdjuntosAppwrite } from '@/funcionalidades/chat/infraestructura/adjuntos-appwrite';
import { crearAdjuntosSupabase } from '@/funcionalidades/chat/infraestructura/adjuntos-supabase';
import { crearChatAppwrite } from '@/funcionalidades/chat/infraestructura/chat-appwrite';
import { crearChatSupabase } from '@/funcionalidades/chat/infraestructura/chat-supabase';
import { crearPuenteAppwrite } from '@/funcionalidades/chat/infraestructura/puente-appwrite';
import { crearRealtimeAppwrite } from '@/funcionalidades/chat/infraestructura/realtime-appwrite';

export function crearProveedorChat(cliente: ClienteSupabase, red: MonitorConexion) {
  const proveedor = process.env.EXPO_PUBLIC_PROVEEDOR_CHAT || 'supabase';
  if (proveedor === 'supabase') {
    return {
      ...crearChatSupabase(cliente), presencia: crearActividadSupabase(cliente, red), adjuntos: crearAdjuntosSupabase(cliente),
      reiniciarSesion: undefined,
      completarProductos: undefined,
      async nombreDe(usuarioId: string) {
        const { data, error } = await cliente.rpc('nombre_contraparte', { p_usuario: usuarioId });
        comprobar(error);
        return typeof data === 'string' ? data : '';
      },
    };
  }
  if (proveedor !== 'appwrite') throw new Error('EXPO_PUBLIC_PROVEEDOR_CHAT debe ser supabase o appwrite.');
  const endpoint = process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT?.replace(/\/$/, '');
  const proyecto = process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID;
  const origen = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
  const clavePublica = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!endpoint?.startsWith('https://') || !endpoint.endsWith('/v1') || !proyecto || !origen || !clavePublica) {
    throw new Error('Falta configurar el endpoint HTTPS /v1 y el proyecto de Appwrite o el acceso a Supabase.');
  }
  const puente = crearPuenteAppwrite(cliente, origen, clavePublica);
  const plataforma = Platform.OS === 'web' ? globalThis.location?.hostname ?? 'localhost' : 'com.bloomeskin.app';
  const realtime = crearRealtimeAppwrite({ endpoint, proyecto, plataforma }, puente, red);
  return {
    ...crearChatAppwrite(puente, realtime),
    presencia: crearActividadAppwrite(puente, realtime, red),
    adjuntos: crearAdjuntosAppwrite(puente),
    reiniciarSesion: realtime.reiniciar,
  };
}
