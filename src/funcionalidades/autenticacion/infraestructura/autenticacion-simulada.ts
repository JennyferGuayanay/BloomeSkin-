import type { Credenciales, RepositorioAutenticacion, Sesion } from '../aplicacion/repositorio-autenticacion';

type Cuenta = Sesion & { clave: string };

function aSesion({ id, correo, rol }: Cuenta): Sesion {
  return { id, correo, rol };
}

export function crearAutenticacionSimulada(): RepositorioAutenticacion {
  const cuentas = new Map<string, Cuenta>([
    ['cliente@demo.test', { id: 'cliente-demo', correo: 'cliente@demo.test', rol: 'cliente', clave: 'bloomedemo' }],
    ['vendedor@demo.test', { id: 'vendedor-demo', correo: 'vendedor@demo.test', rol: 'vendedor', clave: 'bloomedemo' }],
  ]);
  let siguienteId = 1;

  return {
    async iniciarSesion({ correo, clave }) {
      const cuenta = cuentas.get(correo.trim().toLowerCase());
      if (!cuenta || cuenta.clave !== clave) throw new Error('Correo o contraseña incorrectos.');
      return aSesion(cuenta);
    },
    async registrarCliente({ correo, clave }: Credenciales) {
      const correoNormalizado = correo.trim().toLowerCase();
      if (cuentas.has(correoNormalizado)) throw new Error('Ya existe una cuenta con este correo.');
      const cuenta: Cuenta = {
        id: `cliente-${siguienteId++}`, correo: correoNormalizado, rol: 'cliente', clave,
      };
      cuentas.set(correoNormalizado, cuenta);
      return aSesion(cuenta);
    },
    async solicitarRecuperacion() {
      // La simulación responde de forma uniforme y no envía correos.
    },
  };
}
