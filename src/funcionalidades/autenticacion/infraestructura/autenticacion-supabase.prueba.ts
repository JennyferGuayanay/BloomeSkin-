import type { ClienteSupabase } from '@/compartido/infraestructura/cliente-supabase';

import { crearAutenticacionSupabase } from './autenticacion-supabase';

jest.mock('expo-linking', () => ({ createURL: (ruta: string) => `bloomeskin://${ruta}` }));

jest.mock('@/compartido/infraestructura/almacen-sesion', () => {
  const valores = new Map<string, string>();
  return { almacenSesion: {
    getItem: (clave: string) => valores.get(clave) ?? null,
    setItem: (clave: string, valor: string) => { valores.set(clave, valor); },
    removeItem: (clave: string) => { valores.delete(clave); },
  } };
});

jest.mock('@/compartido/infraestructura/cliente-supabase', () => ({
  comprobar(error: { message: string } | null) { if (error) throw new Error(error.message); },
}));

function prepararCliente(redirectType: string | null) {
  const usuario = { id: 'usuario-1', email: 'persona@example.invalid', user_metadata: { rol: 'vendedor' } };
  const auth = {
    exchangeCodeForSession: jest.fn().mockResolvedValue({ data: { redirectType }, error: null }),
    getSession: jest.fn().mockResolvedValue({ data: { session: {} }, error: null }),
    getUser: jest.fn().mockResolvedValue({ data: { user: usuario }, error: null }),
    signInWithPassword: jest.fn().mockResolvedValue({ error: null }),
    signUp: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
    signOut: jest.fn().mockResolvedValue({ error: null }),
    updateUser: jest.fn().mockResolvedValue({ error: null }),
  };
  const consulta = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: { rol: 'cliente' }, error: null }),
  };
  const cliente = { auth, from: jest.fn().mockReturnValue(consulta) } as unknown as ClienteSupabase;
  return { cliente, auth, adaptador: crearAutenticacionSupabase(cliente) };
}

describe('Adaptador de autenticación Supabase con transporte simulado', () => {
  it('envía el nombre al registro incluso si la cuenta requiere confirmar el correo', async () => {
    const { adaptador, auth } = prepararCliente(null);
    await expect(adaptador.registrarCliente({
      nombre: '  Ana María  ', correo: 'ana@example.invalid', clave: 'clave-prueba',
    })).resolves.toBeNull();
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'ana@example.invalid', password: 'clave-prueba',
      options: { data: { nombre: 'Ana María' }, emailRedirectTo: expect.any(String) },
    });
  });

  it('valida el rol del perfil y descarta el rol de los metadatos públicos', async () => {
    const { adaptador } = prepararCliente(null);
    await expect(adaptador.iniciarSesion({ correo: 'persona@example.invalid', clave: 'clave-prueba' }))
      .resolves.toMatchObject({ rol: 'cliente' });
  });

  it('excluye la sesión de recuperación del acceso normal incluso al reiniciar el adaptador', async () => {
    const { adaptador, auth, cliente } = prepararCliente('recovery');
    await adaptador.prepararRecuperacion('codigo', 'flujo');
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith('codigo', { flowId: 'flujo' });
    await expect(crearAutenticacionSupabase(cliente).restaurarSesion()).resolves.toBeNull();
    await adaptador.restablecerClave('nueva-clave');
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'nueva-clave' });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('rechaza un enlace de confirmación en la ruta de recuperación', async () => {
    const { adaptador, auth } = prepararCliente(null);
    await expect(adaptador.prepararRecuperacion('codigo')).rejects.toThrow('recuperación');
    await expect(adaptador.restablecerClave('otra-clave')).rejects.toThrow('recuperación');
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
});
