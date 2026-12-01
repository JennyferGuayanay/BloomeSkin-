import type { Multimedia } from '../aplicacion/multimedia';
import { leerImagen } from './archivos-expo';
import { type ClienteSupabase, comprobar } from './cliente-supabase';

export function crearMultimediaSupabase(cliente: ClienteSupabase): Multimedia {
  async function subir(bucket: string, carpeta: string, imagen: { uri: string; mime?: string }, maximo: number) {
    const { datos, mime } = await leerImagen(imagen.uri);
    const tipo = imagen.mime ?? mime;
    if (!/^image\/(jpeg|png|webp)$/.test(tipo)) throw new Error('Elige una foto JPG, PNG o WebP.');
    if (datos.byteLength > maximo) throw new Error('La foto supera el tamaño permitido.');
    const ruta = `${carpeta}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const { error } = await cliente.storage.from(bucket).upload(ruta, datos, { contentType: tipo });
    comprobar(error);
    return ruta;
  }

  return {
    async guardarAvatar(usuarioId, imagen) {
      const avatar = await subir('perfiles', usuarioId, imagen, 4 * 1024 * 1024);
      const { error } = await cliente.from('perfiles').update({ avatar }).eq('usuario_id', usuarioId).select('usuario_id').single();
      comprobar(error);
    },
    async guardarFotoProducto(vendedorId, productoId, imagen) {
      const foto = await subir('productos', `${vendedorId}/${productoId}`, imagen, 8 * 1024 * 1024);
      const { error } = await cliente.from('productos').update({ foto }).eq('id', productoId).eq('vendedor_id', vendedorId).select('id').single();
      comprobar(error);
    },
  };
}
