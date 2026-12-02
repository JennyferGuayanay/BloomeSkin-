import type { PropsWithChildren } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { degradadoPrincipal } from '@/compartido/diseno/colores';

// Fondo en degradado lineal nativo (New Architecture) sin dependencias adicionales.
export function Degradado({ children, colores = degradadoPrincipal, angulo = 120, estilo }: PropsWithChildren<{
  colores?: readonly string[];
  angulo?: number;
  estilo?: StyleProp<ViewStyle>;
}>) {
  return (
    <View
      style={[
        { backgroundColor: colores[0], experimental_backgroundImage: `linear-gradient(${angulo}deg, ${colores.join(', ')})` },
        estilo,
      ]}>
      {children}
    </View>
  );
}
