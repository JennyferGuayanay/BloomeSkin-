# Progreso de Bloomé Skin

## Fase 1 completada el 30 de noviembre de 2026

- Expo SDK 57 y TypeScript estricto. Metro usa Uniwind y Tailwind 4. ESLint usa la configuración plana de Expo y Jest usa el preset Jest Expo.
- Tema claro con la paleta de Bloomé Skin, Playfair Display y DM Sans. Controles provisionales para presentar acciones y validar flujos.
- Expo Router incluye inicio, introducción, acceso, registro y recuperación. Las secciones de cliente y vendedor tienen guardas por rol. Chat requiere una sesión y filtra conversaciones por participante.
- La raíz provee TanStack Query, gestos, áreas seguras, sesión y dependencias. Los formularios usan TanStack Form y Zod.
- Los datos son simulados y viven en memoria. Hay 12 productos iniciales, pedidos de muestra, gestión básica de publicación y chat de texto por producto. La referencia de imagen pertenece al contrato de chat.
- Supabase, Appwrite, SQLite y la persistencia de adjuntos corresponden a fases posteriores.

## Fase 2, bloque 1 de interfaz completado el 30 de noviembre de 2026 (Claude Code)

**Pantallas.** Sistema de diseño reutilizable, tres pantallas de introducción, acceso, registro solo para clientes, recuperación de contraseña, inicio del cliente con barra inferior personalizada y detalle de producto. Las pantallas provisionales de introducción y formulario de acceso se eliminaron. Cuestionario, pedidos, chat y vendedor siguen siendo provisionales.

**Rutas.** `/` redirige a `/introduccion` sin sesión. Las pantallas de cliente se movieron a `src/app/cliente/(pestanas)` con `Tabs` de `expo-router/js-tabs`; las URL `/cliente`, `/cliente/cuestionario` y `/cliente/compras` no cambian. Nueva ruta `/cliente/producto/[productoId]` dentro del Stack de cliente. Chat se abre desde la barra inferior con `router.push('/chat')`.

**Contratos y composición (para revisión de Codex).**
- Nuevo contrato `ConsultaFichaProducto.obtenerFicha(productoId)` en `catalogo/aplicacion/repositorio-catalogo.ts`, modelo `FichaProducto` en `catalogo/dominio/ficha-producto.ts`, adaptador `crearFichasSimuladas` y prueba `fichas-simuladas.prueba.ts`. `crearDependencias` expone `fichas`. `Producto` y `ConsultaCatalogo` no cambiaron.
- Favoritos (`ProveedorFavoritos`) y carrito (`ProveedorCarrito`, con la forma `LineaPedido`) son estado de presentación en memoria montado en `src/app/cliente/_layout.tsx`. Pendiente acordar `RepositorioFavoritos` y decidir si el carrito necesita contrato propio antes de persistirlos.
- Sin dependencias nuevas. Se usan paquetes ya instalados: Reanimated, Skia, Lottie, Expo Haptics, Expo Symbols, Expo Image y pesos adicionales de las fuentes ya instaladas (Playfair Display 500 cursiva y DM Sans 500).

**Decisiones técnicas.**
- Skia mide su lienzo con `onLayout` y no con `onSize`: `onSize` llama a `measure()` en cada fotograma y emitía avisos continuos de Reanimated cuando el lienzo quedaba fuera de pantalla.
- La rejilla de productos se remonta por categoría y no combina `entering` con `layout`: la combinación dejaba tarjetas congeladas a mitad de animación en Android.
- Los stickers en cursiva usan un estilo propio: heredar `letterSpacing` y mayúsculas del estilo de etiqueta hacía que Android recortara el texto.
- En web no se incluye CanvasKit ni `@lottiefiles/dotlottie-react`. `aura-floral.web.tsx` y `animacion-flor.web.tsx` dibujan versiones estáticas.

**Recursos gráficos pendientes.**
1. Doce fotografías de producto autorizadas, una por `producto-1` a `producto-12`, en WebP o PNG con fondo transparente o liso claro, mínimo 1200 × 1200 px, guardadas en `assets/productos/producto-N.webp` y registradas en `fotografias` de `catalogo/presentacion/apariencia-producto.ts`. Mientras falten, se usan envases ilustrados.
2. Opcional: fotografía editorial horizontal para el banner de temporada (mínimo 1600 × 900 px) con licencia que permita uso en la app.
3. Opcional: ilustraciones Lottie de marca para estados vacíos y celebración de pedido. La flor actual (`assets/animaciones/flor.json`) se generó para este proyecto.
4. Icono de app y splash con la identidad de Bloomé: `app.json` aún usa los recursos de la plantilla de Expo.

**Pendientes conocidos.**
- La precarga de Material Symbols y el historial de la introducción se corrigieron en el bloque técnico descrito abajo.
- El vendedor sigue en la pantalla provisional de gestión.

## Correcciones de auditoría del 30 de noviembre de 2026

- **Publicación.** La política `estaPublicado` se usa en catálogo público, fichas, favoritos, carrito y nuevas consultas. Las operaciones de carrito, pedido y chat consultan disponibilidad en el momento de actuar. Las conversaciones existentes conservan su historial después de desactivar un producto.
- **Compras.** La pantalla provisional usa el carrito real. Permite añadir desde la ficha, ajustar unidades, quitar productos y confirmar. Los subtotales y totales se calculan en centavos. El pedido guarda una copia del nombre, precio y cantidad al confirmar. El carrito y el historial están aislados por cliente y sobreviven al cierre de sesión dentro de la misma ejecución. La confirmación se serializa por cliente para evitar pedidos duplicados. Un backend deberá guardar el pedido y actualizar el carrito en una sola transacción.
- **Introducción y accesibilidad.** Los botones actualizan el paso y desplazan el carrusel de páginas de ancho fijo. Acceso y registro se abren sobre la introducción. En web, el último paso se conserva en la pestaña al abrir un formulario y se recupera al regresar. En Android, Atrás vuelve un paso cuando la introducción está enfocada. Las páginas fuera de vista se ocultan a tecnologías de asistencia. El progreso y el favorito exponen valores ARIA y la barra identifica Chat como acción y la sección visible como destino actual.
- **Iconos y animaciones.** La fuente regular de Material Symbols se precarga en Android y web mediante Expo Font y el export público de Expo Symbols. iOS usa SF Symbols. Los bucles de Skia, Lottie y flotación se detienen cuando su pantalla o escena pierde el foco. Se conservan el movimiento reducido y los recursos estáticos web.
- **Consultas.** `src/compartido/presentacion/claves-consulta.ts` contiene las claves de TanStack Query. Las consultas por cuenta incluyen el identificador de cliente, vendedor o participante. Un cambio de publicación invalida catálogo, ficha, inventario del vendedor y carritos.

### Contratos para Claude Code

Consumir las operaciones con `useDependencias()` y tomar el identificador de `useSesion()`. Mantener los estilos y rutas actuales.

| Interfaz | Contratos y casos de uso |
| --- | --- |
| Favoritos | `favoritos.listar(clienteId)`, `listarProductos(clienteId)` y `marcar(clienteId, productoId, marcado)`. `useFavoritos(productoId)` vincula el botón al estado compartido. |
| Carrito | `compras.cotizar`, `agregar`, `cambiarCantidad` y `quitar`. `useCarrito()` enlaza las operaciones con la caché. `LineaCotizada` distingue disponibilidad y expone precio y subtotal para las líneas disponibles. |
| Pedidos | `compras.confirmar(clienteId)` y `listarPedidos(clienteId)`. `Pedido` incluye líneas valoradas e importe total. La interfaz puede presentar las líneas no disponibles y solicitar su retirada antes de confirmar. |
| Cuestionario | `evaluarPiel(respuestas)` recibe `RespuestaPiel[]` con `preguntaId` y `tipo`. Devuelve todos los tipos empatados y recomendaciones publicadas. La pantalla actual sigue con una pregunta provisional. |
| Vendedor | `gestionVendedor.listar`, `guardarProducto`, `cambiarPublicacion`, `obtenerFicha` y `guardarFicha`. Los borradores reciben un ID y la escritura comprueba la propiedad. Invalidar las claves correspondientes después de guardar. |
| Chat | `chat.iniciarConsulta(clienteId, productoId)` valida publicación y deduce el vendedor. Usar `listarConversaciones`, `listarMensajes`, `enviarMensaje` y `observarMensajes` para el historial y el envío. El contrato admite referencias de imagen. La carga de adjuntos, presencia, escritura, lectura y cola offline quedan en el plan de migración. |

### Parches transitivos

La evaluación se ejecutó en la rama `auditoria/parches-transitivos` de un clon local aislado. Se aplicó el override acotado de `@expo/fingerprint → minimatch 11.0.1` tras validar la huella de Android y Expo Doctor. Expo sigue en `57.0.34` y Expo Router en `57.0.32`.

Quedan tres entradas altas de una misma cadena, `expo-router → query-string → decode-uri-component`. En el clon, reemplazar directamente el decodificador por `0.5.1` rompió una consulta normal de `query-string 7.1.3` por incompatibilidad CommonJS/ESM. La consulta al registro no encontró `query-string 9.4.2`. npm propone Expo Router 58 como resolución. El aviso restante es de disponibilidad y se mantiene a la espera de un parche compatible con SDK 57. [Aviso del decodificador](https://github.com/advisories/GHSA-qr28-fpjm-wq7f) · [Aviso de minimatch](https://github.com/advisories/GHSA-g3hv-75wg-m249)

| Verificación de las correcciones | Resultado |
| --- | --- |
| TypeScript | Correcto |
| ESLint | Correcto |
| Jest | 24 pruebas correctas en 7 suites |
| Expo Doctor | 21 de 21 comprobaciones correctas |
| Compatibilidad de paquetes Expo | Correcta |
| Exportación de Expo | Bundles Android e iOS y exportación estática web correctos |
| Chrome sobre la exportación final | Tres pasos con desplazamiento visible, Anterior, Atrás desde acceso, fuente de iconos, estados ARIA, retirada y cantidades del carrito, pedido por $38 e historial tras volver a iniciar sesión |
| Auditoría de producción de npm | 3 entradas altas, 0 moderadas y 0 críticas |

## Instrucciones para Claude Code

1. Lee `AGENTS.md`, [DISEÑO](DISENO.md) y [REQUISITOS](REQUISITOS.md). Arranca con `npx expo start`. Expo genera las declaraciones para rutas tipadas y Uniwind.
2. Abre `/introduccion` para revisar los tres pasos. Implementa las pantallas definitivas y sus transiciones en `src/funcionalidades/introduccion/presentacion`. Aplica los tokens de `src/global.css` y comprueba el flujo con movimiento reducido.
3. Usa `cliente@demo.test` o `vendedor@demo.test` con la contraseña ficticia `bloomedemo`. El cliente accede a catálogo, cuestionario, pedidos y chat. El vendedor accede a gestión de productos y bandeja. Para revisar el chat, inicia una consulta desde un producto como cliente, cierra sesión y abre la bandeja como vendedor dentro de la misma ejecución.
4. Reemplaza las interfaces provisionales dentro de `presentacion`. Empieza por introducción, autenticación y catálogo. Continúa con búsqueda, filtros, favoritos, cuestionario y carrito, luego las vistas de gestión y conversación. Valida cargas, errores, estados vacíos y navegación por teclado donde aplique.
5. Usa `useDependencias()` y `useSesion()` desde `src/composicion/proveedores.tsx`. Coordina con Codex los cambios de contratos, rutas compartidas o nuevas dependencias. Codex mantiene backend, arquitectura, migración y pruebas.

## Verificaciones

| Comando | Resultado |
| --- | --- |
| `npx tsc --noEmit` | Correcto con los tipos de rutas regenerados |
| `npx expo lint` | Correcto |
| `npx expo install --check` | Dependencias compatibles con el SDK |
| `npx expo-doctor` | 21 de 21 comprobaciones correctas |
| `npm test -- --runInBand` | 4 suites, 11 pruebas correctas |
| `npx expo export --platform all` | Bundles Android e iOS y exportación estática web correctos |
| Prueba en Chrome | Guardas, introducción, acceso de ambos roles, registro, recuperación simulada, catálogo, fuentes y recepción de chat verificados |

### Verificación del bloque 1 de interfaz

| Comando o prueba | Resultado |
| --- | --- |
| `npx tsc --noEmit` | Correcto |
| `npx expo lint` | Correcto, sin avisos |
| `npm test -- --runInBand` | 5 suites, 14 pruebas correctas (3 nuevas de fichas) |
| `npx expo export --platform web` | Exportación estática correcta, incluidas las rutas nuevas. No se revisó visualmente en navegador |
| Emulador Android Pixel 4a con Expo Go 57.0.9 | Introducción de tres pasos, Omitir, Continuar, Anterior, acceso con validación y cuenta demo, registro con medidor y error de confirmación, recuperación con estado de éxito, inicio, búsqueda, filtros, favoritos, detalle, añadir al carrito, consulta al vendedor y pestañas verificados por capturas |
| Movimiento reducido en Android | Detectado por Reanimated. Lottie en fotograma fijo, sin flotación ni paralaje y navegación de la introducción operativa |
| iOS | No verificado. No hay simulador iOS en este equipo Windows |

La sensación de las animaciones y la sincronía de los hápticos deben juzgarse en una compilación de lanzamiento sobre un Android de gama media; Expo Go en emulador no sirve para medir rendimiento.

La auditoría inicial reportó tres entradas moderadas y tres altas. El estado actualizado figura en Parches transitivos. La verificación de rendimiento en dispositivos físicos queda para la fase de interfaz.
