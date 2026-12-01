import { Canvas, Group, Oval } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Easing,
  type SharedValue,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';

type Petalo = Readonly<{ x: number; retraso: number; giro: number; vaiven: number; tamano: number; color: string }>;

const paleta = [colores.petaloIntenso, colores.melocoton, colores.salvia, colores.petalo, colores.rosaProfundo];

// Distribución determinista: la misma celebración en cada render.
const petalos: readonly Petalo[] = Array.from({ length: 22 }, (_, indice) => ({
  x: ((indice * 37) % 100) / 100,
  retraso: ((indice * 53) % 100) / 100 * 0.35,
  giro: (indice % 2 === 0 ? 1 : -1) * (1.5 + (indice % 3)),
  vaiven: 14 + (indice % 4) * 6,
  tamano: 10 + (indice % 3) * 4,
  color: paleta[indice % paleta.length] ?? colores.petalo,
}));

function PetaloCayendo({ petalo, progreso, lienzo }: {
  petalo: Petalo;
  progreso: SharedValue<number>;
  lienzo: SharedValue<{ width: number; height: number }>;
}) {
  const transformacion = useDerivedValue(() => {
    const { width, height } = lienzo.get();
    const t = Math.min(1, Math.max(0, (progreso.get() - petalo.retraso) / (1 - petalo.retraso)));
    return [
      { translateX: width * petalo.x + Math.sin(t * Math.PI * 3) * petalo.vaiven },
      { translateY: -30 + t * (height + 60) },
      { rotate: t * Math.PI * petalo.giro },
    ];
  });
  const opacidad = useDerivedValue(() => {
    const t = (progreso.get() - petalo.retraso) / (1 - petalo.retraso);
    return t <= 0 ? 0 : t > 0.8 ? Math.max(0, (1 - t) * 5) : 0.95;
  });
  return (
    <Group transform={transformacion} opacity={opacidad}>
      <Oval x={-petalo.tamano / 2} y={-petalo.tamano} width={petalo.tamano} height={petalo.tamano * 1.7} color={petalo.color} />
    </Group>
  );
}

// Caída lineal: un pétalo con rozamiento baja a velocidad constante.
// Efecto Skia de celebración: pétalos que caen una vez. No se repite ni se muestra con movimiento reducido.
export function CelebracionPetalos({ duracion = 2600 }: { duracion?: number }) {
  const reducido = useReducedMotion();
  const progreso = useSharedValue(0);
  const lienzo = useSharedValue({ width: 0, height: 0 });

  useEffect(() => {
    if (reducido) return;
    progreso.set(withDelay(120, withTiming(1, { duration: duracion, easing: Easing.linear })));
  }, [duracion, progreso, reducido]);

  if (reducido) return null;
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent }) => lienzo.set({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })}>
      <Canvas style={StyleSheet.absoluteFill}>
        {petalos.map((petalo, indice) => (
          <PetaloCayendo key={indice} petalo={petalo} progreso={progreso} lienzo={lienzo} />
        ))}
      </Canvas>
    </View>
  );
}
