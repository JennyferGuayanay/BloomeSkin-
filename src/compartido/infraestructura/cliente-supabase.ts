import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';

import { almacenSesion } from './almacen-sesion';
import { prepararCriptografiaPkce } from './criptografia-pkce';

export function crearClienteSupabase() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const clave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url && !clave) return null;
  if (!url?.startsWith('https://') || !clave?.startsWith('sb_publishable_')) {
    throw new Error('La configuración de Supabase requiere URL HTTPS y una clave publicable.');
  }
  prepararCriptografiaPkce();
  return createClient(url, clave, {
    auth: { storage: almacenSesion, flowType: 'pkce', detectSessionInUrl: false },
  });
}

export type ClienteSupabase = NonNullable<ReturnType<typeof crearClienteSupabase>>;

export function comprobar(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}
