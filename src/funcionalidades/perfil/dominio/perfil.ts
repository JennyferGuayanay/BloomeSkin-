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

export function nombreVisible(nombre: string | undefined, rol: 'cliente' | 'vendedor' | undefined) {
  const texto = nombre?.trim();
  if (texto && !/^[0-9a-f]{8}[- ](?:[0-9a-f]{4}[- ]){3}[0-9a-f]{12}$/i.test(texto)) return texto;
  if (rol === 'vendedor') return 'Vendedor';
  return rol === 'cliente' ? 'Cliente' : 'Usuario';
}
