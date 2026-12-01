import type { PropsWithChildren } from 'react';
import { type StyleProp, Text, type TextProps, type TextStyle } from 'react-native';

import { colores } from '@/compartido/diseno/colores';
import { escalaTipografica, type VarianteTexto } from '@/compartido/diseno/tipografias';

type PropsTexto = PropsWithChildren<{
  variante?: VarianteTexto;
  color?: string;
  estilo?: StyleProp<TextStyle>;
}> & Omit<TextProps, 'style'>;

export function Texto({ variante = 'cuerpo', color = colores.verdeProfundo, estilo, children, ...resto }: PropsTexto) {
  const encabezado = variante.startsWith('titulo') || variante === 'portada';
  return (
    <Text
      accessibilityRole={encabezado ? 'header' : undefined}
      maxFontSizeMultiplier={encabezado ? 1.4 : 1.8}
      {...resto}
      style={[escalaTipografica[variante], { color }, variante === 'etiqueta' && { textTransform: 'uppercase' }, estilo]}>
      {children}
    </Text>
  );
}
