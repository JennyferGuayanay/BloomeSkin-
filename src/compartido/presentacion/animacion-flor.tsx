import LottieView from 'lottie-react-native';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import flor from '../../../assets/animaciones/flor.json';

// Ilustración Lottie local: flor que respira con destellos.
// Con movimiento reducido se muestra un fotograma fijo.
export function AnimacionFlor({ tamano = 160, bucle = true, activo = true }: {
  tamano?: number;
  bucle?: boolean;
  activo?: boolean;
}) {
  const reducido = useReducedMotion();
  const referencia = useRef<LottieView>(null);

  useEffect(() => {
    const animacion = referencia.current;
    if (!reducido && activo) animacion?.play();
    return () => animacion?.pause();
  }, [activo, reducido]);

  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <LottieView
        source={flor}
        ref={referencia}
        loop={bucle && !reducido && activo}
        progress={reducido ? 0.5 : undefined}
        style={{ width: tamano, height: tamano }}
      />
    </View>
  );
}
