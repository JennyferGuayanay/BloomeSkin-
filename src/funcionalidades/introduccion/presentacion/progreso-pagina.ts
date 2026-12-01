import type { SharedValue } from 'react-native-reanimated';

// Cercanía de una página al centro: 1 cuando está activa, 0 a una página o más de distancia.
export function cercania(desplazamiento: SharedValue<number>, indice: number, ancho: number) {
  'worklet';
  if (ancho === 0) return indice === 0 ? 1 : 0;
  const distancia = Math.abs(desplazamiento.get() / ancho - indice);
  return Math.max(0, 1 - distancia);
}

// Progreso escalonado de un elemento: los primeros aparecen antes que los últimos.
export function escalonado(progreso: number, orden: number, paso = 0.12) {
  'worklet';
  const inicio = orden * paso;
  return Math.min(1, Math.max(0, (progreso - inicio) / (1 - inicio)));
}
