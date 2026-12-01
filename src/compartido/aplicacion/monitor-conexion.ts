export interface MonitorConexion {
  // true cuando el dispositivo tiene una red con acceso a Internet confirmado o desconocido.
  estaConectado(): Promise<boolean>;
  observar(recibir: (conectado: boolean) => void): () => void;
}
