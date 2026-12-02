# Migración del chat

## Contratos actuales

`RepositorioConversaciones`, `RepositorioMensajes` y `ObservadorMensajes` aíslan los consumidores del proveedor. Una conversación vincula un cliente y un vendedor. Si es una consulta general, `productoId` es `null`. Si se abrió desde un producto, conserva su ID. El mensaje tiene un ID estable, autor, fecha y contenido de texto o referencia de imagen. La suite común comprueba reutilización de ambos tipos de conversación, permisos, historial, referencias de imagen, entrega de eventos y cancelación. Actualmente se ejecuta contra datos en memoria.

Contratos añadidos en la fase 2 de interfaz, también en `chat/aplicacion/repositorio-chat.ts`: `CanalPresencia` (presencia al observar y escritura temporal, para Realtime Presence y Broadcast), `RepositorioLecturas` (lectura persistente por participante que solo avanza) y `AlmacenAdjuntos` (subida de imágenes y resolución de referencias, para Storage). `SelectorImagenes` abre la galería del sistema y `MonitorConexion` expone el estado real de la red. El caso de uso `crearResumenConversaciones` compone conversaciones, mensajes, lecturas, catálogo completo y nombres de perfil. `SimulacionChat` solo existe con adaptadores simulados y no forma parte del contrato de producción.

## Primera integración con Supabase

1. Persistir conversaciones, mensajes y confirmaciones de lectura en Database. Aplicar RLS por participante y mantener el rol de vendedor bajo control de servidor.
2. Guardar imágenes en Storage con permisos alineados a la conversación. Normalizar las referencias de archivo para que el historial pueda migrar.
3. Implementar Realtime para eventos de mensajes, presencia y escritura. Mantener lectura como dato persistente y los indicadores de presencia y escritura como señales temporales.
4. Preparar una cola SQLite y archivos duraderos en FileSystem. Reintentar con el mismo ID, aplicar idempotencia en destino y recuperar el historial desde un cursor al reconectar.

## Paso a Appwrite

1. Implementar los mismos contratos con Appwrite y mapear identidades. Supabase Auth seguirá como identidad principal. Un puente de servidor validará su sesión y emitirá tokens Appwrite para que Realtime aplique permisos por participante.
2. Extender la suite común con paginación, orden estable, lectura, presencia, escritura, reconexión y reintentos. Ejecutarla para ambos proveedores en entornos de prueba.
3. Copiar conversaciones y mensajes de forma reejecutable, conservando IDs de dominio, fechas, orden, permisos y referencias de adjuntos. Verificar recuentos, muestras y acceso a archivos.
4. Sincronizar el tramo final con una ventana de corte acordada. Cambiar la fábrica en composición y validar el historial y las suscripciones. Conservar el origen y definir cómo reconciliar mensajes nuevos si se requiere reversión.

Las pantallas y los casos de uso seguirán consumiendo los contratos de aplicación durante el cambio de proveedor.

El futuro adaptador implementará `abrirConversacionGeneral(clienteId)`. El servidor asignará al vendedor, reutilizará la conversación general vigente del cliente y evitará duplicados concurrentes. Las consultas por producto seguirán siendo únicas por cliente, producto y vendedor. Al copiar los datos se conservarán los identificadores de ambos tipos de conversación y el valor nulo se traducirá al contrato de dominio sin inventar un producto. La contraparte solo podrá consultar el nombre visible cuando comparta una conversación. Teléfono, biografía, correo y demás datos del perfil seguirán bajo los permisos de la cuenta propietaria.

## Implementación local de Supabase

El adaptador inicial implementa conversaciones por producto, historial paginado, mensajes de texto y referencias de imagen, lecturas persistentes y suscripciones a cambios de PostgreSQL. Al suscribirse o resuscribirse, vuelve a consultar el historial y elimina duplicados por ID. La bandeja invalida su proyección al llegar conversaciones, mensajes o lecturas. Se remueven canales al desmontar y cambiar de cuenta.

Presencia y escritura usan concesiones temporales en `actividad_chat`, con propietario verificado y expiración calculada en el servidor. La escritura vence en cinco segundos y la presencia en 35 segundos sin latido. Esto permite obtener ambos indicadores mediante Realtime con RLS y evita confiar en el ID declarado en un payload efímero. Las lecturas persistentes avanzan hasta un mensaje ajeno real de la conversación.

La cola local conserva el ID y la referencia del adjunto entre intentos. El envío se reanuda cuando vuelve Internet, al iniciar sesión o por reintento manual. El servicio elimina la copia local al confirmar o descartar el pendiente. Se usa el mismo ID para detectar respuestas perdidas de un envío previo. Los archivos subidos y luego abandonados antes del envío pueden requerir mantenimiento de Storage.

Para un adaptador futuro se conserva `ChatContrato` y la suite `probarContratoChat` en `escenarios-contrato-chat.ts`. El escenario inyecta tres clientes, dueños de una conversación de prueba, dos productos, un generador de IDs y un preparador de adjuntos. Las cuentas y conversaciones se preparan en un entorno aislado por escenario. La suite se ejecutó contra el repositorio simulado. En PostgreSQL local se validaron las tablas y políticas de Supabase. La misma suite sigue pendiente contra un Supabase remoto real y, más adelante, contra Appwrite.
