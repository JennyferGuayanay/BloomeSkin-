# Bloomé Skin

Aplicación académica móvil de skincare asiático e internacional. Priorizar patrones móviles, rendimiento y compatibilidad entre Android e iOS. Expo SDK 57, npm y TypeScript estricto.

## Expo y verificación

1. Consultar la versión instalada de `expo` en `package.json` antes de tocar Expo, EAS o React Native.
2. Consultar la [referencia de SDK 57](https://docs.expo.dev/versions/v57.0.0/) y seguir el [índice de Expo](https://docs.expo.dev/llms.txt) hasta la API específica. Verificar APIs y compatibilidad en la documentación versionada.
3. Instalar con `npx expo install <paquete>`. En proyectos con `bun.lock`, usar `bunx` en lugar de `npx`. Mantener el SDK acordado y resolver incompatibilidades desde las versiones soportadas.

```bash
npx expo start
npx tsc --noEmit
npx expo lint
npx expo install --check
npx expo-doctor
npm test -- --runInBand
```

Ejecutar lint y TypeScript antes de cerrar cada tarea. Ejecutar Jest al tocar contratos, adaptadores o casos de uso. El arranque genera los tipos de rutas en `.expo/types`. Usar `npx expo install --fix` únicamente para corregir versiones compatibles con el SDK acordado.

## Código y navegación

- Usar nombres de carpetas, archivos, funciones, variables y comentarios en español. Conservar convenciones de las librerías, como `_layout.tsx`, `index.tsx`, `className` y el prefijo `use` de los hooks.
- Usar Expo Router para toda la navegación. Ubicar solo rutas y layouts en `src/app`. Importar `Link`, `router` y `useLocalSearchParams` desde `expo-router`. [Guía de Expo Router](https://docs.expo.dev/router/introduction/)
- Organizar por funcionalidad y crear las capas conforme se usen. Mantener el dominio independiente y los contratos bajo aplicación. Importar SDK de proveedores en infraestructura e instanciar adaptadores en `src/composicion`. Mantener las interfaces sobre datos simulados durante el prototipo.
- Mantener el chat independiente del proveedor. Las pantallas y casos de uso consumen los contratos de chat. Ejecutar las mismas pruebas de contrato para los adaptadores que se agreguen.

## Desarrollo nativo y EAS

- Mantener Continuous Native Generation. Configurar comportamiento nativo en `app.json` y config plugins. Expo genera `ios/` y `android/`.
- Expo Go carga los módulos nativos incluidos en su versión. Usar Development Build para módulos nativos adicionales y para validar enlaces de recuperación y cambios de configuración nativa. Preferir módulos recomendados por Expo y consultar Skills disponibles antes de añadir dependencias.
- Para EAS, usar `npx eas-cli@latest <comando>` para compilar, firmar, enviar y publicar actualizaciones. En repositorios Bun, usar `bunx eas-cli <comando>`. [Documentación EAS](https://docs.expo.dev/eas/index.md)

## Coordinación entre agentes

- Claude Code implementa pantallas, sistema visual aplicado y animaciones. Codex mantiene arquitectura, datos simulados, backend, migración y pruebas.
- Coordinar cambios compartidos en rutas, composición, contratos y dependencias. Si una interfaz requiere datos o acciones nuevos, acordar el contrato antes de integrar el proveedor.
- Consultar el [estado y traspaso](docs/PROGRESO.md), el [alcance](docs/REQUISITOS.md), la [arquitectura](docs/ARQUITECTURA.md), el [diseño](docs/DISENO.md) y el [plan de migración](docs/MIGRACION.md). Registrar avances, decisiones y verificaciones en PROGRESO.md.
