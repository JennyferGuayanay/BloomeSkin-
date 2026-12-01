import { limitesPerfil, type Perfil, perfilVacio } from '../dominio/perfil';

export interface RepositorioPerfiles {
  obtener(usuarioId: string): Promise<Perfil | null>;
  guardar(perfil: Perfil): Promise<void>;
}

export function crearPerfiles(repositorio: RepositorioPerfiles) {
  return {
    async obtener(usuarioId: string) {
      return (await repositorio.obtener(usuarioId)) ?? perfilVacio(usuarioId);
    },
    // Solo la propia cuenta edita su perfil. El servidor deberá aplicar la misma regla.
    async guardar(usuarioId: string, perfil: Perfil) {
      if (!usuarioId || perfil.usuarioId !== usuarioId) throw new Error('Solo puedes editar tu propio perfil.');
      const nombre = perfil.nombre.trim();
      const telefono = perfil.telefono.trim();
      const biografia = perfil.biografia.trim();
      if (!nombre) throw new Error('Escribe tu nombre.');
      if (nombre.length > limitesPerfil.nombre) throw new Error(`Usa como máximo ${limitesPerfil.nombre} caracteres en el nombre.`);
      if (telefono && !/^\+?[\d\s-]{7,20}$/.test(telefono)) throw new Error('Revisa el formato del teléfono.');
      if (biografia.length > limitesPerfil.biografia) throw new Error(`Usa como máximo ${limitesPerfil.biografia} caracteres en la descripción.`);
      const limpio: Perfil = { ...perfil, nombre, telefono, biografia };
      await repositorio.guardar(limpio);
      return limpio;
    },
  };
}

export type ServicioPerfiles = ReturnType<typeof crearPerfiles>;
