import type { Models } from 'react-native-appwrite';

import type { Conversacion, Mensaje } from '../dominio/conversacion';

export type FilaConversacionAppwrite = Models.Row & { clienteId: string; vendedorId: string; productoId: string | null };
export type FilaMensajeAppwrite = Models.Row & {
  idDominio: string; conversacionId: string; autorId: string; creadoEn: string;
  tipo: 'texto' | 'imagen'; texto: string | null; referencia: string | null; descripcion: string | null;
};
export type FilaLecturaAppwrite = Models.Row & { conversacionId: string; participanteId: string; leidoHasta: string };
export type FilaActividadAppwrite = Models.Row & {
  conversacionId: string; participanteId: string; vence: string; escribeHasta: string;
};

export function aConversacionAppwrite(fila: FilaConversacionAppwrite): Conversacion {
  return { id: fila.$id, clienteId: fila.clienteId, vendedorId: fila.vendedorId, productoId: fila.productoId ?? null };
}

export function aMensajeAppwrite(fila: FilaMensajeAppwrite): Mensaje {
  return {
    id: fila.idDominio, conversacionId: fila.conversacionId, autorId: fila.autorId,
    creadoEn: new Date(fila.creadoEn).toISOString(),
    contenido: fila.tipo === 'texto'
      ? { tipo: 'texto', texto: fila.texto ?? '' }
      : { tipo: 'imagen', referencia: fila.referencia ?? '', descripcion: fila.descripcion ?? undefined },
  };
}
