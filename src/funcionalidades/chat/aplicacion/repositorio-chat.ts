import type { Conversacion, Mensaje } from '../dominio/conversacion';

export interface RepositorioConversaciones {
  listarConversaciones(participanteId: string): Promise<readonly Conversacion[]>;
  abrirConversacion(datos: Omit<Conversacion, 'id' | 'productoId'> & { productoId: string }): Promise<Conversacion>;
  abrirConversacionGeneral(clienteId: string): Promise<Conversacion>;
}

export interface RepositorioMensajes {
  listarMensajes(conversacionId: string, participanteId: string): Promise<readonly Mensaje[]>;
  enviarMensaje(mensaje: Mensaje): Promise<Mensaje>;
}

export interface ObservadorMensajes {
  observarMensajes(conversacionId: string, participanteId: string, recibir: (mensaje: Mensaje) => void): () => void;
}

// Contratos preparados para Supabase Realtime. Presencia y escritura son señales temporales
// (Presence y Broadcast); las lecturas son datos persistentes. Ver docs/MIGRACION.md.

export type EstadoParticipante = Readonly<{ participanteId: string; conectado: boolean; escribiendo: boolean }>;

export interface CanalPresencia {
  // Al observar, el participante se anuncia conectado; al cancelar, se retira.
  observarPresencia(
    conversacionId: string,
    participanteId: string,
    recibir: (estados: readonly EstadoParticipante[]) => void,
  ): () => void;
  anunciarEscritura(conversacionId: string, participanteId: string, escribiendo: boolean): void;
}

// participanteId → fecha ISO del último mensaje leído.
export type LecturasConversacion = Readonly<Record<string, string>>;

export interface RepositorioLecturas {
  listarLecturas(conversacionId: string, participanteId: string): Promise<LecturasConversacion>;
  marcarLeida(conversacionId: string, participanteId: string, leidoHasta: string): Promise<void>;
  observarLecturas(conversacionId: string, participanteId: string, recibir: (lecturas: LecturasConversacion) => void): () => void;
}

export type ImagenLocal = Readonly<{ uri: string; ancho: number; alto: number; mime?: string }>;

export interface AlmacenAdjuntos {
  // Devuelve la referencia que se guarda en el mensaje. Supabase Storage devolverá la ruta del objeto.
  subirImagen(conversacionId: string, imagen: ImagenLocal, mensaje?: Pick<Mensaje, 'id' | 'autorId' | 'conversacionId'>): Promise<string>;
  resolverImagen(referencia: string): string | Promise<string>;
}
