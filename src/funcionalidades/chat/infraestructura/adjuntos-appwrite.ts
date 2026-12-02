import { leerImagen } from '@/compartido/infraestructura/archivos-expo';

import type { AlmacenAdjuntos } from '../aplicacion/repositorio-chat';
import type { PuenteAppwrite } from './puente-appwrite';

const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function enBase64(bytes: Uint8Array) {
  const partes: string[] = [];
  let parte = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b, c] = [bytes[i], bytes[i + 1] ?? 0, bytes[i + 2] ?? 0];
    parte += alfabeto[a >> 2] + alfabeto[((a & 3) << 4) | (b >> 4)]
      + (i + 1 < bytes.length ? alfabeto[((b & 15) << 2) | (c >> 6)] : '=')
      + (i + 2 < bytes.length ? alfabeto[c & 63] : '=');
    if (parte.length === 8192) { partes.push(parte); parte = ''; }
  }
  partes.push(parte);
  return partes.join('');
}

export function crearAdjuntosAppwrite(puente: PuenteAppwrite): AlmacenAdjuntos {
  return {
    async subirImagen(conversacionId, imagen, mensaje) {
      if (!mensaje || mensaje.conversacionId !== conversacionId) throw new Error('Falta el identificador del adjunto.');
      const referencia = `${conversacionId}/${mensaje.autorId}/${mensaje.id}`;
      const { datos, mime } = await leerImagen(imagen.uri);
      const tipo = imagen.mime ?? mime;
      if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(tipo)) throw new Error('Formato de imagen no compatible.');
      return puente.subir(referencia, datos, tipo, mensaje.autorId);
    },
    async resolverImagen(referencia) {
      // La imagen se obtiene con la sesión autenticada. La URI local no concede acceso al servidor.
      const respuesta = await puente.descargar(referencia);
      const tipo = respuesta.headers.get('Content-Type');
      if (!tipo || !/^image\/(jpeg|png|webp|heic|heif)$/.test(tipo)) throw new Error('Imagen no disponible.');
      return `data:${tipo};base64,${enBase64(new Uint8Array(await respuesta.arrayBuffer()))}`;
    },
  };
}
