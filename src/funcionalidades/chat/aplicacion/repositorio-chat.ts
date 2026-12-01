import type { Conversacion, Mensaje } from '../dominio/conversacion';

export interface RepositorioConversaciones {
  listarConversaciones(participanteId: string): Promise<readonly Conversacion[]>;
  abrirConversacion(datos: Omit<Conversacion, 'id'>): Promise<Conversacion>;
}

export interface RepositorioMensajes {
  listarMensajes(conversacionId: string, participanteId: string): Promise<readonly Mensaje[]>;
  enviarMensaje(mensaje: Mensaje): Promise<Mensaje>;
}

export interface ObservadorMensajes {
  observarMensajes(conversacionId: string, participanteId: string, recibir: (mensaje: Mensaje) => void): () => void;
}
