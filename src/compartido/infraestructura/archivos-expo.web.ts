export async function leerImagen(uri: string) {
  const respuesta = await fetch(uri);
  if (!respuesta.ok) throw new Error('La imagen local ya no está disponible.');
  const imagen = await respuesta.blob();
  if (imagen.size > 8 * 1024 * 1024) throw new Error('La imagen supera 8 MB.');
  return { datos: await imagen.arrayBuffer(), mime: imagen.type };
}
