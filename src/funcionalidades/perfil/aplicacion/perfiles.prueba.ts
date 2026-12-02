import { nombreVisible, perfilVacio } from '../dominio/perfil';
import { crearPerfilesSimulados } from '../infraestructura/perfiles-simulados';
import { crearPerfiles } from './perfiles';

describe('Perfiles', () => {
  it('usa el rol como nombre alternativo para perfiles vacíos o con un UUID guardado', () => {
    expect(nombreVisible(' ', 'cliente')).toBe('Cliente');
    expect(nombreVisible('00000000-0000-4000-8000-000000000001', 'vendedor')).toBe('Vendedor');
    expect(nombreVisible('  Ana María  ', 'cliente')).toBe('Ana María');
  });
  it('devuelve un perfil vacío para cuentas nuevas y guarda datos normalizados', async () => {
    const perfiles = crearPerfiles(crearPerfilesSimulados());
    await expect(perfiles.obtener('cliente-9')).resolves.toEqual(perfilVacio('cliente-9'));

    const guardado = await perfiles.guardar('cliente-9', {
      ...perfilVacio('cliente-9'), nombre: '  Ana  ', telefono: ' +593 99 123 4567 ', tipoPiel: 'mixta',
    });
    expect(guardado).toMatchObject({ nombre: 'Ana', telefono: '+593 99 123 4567', tipoPiel: 'mixta' });
    await expect(perfiles.obtener('cliente-9')).resolves.toEqual(guardado);
  });

  it('solo permite editar el propio perfil y valida los campos', async () => {
    const perfiles = crearPerfiles(crearPerfilesSimulados());
    const base = { ...perfilVacio('cliente-demo'), nombre: 'Cliente' };
    await expect(perfiles.guardar('otra-cuenta', base)).rejects.toThrow('propio perfil');
    await expect(perfiles.guardar('cliente-demo', { ...base, nombre: '   ' })).rejects.toThrow('nombre');
    await expect(perfiles.guardar('cliente-demo', { ...base, telefono: 'abc' })).rejects.toThrow('teléfono');
    await expect(perfiles.guardar('cliente-demo', { ...base, biografia: 'x'.repeat(281) })).rejects.toThrow('máximo');
  });

  it('incluye los perfiles de las cuentas de demostración', async () => {
    const perfiles = crearPerfiles(crearPerfilesSimulados());
    await expect(perfiles.obtener('vendedor-demo')).resolves.toMatchObject({ nombre: 'Tienda demo Bloomé' });
  });
});
