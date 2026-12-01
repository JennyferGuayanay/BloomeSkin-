import { Platform } from 'react-native';
import { cubicBezier, Easing } from 'react-native-reanimated';

import { colores } from './colores';

// Escala de 4 dp. Los objetivos táctiles nunca bajan de 48 dp.
export const espacios = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radios = { sm: 12, md: 18, lg: 26, xl: 34, pildora: 999 } as const;
export const objetivoTactil = 48;
export const anchoMaximo = 560;

// Sombras tenues teñidas de verde. Android usa elevation y un color de sombra propio.
export const sombras = {
  suave: Platform.select({
    android: { elevation: 3, shadowColor: colores.verdeNoche },
    default: {
      shadowColor: colores.verdeNoche,
      shadowOpacity: 0.08,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
    },
  }),
  flotante: Platform.select({
    android: { elevation: 10, shadowColor: colores.verdeNoche },
    default: {
      shadowColor: colores.verdeNoche,
      shadowOpacity: 0.16,
      shadowRadius: 28,
      shadowOffset: { width: 0, height: 14 },
    },
  }),
} as const;

// Curvas y duraciones compartidas. Nunca ease-in en interfaz.
export const movimiento = {
  salidaCss: cubicBezier(0.23, 1, 0.32, 1),
  salida: Easing.bezier(0.23, 1, 0.32, 1),
  enPantalla: Easing.bezier(0.77, 0, 0.175, 1),
  presion: 130,
  cambioEstado: 180,
  entrada: 420,
  resorte: { duration: 400, dampingRatio: 0.8 },
  resorteFirme: { duration: 400, dampingRatio: 1 },
} as const;
