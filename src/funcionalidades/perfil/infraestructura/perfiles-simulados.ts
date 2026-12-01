import type { RepositorioPerfiles } from '../aplicacion/perfiles';
import type { Perfil } from '../dominio/perfil';

// Perfiles de las cuentas de demostración. Datos ficticios del prototipo.
const iniciales: readonly Perfil[] = [
  { usuarioId: 'cliente-demo', nombre: 'Cliente demo', telefono: '', biografia: '', tipoPiel: null },
  {
    usuarioId: 'vendedor-demo',
    nombre: 'Tienda demo Bloomé',
    telefono: '',
    biografia: 'Cuenta de demostración que publica el catálogo inicial.',
    tipoPiel: null,
  },
];

export function crearPerfilesSimulados(): RepositorioPerfiles {
  const perfiles = new Map(iniciales.map((perfil) => [perfil.usuarioId, perfil]));
  return {
    async obtener(usuarioId) {
      const perfil = perfiles.get(usuarioId);
      return perfil ? { ...perfil } : null;
    },
    async guardar(perfil) {
      perfiles.set(perfil.usuarioId, { ...perfil });
    },
  };
}
