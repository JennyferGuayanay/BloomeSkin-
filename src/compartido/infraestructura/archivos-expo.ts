import { File } from 'expo-file-system';

export async function leerImagen(uri: string) {
  const archivo = new File(uri);
  if (archivo.size > 8 * 1024 * 1024) throw new Error('La imagen supera 8 MB.');
  const datos = await archivo.arrayBuffer();
  return { datos, mime: archivo.type };
}
