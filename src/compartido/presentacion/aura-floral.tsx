import { BlurMask, Canvas, Circle, Group } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  cancelAnimation,
  Easing,
  type SharedValue,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';

export type Mancha = Readonly<{ color: string; x: number; y: number; radio: number; fase: number }>;

const manchasPredeterminadas: readonly Mancha[] = [
  { color: colores.petalo, x: 0.2, y: 0.25, radio: 0.42, fase: 0 },
  { color: colores.melocoton, x: 0.85, y: 0.35, radio: 0.36, fase: 2.1 },
  { color: colores.salvia, x: 0.5, y: 0.9, radio: 0.46, fase: 4.2 },
];

function ManchaAnimada({ mancha, tiempo, lienzo, desenfoque }: {
  mancha: Mancha;
  tiempo: SharedValue<number>;
  lienzo: SharedValue<{ width: number; height: number }>;
  desenfoque: number;
}) {
  const cx = useDerivedValue(() => {
    const { width } = lienzo.get();
    return width * (mancha.x + 0.07 * Math.sin(tiempo.get() * Math.PI * 2 + mancha.fase));
  });
  const cy = useDerivedValue(() => {
    const { height } = lienzo.get();
    return height * (mancha.y + 0.06 * Math.cos(tiempo.get() * Math.PI * 2 + mancha.fase));
  });
  const r = useDerivedValue(() => {
    const { width, height } = lienzo.get();
    const base = Math.min(width, height) * mancha.radio;
    return base * (1 + 0.05 * Math.sin(tiempo.get() * Math.PI * 4 + mancha.fase));
  });
  return (
    <Circle cx={cx} cy={cy} r={r} color={mancha.color}>
      <BlurMask blur={desenfoque} style="normal" />
    </Circle>
  );
}

// Efecto Skia propio: manchas de color difuminadas que derivan lentamente como luz sobre la piel.
// Todo se calcula en el hilo de UI. Con movimiento reducido el aura queda fija.
export function AuraFloral({ manchas = manchasPredeterminadas, desenfoque = 48, opacidad = 0.9, activo = true }: {
  manchas?: readonly Mancha[];
  desenfoque?: number;
  opacidad?: number;
  activo?: boolean;
}) {
  const reducido = useReducedMotion();
  const tiempo = useSharedValue(0);
  const lienzo = useSharedValue({ width: 0, height: 0 });

  useEffect(() => {
    if (reducido || !activo) return;
    tiempo.set(0);
    tiempo.set(withRepeat(withTiming(1, { duration: 14000, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(tiempo);
  }, [activo, reducido, tiempo]);

  return (
    // onLayout mide una vez por cambio de tamaño. El onSize del Canvas mide en cada fotograma
    // y avisa cuando el lienzo queda fuera de pantalla.
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent }) => lienzo.set({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group opacity={opacidad}>
          {manchas.map((mancha, indice) => (
            <ManchaAnimada key={indice} mancha={mancha} tiempo={tiempo} lienzo={lienzo} desenfoque={desenfoque} />
          ))}
        </Group>
      </Canvas>
    </View>
  );
}
