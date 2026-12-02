import type { PropsWithChildren } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { degradadoPrincipal } from '@/compartido/diseno/colores';

// En web el degradado se resuelve con CSS.
export function Degradado({ children, colores = degradadoPrincipal, angulo = 120, estilo }: PropsWithChildren<{
  colores?: readonly string[];
  angulo?: number;
  estilo?: StyleProp<ViewStyle>;
}>) {
  const fondo = { backgroundColor: colores[0], backgroundImage: `linear-gradient(${angulo}deg, ${colores.join(', ')})` } as ViewStyle;
  return <View style={[fondo, estilo]}>{children}</View>;
}
