import { crearAdminAppwrite, ErrorRemoto, limiteImagen, tiposImagen, uuid } from '../_shared/appwrite-chat.mjs';
import { crearServicioChat } from '../_shared/servicio-chat-appwrite.mjs';

const url = Deno.env.get('SUPABASE_URL')!.replace(/\/$/, '');
const clave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const appwrite = crearAdminAppwrite({
  endpoint: Deno.env.get('APPWRITE_ENDPOINT'),
  proyecto: Deno.env.get('APPWRITE_PROJECT_ID'),
  clave: Deno.env.get('APPWRITE_API_KEY'),
});

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, PUT, GET, OPTIONS',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

async function peticionSupabase(ruta: string, token = clave) {
  return fetch(`${url}${ruta}`, {
    headers: { apikey: clave, Authorization: `Bearer ${token}` },
    redirect: 'error',
  });
}

async function filas(tabla: string, consulta: Record<string, string>) {
  const respuesta = await peticionSupabase(`/rest/v1/${tabla}?${new URLSearchParams(consulta)}`);
  if (!respuesta.ok) throw new Error('Consulta de Supabase rechazada.');
  return respuesta.json();
}

async function perfil(id: string) {
  const [fila] = await filas('perfiles', { select: 'rol,nombre', usuario_id: `eq.${id}`, limit: '1' });
  return fila;
}

async function vendedorProducto(id: string) {
  const [fila] = await filas('productos', { select: 'vendedor_id', id: `eq.${id}`, activo: 'eq.true', limit: '1' });
  return fila?.vendedor_id;
}

async function vendedorGeneral() {
  const vendedores = await filas('perfiles', { select: 'usuario_id', rol: 'eq.vendedor', order: 'usuario_id' });
  for (const { usuario_id } of vendedores) {
    const [publicado] = await filas('productos', { select: 'id', vendedor_id: `eq.${usuario_id}`, activo: 'eq.true', limit: '1' });
    if (publicado) return usuario_id;
  }
  return vendedores[0]?.usuario_id;
}

async function adjuntoPropio(referencia: string) {
  const ruta = referencia.split('/').map(encodeURIComponent).join('/');
  const respuesta = await peticionSupabase(`/storage/v1/object/authenticated/chat-adjuntos/${ruta}`);
  if (respuesta.status === 404) return null;
  if (!respuesta.ok) throw new Error('No fue posible recuperar el adjunto anterior.');
  return { bytes: new Uint8Array(await respuesta.arrayBuffer()), tipo: respuesta.headers.get('Content-Type')?.split(';')[0] };
}

async function productosOcultos(ids: string[]) {
  const resultado = [];
  for (let inicio = 0; inicio < ids.length; inicio += 50) {
    const lote = ids.slice(inicio, inicio + 50);
    const productos = await filas('productos', {
      select: 'id,vendedor_id,nombre,marca,categoria,precio_centavos,tipos_piel,activo',
      id: `in.(${lote.join(',')})`, activo: 'eq.false',
    });
    for (const fila of productos) {
      resultado.push({
        id: fila.id, vendedorId: fila.vendedor_id, nombre: fila.nombre, marca: fila.marca,
        categoria: fila.categoria, precioCentavos: fila.precio_centavos, tiposPiel: fila.tipos_piel, activo: fila.activo,
      });
    }
  }
  return resultado;
}

const servicio = crearServicioChat(appwrite, {
  rol: async (id: string) => (await perfil(id))?.rol,
  nombre: async (id: string) => (await perfil(id))?.nombre ?? '',
  vendedorProducto, vendedorGeneral, adjuntoPropio, productosOcultos,
});

async function verificarUsuario(peticion: Request) {
  const credencial = peticion.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!credencial) throw new ErrorRemoto(401, 'Inicia sesión para continuar.');
  const respuesta = await peticionSupabase('/auth/v1/user', credencial);
  if (!respuesta.ok) {
    if (respuesta.status >= 500) throw new Error('Auth de Supabase no está disponible.');
    throw new ErrorRemoto(401, 'La sesión de Supabase no es válida.');
  }
  const { id } = await respuesta.json();
  if (typeof id !== 'string' || !uuid.test(id)) throw new ErrorRemoto(401, 'Identidad no válida.');
  return id;
}

async function leerCuerpo(peticion: Request, limite: number) {
  const lector = peticion.body?.getReader();
  if (!lector) throw new ErrorRemoto(400, 'Falta el cuerpo de la solicitud.');
  const bloques: Uint8Array[] = [];
  let tamano = 0;
  while (true) {
    const { value, done } = await lector.read();
    if (done) break;
    tamano += value.byteLength;
    if (tamano > limite) {
      await lector.cancel();
      throw new ErrorRemoto(413, 'La solicitud supera el tamaño permitido.');
    }
    bloques.push(value);
  }
  const bytes = new Uint8Array(tamano);
  let posicion = 0;
  for (const bloque of bloques) {
    bytes.set(bloque, posicion);
    posicion += bloque.byteLength;
  }
  return bytes;
}

Deno.serve(async (peticion) => {
  if (peticion.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  try {
    const usuario = await verificarUsuario(peticion);
    const referencia = new URL(peticion.url).searchParams.get('referencia');
    if (peticion.method === 'PUT') {
      const tipo = peticion.headers.get('Content-Type')?.split(';')[0].toLowerCase() as keyof typeof tiposImagen;
      if (!Object.hasOwn(tiposImagen, tipo)) throw new ErrorRemoto(415, 'Formato de imagen no compatible.');
      return Response.json(await servicio.subir(usuario, referencia, await leerCuerpo(peticion, limiteImagen), tipo), { headers: cors });
    }
    if (peticion.method === 'GET') {
      const { cuerpo, tipo } = await servicio.descargar(usuario, referencia);
      return new Response(cuerpo, { headers: { ...cors, 'Content-Type': tipo } });
    }
    if (peticion.method !== 'POST') throw new ErrorRemoto(405, 'Método no permitido.');
    let datos;
    const cuerpo = await leerCuerpo(peticion, 32_768);
    try { datos = JSON.parse(new TextDecoder().decode(cuerpo)); }
    catch { throw new ErrorRemoto(400, 'Solicitud de chat inválida.'); }
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new ErrorRemoto(400, 'Solicitud de chat inválida.');
    return Response.json(await servicio.ejecutar(usuario, datos.accion, datos), { headers: cors });
  } catch (error) {
    const publico = error instanceof ErrorRemoto && !error.message.startsWith('Appwrite ');
    const status = publico ? error.estado : 502;
    if (!publico) console.error('Fallo de infraestructura de chat', error instanceof ErrorRemoto ? error.message : error?.constructor?.name);
    return Response.json({ mensaje: publico ? error.message : 'El servicio de chat no está disponible.' }, { status, headers: cors });
  }
});
