import type { TipoPiel } from '@/funcionalidades/cuestionario/dominio/tipo-piel';

export type Perfil = Readonly<{
  usuarioId: string;
  nombre: string;
  telefono: string;
  biografia: string;
  tipoPiel: TipoPiel | null;
  avatarUri?: string;
}>;

export const limitesPerfil = { nombre: 60, telefono: 20, biografia: 280 } as const;

export function perfilVacio(usuarioId: string): Perfil {
  return { usuarioId, nombre: '', telefono: '', biografia: '', tipoPiel: null };
}

// Nombre visible cuando la persona aún no completó su perfil: «cliente-demo» → «Cliente demo».
export function nombreProvisional(usuarioId: string) {
  const texto = usuarioId.replace(/[-_.]+/g, ' ').trim();
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : 'Usuario';
}
