import { leerImagen } from '@/compartido/infraestructura/archivos-expo';
import { type ClienteSupabase, comprobar } from '@/compartido/infraestructura/cliente-supabase';

import type { AlmacenAdjuntos } from '../aplicacion/repositorio-chat';

export function crearAdjuntosSupabase(cliente: ClienteSupabase): AlmacenAdjuntos {
  const almacen = cliente.storage.from('chat-adjuntos');
  return {
    async subirImagen(conversacionId, imagen, mensaje) {
      if (!mensaje || mensaje.conversacionId !== conversacionId) throw new Error('Falta el identificador del adjunto.');
      const referencia = `${conversacionId}/${mensaje.autorId}/${mensaje.id}`;
      const { datos, mime } = await leerImagen(imagen.uri);
      const tipo = imagen.mime ?? mime;
      if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(tipo)) throw new Error('Formato de imagen no compatible.');
      const { error } = await almacen.upload(referencia, datos, { contentType: tipo, upsert: false });
      if (error) {
        // Una respuesta perdida puede dejar un objeto ya guardado en la ruta estable.
        const existente = await almacen.createSignedUrl(referencia, 60);
        if (!existente.data?.signedUrl) comprobar(error);
      }
      return referencia;
    },
    async resolverImagen(referencia) {
      const { data, error } = await almacen.createSignedUrl(referencia, 600);
      comprobar(error);
      if (!data?.signedUrl) throw new Error('Imagen no disponible.');
      return data.signedUrl;
    },
  };
}
