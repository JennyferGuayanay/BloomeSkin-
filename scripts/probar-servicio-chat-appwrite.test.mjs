import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  archivoId, claveConversacion, ErrorRemoto, leerReferencia, mensajeId,
  permisosConversacion, recursos, rutaAdjunto, rutaArchivos, rutaFilas,
} from '../supabase/functions/_shared/appwrite-chat.mjs';
import { crearServicioChat } from '../supabase/functions/_shared/servicio-chat-appwrite.mjs';

const cliente = '00000000-0000-4000-8000-000000000001';
const vendedor = '00000000-0000-4000-8000-000000000002';
const tercero = '00000000-0000-4000-8000-000000000003';
const general = '00000000-0000-4000-8000-000000000004';
const autores = { clienteId: cliente, vendedorId: vendedor };
const permisos = permisosConversacion(autores);

function simularInfraestructura() {
  const filas = new Map([[ `${rutaFilas(recursos.conversaciones)}/${general}`, {
    ...autores, $id: general, general: true, productoId: null,
  }]]);
  const objetos = new Map();

  function consultar(tabla, consultas) {
    let resultado = [...filas.entries()].filter(([ruta]) => ruta.startsWith(`${tabla}/`)).map(([, fila]) => fila);
    for (const json of consultas) {
      const { method, attribute, values } = JSON.parse(json);
      if (method === 'equal') resultado = resultado.filter((fila) => values.includes(fila[attribute]));
      if (method === 'lessThanEqual') resultado = resultado.filter((fila) => fila[attribute] <= values[0]);
      if (method === 'orderDesc') resultado.sort((a, b) => b[attribute].localeCompare(a[attribute]));
      if (method === 'limit') resultado = resultado.slice(0, values[0]);
    }
    return resultado;
  }
  const appwrite = {
    opcional: async (ruta) => filas.get(ruta) ?? objetos.get(ruta) ?? null,
    async peticion(ruta, { consultas, datos, metodo } = {}) {
      if (consultas) return { rows: consultar(ruta, consultas) };
      if (metodo === 'PUT') {
        const archivo = objetos.get(ruta);
        archivo.$permissions = datos.permissions;
        return archivo;
      }
      if (ruta.endsWith('/view')) {
        return new Response(objetos.get(ruta.slice(0, -5)).bytes, { headers: { 'Content-Type': 'image/png' } });
      }
      throw new ErrorRemoto(404, 'No existe.');
    },
    filas: async function* (tabla, filtros) { yield* consultar(rutaFilas(tabla), filtros); },
    async crearFila(tabla, id, datos, permisosFila) {
      const ruta = `${rutaFilas(tabla)}/${id}`;
      if (filas.has(ruta)) throw new ErrorRemoto(409, 'Existente.');
      const fila = { ...datos, $id: id, $permissions: permisosFila };
      filas.set(ruta, fila);
      return fila;
    },
    asegurarUsuario: async () => {},
    async subirArchivo(id, bytes, tipo, permisosArchivo) {
      const archivo = { bytes, mimeType: tipo, $permissions: permisosArchivo, chunksTotal: 1, chunksUploaded: 1 };
      objetos.set(`${rutaArchivos}/${id}`, archivo);
      return archivo;
    },
  };
  const servicio = crearServicioChat(appwrite, {
    rol: async (usuario) => usuario === vendedor ? 'vendedor' : 'cliente',
    vendedorProducto: async () => vendedor,
    vendedorGeneral: async () => vendedor,
    nombre: async () => 'Nombre visible',
    adjuntoPropio: async () => null,
    productosOcultos: async (ids) => ids.map((id) => ({ id })),
  });
  return { servicio, appwrite, filas, objetos };
}

test('conserva la referencia de Supabase y deriva IDs de Appwrite deterministas y válidos', async () => {
  const id = `${cliente}-${'x'.repeat(63)}`;
  const referencia = rutaAdjunto(general, cliente, id);
  assert.deepEqual(leerReferencia(referencia), { conversacionId: general, autorId: cliente, id });
  assert.match(await mensajeId(id), /^[a-f\d]{36}$/);
  assert.equal(await mensajeId(id), await mensajeId(id));
  assert.notEqual(await mensajeId(id), await archivoId(referencia));
  assert.notEqual(await claveConversacion(cliente, null, vendedor), await claveConversacion(cliente, 'producto-1', vendedor));
  assert.throws(() => leerReferencia(`${general}/${tercero}/${id}`), { estado: 400 });
});

test('el servicio conserva el hilo general, asigna vendedor de servidor e impide lectura de terceros', async () => {
  const { servicio } = simularInfraestructura();
  assert.equal((await servicio.ejecutar(cliente, 'abrir', { productoId: null })).$id, general);
  const producto = await servicio.ejecutar(cliente, 'abrir', { productoId: 'producto-1', vendedorId: tercero });
  assert.notEqual(producto.$id, general);
  assert.equal(producto.vendedorId, vendedor);
  assert.deepEqual(producto.$permissions, permisos);
  assert.deepEqual(await servicio.ejecutar(cliente, 'productos-consultados', { publicados: [] }), [{ id: 'producto-1' }]);
  assert.deepEqual(await servicio.ejecutar(tercero, 'productos-consultados', { publicados: [] }), []);
  await assert.rejects(servicio.ejecutar(vendedor, 'abrir', { productoId: null }), { estado: 403 });
  await assert.rejects(servicio.ejecutar(tercero, 'nombre', { usuarioId: cliente }), { estado: 403 });
  await assert.rejects(servicio.ejecutar(tercero, 'lectura', { conversacionId: general, leidoHasta: new Date().toISOString() }), { estado: 403 });
});

test('el servicio comparte adjuntos al publicar, ignora autores declarados y hace idempotente el reintento', async () => {
  const { servicio, objetos } = simularInfraestructura();
  const id = `${cliente}-adjunto-1`;
  const referencia = rutaAdjunto(general, cliente, id);
  const bytes = new Uint8Array([0, 1, 2, 255]);
  await assert.rejects(servicio.subir(tercero, referencia, bytes, 'image/png'), { estado: 403 });
  await servicio.subir(cliente, referencia, bytes, 'image/png');
  const objeto = objetos.get(`${rutaArchivos}/${await archivoId(referencia)}`);
  assert.deepEqual(objeto.$permissions, [permisos[0]]);
  await assert.rejects(servicio.descargar(vendedor, referencia), { estado: 403 });
  const datos = { id, tipo: 'imagen', conversacionId: general, referencia, autorId: tercero };
  const primero = await servicio.ejecutar(cliente, 'mensaje', datos);
  assert.equal(primero.autorId, cliente);
  assert.deepEqual(primero.$permissions, permisos);
  assert.deepEqual(await servicio.ejecutar(cliente, 'mensaje', datos), primero);
  assert.deepEqual(objeto.$permissions, permisos);
  assert.deepEqual(new Uint8Array(await new Response((await servicio.descargar(vendedor, referencia)).cuerpo).arrayBuffer()), bytes);
  await assert.rejects(servicio.descargar(tercero, referencia), { estado: 403 });
});

test('la lectura avanza solo hasta un mensaje ajeno existente', async () => {
  const { servicio, filas } = simularInfraestructura();
  const ajeno = await servicio.ejecutar(vendedor, 'mensaje', {
    conversacionId: general, id: `${vendedor}-1`, tipo: 'texto', texto: 'Hola',
  });
  await servicio.ejecutar(cliente, 'mensaje', {
    conversacionId: general, id: `${cliente}-2`, tipo: 'texto', texto: 'Gracias',
  });
  await servicio.ejecutar(cliente, 'lectura', { conversacionId: general, leidoHasta: '2030-01-01T00:00:00.000Z' });
  await servicio.ejecutar(cliente, 'lectura', { conversacionId: general, leidoHasta: '2020-01-01T00:00:00.000Z' });
  const lecturas = [...filas.values()].filter((fila) => fila.leidoHasta);
  assert.deepEqual(lecturas.map(({ participanteId, leidoHasta }) => ({ participanteId, leidoHasta })),
    [{ participanteId: cliente, leidoHasta: ajeno.creadoEn }]);
});
