# Arquitectura

Expo SDK 57, Expo Router, TypeScript estricto y npm. Los archivos de `src/app` son rutas y layouts. Las pantallas y los contratos están en `src/funcionalidades`. `src/compartido` contiene controles y recursos de diseño reutilizados. `src/composicion` instancia dependencias y provee sesión, caché de consultas, gestos y área segura.

Cada funcionalidad incorpora solo las capas que utiliza. **Dominio** contiene modelos y reglas independientes. **Aplicación** define los contratos y alojará casos de uso con lógica reutilizable. **Infraestructura** implementa los contratos. **Presentación** usa los contratos inyectados y convierte estado y acciones en interfaz. Los contratos actuales son operaciones pequeñas y las pantallas de prueba los invocan directamente. Los casos de uso se extraerán cuando aparezcan reglas de negocio que coordinen varias operaciones.

## SOLID

| Principio | Aplicado en Fase 1 | Siguiente aplicación |
| --- | --- | --- |
| Responsabilidad única (SRP) | Los repositorios simulan datos. Los controles presentan acciones. La composición monta dependencias. | Ubicar validación de negocio, permisos y sincronización en sus módulos correspondientes. |
| Abierto/cerrado (OCP) | La fábrica central permite elegir otra implementación de los contratos. | Añadir los adaptadores Supabase y Appwrite y seleccionarlos desde composición. |
| Sustitución de Liskov (LSP) | Las pruebas verifican el contrato de chat contra un simulador. | Ejecutar las mismas expectativas con ambos servicios reales. |
| Segregación de interfaces (ISP) | Consulta y gestión de catálogo separadas. Conversaciones, mensajes y observación tienen contratos distintos. | Incorporar presencia, lectura y persistencia mediante contratos específicos según sus consumidores. |
| Inversión de dependencias (DIP) | Los contratos viven en aplicación y composición inyecta los adaptadores. | Los casos de uso recibirán contratos por parámetro. |

## Patrones

| Patrón | Implementado | Planificado |
| --- | --- | --- |
| Repository | Contratos y repositorios simulados de autenticación, catálogo, pedidos y chat | Repositorios persistentes remotos y cola local |
| Adapter | Implementaciones en memoria de los contratos de aplicación | Adaptadores Supabase, Appwrite y SQLite |
| Factory | `crearDependencias` construye los repositorios una vez por montaje de la raíz | Selección del proveedor de chat por composición |
| Observer | `observarMensajes` emite y devuelve una función de cancelación | Suscripciones Realtime, presencia y reconexión |
| Mapper | `aSesion` proyecta las cuentas simuladas a una sesión pública. El catálogo transforma su semilla al modelo de dominio. | Mappers para filas, documentos, eventos y errores de servicios remotos |
| Inyección de dependencias | Proveedor de React entrega repositorios mediante `useDependencias` | Casos de uso construidos con contratos y dependencias de prueba |

## Plataforma y datos

TanStack Query mantiene la caché de presentación. TanStack Form y Zod validan los formularios de acceso. La sesión y los datos simulados viven en memoria. Las guardas de Expo Router controlan navegación y los futuros permisos de servidor deberán validar los roles y participantes. Supabase cubrirá Auth, Database, Storage y Realtime. SQLite y FileSystem se reservarán para la cola offline y los adjuntos. La configuración nativa se mantiene con CNG y los cambios de módulos nativos se verifican mediante Development Build cuando corresponda.

La recuperación real se probará con el esquema `bloomeskin://` en un Development Build. La integración web de SQLite está en alfa en SDK 57 y requiere configurar WASM y las cabeceras COOP y COEP. [Documentación de SQLite](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/)
