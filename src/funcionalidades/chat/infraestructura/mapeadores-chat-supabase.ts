import type { Conversacion, Mensaje } from '../dominio/conversacion';

export type FilaConversacion = { id: string; producto_id: string | null; cliente_id: string; vendedor_id: string };
export type FilaMensaje = {
  id: string; conversacion_id: string; autor_id: string; creado_en: string;
  tipo: 'texto' | 'imagen'; texto: string | null; referencia: string | null; descripcion: string | null;
};

export function aConversacion(fila: FilaConversacion): Conversacion {
  return { id: fila.id, productoId: fila.producto_id, clienteId: fila.cliente_id, vendedorId: fila.vendedor_id };
}

export function aMensaje(fila: FilaMensaje): Mensaje {
  return {
    id: fila.id, conversacionId: fila.conversacion_id, autorId: fila.autor_id,
    creadoEn: new Date(fila.creado_en).toISOString(),
    contenido: fila.tipo === 'texto'
      ? { tipo: 'texto', texto: fila.texto ?? '' }
      : { tipo: 'imagen', referencia: fila.referencia ?? '', descripcion: fila.descripcion ?? undefined },
  };
}
