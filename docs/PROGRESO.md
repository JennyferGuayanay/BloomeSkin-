# Progreso de Bloomé Skin

## Fase 1 completada el 30 de noviembre de 2026

- Expo SDK 57 y TypeScript estricto. Metro usa Uniwind y Tailwind 4. ESLint usa la configuración plana de Expo y Jest usa el preset Jest Expo.
- Tema claro con la paleta de Bloomé Skin, Playfair Display y DM Sans. Controles provisionales para presentar acciones y validar flujos.
- Expo Router incluye inicio, introducción, acceso, registro y recuperación. Las secciones de cliente y vendedor tienen guardas por rol. Chat requiere una sesión y filtra conversaciones por participante.
- La raíz provee TanStack Query, gestos, áreas seguras, sesión y dependencias. Los formularios usan TanStack Form y Zod.
- Los datos son simulados y viven en memoria. Hay 12 productos iniciales, pedidos de muestra, gestión básica de publicación y chat de texto por producto. La referencia de imagen pertenece al contrato de chat.
- Supabase, Appwrite, SQLite y la persistencia de adjuntos corresponden a fases posteriores.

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

La auditoría de npm reportó tres entradas moderadas y tres altas en las cadenas de dependencias de Expo y Expo Router. Las correcciones directas sugeridas por npm cambian la versión principal, por lo que quedan pendientes bajo el requisito de conservar SDK 57. La verificación en dispositivos físicos queda para la fase de interfaz.
