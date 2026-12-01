# Sistema de diseño

Dirección visual Soft Luxury con inspiración Korean Beauty y composición editorial juvenil. Tema claro para toda la aplicación. Eslogan: *Florece a tu propio ritmo*.

## Color

| Color | Valor | Uso |
| --- | --- | --- |
| Crema | `#FFF9F2` | Fondo principal |
| Verde salvia | `#C5D9C2` | Acciones secundarias, arcos y fondos de categoría |
| Rosa pétalo | `#F4DCE5` | Tarjetas suaves, avisos informativos y acentos |
| Verde profundo | `#354D40` | Texto, acción principal y barra inferior |
| Melocotón | `#F5D5BE` | Acentos cálidos y stickers |

Los derivados resuelven contraste y estados sin salir de la paleta: `cremaProfunda`, `salviaClara`, `petaloIntenso`, `rosaProfundo` (cursivas destacadas y favorito activo), `melocotonIntenso`, `verdeNoche` (sombras), `textoSuave` (texto secundario con contraste AA sobre crema), `textoTenue` (solo marcadores de posición), `borde`, `error`, `errorFondo` y `exito`. Fuente: `src/compartido/diseno/colores.ts` y `src/global.css`.

## Tipografía

Playfair Display seminegrita para títulos y Playfair Display cursiva media para la palabra destacada de cada titular. DM Sans regular para texto, media para etiquetas pequeñas y seminegrita para énfasis y botones. La escala está en `src/compartido/diseno/tipografias.ts`: `portada` 40, `titulo1` 32, `titulo2` 24, `titulo3` 19, `cuerpo` 16, `secundario` 14, `etiqueta` 12 en versalitas con tracking y `pequeno` 12. Los títulos limitan el escalado de fuente a 1,4 y el texto a 1,8.

## Espacio, forma y profundidad

`src/compartido/diseno/tokens.ts` define la escala de 4 dp (`xxs` 4 a `xxxl` 48), radios (`sm` 12, `md` 18, `lg` 26, `xl` 34, píldora), el objetivo táctil mínimo de 48 dp, el ancho máximo de contenido de 560 dp y dos sombras teñidas de verde (`suave` y `flotante`, con `elevation` en Android). Las formas recurrentes son el arco de medio punto, la píldora y el círculo.

## Componentes compartidos

Ubicados en `src/compartido/presentacion`.

| Componente | Archivo | Notas |
| --- | --- | --- |
| `Texto` | `texto.tsx` | Variantes de la escala. Los títulos se anuncian como encabezado. |
| `Boton`, `BotonIcono` | `boton.tsx` | Variantes primario, secundario, suave, contorno y fantasma. Estados cargando y deshabilitado. Escala 0,97 al presionar. Insignia numérica en el icono. |
| `CampoTexto` | `campo-texto.tsx` | Etiqueta visible, icono, ayuda, error con icono, contraseña con mostrar u ocultar. El borde transiciona entre reposo, foco y error. |
| `Tarjeta`, `Encabezado`, `Chip` | `superficies.tsx` | Superficies y encabezado editorial con antetítulo. |
| `Esqueleto`, `EstadoError`, `EstadoVacio`, `Aviso` | `superficies.tsx` | Carga con pulso, error con reintento, vacío con acción y aviso en línea anunciado a lectores de pantalla. |
| `Icono` | `icono.tsx` | Nombres semánticos: SF Symbols en iOS y Material Symbols en Android y web mediante `expo-symbols`. |
| `Sticker`, `Destello`, `Flotante`, `CorazonRelleno` | `decoracion.tsx` | Stickers inclinados con borde blanco, destellos de cuatro puntas y flotación continua. |
| `AuraFloral` | `aura-floral.tsx` | Efecto Skia propio. Versión estática en `aura-floral.web.tsx`. |
| `AnimacionFlor` | `animacion-flor.tsx` | Lottie local `assets/animaciones/flor.json`. Versión estática en web. |
| `NavegacionInferior` | `navegacion-inferior.tsx` | Barra flotante verde profundo para `Tabs` de Expo Router. |
| `PantallaFormulario`, `BarraSuperior` | `pantalla.tsx` | Áreas seguras, teclado y botón de volver. |
| `PantallaSeccion`, `FranjaEstado` | `pantalla.tsx` | Sección con barra, contenido desplazable, pie fijo opcional y evitación del teclado. Franja crema bajo la barra de estado para pantallas sin cabecera fija. |
| `ChipOpcion`, `Interruptor`, `SelectorCantidad` | `controles-formulario.tsx` | Filtros y opciones (simple o múltiple), interruptor con pastilla animada y selector de unidades con objetivos de 48 dp. |
| `DialogoConfirmacion` | `dialogo.tsx` | Modal para acciones con consecuencias: publicar, ocultar, cerrar sesión. |
| `Avatar` | `avatar.tsx` | Inicial sobre color estable por persona, con punto de conexión opcional. Sustituye la foto de perfil. |
| `CelebracionPetalos` | `celebracion-petalos.tsx` | Segundo efecto Skia: pétalos que caen una vez al confirmar un pedido. Se omite en web y con movimiento reducido. |
| `formatearHora`, `formatearMomento`, `formatearDia` | `formatear-fecha.ts` | Hora, «Ayer» o fecha corta para el chat. |
| `hapticos` | `hapticos.ts` | Selección, impacto ligero, éxito y error. |

`controles.tsx` se retiró junto con las pantallas provisionales.

## Composiciones por pantalla

Cada pantalla usa una composición distinta para evitar repeticiones:

| Pantalla | Composición |
| --- | --- |
| Favoritos | Titular editorial en dos líneas con cursiva rosa y filas horizontales con miniatura, acciones de quitar y añadir. |
| Carrito | Líneas con miniatura y selector de cantidad, tarjeta pétalo con subtotal y nota de simulación, pie fijo con total y confirmación. |
| Pedido confirmado | Pantalla centrada de celebración: flor Lottie, sticker, pétalos Skia y resumen en tarjeta blanca. |
| Pedidos | Tarjetas con miniaturas superpuestas, chip «Simulado» y total en serif. Detalle con importe protagonista y líneas tipo recibo. |
| Cuestionario | Portada con aura Skia y sticker; preguntas con letra, progreso en `scaleX` y transición lateral; resultado en bloque verde profundo con recomendaciones en rejilla. |
| Perfil | Cabecera con arco, avatar grande y chip de rol; tarjeta de tipo de piel o descripción; lista de accesos. |
| Panel del vendedor | Portada verde con aura y cifra en serif, métricas en tres colores, barras animadas por categoría y consultas recientes. |
| Productos del vendedor | Resumen de inventario, búsqueda, dos filas de filtros y filas con interruptor de publicación y confirmación. |
| Formulario de producto | Vista previa en vivo del envase con nombre, marca y precio, secciones de venta y ficha, interruptor de publicación. |
| Bandeja | Titular con número de nuevas, filas con fotografía del producto y avatar superpuesto, vista previa del último mensaje, hora e insignia de no leídos. |
| Conversación | Cabecera con avatar y estado, tarjeta del producto fija, historial invertido con separadores de día, preguntas rápidas en pastillas pétalo y redactor con imagen, emoji y enviar. |

## Chat

- Burbujas enviadas en verde profundo a la derecha y recibidas en blanco a la izquierda, con cola recortada. Un emoji suelto se muestra grande y sin burbuja.
- Estados de entrega con icono: reloj (pendiente), check (enviado), doble check o círculo en melocotón o rosa profundo según el fondo (leído) y alerta roja (error) con «Reintentar» y «Descartar».
- Presencia como punto en el avatar y texto «En línea», «Escribiendo…» o «Desconectado». Indicador de escritura con tres puntos animados.
- Aviso rojo de conexión cuando la red real del dispositivo no tiene Internet.
- Insignia «Simulado» en la cabecera que abre el panel del prototipo. En producción la insignia y el panel desaparecen cuando la composición no expone `simulacion`.

## Movimiento

Curva de salida `cubic-bezier(0.23, 1, 0.32, 1)` y curva en pantalla `(0.77, 0, 0.175, 1)`. Presión 130 ms, cambio de estado 180 ms, entrada 420 ms. Resortes `{ duration: 400, dampingRatio: 0.8 }`. Nunca se anima `height`, `width` ni `margin`; solo `transform`, `opacity` y colores.

| Animación | Herramienta | Comportamiento con movimiento reducido |
| --- | --- | --- |
| Entradas escalonadas de bloques y tarjetas | Animaciones de diseño de Reanimated (`useEntrada`) | Solo opacidad |
| Escala al presionar botones, tarjetas y chips | Valor compartido con `withTiming` | Se omite |
| Borde de campos, chips y pestaña activa | Transiciones CSS de Reanimated | Se mantiene (es cambio de color) |
| Pulso de esqueletos y flotación de productos y stickers | Animaciones CSS de Reanimated | Estático |
| Títulos palabra a palabra, paralaje y aparición de burbujas en la introducción | `useScrollOffset` y estilos animados ligados al desplazamiento | Solo opacidad, sin traslación |
| Indicadores de progreso de la introducción | `scaleX` ligado al desplazamiento | Se mantiene (refleja el gesto) |
| Favorito: pulso y anillo expansivo | `withSequence`, `withSpring` | Sistema |
| Paralaje y fondo de barra en el detalle | `useScrollOffset` e `interpolate` | Sin paralaje |
| Aura floral | Skia con valores derivados de Reanimated | Estática |
| Flor | Lottie | Fotograma fijo |
| Transiciones entre pantallas | Stack nativo de Expo Router | `fade` |
| Preguntas del cuestionario | `SlideInRight`/`SlideOutLeft` según la dirección | Fundido |
| Barras del panel del vendedor | Animación CSS de `scaleX` escalonada al montar | Estáticas |
| Burbujas nuevas del chat | `FadeInDown` solo para mensajes creados tras abrir la conversación | Fundido |
| Indicador de escritura | Animación CSS de tres puntos escalonados | Estático |
| Diálogos, hojas de imagen y panel de simulación | `ZoomIn` y `SlideInDown` | Fundido |
| Celebración del pedido | Pétalos Skia con un único recorrido lineal de 2,6 s | No se muestra |
| Quitar favoritos o líneas del carrito | `FadeOutLeft` | Sistema |

Hápticos: selección al cambiar de página, categoría, pestaña, opción del cuestionario o cantidad; impacto ligero al marcar favoritos, cambiar un interruptor, abrir una consulta y enviar un mensaje; éxito al iniciar sesión, registrarse, recuperar, añadir al carrito, confirmar un pedido, guardar perfil o producto y terminar el test; error al fallar una validación, un envío o una solicitud. Recibir mensajes no vibra. Las pestañas no se deslizan: solo transiciona el fondo de la activa.

## Imágenes de producto

No hay fotografías autorizadas en el repositorio. `IlustracionProducto` dibuja un envase por categoría (tubo, gotero, tarro o dosificador) con la paleta de marca. Cuando existan fotos se registran en `fotografias` de `src/funcionalidades/catalogo/presentacion/apariencia-producto.ts` y las tarjetas las usan con Expo Image sin otros cambios. La misma ilustración se usa en favoritos, carrito, pedidos, bandeja, tarjeta del chat y formulario del vendedor, donde actúa como vista previa en vivo. La lista de recursos pendientes está en [PROGRESO](PROGRESO.md).
