const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.resolve(path.dirname(require.resolve('./verificar-sql-supabase.cjs')), '..');
const motor = process.env.BLOOME_PGLITE_MODULO ?? path.join(raiz, '.expo/validacion-sql/node_modules/@electric-sql/pglite');
const { PGlite } = require(motor);

const cliente = '00000000-0000-4000-8000-000000000001';
const vendedor = '00000000-0000-4000-8000-000000000002';
const tercero = '00000000-0000-4000-8000-000000000003';
const idMensaje = `${cliente}-prueba`;
const idFoto = `${cliente}-foto`;

async function verificar() {
  const db = new PGlite();
  try {
    // Sustitutos mínimos del esquema administrado. Se ejercita SQL/RLS, sin emular Auth HTTP,
    // la firma de Storage ni el servidor WebSocket de Supabase.
    await db.exec(`
      CREATE ROLE anon NOLOGIN;
      CREATE ROLE authenticated NOLOGIN;
      CREATE ROLE service_role NOLOGIN BYPASSRLS;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users(id uuid PRIMARY KEY, email text NOT NULL, raw_user_meta_data jsonb);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
        SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
      $$;
      GRANT USAGE ON SCHEMA auth TO anon,authenticated;
      CREATE SCHEMA storage;
      CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      CREATE TABLE storage.objects(bucket_id text references storage.buckets,name text,primary key(bucket_id,name));
      CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
        SELECT (string_to_array($1,'/'))[1:cardinality(string_to_array($1,'/'))-1]
      $$;
      ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
      GRANT USAGE ON SCHEMA storage TO anon,authenticated;
      GRANT SELECT ON storage.objects TO anon,authenticated;
      GRANT INSERT ON storage.objects TO authenticated;
      CREATE PUBLICATION supabase_realtime;
    `);
    const migraciones = path.join(raiz, 'supabase/migrations');
    const archivos = fs.readdirSync(migraciones).filter((nombre) => nombre.endsWith('.sql')).sort();
    const aplicar = (nombre) => db.exec(fs.readFileSync(path.join(migraciones, nombre), 'utf8'));
    const migracionGeneral = '20261201000600_nombres_chat_general.sql';
    for (const nombre of archivos.filter((archivo) => archivo < migracionGeneral)) await aplicar(nombre);
    await db.query(`INSERT INTO auth.users VALUES
      ($1,'cliente@example.invalid','{"rol":"vendedor"}'),($2,'vendedor@example.invalid','{}'),($3,'tercero@example.invalid','{}')`,
    [cliente,vendedor,tercero]);
    const leer = async (consulta, valores) => (await db.query(consulta,valores)).rows;
    assert.equal((await leer('SELECT rol FROM perfiles WHERE usuario_id=$1',[cliente]))[0].rol,'cliente');
    await db.query("UPDATE perfiles SET rol='vendedor' WHERE usuario_id=$1",[vendedor]);
    const semilla = fs.readFileSync(path.join(raiz, 'supabase/seed.sql'), 'utf8')
      .replace('cambiar-vendedor@example.invalid','vendedor@example.invalid');
    await db.exec(semilla);
    await db.exec(semilla);
    assert.equal((await leer('SELECT count(*)::int AS cantidad FROM productos'))[0].cantidad,12);
    assert.equal((await leer('SELECT count(*)::int AS cantidad FROM fichas_producto'))[0].cantidad,12);

    async function actuar(rol, usuario = '') {
      await db.exec('RESET ROLE');
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[usuario]);
      await db.exec(rol === 'anon' ? 'SET ROLE anon' : 'SET ROLE authenticated');
    }

    await actuar('anon');
    assert.equal((await leer('SELECT id FROM productos')).length,12);
    await assert.rejects(leer('SELECT * FROM perfiles'));
    await actuar('authenticated',cliente);
    await assert.rejects(leer("UPDATE perfiles SET rol='vendedor' WHERE usuario_id=$1",[cliente]));
    assert.equal((await leer("UPDATE productos SET activo=false WHERE id='producto-1' RETURNING id")).length,0);
    assert.equal((await leer('SELECT * FROM perfiles WHERE usuario_id=$1',[vendedor])).length,0);
    const avatar = `${cliente}/avatar`;
    const fotoProducto = `${vendedor}/producto-1/catalogo`;
    await leer("INSERT INTO storage.objects VALUES('perfiles',$1)",[avatar]);
    await assert.rejects(leer("INSERT INTO storage.objects VALUES('perfiles',$1)",[`${tercero}/avatar`]));
    await assert.rejects(leer("INSERT INTO storage.objects VALUES('productos',$1)",[fotoProducto]));
    await leer("SELECT guardar_resultado_piel($1,array['mixta','seca'],'mixta')",[cliente]);
    assert.equal((await leer('SELECT tipo_piel FROM perfiles WHERE usuario_id=$1',[cliente]))[0].tipo_piel,'mixta');
    await assert.rejects(leer("SELECT guardar_resultado_piel($1,array['seca'],'seca')",[tercero]));
    const [{ id }] = await leer("SELECT (public.abrir_conversacion('producto-1',$1)).id",[cliente]);
    assert.equal((await leer("SELECT (public.abrir_conversacion('producto-1',$1)).id",[cliente]))[0].id,id);
    await assert.rejects(leer("SELECT public.abrir_conversacion('producto-1',$1)",[tercero]));
    await leer("INSERT INTO mensajes(id,conversacion_id,tipo,texto) VALUES($1,$2,'texto','Hola 🌿')",[idMensaje,id]);
    await assert.rejects(leer("INSERT INTO mensajes(id,conversacion_id,tipo,texto) VALUES($1,$2,'texto','Reintento')",[idMensaje,id]),
      { code: '23505' });
    await assert.rejects(leer("INSERT INTO mensajes(id,conversacion_id,autor_id,tipo,texto) VALUES($1,$2,$3,'texto','Falso')",
      [`${cliente}-falso`,id,vendedor]));
    const ruta = `${id}/${cliente}/${idFoto}`;
    await leer("INSERT INTO storage.objects VALUES('chat-adjuntos',$1)",[ruta]);
    await leer("INSERT INTO mensajes(id,conversacion_id,tipo,referencia) VALUES($1,$2,'imagen',$3)",[idFoto,id,ruta]);
    await leer('SELECT publicar_actividad_chat($1,$2,$3,true,true)',[id,cliente,'prueba-1']);

    await db.exec('RESET ROLE');
    await leer("UPDATE auth.users SET raw_user_meta_data = jsonb_build_object('nombre', '  Ana María  ') WHERE id=$1",[cliente]);
    await aplicar(migracionGeneral);
    const permisosServidor = '20261201000700_lectura_servidor_chat.sql';
    const tablasServidor = ['conversaciones', 'lecturas', 'mensajes', 'perfiles', 'productos'];
    const permisos = () => leer(`SELECT relname AS tabla, relrowsecurity AS rls,
      has_table_privilege('service_role', oid, 'SELECT') AS lectura,
      has_table_privilege('service_role', oid, 'UPDATE') AS escritura
      FROM pg_class WHERE relname = ANY($1::name[]) AND relnamespace = 'public'::regnamespace
      ORDER BY relname`, [tablasServidor]);
    assert.deepEqual(await permisos(), tablasServidor.map((tabla) => ({ tabla, rls: true, lectura: false, escritura: false })));
    await aplicar(permisosServidor);
    assert.deepEqual(await permisos(), tablasServidor.map((tabla) => ({ tabla, rls: true, lectura: true, escritura: false })));
    await db.query("INSERT INTO auth.users VALUES ($1,'nueva@example.invalid',jsonb_build_object('nombre','  Lucía  '))",
      ['00000000-0000-4000-8000-000000000004']);
    assert.equal((await leer("SELECT nombre FROM perfiles WHERE nombre='Lucía'")).length,1);
    await actuar('authenticated',cliente);
    assert.equal((await leer('SELECT nombre FROM perfiles'))[0].nombre,'Ana María');
    assert.equal((await leer("SELECT (abrir_conversacion('producto-1',$1)).id",[cliente]))[0].id,id);
    const [general] = await leer('SELECT * FROM abrir_conversacion(NULL,$1)',[cliente]);
    assert.equal(general.producto_id,null);
    assert.equal(general.vendedor_id,vendedor);
    assert.notEqual(general.id,id);
    assert.equal((await leer('SELECT * FROM abrir_conversacion(NULL,$1)',[cliente]))[0].id,general.id);
    await assert.rejects(leer('SELECT * FROM abrir_conversacion(NULL,$1)',[tercero]));
    await leer("UPDATE perfiles SET nombre='Ana' WHERE usuario_id=$1",[cliente]);
    const idGeneral = `${cliente}-general`;
    await leer("INSERT INTO mensajes(id,conversacion_id,tipo,texto) VALUES($1,$2,'texto','Consulta general')",[idGeneral,general.id]);
    const idAdjuntoGeneral = `${cliente}-general-foto`;
    const rutaGeneral = `${general.id}/${cliente}/${idAdjuntoGeneral}`;
    await leer("INSERT INTO storage.objects VALUES('chat-adjuntos',$1)",[rutaGeneral]);
    await leer("INSERT INTO mensajes(id,conversacion_id,tipo,referencia) VALUES($1,$2,'imagen',$3)",[idAdjuntoGeneral,general.id,rutaGeneral]);
    await leer('SELECT publicar_actividad_chat($1,$2,$3,true,true)',[general.id,cliente,'general-1']);

    await actuar('authenticated',tercero);
    assert.equal((await leer('SELECT nombre_contraparte($1) AS nombre',[cliente]))[0].nombre,null);
    assert.equal((await leer('SELECT * FROM conversaciones WHERE id=$1',[general.id])).length,0);
    assert.equal((await leer('SELECT * FROM mensajes WHERE conversacion_id=$1',[general.id])).length,0);
    assert.equal((await leer('SELECT * FROM storage.objects WHERE name=$1',[rutaGeneral])).length,0);
    assert.equal((await leer('SELECT * FROM resultados_piel')).length,0);
    assert.equal((await leer('SELECT * FROM conversaciones WHERE id=$1',[id])).length,0);
    assert.equal((await leer('SELECT * FROM mensajes WHERE conversacion_id=$1',[id])).length,0);
    assert.equal((await leer('SELECT * FROM storage.objects WHERE name=$1',[ruta])).length,0);
    assert.equal((await leer('SELECT * FROM storage.objects WHERE name=$1',[avatar])).length,0);
    assert.equal((await leer('SELECT * FROM leer_actividad_chat($1)',[id])).length,0);
    await assert.rejects(leer("INSERT INTO mensajes(id,conversacion_id,tipo,texto) VALUES($1,$2,'texto','Ajeno')",[`${tercero}-ajeno`,id]));
    await assert.rejects(leer("INSERT INTO storage.objects VALUES('chat-adjuntos',$1)",[`${id}/${tercero}/privado`]));
    await assert.rejects(leer('SELECT marcar_leida($1,$2,now())',[id,tercero]));

    await actuar('authenticated',vendedor);
    await assert.rejects(leer('SELECT * FROM abrir_conversacion(NULL,$1)',[vendedor]));
    await leer("UPDATE perfiles SET nombre='Tienda Bloomé' WHERE usuario_id=$1",[vendedor]);
    assert.equal((await leer('SELECT nombre_contraparte($1) AS nombre',[cliente]))[0].nombre,'Ana');
    assert.equal((await leer('SELECT * FROM perfiles WHERE usuario_id=$1',[cliente])).length,0);
    assert.equal((await leer('SELECT id FROM mensajes WHERE conversacion_id=$1',[general.id])).length,2);
    assert.equal((await leer('SELECT * FROM storage.objects WHERE name=$1',[rutaGeneral])).length,1);
    assert.deepEqual(await leer('SELECT * FROM leer_actividad_chat($1)',[general.id]),[{ participante_id:cliente,escribiendo:true }]);
    await leer('SELECT marcar_leida($1,$2,now()+interval \'1 minute\')',[general.id,vendedor]);
    assert.equal((await leer('SELECT participante_id FROM lecturas WHERE conversacion_id=$1',[general.id]))[0].participante_id,vendedor);
    await leer("INSERT INTO mensajes(id,conversacion_id,tipo,texto) VALUES($1,$2,'texto','Hola, ¿en qué te ayudo?')",
      [`${vendedor}-respuesta-general`,general.id]);
    assert.equal((await leer('SELECT id FROM mensajes WHERE conversacion_id=$1',[id])).length,2);
    assert.equal((await leer('SELECT * FROM storage.objects WHERE name=$1',[ruta])).length,1);
    assert.deepEqual(await leer('SELECT * FROM leer_actividad_chat($1)',[id]),[{ participante_id:cliente,escribiendo:true }]);
    await leer('SELECT marcar_leida($1,$2,now()+interval \'1 minute\')',[id,vendedor]);
    assert.equal((await leer('SELECT participante_id FROM lecturas WHERE conversacion_id=$1',[id]))[0].participante_id,vendedor);
    await assert.rejects(leer('SELECT publicar_actividad_chat($1,$2,$3,true,true)',[id,cliente,'falsa']));
    await leer("INSERT INTO storage.objects VALUES('productos',$1)",[fotoProducto]);
    await leer("UPDATE productos SET foto=$1 WHERE id='producto-1'",[fotoProducto]);
    await actuar('anon');
    assert.equal((await leer('SELECT * FROM storage.objects WHERE name=$1',[fotoProducto])).length,1);
    await actuar('authenticated',vendedor);
    await leer("UPDATE productos SET activo=false WHERE id='producto-1'");

    await actuar('authenticated',cliente);
    assert.equal((await leer('SELECT nombre_contraparte($1) AS nombre',[vendedor]))[0].nombre,'Tienda Bloomé');
    assert.equal((await leer('SELECT id FROM mensajes WHERE conversacion_id=$1',[general.id])).length,3);
    assert.equal((await leer('SELECT * FROM storage.objects WHERE name=$1',[fotoProducto])).length,0);
    await assert.rejects(leer("SELECT abrir_conversacion('producto-1',$1)",[cliente]));
    await assert.rejects(leer("SELECT cambiar_carrito($1,'producto-1',2,false)",[cliente]));
    await assert.rejects(leer("SELECT cambiar_carrito($1,'producto-2',2,false)",[tercero]));
    await leer("SELECT cambiar_carrito($1,'producto-2',2,false)",[cliente]);
    await leer("INSERT INTO favoritos(cliente_id,producto_id) VALUES($1,'producto-2')",[cliente]);
    await leer('SELECT confirmar_carrito($1)',[cliente]);
    assert.equal((await leer('SELECT total_centavos::int AS total FROM pedidos'))[0].total,3800);
    assert.equal((await leer('SELECT * FROM carrito')).length,0);
    await assert.rejects(leer('SELECT confirmar_carrito($1)',[cliente]));
    await actuar('authenticated',tercero);
    assert.equal((await leer('SELECT * FROM pedidos')).length,0);
    await db.exec('RESET ROLE');
    const consultaCatalogo = "SELECT id, vendedor_id, activo, foto, precio_centavos FROM productos ORDER BY id";
    const antes = await leer(consultaCatalogo);
    const catalogo = fs.readFileSync(path.join(raiz, 'supabase/actualizar_catalogo.sql'), 'utf8');
    await db.exec(catalogo);
    await db.exec(catalogo);
    assert.deepEqual(await leer(consultaCatalogo),antes);
    assert.equal((await leer("SELECT nombre FROM productos WHERE id='producto-2'"))[0].nombre,'Heartleaf Pore Control Cleansing Oil');
    assert.equal((await leer('SELECT count(*)::int AS cantidad FROM fichas_producto'))[0].cantidad,12);
    assert.equal((await leer('SELECT producto_id FROM favoritos'))[0].producto_id,'producto-2');
    assert.equal((await leer('SELECT total_centavos::int AS total FROM pedidos'))[0].total,3800);
    assert.equal((await leer('SELECT id FROM mensajes WHERE conversacion_id=$1',[id])).length,2);
    assert.equal((await leer('SELECT id FROM mensajes WHERE conversacion_id=$1',[general.id])).length,3);
    console.log('SQL local correcto: migración incremental, nombres, chat general y por producto, RLS, historial y catálogo actualizado sin perder referencias.');
  } finally {
    await db.close();
  }
}

verificar().catch((error) => { console.error(error); process.exitCode = 1; });
