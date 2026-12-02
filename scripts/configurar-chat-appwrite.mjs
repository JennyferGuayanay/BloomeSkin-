import { setTimeout as esperar } from 'node:timers/promises';
import { crearAdminAppwrite, limiteImagen, recursos, rutaTabla, tiposImagen } from '../supabase/functions/_shared/appwrite-chat.mjs';

const admin = crearAdminAppwrite({
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
  proyecto: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
  clave: process.env.APPWRITE_ADMIN_KEY,
});

const cadena = (key, size, required = true) => ({ ruta: 'string', datos: { key, size, required } });
const fecha = (key) => ({ ruta: 'datetime', datos: { key, required: true } });
const booleano = (key) => ({ ruta: 'boolean', datos: { key, required: true } });
const indice = (key, columns, type = 'key', orders = columns.map(() => 'ASC')) => ({ key, columns, type, orders });

const esquema = [
  {
    tabla: recursos.conversaciones,
    columnas: [cadena('clienteId', 36), cadena('vendedorId', 36), cadena('productoId', 100, false), booleano('general'), cadena('clave', 36)],
    indices: [indice('clave_unica', ['clave'], 'unique'), indice('por_cliente', ['clienteId']),
      indice('por_vendedor', ['vendedorId']), indice('general_cliente', ['clienteId', 'general']),
      indice('participantes', ['clienteId', 'vendedorId'])],
  },
  {
    tabla: recursos.mensajes,
    columnas: [cadena('idDominio', 100), cadena('conversacionId', 36), cadena('autorId', 36), fecha('creadoEn'),
      cadena('tipo', 6), cadena('texto', 4000, false), cadena('referencia', 174, false), cadena('descripcion', 280, false)],
    indices: [indice('orden_temporal', ['conversacionId', 'creadoEn'], 'unique'),
      indice('lectura_por_autor', ['conversacionId', 'autorId', 'creadoEn'])],
  },
  {
    tabla: recursos.lecturas,
    columnas: [cadena('conversacionId', 36), cadena('participanteId', 36), fecha('leidoHasta')],
    indices: [indice('lectura_reciente', ['conversacionId', 'participanteId', 'leidoHasta'])],
  },
  {
    tabla: recursos.actividad,
    columnas: [cadena('conversacionId', 36), cadena('participanteId', 36), fecha('vence'), fecha('escribeHasta')],
    indices: [indice('actividad_vigente', ['conversacionId', 'vence'])],
  },
];

async function asegurar(ruta, coleccion, datos) {
  const actual = await admin.opcional(ruta);
  return actual ?? admin.peticion(coleccion, { metodo: 'POST', datos });
}

async function disponible(ruta) {
  for (let intento = 0; intento < 90; intento++) {
    const recurso = await admin.opcional(ruta);
    if (recurso?.status === 'available') return recurso;
    if (recurso?.status === 'failed' || recurso?.status === 'stuck') throw new Error(`Appwrite no pudo preparar ${ruta}.`);
    await esperar(1000);
  }
  throw new Error(`Appwrite todavía está preparando ${ruta}. Ejecuta el comando de nuevo.`);
}

function exigirPrivado(actual, seguridad, nombre) {
  if (actual[seguridad] !== true || actual.enabled !== true || actual.$permissions?.length !== 0) {
    throw new Error(`${nombre} debe estar habilitado, sin permisos de colección y con seguridad individual.`);
  }
}

async function configurar() {
  await asegurar(`/tablesdb/${recursos.base}`, '/tablesdb', { databaseId: recursos.base, name: 'Chat Bloomé Skin', enabled: true });
  const directorio = `/tablesdb/${recursos.base}/tables`;
  for (const { tabla, columnas, indices } of esquema) {
    const ruta = rutaTabla(tabla);
    const actual = await asegurar(ruta, directorio, { tableId: tabla, name: tabla, rowSecurity: true, permissions: [], enabled: true });
    exigirPrivado(actual, 'rowSecurity', tabla);
    for (const columna of columnas) {
      const individual = `${ruta}/columns/${columna.datos.key}`;
      await asegurar(individual, `${ruta}/columns/${columna.ruta}`, columna.datos);
      const disponibleColumna = await disponible(individual);
      if (disponibleColumna.required !== columna.datos.required || (columna.datos.size && disponibleColumna.size !== columna.datos.size)) {
        throw new Error(`La columna ${tabla}.${columna.datos.key} tiene un esquema distinto.`);
      }
    }
    for (const datos of indices) {
      const individual = `${ruta}/indexes/${datos.key}`;
      await asegurar(individual, `${ruta}/indexes`, datos);
      const disponibleIndice = await disponible(individual);
      if (disponibleIndice.type !== datos.type || JSON.stringify(disponibleIndice.columns) !== JSON.stringify(datos.columns)) {
        throw new Error(`El índice ${tabla}.${datos.key} tiene un esquema distinto.`);
      }
    }
    console.log(`Tabla lista: ${tabla}`);
  }
  const cubo = await asegurar(`/storage/buckets/${recursos.cubo}`, '/storage/buckets', {
    bucketId: recursos.cubo, name: 'Adjuntos de chat', fileSecurity: true, enabled: true, permissions: [],
    maximumFileSize: limiteImagen, allowedFileExtensions: [...Object.values(tiposImagen), 'jpeg'],
  });
  exigirPrivado(cubo, 'fileSecurity', recursos.cubo);
  if (cubo.maximumFileSize !== limiteImagen || Object.values(tiposImagen).some((tipo) => !cubo.allowedFileExtensions.includes(tipo))) {
    throw new Error('Configura el cubo para 8 MB y los formatos jpg, png, webp, heic y heif.');
  }
  console.log('Recursos privados de Appwrite listos.');
}

configurar().catch((error) => { console.error(error.message); process.exitCode = 1; });
