# Migración definitiva del chat a Appwrite

Supabase Auth identifica al cliente y al vendedor. Supabase conserva perfiles, roles, catálogo, favoritos, carrito, pedidos y cuestionario. Appwrite guarda las conversaciones, los mensajes, las lecturas, las concesiones temporales de actividad y las imágenes. TablesDB y Realtime se consumen con `react-native-appwrite`. La Edge Function valida la sesión de Supabase y controla las escrituras en Appwrite.

## Configuración remota y corte

1. En **Appwrite Console → Overview → Add platform**, registra Android y, si usarás iOS, también iOS con el identificador `com.bloomeskin.app`. Para las pruebas remotas en Node o la vista web, registra una plataforma Web con host `localhost` y agrega el host del despliegue web si corresponde. Usa el endpoint regional completo con `/v1` y el Project ID que ya están en `.env`. [Plataformas React Native](https://appwrite.io/docs/quick-starts/react-native)
2. En **Appwrite Console → Integrations → API keys**, crea una clave de aprovisionamiento con `databases.read`, `databases.write`, `tables.read`, `tables.write`, `columns.read`, `columns.write`, `indexes.read`, `indexes.write`, `buckets.read` y `buckets.write`. Crea otra clave para el puente y migración con `users.read`, `users.write`, `sessions.write`, `rows.read`, `rows.write`, `files.read` y `files.write`. Las claves son exclusivas de servidor. Configura una duración de sesión acotada en **Auth → Policies → Sessions**. La app recibe un JWT de hasta 15 minutos y guarda ese token solo en memoria. [Claves y permisos de Appwrite](https://appwrite.io/docs/partners/project/api-keys)
3. En la raíz, crea `.env.chat.local` con los tres valores de abajo. El archivo está excluido de Git. La clave de Supabase con acceso de servidor se usa localmente para leer los datos originales. La Edge Function recibe su propia clave de Supabase desde el entorno de esa plataforma.

```dotenv
APPWRITE_ADMIN_KEY=clave_de_aprovisionamiento
APPWRITE_API_KEY=clave_del_puente
SUPABASE_SERVICE_ROLE_KEY=clave_service_role_del_origen
```

4. Ejecuta el siguiente comando con Node 24 para crear y comprobar las cuatro tablas y el bucket privado. Se puede repetir y falla si encuentra recursos con permisos generales o un esquema incompatible.

```powershell
node --env-file=.env --env-file=.env.chat.local scripts/configurar-chat-appwrite.mjs
```

5. Crea otro archivo ignorado por Git, `.env.chat.funcion.local`, con los valores reales de Appwrite. Deben corresponder exactamente al proyecto indicado por la app.

```dotenv
APPWRITE_ENDPOINT=https://region.cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=id_del_proyecto_appwrite
APPWRITE_API_KEY=clave_del_puente
```

6. En PowerShell, reemplaza `REFERENCIA_REAL_DE_SUPABASE` por el identificador del proyecto de Supabase. Despliega el puente. La función comprueba todos los Bearer mediante Supabase Auth. La opción en `config.toml` evita que el verificador heredado del gateway se adelante a esa comprobación.

```powershell
$referenciaSupabase = 'REFERENCIA_REAL_DE_SUPABASE'
npx.cmd supabase login
npx.cmd supabase secrets set --project-ref $referenciaSupabase --env-file .env.chat.funcion.local
npx.cmd supabase functions deploy chat-appwrite --project-ref $referenciaSupabase
```

7. Comprueba que Supabase tiene aplicada [20261201000700_lectura_servidor_chat.sql](../supabase/migrations/20261201000700_lectura_servidor_chat.sql). Si el script devuelve `42501` al leer una tabla, ejecuta ese archivo desde SQL Editor. Otorga únicamente `SELECT` a `service_role` sobre las tres tablas del historial y las dos que consulta el puente. RLS permanece habilitada. Pide a ambos participantes que terminen los envíos pendientes y cierren el chat antes de copiar. Conserva los dispositivos sin escribir durante el corte para obtener una lectura consistente del origen. Ejecuta los dos comandos y comprueba que los recuentos coinciden.

```powershell
node --env-file=.env --env-file=.env.chat.local scripts/migrar-chat-appwrite.mjs migrar
node --env-file=.env --env-file=.env.chat.local scripts/migrar-chat-appwrite.mjs validar
```

8. Añade `EXPO_PUBLIC_PROVEEDOR_CHAT=appwrite` a `.env` y ejecuta `npx.cmd expo start --clear`. Abre una cuenta de cliente y otra de vendedor en dos dispositivos. Verifica una conversación anterior de cada tipo, imágenes anteriores, nombres, nuevos mensajes en vivo con emoji, adjuntos, presencia, escritura, lecturas y contador. Desconecta al cliente, encola un texto y un adjunto, reconecta y comprueba que cada mensaje llega una sola vez. Entra como tercer cliente para comprobar que su bandeja y sus acciones quedan limitadas a sus propias conversaciones.

`validar` comprueba cada fila original en el destino y compara SHA-256 de cada adjunto de un mensaje. Conserva IDs de conversación, IDs de dominio de mensajes, participantes, fechas, contenido, referencias y permisos. Los IDs de filas de mensaje y archivo en Appwrite se derivan por SHA-256 para respetar su límite de 36 caracteres. Las concesiones temporales de presencia y escritura se vuelven a publicar al abrir las pantallas. Si un componente de la cola ya había subido un archivo justo antes del corte, el puente puede recuperar ese archivo concreto de Supabase al confirmar el mensaje de su autor autorizado.

Para volver al proveedor anterior, pausa nuevos envíos, vacía la cola y cambia a `EXPO_PUBLIC_PROVEEDOR_CHAT=supabase`. Reinicia Metro o genera otro APK. Los datos posteriores al corte quedan en el proveedor que los recibió. Si necesitas reunirlos tras una reversión, conserva el origen y el destino y programa una reconciliación antes de reabrir las escrituras.

## Pruebas de contrato y seguridad

Las suites locales se ejecutan con `npm.cmd test -- --runInBand`, `node --test scripts/probar-servicio-chat-appwrite.test.mjs` y `node scripts/verificar-sql-supabase.cjs` (requiere el PGlite de la verificación Supabase existente). La prueba de Node usa un doble de almacenamiento y comprueba aislamiento, idempotencia y permisos por participante. La verificación remota emplea los dos adaptadores reales y añade una suscripción WebSocket directa al canal de Appwrite, comprobando que el vendedor recibe el evento y el tercero queda excluido.

Para activar los contratos remotos, usa **proyectos aislados**. Aplica las siete migraciones de Supabase, registra y promueve un único vendedor y publica dos productos suyos. Prepara Appwrite y despliega el puente en ese Supabase de pruebas siguiendo los pasos anteriores. Crea `.env.chat.pruebas.local` con estos valores. La suite crea clientes desechables y datos de prueba.

```dotenv
BLOOME_PRUEBAS_REMOTAS_AISLADAS=si
BLOOME_PRUEBAS_SUPABASE_URL=https://supabase-de-pruebas.supabase.co
BLOOME_PRUEBAS_SUPABASE_PUBLICABLE=sb_publishable_de_pruebas
BLOOME_PRUEBAS_SUPABASE_SERVICIO=service_role_de_pruebas
BLOOME_PRUEBAS_VENDEDOR_CORREO=correo_de_pruebas
BLOOME_PRUEBAS_VENDEDOR_CLAVE=clave_de_pruebas
BLOOME_PRUEBAS_PRODUCTO=producto-1
BLOOME_PRUEBAS_OTRO_PRODUCTO=producto-2
BLOOME_PRUEBAS_APPWRITE_ENDPOINT=https://region.cloud.appwrite.io/v1
BLOOME_PRUEBAS_APPWRITE_PROYECTO=id_appwrite_de_pruebas
```

```powershell
node --env-file=.env.chat.pruebas.local node_modules/jest/bin/jest.js --runInBand contratos-remotos-chat
```

## Comparación para la grabación

| Área | Supabase Realtime | Appwrite Realtime |
| --- | --- | --- |
| Inicio de sesión | Supabase Auth y perfil de Supabase | La misma sesión. El puente comprueba el Bearer y emite un JWT específico de Appwrite |
| Persistencia y eventos | Tablas con RLS, `postgres_changes` y Storage | TablesDB, filas privadas y canales de Appwrite. Archivos con permisos individuales |
| Apertura, envío y lecturas | RPC y escrituras protegidas por RLS | El puente comprueba rol, participantes y autoría y escribe con permisos individuales |
| Presencia y escritura | Concesiones temporales SQL | Concesiones temporales con expiración de servidor, publicadas en Appwrite Realtime |
| Offline | SQLite, FileSystem e IDs estables | Misma cola, almacenamiento local e IDs. Los adaptadores de destino controlan la idempotencia |

Archivos nuevos. [Selector del proveedor](../src/composicion/crear-proveedor-chat.ts), [adaptador](../src/funcionalidades/chat/infraestructura/chat-appwrite.ts), [mapeadores](../src/funcionalidades/chat/infraestructura/mapeadores-chat-appwrite.ts), [puente móvil](../src/funcionalidades/chat/infraestructura/puente-appwrite.ts), [sesión y realtime](../src/funcionalidades/chat/infraestructura/realtime-appwrite.ts), [actividad](../src/funcionalidades/chat/infraestructura/actividad-appwrite.ts) y [adjuntos](../src/funcionalidades/chat/infraestructura/adjuntos-appwrite.ts). En servidor están [la Edge Function](../supabase/functions/chat-appwrite/index.ts), [el servicio](../supabase/functions/_shared/servicio-chat-appwrite.mjs) y [el transporte REST](../supabase/functions/_shared/appwrite-chat.mjs). También se agregaron los scripts de configuración, copia y pruebas y la suite remota.

Archivos modificados. Composición de dependencias, configuración de Expo, EAS, entorno, TypeScript y Jest, manifiestos npm y el escenario común de pruebas. Los cambios de infraestructura se pueden seguir desde `crear-proveedor-chat.ts`.

Capas intactas. Presentación y dominio de chat, `repositorio-chat.ts`, `iniciar-consulta.ts`, `resumir-conversaciones.ts`, `cola-chat.ts`, SQLite, FileSystem y los adaptadores originales de Supabase. Los consumidores conservan su contrato.

```powershell
git show cbb2abf:src/composicion/crear-dependencias-supabase.ts
git diff cbb2abf -- src/composicion/crear-dependencias-supabase.ts
Get-Content src/composicion/crear-proveedor-chat.ts
git diff --exit-code cbb2abf -- src/funcionalidades/chat/presentacion src/funcionalidades/chat/dominio src/funcionalidades/chat/aplicacion/repositorio-chat.ts src/funcionalidades/chat/aplicacion/iniciar-consulta.ts src/funcionalidades/chat/aplicacion/resumir-conversaciones.ts src/funcionalidades/chat/aplicacion/cola-chat.ts src/funcionalidades/chat/infraestructura/chat-supabase.ts
```

### Guion técnico de 4 minutos y 45 segundos

Usa estos fragmentos al cambiar entre el contrato, la fábrica y el adaptador.

```ts
export interface RepositorioMensajes {
  listarMensajes(conversacionId: string, participanteId: string): Promise<readonly Mensaje[]>;
  enviarMensaje(mensaje: Mensaje): Promise<Mensaje>;
}
```

```ts
  const puente = crearPuenteAppwrite(cliente, origen, clavePublica);
  const plataforma = Platform.OS === 'web' ? globalThis.location?.hostname ?? 'localhost' : 'com.bloomeskin.app';
  const realtime = crearRealtimeAppwrite({ endpoint, proyecto, plataforma }, puente, red);
  return {
    ...crearChatAppwrite(puente, realtime),
    presencia: crearActividadAppwrite(puente, realtime, red),
    adjuntos: crearAdjuntosAppwrite(puente),
    reiniciarSesion: realtime.reiniciar,
  };
```

```ts
        const nueva = await destino.realtime.subscribe<T>(canales, (evento) => {
          if (activo && destino === vigente) recibir(evento);
        });
```

| Tiempo | Qué mostrar |
| --- | --- |
| 0:00–0:40 | El commit `cbb2abf` y la grabación original. Muestra `RepositorioConversaciones`, `RepositorioMensajes` y `ObservadorMensajes` en `repositorio-chat.ts`. Explica la segregación de interfaces (ISP) y la inversión de dependencias (DIP). |
| 0:40–1:20 | El bloque `if (proveedor === 'supabase')` y el retorno con `...crearChatAppwrite(puente, realtime)` en `crear-proveedor-chat.ts`. Muestra el diff de composición y el diff vacío de las capas intactas para abierto/cerrado (OCP). |
| 1:20–2:00 | `verificarUsuario` en `index.ts`, `case 'sesion'` y `exigirConversacion` en `servicio-chat-appwrite.mjs`. Muestra `permisosLectura` en `appwrite-chat.mjs` y la consola con acceso privado. El puente autoriza y el adaptador traduce y conecta (SRP). |
| 2:00–2:40 | `aMensajeAppwrite` en el mapeador y `destino.realtime.subscribe<T>` en `realtime-appwrite.ts`. Muestra la ejecución de `probarContratoChat` para los dos adaptadores y su resultado real cuando hayas corrido la suite (LSP). |
| 2:40–4:10 | La salida de `validar`, una conversación histórica de producto y una general. Envía un texto y una imagen entre dos dispositivos y muestra la lectura. Desconecta, envía y reconecta para mostrar el reintento. |
| 4:10–4:45 | `EXPO_PUBLIC_PROVEEDOR_CHAT=appwrite` en la configuración y el APK del perfil `grabacion`. Explica que la misma superficie de chat funciona con ambos proveedores y que Supabase sigue al cargo del resto de la aplicación. |

## Generar el APK Android

1. Ejecuta `npx.cmd eas-cli@latest login`. Si el proyecto todavía no está vinculado a EAS, ejecuta `npx.cmd eas-cli@latest init`.
2. En **Expo Dashboard → proyecto → Environment variables → Preview**, registra los cinco valores públicos usados en `.env.example`. Usa `appwrite` para `EXPO_PUBLIC_PROVEEDOR_CHAT`. `.env` es local y queda fuera del repositorio. Las claves de servidor permanecen fuera de EAS.
3. Ejecuta `npx.cmd eas-cli@latest build --platform android --profile grabacion`. Si EAS solicita credenciales de firma, selecciona la clave de esta aplicación o la generación de una cuando sea la primera compilación. Descarga el APK desde la URL del build.

El perfil `grabacion` usa distribución interna y el entorno `preview`. [APK de instalación](https://docs.expo.dev/build-reference/apk/) · [Variables de EAS](https://docs.expo.dev/eas/environment-variables/)
