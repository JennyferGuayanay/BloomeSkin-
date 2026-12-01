import {
  FadeIn,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { movimiento } from '@/compartido/diseno/tokens';

// Retroalimentación de presión: escala en press-in, sin renderizar React.
export function useEscalaPresion(escala = 0.97) {
  const valor = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: valor.get() }] }));
  const configuracion = { duration: movimiento.presion, easing: movimiento.salida, reduceMotion: ReduceMotion.System };
  return {
    estilo,
    alPresionar: () => valor.set(withTiming(escala, configuracion)),
    alSoltar: () => valor.set(withTiming(1, configuracion)),
  };
}

// Entrada escalonada. Con movimiento reducido solo cambia la opacidad.
export function useEntrada() {
  const reducido = useReducedMotion();
  return (orden = 0, base = 0) => {
    const retraso = base + orden * 60;
    if (reducido) return FadeIn.duration(200).delay(retraso).reduceMotion(ReduceMotion.Never);
    return FadeInDown.duration(movimiento.entrada).delay(retraso).easing(movimiento.salida);
  };
}
