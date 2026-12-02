import * as Enlaces from 'expo-linking';
import { AppState, Platform } from 'react-native';

import { almacenSesion } from '@/compartido/infraestructura/almacen-sesion';
import { type ClienteSupabase, comprobar } from '@/compartido/infraestructura/cliente-supabase';

import type { AutenticacionPersistente, Sesion } from '../aplicacion/repositorio-autenticacion';

export function crearAutenticacionSupabase(cliente: ClienteSupabase): AutenticacionPersistente {
  const marcaRecuperacion = 'bloomeskin.recuperacion';
  let recuperacionActiva = false;

  async function validarSesion(): Promise<Sesion | null> {
    const local = await cliente.auth.getSession();
    comprobar(local.error);
    if (!local.data.session) return null;
    const usuario = await cliente.auth.getUser();
    comprobar(usuario.error);
    if (!usuario.data.user?.email) return null;
    const { id, email } = usuario.data.user;
    const perfil = await cliente.from('perfiles').select('rol').eq('usuario_id', id).single();
    comprobar(perfil.error);
    const rol = perfil.data?.rol;
    if (rol !== 'cliente' && rol !== 'vendedor') throw new Error('No hay un rol autorizado para esta cuenta.');
    return { id, correo: email, rol };
  }

  async function exigirSesion() {
    const sesion = await validarSesion();
    if (!sesion) throw new Error('Inicia sesión para continuar.');
    return sesion;
  }

  async function sesionNormal() {
    if (recuperacionActiva || await almacenSesion.getItem(marcaRecuperacion)) return null;
    const sesion = await validarSesion();
    return recuperacionActiva ? null : sesion;
  }

  return {
    async iniciarSesion({ correo, clave }) {
      const { error } = await cliente.auth.signInWithPassword({ email: correo, password: clave });
      comprobar(error);
      await almacenSesion.removeItem(marcaRecuperacion);
      recuperacionActiva = false;
      return exigirSesion();
    },
    async registrarCliente({ correo, clave, nombre }) {
      const { data, error } = await cliente.auth.signUp({
        email: correo, password: clave,
        options: { emailRedirectTo: Enlaces.createURL('confirmar-correo'), data: { nombre: nombre.trim() } },
      });
      comprobar(error);
      return data.session ? exigirSesion() : null;
    },
    async solicitarRecuperacion(correo) {
      const { error } = await cliente.auth.resetPasswordForEmail(correo, { redirectTo: Enlaces.createURL('restablecer') });
      comprobar(error);
    },
    restaurarSesion: sesionNormal,
    async cerrarSesion() {
      const { error } = await cliente.auth.signOut({ scope: 'local' });
      comprobar(error);
      await almacenSesion.removeItem(marcaRecuperacion);
      recuperacionActiva = false;
    },
    observarSesion(cambiar) {
      let vigente = true;
      let revision = 0;
      const { data } = cliente.auth.onAuthStateChange((evento) => {
        const cerrarAcceso = evento === 'SIGNED_OUT' || evento === 'PASSWORD_RECOVERY';
        if (recuperacionActiva && !cerrarAcceso) return;
        const turno = ++revision;
        setTimeout(() => {
          if (!vigente || turno !== revision) return;
          if (cerrarAcceso) cambiar(null);
          else void sesionNormal().then((sesion) => {
            if (vigente && turno === revision && !recuperacionActiva) cambiar(sesion);
          }).catch(() => {
            if (vigente && turno === revision && evento === 'INITIAL_SESSION') cambiar(null);
          });
        }, 0);
      });
      const actualizar = (estado: string) => {
        if (estado === 'active') void cliente.auth.startAutoRefresh();
        else void cliente.auth.stopAutoRefresh();
      };
      const estado = Platform.OS === 'web' ? null : AppState.addEventListener('change', actualizar);
      if (estado) actualizar(AppState.currentState);
      return () => {
        vigente = false;
        estado?.remove();
        data.subscription.unsubscribe();
        if (estado) void cliente.auth.stopAutoRefresh();
      };
    },
    async prepararRecuperacion(codigo, flujo) {
      recuperacionActiva = true;
      try {
        const anterior = await almacenSesion.getItem(marcaRecuperacion);
        await almacenSesion.setItem(marcaRecuperacion, 'pendiente');
        const { data, error } = await cliente.auth.exchangeCodeForSession(codigo, flujo ? { flowId: flujo } : undefined);
        if (error && !anterior) await almacenSesion.removeItem(marcaRecuperacion);
        comprobar(error);
        if (!('redirectType' in data) || data.redirectType !== 'recovery') {
          await this.cerrarSesion();
          throw new Error('El enlace no corresponde a la recuperación de contraseña.');
        }
      } catch (error) {
        recuperacionActiva = false;
        throw error;
      }
    },
    async restablecerClave(clave) {
      if (!recuperacionActiva) throw new Error('Abre un enlace de recuperación vigente.');
      const { error } = await cliente.auth.updateUser({ password: clave });
      comprobar(error);
      await this.cerrarSesion();
    },
    async confirmarCorreo(codigo, flujo) {
      recuperacionActiva = true;
      try {
        const { data, error } = await cliente.auth.exchangeCodeForSession(codigo, flujo ? { flowId: flujo } : undefined);
        comprobar(error);
        if ('redirectType' in data && data.redirectType === 'recovery') {
          await this.cerrarSesion();
          throw new Error('El enlace corresponde a otro flujo.');
        }
        await almacenSesion.removeItem(marcaRecuperacion);
        return await exigirSesion();
      } finally {
        recuperacionActiva = false;
      }
    },
  };
}
