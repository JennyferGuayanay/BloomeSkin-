import { crearAutenticacionSimulada } from './autenticacion-simulada';

describe('Autenticación simulada', () => {
  it('conserva los roles de las cuentas preaprovisionadas y rechaza una clave incorrecta', async () => {
    const repositorio = crearAutenticacionSimulada();
    await expect(repositorio.iniciarSesion({ correo: ' VENDEDOR@DEMO.TEST ', clave: 'bloomedemo' }))
      .resolves.toEqual({ id: 'vendedor-demo', correo: 'vendedor@demo.test', rol: 'vendedor' });
    await expect(repositorio.iniciarSesion({ correo: 'cliente@demo.test', clave: 'incorrecta' })).rejects.toThrow();
  });

  it('crea cuentas públicas de cliente y evita duplicados con diferencias de mayúsculas', async () => {
    const repositorio = crearAutenticacionSimulada();
    const credenciales = { correo: 'persona@demo.test', clave: 'bloomedemo', nombre: 'Ana' };
    const sesion = await repositorio.registrarCliente(credenciales);
    expect(sesion?.rol).toBe('cliente');
    await expect(repositorio.iniciarSesion(credenciales)).resolves.toEqual(sesion);
    await expect(repositorio.registrarCliente({ ...credenciales, correo: ' PERSONA@DEMO.TEST ' })).rejects.toThrow();
  });

  it('acepta una solicitud de recuperación con independencia de la existencia de la cuenta', async () => {
    const repositorio = crearAutenticacionSimulada();
    await expect(repositorio.solicitarRecuperacion('cliente@demo.test')).resolves.toBeUndefined();
    await expect(repositorio.solicitarRecuperacion('desconocido@demo.test')).resolves.toBeUndefined();
  });
});
