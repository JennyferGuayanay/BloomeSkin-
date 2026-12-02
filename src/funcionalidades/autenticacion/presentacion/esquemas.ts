import { z } from 'zod';
import { limitesPerfil } from '@/funcionalidades/perfil/dominio/perfil';

const correo = z.string().trim().min(1, 'Escribe tu correo.').pipe(z.email('Revisa el formato del correo.'));

export const esquemaAcceso = z.object({
  correo,
  clave: z.string().min(1, 'Escribe tu contraseña.'),
});

export const esquemaRegistro = z.object({
  nombre: z.string().trim().min(1, 'Escribe tu nombre.').max(limitesPerfil.nombre),
  correo,
  clave: z.string().min(8, 'Usa al menos ocho caracteres.'),
  confirmacion: z.string().min(1, 'Repite tu contraseña.'),
}).refine((datos) => datos.clave === datos.confirmacion, {
  message: 'Las contraseñas no coinciden.',
  path: ['confirmacion'],
});

export const esquemaRecuperacion = z.object({ correo });

// Fortaleza orientativa: longitud, mezcla de mayúsculas y minúsculas, números y símbolos.
export function fortalezaClave(clave: string): 0 | 1 | 2 | 3 {
  if (clave.length < 8) return clave.length === 0 ? 0 : 1;
  const variedad = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((patron) => patron.test(clave)).length;
  return variedad >= 3 && clave.length >= 10 ? 3 : variedad >= 2 ? 2 : 1;
}

export function mensajeError(error: unknown) {
  return error instanceof Error ? error.message : 'No se pudo completar la solicitud.';
}
