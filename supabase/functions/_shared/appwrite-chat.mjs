export const recursos = {
  base: 'bloomeskin-chat',
  cubo: 'chat-adjuntos',
  conversaciones: 'conversaciones',
  mensajes: 'mensajes',
  lecturas: 'lecturas',
  actividad: 'actividad',
};

export const limiteImagen = 8 * 1024 * 1024;
export const tiposImagen = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif' };
export const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
export const idProductoValido = /^[a-zA-Z0-9_-]{1,100}$/;
export const idMensajeValido = idProductoValido;

export class ErrorRemoto extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

export async function huella(datos) {
  const bytes = typeof datos === 'string' ? new TextEncoder().encode(datos) : datos;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function claveEstable(...partes) {
  return (await huella(JSON.stringify(partes))).slice(0, 36);
}

export const claveConversacion = (clienteId, productoId, vendedorId) => claveEstable(clienteId, productoId, vendedorId);
export const permisosLectura = (...usuarios) => usuarios.map((id) => `read("user:${id}")`);
export const permisosConversacion = ({ clienteId, vendedorId }) => permisosLectura(clienteId, vendedorId);
export const rutaAdjunto = (conversacionId, autorId, id) => `${conversacionId}/${autorId}/${id}`;
export const archivoId = (referencia) => claveEstable('archivo', referencia);
export const mensajeId = (id) => claveEstable('mensaje', id);
export const lecturaId = (conversacionId, participanteId, leidoHasta) => claveEstable('lectura', conversacionId, participanteId, leidoHasta);
export const esParticipante = (fila, usuario) => [fila.clienteId, fila.vendedorId].includes(usuario);

export function leerReferencia(referencia) {
  const partes = typeof referencia === 'string' ? referencia.split('/') : [];
  const [conversacionId, autorId, id] = partes;
  if (partes.length !== 3 || !uuid.test(conversacionId) || !uuid.test(autorId)
    || !idMensajeValido.test(id) || !id.startsWith(`${autorId}-`)) {
    throw new ErrorRemoto(400, 'Referencia de adjunto inválida.');
  }
  return { conversacionId, autorId, id };
}

// Formato JSON de Query del SDK Appwrite, usado en Edge y en el script Node.
export const consulta = (method, attribute, values) => JSON.stringify({ method, attribute, values });
export const igual = (campo, ...valores) => consulta('equal', campo, valores);
export const orden = (campo, descendente = false) => consulta(descendente ? 'orderDesc' : 'orderAsc', campo, []);
export const limite = (cantidad) => consulta('limit', undefined, [cantidad]);
export const despues = (id) => consulta('cursorAfter', undefined, [id]);

export const rutaTabla = (tabla) => `/tablesdb/${recursos.base}/tables/${tabla}`;
export const rutaFilas = (tabla) => `${rutaTabla(tabla)}/rows`;
export const rutaArchivos = `/storage/buckets/${recursos.cubo}/files`;

export function crearAdminAppwrite({ endpoint, proyecto, clave }) {
  const base = endpoint?.replace(/\/$/, '');
  if (!base || !proyecto || !clave || new URL(base).protocol !== 'https:' || !new URL(base).pathname.endsWith('/v1')) {
    throw new Error('Configura el endpoint HTTPS /v1, el proyecto y la clave de servidor de Appwrite.');
  }
  async function peticion(ruta, { metodo = 'GET', datos, binario, cabeceras, consultas = [] } = {}) {
    const url = new URL(`${base}${ruta}`);
    for (const valor of consultas) url.searchParams.append('queries[]', valor);
    const headers = new Headers(cabeceras);
    headers.set('X-Appwrite-Project', proyecto);
    headers.set('X-Appwrite-Key', clave);
    if (datos !== undefined && !(datos instanceof FormData)) headers.set('Content-Type', 'application/json');
    const respuesta = await fetch(url, {
      method: metodo, headers, redirect: 'error',
      body: datos instanceof FormData ? datos : datos === undefined ? undefined : JSON.stringify(datos),
    });
    if (!respuesta.ok) throw new ErrorRemoto(respuesta.status, `Appwrite ${metodo} ${ruta.split('?')[0]} (${respuesta.status}).`);
    if (binario) return respuesta;
    if (respuesta.status === 204) return null;
    return respuesta.json();
  }

  async function opcional(ruta) {
    try { return await peticion(ruta); }
    catch (error) { if (error.estado !== 404) throw error; return null; }
  }

  async function* filas(tabla, filtros = []) {
    let cursor;
    do {
      const consultas = [...filtros, orden('$id'), limite(100)];
      if (cursor) consultas.push(despues(cursor));
      const respuesta = await peticion(rutaFilas(tabla), { consultas });
      yield* respuesta.rows;
      cursor = respuesta.rows.length === 100 ? respuesta.rows.at(-1).$id : undefined;
    } while (cursor);
  }

  async function crearFila(tabla, id, datos, permisos) {
    return peticion(rutaFilas(tabla), { metodo: 'POST', datos: { rowId: id, data: datos, permissions: permisos } });
  }

  async function asegurarUsuario(usuarioId) {
    if (!uuid.test(usuarioId)) throw new ErrorRemoto(400, 'Identidad inválida.');
    if (await opcional(`/users/${usuarioId}`)) return;
    try { await peticion('/users', { metodo: 'POST', datos: { userId: usuarioId } }); }
    catch (error) { if (error.estado !== 409 || !await opcional(`/users/${usuarioId}`)) throw error; }
  }

  async function subirArchivo(id, bytes, tipo, permisos) {
    if (!Object.hasOwn(tiposImagen, tipo) || bytes.byteLength < 1 || bytes.byteLength > limiteImagen) {
      throw new ErrorRemoto(400, 'Imagen inválida o superior a 8 MB.');
    }
    const extension = tiposImagen[tipo];
    const ruta = `${rutaArchivos}/${id}`;
    const bloque = 5 * 1024 * 1024;
    let actual = await opcional(ruta);
    if (actual && (actual.sizeOriginal !== bytes.byteLength || actual.mimeType !== tipo)) throw new ErrorRemoto(409, 'El archivo existente no coincide.');
    const primero = (actual?.chunksUploaded ?? 0) * bloque;
    for (let inicio = primero; inicio < bytes.byteLength; inicio += bloque) {
      const fin = Math.min(inicio + bloque, bytes.byteLength);
      const datos = new FormData();
      datos.set('fileId', id);
      for (const permiso of permisos) datos.append('permissions[]', permiso);
      datos.set('file', new Blob([bytes.slice(inicio, fin)], { type: tipo }), `${id}.${extension}`);
      const cabeceras = bytes.byteLength > bloque ? {
        'Content-Range': `bytes ${inicio}-${fin - 1}/${bytes.byteLength}`,
        ...(inicio > 0 ? { 'X-Appwrite-Id': id } : {}),
      } : {};
      try { actual = await peticion(rutaArchivos, { metodo: 'POST', datos, cabeceras }); }
      catch (error) {
        if (error.estado !== 409) throw error;
        actual = await opcional(ruta);
        if (!actual || actual.sizeOriginal !== bytes.byteLength || actual.mimeType !== tipo || actual.chunksUploaded <= inicio / bloque) throw error;
      }
    }
    if (!actual || actual.chunksUploaded !== actual.chunksTotal) throw new ErrorRemoto(409, 'La carga del archivo sigue incompleta.');
    return actual;
  }

  return { peticion, opcional, filas, crearFila, asegurarUsuario, subirArchivo };
}
