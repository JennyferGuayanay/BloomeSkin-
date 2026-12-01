# Arquitectura

Expo SDK 57, Expo Router, TypeScript estricto y npm. Los archivos de `src/app` son rutas y layouts. Las pantallas y los contratos están en `src/funcionalidades`. `src/compartido` contiene controles y recursos de diseño reutilizados. `src/composicion` instancia dependencias y provee sesión, caché de consultas, gestos y área segura.

Cada funcionalidad incorpora solo las capas que utiliza. **Dominio** contiene modelos y reglas independientes. **Aplicación** define los contratos y alojará casos de uso con lógica reutilizable. **Infraestructura** implementa los contratos. **Presentación** usa los contratos inyectados y convierte estado y acciones en interfaz. Los contratos actuales son operaciones pequeñas y las pantallas de prueba los invocan directamente. Los casos de uso se extraerán cuando aparezcan reglas de negocio que coordinen varias operaciones.

## SOLID durante la Fase 1

| Principio | Aplicado en Fase 1 | Siguiente aplicación |
| --- | --- | --- |
| Responsabilidad única (SRP) | Los repositorios simulan datos. Los controles presentan acciones. La composición monta dependencias. | Ubicar validación de negocio, permisos y sincronización en sus módulos correspondientes. |
| Abierto/cerrado (OCP) | La fábrica central permite elegir otra implementación de los contratos. | Añadir los adaptadores Supabase y Appwrite y seleccionarlos desde composición. |
| Sustitución de Liskov (LSP) | Las pruebas verifican el contrato de chat contra un simulador. | Ejecutar las mismas expectativas con ambos servicios reales. |
| Segregación de interfaces (ISP) | Consulta y gestión de catálogo separadas. Conversaciones, mensajes y observación tienen contratos distintos. | Incorporar presencia, lectura y persistencia mediante contratos específicos según sus consumidores. |
| Inversión de dependencias (DIP) | Los contratos viven en aplicación y composición inyecta los adaptadores. | Los casos de uso recibirán contratos por parámetro. |

## Patrones durante la Fase 1

| Patrón | Implementado | Planificado |
| --- | --- | --- |
| Repository | Contratos y repositorios simulados de autenticación, catálogo, pedidos y chat | Repositorios persistentes remotos y cola local |
| Adapter | Implementaciones en memoria de los contratos de aplicación | Adaptadores Supabase, Appwrite y SQLite |
| Factory | `crearDependencias` construye los repositorios una vez por montaje de la raíz | Selección del proveedor de chat por composición |
| Observer | `observarMensajes` emite y devuelve una función de cancelación | Suscripciones Realtime, presencia y reconexión |
| Mapper | `aSesion` proyecta las cuentas simuladas a una sesión pública. El catálogo transforma su semilla al modelo de dominio. | Mappers para filas, documentos, eventos y errores de servicios remotos |
| Inyección de dependencias | Proveedor de React entrega repositorios mediante `useDependencias` | Casos de uso construidos con contratos y dependencias de prueba |

## Plataforma y datos

TanStack Query mantiene la caché de presentación. TanStack Form y Zod validan los formularios de acceso. La sesión y los datos del proveedor simulado viven en memoria. Las guardas de Expo Router controlan la navegación. En el proveedor real, Auth valida la identidad y el servidor aplica los permisos por rol y participante. La configuración nativa se mantiene con CNG y los cambios de módulos nativos se verifican mediante Development Build cuando corresponda.

La recuperación nativa usa el esquema `bloomeskin://` y queda por probar en un Development Build. La cola web usa IndexedDB. [Documentación de SQLite](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/)

## Integración Supabase

`crearDependencias` selecciona el proveedor real cuando existen `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. El proveedor simulado queda disponible para desarrollo y pruebas con ambas variables ausentes. Las pantallas siguen utilizando `useDependencias` y `useSesion`. Los adaptadores de infraestructura son los únicos que manejan el SDK y los DTO de Supabase.

Auth usa PKCE con SHA-256, valida la identidad con GoTrue y obtiene el rol desde `perfiles`. La sesión nativa se guarda por fragmentos en SecureStore con un índice publicado al final. En web los tokens viven en memoria y el navegador conserva el verificador PKCE para recuperar el formulario al seguir un correo. Al recargar web hay que volver a iniciar sesión. El rol se valida en línea al restaurar una sesión nativa. La barrera efectiva de acceso son los permisos de PostgreSQL y Storage.

La capa de aplicación conserva la política de publicación y los contratos de favoritos, cuestionario y chat. Compras delega las operaciones remotas a funciones SQL que serializan cambios del carrito por comprador. El monto y las líneas se toman del catálogo vigente durante el checkout, y el pedido y el vaciado del carrito se confirman en una transacción. Los pedidos siguen siendo académicos y sin pasarela de pago.

Las cinco migraciones crean perfiles, catálogo y fichas, favoritos y compras, chat y Storage, actividad temporal y resultados de piel. El acceso público al catálogo se limita a productos activos. El servidor decide el cliente y vendedor de una conversación, y sus mensajes y adjuntos se filtran por participante. El registro siempre crea un cliente. El rol se cambia únicamente desde el procedimiento de administración descrito en PROGRESO.md.

El envío durable de chat separa el contrato `PersistenciaColaChat` del transporte. Android e iOS guardan la cola en SQLite y copian imágenes pendientes al directorio de documentos. Web guarda la cola y la representación de la imagen en IndexedDB. Los elementos se separan por cuenta y solo se procesan al activarse esa sesión. La base y los archivos de la cola están en el espacio local de la aplicación. SecureStore se reserva para la sesión. Las imágenes del servidor se muestran mediante URL firmada temporal.
