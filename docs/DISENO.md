# Sistema de diseño

Dirección visual Soft Luxury con inspiración Korean Beauty. Tema claro para toda la aplicación. Composición móvil con espacio, jerarquía tipográfica y controles reconocibles.

| Color | Valor | Uso previsto |
| --- | --- | --- |
| Crema | `#FFF9F2` | Fondo principal |
| Verde salvia | `#C5D9C2` | Acciones y divisores |
| Rosa pétalo | `#F4DCE5` | Enlaces y acentos secundarios |
| Verde profundo | `#354D40` | Texto y elementos de alto contraste |
| Melocotón | `#F5D5BE` | Acentos cálidos |

**Tipografía.** Playfair Display seminegrita para títulos. DM Sans regular para texto y seminegrita para énfasis. Las familias se cargan con Expo Font. Los tokens están en `src/global.css`, `src/compartido/diseno/colores.ts` y `src/compartido/diseno/tipografias.ts`. Uniwind expone clases como `bg-crema`, `text-verde-profundo`, `font-titulo` y `font-texto`.

**Plan de introducción.** Presentar primero la tienda, luego la selección según tipo de piel y por último la consulta al vendedor. Claude Code implementará las tres pantallas definitivas y su transición. Reanimated y Gesture Handler sirven para transiciones y gestos, Lottie para animaciones ilustradas, Skia para gráficos puntuales, Expo Image para imágenes y Expo Haptics para retroalimentación táctil en dispositivos compatibles. Respetar la preferencia de movimiento reducido y conservar la navegación mediante botones etiquetados.

Los controles en `src/compartido/presentacion/controles.tsx` son provisionales. Las versiones definitivas deben contemplar áreas seguras, teclado, contraste, estados de carga, error y vacío y objetivos táctiles de al menos 48 dp.
