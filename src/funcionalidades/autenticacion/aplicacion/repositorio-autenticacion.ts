export type Rol = 'cliente' | 'vendedor';
export type Sesion = Readonly<{ id: string; correo: string; rol: Rol }>;
export type Credenciales = Readonly<{ correo: string; clave: string }>;

export interface RepositorioAutenticacion {
  iniciarSesion(credenciales: Credenciales): Promise<Sesion>;
  registrarCliente(credenciales: Credenciales): Promise<Sesion>;
  solicitarRecuperacion(correo: string): Promise<void>;
}
