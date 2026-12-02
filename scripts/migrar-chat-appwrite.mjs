import assert from 'node:assert/strict';
import {
  archivoId, claveConversacion, crearAdminAppwrite, esParticipante, huella, lecturaId, leerReferencia, mensajeId,
  permisosConversacion, recursos, rutaAdjunto, rutaArchivos, rutaFilas, uuid,
} from '../supabase/functions/_shared/appwrite-chat.mjs';

const modo = process.argv[2];
if (!['migrar', 'validar'].includes(modo)) throw new Error('Indica migrar o validar.');
const copiar = modo === 'migrar';
const origen = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const claveOrigen = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!origen?.startsWith('https://') || !claveOrigen) throw new Error('Falta configurar Supabase y su clave de servidor.');
const admin = crearAdminAppwrite({
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
  proyecto: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
  clave: process.env.APPWRITE_API_KEY,
});

function cabecerasOrigen(clave) {
  if (clave.startsWith('sb_secret_')) return { apikey: clave };
  try {
    const partes = clave.split('.');
    if (partes.length === 3 && JSON.parse(Buffer.from(partes[1], 'base64url')).role === 'service_role') {
      return { apikey: clave, Authorization: `Bearer ${clave}` };
    }
  } catch {
    // El mensaje de configuración omite el valor recibido.
  }
  throw new Error('SUPABASE_SERVICE_ROLE_KEY debe contener una clave secreta o un JWT service_role.');
}

const cabeceras = cabecerasOrigen(claveOrigen);
const conversaciones = new Map();
const usuarios = new Set();
const resumen = { conversaciones: 0, mensajes: 0, lecturas: 0, adjuntos: 0 };

async function pedirOrigen(ruta, recurso) {
  const respuesta = await fetch(`${origen}${ruta}`, { headers: cabeceras, redirect: 'error' });
  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => null);
    const codigo = /^[a-z0-9_]{1,50}$/i.test(error?.code ?? '') ? ` (${error.code})` : '';
    const ayuda = error?.code === '42501' && recurso.startsWith('public.')
      ? ' Comprueba el permiso SELECT para service_role en 20261201000700_lectura_servidor_chat.sql.'
      : '';
    throw new Error(`Supabase rechazó la lectura de ${recurso}: HTTP ${respuesta.status}${codigo}.${ayuda}`);
  }
  return respuesta;
}

async function* filasOrigen(tabla, orden, columnas) {
  const limite = 200;
  let inicio = 0;
  while (true) {
    const filtros = new URLSearchParams({ select: columnas, order: orden, limit: String(limite), offset: String(inicio) });
    const filas = await (await pedirOrigen(`/rest/v1/${tabla}?${filtros}`, `public.${tabla}`)).json();
    yield* filas;
    if (filas.length < limite) return;
    inicio += filas.length;
  }
}

const ordenar = (elementos) => [...elementos].sort();
const normalizar = (valor, clave) => clave === 'creadoEn' || clave === 'leidoHasta'
  ? new Date(valor).toISOString() : valor ?? null;

async function verificarFila(tabla, id, datos, permisos) {
  const ruta = `${rutaFilas(tabla)}/${id}`;
  let fila = await admin.opcional(ruta);
  if (!fila && copiar) {
    try { fila = await admin.crearFila(tabla, id, datos, permisos); }
    catch (error) {
      if (error.estado !== 409) throw error;
      fila = await admin.opcional(ruta);
    }
  }
  assert.ok(fila, `Falta la fila ${tabla}/${id}.`);
  for (const [clave, esperado] of Object.entries(datos)) {
    assert.ok(normalizar(fila[clave], clave) === normalizar(esperado, clave), `Diferencia en ${tabla}/${id}.${clave}.`);
  }
  assert.ok(JSON.stringify(ordenar(fila.$permissions)) === JSON.stringify(ordenar(permisos)), `Permisos distintos en ${tabla}/${id}.`);
}

async function verificarArchivo(referencia, permisos) {
  const rutaOriginal = referencia.split('/').map(encodeURIComponent).join('/');
  const original = await pedirOrigen(`/storage/v1/object/authenticated/chat-adjuntos/${rutaOriginal}`, 'Storage/chat-adjuntos');
  const bytes = new Uint8Array(await original.arrayBuffer());
  const tipo = original.headers.get('Content-Type')?.split(';')[0];
  const id = await archivoId(referencia);
  const ruta = `${rutaArchivos}/${id}`;
  let archivo = await admin.opcional(ruta);
  if (copiar && (!archivo || archivo.chunksUploaded !== archivo.chunksTotal)) {
    archivo = await admin.subirArchivo(id, bytes, tipo, permisos);
  }
  assert.ok(archivo && archivo.chunksUploaded === archivo.chunksTotal, `Falta el adjunto ${id}.`);
  assert.ok(archivo.mimeType === tipo && archivo.sizeOriginal === bytes.byteLength, `Metadatos distintos en el adjunto ${id}.`);
  const destino = await admin.peticion(`${ruta}/view`, { binario: true });
  assert.ok(await huella(await destino.arrayBuffer()) === await huella(bytes), `Contenido distinto en el adjunto ${id}.`);
  const permisosCorrectos = () => JSON.stringify(ordenar(archivo.$permissions)) === JSON.stringify(ordenar(permisos));
  if (copiar && !permisosCorrectos()) {
    archivo = await admin.peticion(ruta, { metodo: 'PUT', datos: { permissions: permisos } });
  }
  assert.ok(permisosCorrectos(), `Permisos distintos en el adjunto ${id}.`);
  resumen.adjuntos++;
}

async function ejecutar() {
  for await (const fila of filasOrigen('conversaciones', 'id.asc', 'id,cliente_id,vendedor_id,producto_id')) {
    const { id, cliente_id: clienteId, vendedor_id: vendedorId, producto_id: productoId } = fila;
    assert.ok([id, clienteId, vendedorId].every((valor) => uuid.test(valor)) && clienteId !== vendedorId, 'Conversación de origen inválida.');
    const datos = { clienteId, vendedorId, productoId, general: productoId === null, clave: await claveConversacion(clienteId, productoId, vendedorId) };
    for (const usuario of [clienteId, vendedorId]) {
      if (usuarios.has(usuario)) continue;
      if (copiar) await admin.asegurarUsuario(usuario);
      usuarios.add(usuario);
    }
    await verificarFila(recursos.conversaciones, id, datos, permisosConversacion(datos));
    conversaciones.set(id, datos);
    resumen.conversaciones++;
  }
  for await (const fila of filasOrigen('mensajes', 'id.asc', 'id,conversacion_id,autor_id,creado_en,tipo,texto,referencia,descripcion')) {
    const { id: idDominio, conversacion_id: conversacionId, autor_id: autorId, creado_en, tipo, texto, referencia, descripcion } = fila;
    const conversacion = conversaciones.get(conversacionId);
    assert.ok(conversacion && esParticipante(conversacion, autorId), 'Mensaje con autor ajeno a su conversación.');
    const permisos = permisosConversacion(conversacion);
    if (tipo === 'imagen') {
      leerReferencia(referencia);
      assert.equal(referencia, rutaAdjunto(conversacionId, autorId, idDominio));
      await verificarArchivo(referencia, permisos);
    }
    await verificarFila(recursos.mensajes, await mensajeId(idDominio), {
      idDominio, conversacionId, autorId, creadoEn: new Date(creado_en).toISOString(), tipo, texto, referencia, descripcion,
    }, permisos);
    resumen.mensajes++;
  }
  for await (const fila of filasOrigen('lecturas', 'conversacion_id.asc,participante_id.asc', 'conversacion_id,participante_id,leido_hasta')) {
    const { conversacion_id: conversacionId, participante_id: participanteId, leido_hasta } = fila;
    const conversacion = conversaciones.get(conversacionId);
    assert.ok(conversacion && esParticipante(conversacion, participanteId), 'Lectura con cuenta ajena a su conversación.');
    const leidoHasta = new Date(leido_hasta).toISOString();
    await verificarFila(recursos.lecturas, await lecturaId(conversacionId, participanteId, leidoHasta),
      { conversacionId, participanteId, leidoHasta }, permisosConversacion(conversacion));
    resumen.lecturas++;
  }
  console.log(`${copiar ? 'Copiado y verificado' : 'Validado sin escrituras'}: ${JSON.stringify(resumen)}.`);
}

ejecutar().catch((error) => { console.error(error.message); process.exitCode = 1; });
