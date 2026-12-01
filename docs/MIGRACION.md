# Migración del chat

## Contratos actuales

`RepositorioConversaciones`, `RepositorioMensajes` y `ObservadorMensajes` aíslan los consumidores del proveedor. Una conversación vincula producto, cliente y vendedor. El mensaje tiene un ID estable, autor, fecha y contenido de texto o referencia de imagen. La suite inicial comprueba reutilización de conversaciones, permisos, historial, referencias de imagen, entrega de eventos y cancelación. Actualmente se ejecuta contra datos en memoria.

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
