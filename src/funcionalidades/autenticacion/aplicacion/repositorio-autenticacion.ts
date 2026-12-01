export type Rol = 'cliente' | 'vendedor';
export type Sesion = Readonly<{ id: string; correo: string; rol: Rol }>;
export type Credenciales = Readonly<{ correo: string; clave: string }>;

export interface RepositorioAutenticacion {
  iniciarSesion(credenciales: Credenciales): Promise<Sesion>;
  registrarCliente(credenciales: Credenciales): Promise<Sesion | null>;
  solicitarRecuperacion(correo: string): Promise<void>;
}

export interface AutenticacionPersistente extends RepositorioAutenticacion {
  restaurarSesion(): Promise<Sesion | null>;
  observarSesion(cambiar: (sesion: Sesion | null) => void): () => void;
  cerrarSesion(): Promise<void>;
  confirmarCorreo(codigo: string, flujo?: string): Promise<Sesion>;
  prepararRecuperacion(codigo: string, flujo?: string): Promise<void>;
  restablecerClave(clave: string): Promise<void>;
}
