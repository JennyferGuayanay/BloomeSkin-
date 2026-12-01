import { type ClienteSupabase, comprobar } from '@/compartido/infraestructura/cliente-supabase';

import type { RepositorioPerfiles } from '../aplicacion/perfiles';
import type { Perfil } from '../dominio/perfil';

type FilaPerfil = { usuario_id: string; nombre: string; telefono: string; biografia: string; tipo_piel: Perfil['tipoPiel']; avatar: string | null };

function aPerfil(fila: FilaPerfil, avatarUri?: string): Perfil {
  return {
    usuarioId: fila.usuario_id, nombre: fila.nombre, telefono: fila.telefono,
    biografia: fila.biografia, tipoPiel: fila.tipo_piel, avatarUri,
  };
}

export function crearPerfilesSupabase(cliente: ClienteSupabase): RepositorioPerfiles {
  return {
    async obtener(usuarioId) {
      const { data, error } = await cliente.from('perfiles')
        .select('usuario_id,nombre,telefono,biografia,tipo_piel,avatar').eq('usuario_id', usuarioId).maybeSingle();
      comprobar(error);
      if (!data) return null;
      const fila = data as FilaPerfil;
      if (!fila.avatar) return aPerfil(fila);
      const firma = await cliente.storage.from('perfiles').createSignedUrl(fila.avatar, 900);
      return aPerfil(fila, firma.data?.signedUrl);
    },
    async guardar(perfil) {
      const { error } = await cliente.from('perfiles').update({
        nombre: perfil.nombre, telefono: perfil.telefono, biografia: perfil.biografia, tipo_piel: perfil.tipoPiel,
      }).eq('usuario_id', perfil.usuarioId).select('usuario_id').single();
      comprobar(error);
    },
  };
}
