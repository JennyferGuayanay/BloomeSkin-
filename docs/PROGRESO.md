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
- Resuelto en el bloque 2: el vendedor ya tiene panel, productos, formulario y perfil.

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

## Fase 2, bloque 2 de interfaz completado el 30 de noviembre de 2026 (Claude Code)

**Cliente.** Favoritos con quitar, añadir al carrito y acceso al detalle. Carrito con miniaturas, selector de cantidad, subtotales, total, líneas no disponibles y nota de pago simulado. Confirmación con pétalos Skia, flor Lottie y háptico de éxito. Historial y detalle de pedidos con «Volver a comprar». Cuestionario de cinco preguntas con transición lateral, progreso, resultado orientativo, aviso no médico, guardado en el perfil y recomendaciones de `evaluarPiel`. Perfil con tipo de piel, accesos, edición validada y cierre de sesión confirmado. El inicio enlaza favoritos, carrito y perfil.

**Vendedor.** `/vendedor` es ahora un grupo con pestañas Panel, Productos, Bandeja (acción) y Perfil. El panel calcula publicados, ocultos, precio medio y rango, inventario por categoría, cobertura por tipo de piel, mensajes sin leer y consultas recientes. Productos ofrece búsqueda, filtros por estado y categoría, interruptor de publicación con confirmación y acceso al formulario. El formulario crea y edita producto y ficha con validación Zod y vista previa en vivo.

**Chat.** Bandeja compartida por ambos roles con fotografía del producto, nombre de la contraparte desde su perfil, último mensaje, hora, no leídos, búsqueda, tirar para recargar y actualización en vivo. Conversación con tarjeta del producto, burbujas enviadas y recibidas, separadores de día, texto, emojis, selector de imágenes con vista previa y visor, presencia, escritura, estados pendiente, enviado, leído y error, reintento idempotente, aviso de conexión, preguntas rápidas del cliente, estados vacío y de carga, teclado y desplazamiento con lista invertida.

**Real y simulado.**

| Función | Estado |
| --- | --- |
| Estado de la red | Real con `expo-network` |
| Selección de imagen | Real con `expo-image-picker` (Photo Picker de Android) |
| Mensajes, conversaciones, lecturas y perfiles | Simulados en memoria |
| Envío | Simulado con 650 ms de latencia; falla sin conexión real o con el fallo forzado |
| Subida de imagen | Simulada: la referencia es la URI local y solo existe en esta ejecución |
| Presencia y escritura de la otra persona | Reales dentro del mismo proceso; el panel «Simulado» las fuerza para revisarlas en un solo dispositivo |

**Contratos, casos de uso y composición (para revisión de Codex).**
- Chat: `CanalPresencia`, `RepositorioLecturas`, `AlmacenAdjuntos` e `ImagenLocal` en `repositorio-chat.ts`; `SelectorImagenes`; `SimulacionChat`; caso de uso `crearResumenConversaciones` y `contarNoLeidos`. Adaptadores `tiempo-real-simulado.ts`, `red-simulada.ts` (decorador de envío y adjuntos) y `selector-imagenes-expo.ts`.
- Compartido: contrato `MonitorConexion` en `src/compartido/aplicacion` y adaptador `conexion-expo.ts` en `src/compartido/infraestructura`.
- Perfil: nueva funcionalidad con `Perfil`, `perfilVacio`, `nombreProvisional`, `RepositorioPerfiles`, caso de uso `crearPerfiles` (solo la propia cuenta, validación de nombre, teléfono y descripción) y perfiles simulados de las cuentas demo.
- `crearDependencias` expone `perfiles`, `conexion` y, en `chat`, `resumenes`, `presencia`, `lecturas`, `adjuntos`, `selectorImagenes` y `simulacion`. `enviarMensaje` pasa por el decorador de red. Los contratos y casos de uso de Codex no cambiaron.
- `claves-consulta.ts` añade `resumenes`, `conversacion` y `perfil`. Las dos primeras cuelgan del prefijo `conversaciones` para que las invalidaciones existentes las refresquen.
- Rutas nuevas: `/cliente/favoritos`, `/cliente/carrito`, `/cliente/pedido-confirmado`, `/cliente/pedido/[pedidoId]`, `/cliente/editar-perfil`, pestaña `/cliente/perfil`, `/vendedor/productos`, `/vendedor/perfil`, `/vendedor/producto/[productoId]` (`nuevo` crea) y `/vendedor/editar-perfil`. Se retiraron las pantallas provisionales y `controles.tsx`.

**Dependencias.** `expo-image-picker ~57.0.22` y `expo-network ~57.0.3`, instaladas con `npx expo install`. Son módulos oficiales de SDK 57 incluidos en Expo Go y no hay otra dependencia que acceda a la galería ni al estado de red. `app.json` añade el plugin del selector con texto de permiso en español y sin cámara ni micrófono. No se tocaron versiones existentes ni los parches de seguridad.

**Decisiones técnicas.**
- El estado vacío del chat se dibuja fuera de la `FlatList` invertida: Android lo volteaba en ambos ejes.
- Una burbuja se anima si se creó después de abrir la conversación; evita un `setState` en efecto marcado por el React Compiler.
- `PantallaSeccion` incluye `KeyboardAvoidingView`: sin él, los campos inferiores del formulario de producto quedaban bajo el teclado.
- Las barras del panel usan una animación CSS al montar; una transición CSS no se dispara en el primer render.

**Recursos gráficos pendientes.** Además de los doce productos y el icono de app ya listados:
1. Fotografías o avatares de perfil cuando exista almacenamiento real; hoy se usa la inicial.
2. Ilustraciones Lottie de marca para estados vacíos de favoritos, carrito, pedidos y bandeja; hoy se reutiliza la flor.
3. Imagen de tienda o logotipo por vendedor para la bandeja del cliente.

**Pendientes para contratos.** Stock por producto, fechas de pedido, ventas por vendedor, eliminación de productos, persistencia de favoritos, carrito, perfiles, lecturas y mensajes, subida real de imágenes y cola offline con reintento automático.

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

### Verificación del bloque 2 de interfaz

| Comando o prueba | Resultado |
| --- | --- |
| `npx tsc --noEmit` | Correcto |
| `npx expo lint` | Correcto, sin avisos |
| `npm test -- --runInBand` | 11 suites y 35 pruebas correctas (11 nuevas: tiempo real, red simulada, resúmenes y perfiles) |
| `npx expo install --check` | Dependencias al día |
| `npx expo-doctor` | 21 de 21 comprobaciones correctas |
| `npx expo export --platform web` | Exportación estática correcta con todas las rutas nuevas; sin revisión visual en navegador |
| `npm audit --omit=dev` | 3 entradas altas, la misma cadena de `expo-router` ya documentada |
| Emulador Android Pixel 4a con Expo Go 57.0.9, rol cliente | Favoritos, quitar y añadir, carrito con cantidades, confirmación con pétalos, detalle e historial, cuestionario completo con resultado y guardado, perfil, edición con validación y cierre de sesión |
| Mismo emulador, rol vendedor | Panel, bandeja con no leídos, respuesta, productos, ocultar con confirmación, filtros, creación de producto con validación y edición con ficha cargada, perfil |
| Chat en el emulador | Pregunta rápida, pendiente, enviado, leído, presencia y escritura simuladas, fallo forzado y reintento, modo avión real con aviso y error, reintento tras reconectar, selector de imágenes, vista previa y envío, bandeja de emojis y teclado |
| iOS | No verificado. No hay simulador iOS en este equipo Windows |

## Integración Supabase iniciada el 1 de diciembre de 2026

**Implementado en el repositorio.** Adaptadores de Auth, perfiles, catálogo y fichas, favoritos, carrito, pedidos académicos, resultados del cuestionario y chat. El diseño existente sigue en uso. El proveedor real se activa con las dos variables públicas y oculta los controles de demostración. Chat incluye Realtime, lectura y no leídos, actividad temporal, adjuntos firmados y cola durable. El stock sigue representado por publicación y disponibilidad, como en el contrato existente.

**Verificado localmente.** La prueba SQL usa PostgreSQL en PGlite con esquemas mínimos para `auth` y `storage`. Ejecuta las cinco migraciones y el seed dos veces. Comprueba el rol cliente por defecto, los límites de edición de roles, acceso a conversaciones y adjuntos por participante, lecturas, actividad, cuestionario y checkout. No simula la entrega de correos, la firma de URLs ni un servidor WebSocket real.

| Comprobación | Resultado de la integración |
| --- | --- |
| TypeScript y ESLint | Correctos |
| Jest | 13 suites y 41 pruebas correctas, incluidas autenticación con transporte simulado y cola durable |
| Expo Install Check y Expo Doctor | Dependencias compatibles con SDK 57 y 21 de 21 comprobaciones correctas |
| Exportación de Expo | Bundles para Android, iOS y web, con configuración Supabase de prueba |
| Configuración local | `EXPO_PUBLIC_SUPABASE_URL` es HTTPS y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` contiene una clave publicable. Se corrigió el nombre anterior `EXPO_PUBLIC_SUPABASE_KEY`, conservando su valor. `.env` está ignorado y fuera del índice de Git. |
| Consulta remota de Auth | `GET /auth/v1/settings` devolvió HTTP 200 con el registro y el proveedor de correo habilitados. Fue una consulta de solo lectura. La entrega de mensajes de correo queda por comprobar. |
| `npm audit --omit=dev` | Tres entradas altas de una misma cadena. npm propone Expo Router 58.0.33, fuera del SDK actual. El riesgo es denegación de servicio al procesar entradas porcentuales malformadas. [Aviso de GitHub](https://github.com/advisories/GHSA-qr28-fpjm-wq7f) |

### Configurar el proyecto BloomeSkin en Supabase

1. En **SQL Editor**, ejecuta estos archivos completos, de a uno y en este orden. Los bloques están preparados para un esquema de aplicación nuevo.
   1. `supabase/migrations/20261130000100_perfiles_catalogo.sql`
   2. `supabase/migrations/20261130000200_compras.sql`
   3. `supabase/migrations/20261130000300_chat_storage_realtime.sql`
   4. `supabase/migrations/20261130000400_actividad_chat.sql`
   5. `supabase/migrations/20261130000500_resultados_cuestionario.sql`
2. En **Authentication → Users → Add user → Create new user**, crea la cuenta de vendedor. Introduce su contraseña en el Dashboard y confirma el correo de la cuenta allí si corresponde. Luego cambia el correo ficticio del siguiente bloque por el mismo correo de la cuenta y ejecútalo en **SQL Editor**. Mantén esta operación en el Dashboard administrativo.

   ```sql
   do $$
   declare v_id uuid;
   begin
     select id into strict v_id from auth.users
       where lower(email)=lower('vendedor@example.invalid');
     update public.perfiles set rol='vendedor' where usuario_id=v_id;
     if not found then raise exception 'Perfil de vendedor no encontrado'; end if;
   end $$;
   ```
3. Abre `supabase/seed.sql`, sustituye `cambiar-vendedor@example.invalid` por ese correo **en la copia que pegues en SQL Editor** y ejecútala. Crea los 12 productos y sus fichas. Las categorías se crean en la primera migración. La segunda ejecución conserva los datos editados.
4. En **Authentication → Providers → Email**, habilita el registro por correo y la confirmación de dirección. Mantén las plantillas con `{{ .ConfirmationURL }}` para confirmación y recuperación. En **Authentication → URL Configuration → Redirect URLs**, añade `bloomeskin://**` para la app de desarrollo. Para web local añade `http://localhost:8081/confirmar-correo**` y `http://localhost:8081/restablecer**`. Cambia el puerto si Expo indica otro y añade las rutas del dominio HTTPS cuando despliegues web. Los sufijos admiten el identificador de flujo PKCE que agrega el SDK. Abre el enlace en la misma instalación o el mismo navegador que inició el flujo. [Configuración de redirecciones](https://supabase.com/docs/guides/auth/redirect-urls) · [Enlaces nativos de Auth](https://supabase.com/docs/guides/auth/native-mobile-deep-linking)
5. Conserva tu `.env` local. `.env.example` documenta los nombres esperados y `.gitignore` excluye los valores privados. Para el enlace nativo ejecuta `npx eas-cli@latest build --profile development --platform android`, instala ese build y abre Metro con `npx expo start --dev-client`. Para web usa `npx expo start --web` y abre desde localhost. [Development Build](https://docs.expo.dev/develop/development-builds/create-a-build/)
6. Prueba registro y confirmación de un cliente, recuperación de contraseña, inicio de sesión del vendedor, publicación, favoritos y checkout. Con dos sesiones independientes abre una consulta, intercambia texto y una imagen y observa lectura y actividad. Desconecta al cliente, encóla una imagen, reinicia la app y reconéctala. Comprueba que se entregue una sola vez y que una tercera cuenta carezca de acceso al hilo y al adjunto.

### Repetir las pruebas locales

```bash
npx tsc --noEmit
npx expo lint
npm test -- --runInBand
npx expo-doctor
npm install --prefix .expo/validacion-sql --no-audit --no-fund @electric-sql/pglite
node scripts/verificar-sql-supabase.cjs
```

El motor SQL es una herramienta de prueba en `.expo` y queda fuera de las dependencias de la aplicación. Expo permanece en SDK 57. La cadena pendiente de Expo Router se documenta en Parches transitivos. Las migraciones, los correos, Realtime con dos dispositivos y las URL firmadas quedan pendientes de ejecución contra el proyecto remoto.

### Fragmentos para el video de Clean Architecture y SOLID

Sigue el envío de una imagen desde `useConversacion` hasta Realtime. Empieza con la pantalla en dos sesiones, muestra el estado pendiente sin conexión y reconecta para observar una sola entrega, lectura y disminución del contador. Realiza esa demostración después de aplicar el esquema remoto. Muestra `.env.example` si necesitas explicar la configuración.

| Tema | Archivo y fragmento para mostrar | Qué explica |
| --- | --- | --- |
| Clean Architecture | [`useConversacion`](../src/funcionalidades/chat/presentacion/usar-conversacion.ts) → [`crearColaChat`](../src/funcionalidades/chat/aplicacion/cola-chat.ts) → [`crearChatSupabase`](../src/funcionalidades/chat/infraestructura/chat-supabase.ts). Abre también [`Mensaje`](../src/funcionalidades/chat/dominio/conversacion.ts) y [`aMensaje`](../src/funcionalidades/chat/infraestructura/mapeadores-chat-supabase.ts). | Presentación coordina la interfaz, aplicación organiza el envío, dominio define el mensaje e infraestructura traduce y transporta los datos. |
| Responsabilidad única | [`cola-chat.ts`](../src/funcionalidades/chat/aplicacion/cola-chat.ts), `crearColaChat`, y [`cola-local.ts`](../src/funcionalidades/chat/infraestructura/cola-local.ts), `crearPersistenciaCola`. | La cola decide orden, estados y reintentos. El adaptador guarda registros en SQLite y conserva los archivos. |
| Abierto/cerrado | [`crear-dependencias.ts`](../src/composicion/crear-dependencias.ts), `crearDependencias`, y [`crear-dependencias-supabase.ts`](../src/composicion/crear-dependencias-supabase.ts), `crearDependenciasSupabase`. | Composición selecciona el proveedor. El consumidor conserva la misma API. |
| Sustitución de Liskov | [`escenarios-contrato-chat.ts`](../src/funcionalidades/chat/aplicacion/escenarios-contrato-chat.ts), `probarContratoChat`, y su ejecución en [`contrato-chat.prueba.ts`](../src/funcionalidades/chat/aplicacion/contrato-chat.prueba.ts). | Los escenarios fijan el comportamiento de historial, permisos, adjuntos e idempotencia. La suite corre con el simulador y queda lista para el servidor real. |
| Segregación de interfaces | [`repositorio-chat.ts`](../src/funcionalidades/chat/aplicacion/repositorio-chat.ts), `RepositorioConversaciones`, `RepositorioMensajes`, `ObservadorMensajes`, `CanalPresencia`, `RepositorioLecturas` y `AlmacenAdjuntos`. | Cada consumidor depende de operaciones específicas del chat. |
| Inversión de dependencias | [`cola-chat.ts`](../src/funcionalidades/chat/aplicacion/cola-chat.ts), firma de `crearColaChat`, y su construcción en [`crear-dependencias-supabase.ts`](../src/composicion/crear-dependencias-supabase.ts). | La lógica de envío recibe contratos de almacenamiento, mensajes, adjuntos y conexión. Composición inyecta las implementaciones. |

Como cierre, muestra `participa_conversacion`, `adjunto_leer` y `abrir_conversacion` en la [migración de chat](../supabase/migrations/20261130000300_chat_storage_realtime.sql). Relaciona estas políticas con la prueba en la que una tercera cuenta recibe cero mensajes y cero adjuntos.
