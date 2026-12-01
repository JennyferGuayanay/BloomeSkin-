import type { PropsWithChildren } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { espacios, radios } from '@/compartido/diseno/tokens';
import { Texto } from './texto';

// Flotación continua para productos y stickers decorativos.
// Usa una animación CSS de Reanimated en el hilo de UI y se detiene con movimiento reducido.
export function Flotante({ children, amplitud = 8, duracion = 3200, retraso = 0, giro = 0, estilo, activo = true }: PropsWithChildren<{
  amplitud?: number;
  duracion?: number;
  retraso?: number;
  giro?: number;
  estilo?: StyleProp<ViewStyle>;
  activo?: boolean;
}>) {
  const reducido = useReducedMotion();
  return (
    <Animated.View
      style={[
        { transform: [{ rotate: `${giro}deg` }] },
        activo && !reducido && {
          animationName: {
            from: { transform: [{ translateY: 0 }, { rotate: `${giro}deg` }] },
            to: { transform: [{ translateY: -amplitud }, { rotate: `${giro + 2}deg` }] },
          },
          animationDuration: duracion,
          animationDelay: retraso,
          animationIterationCount: 'infinite',
          animationDirection: 'alternate',
          animationTimingFunction: 'ease-in-out',
        },
        estilo,
      ]}>
      {children}
    </Animated.View>
  );
}

type TonoSticker = 'petalo' | 'salvia' | 'melocoton' | 'profundo' | 'crema';
const tonos: Record<TonoSticker, { fondo: string; texto: string }> = {
  petalo: { fondo: colores.petalo, texto: colores.verdeProfundo },
  salvia: { fondo: colores.salvia, texto: colores.verdeProfundo },
  melocoton: { fondo: colores.melocoton, texto: colores.verdeProfundo },
  profundo: { fondo: colores.verdeProfundo, texto: colores.crema },
  crema: { fondo: colores.crema, texto: colores.verdeProfundo },
};

// Sticker editorial: pastilla inclinada con borde de recorte, como una etiqueta pegada.
export function Sticker({ texto, tono = 'petalo', giro = -6, italica = false, estilo }: {
  texto: string;
  tono?: TonoSticker;
  giro?: number;
  italica?: boolean;
  estilo?: StyleProp<ViewStyle>;
}) {
  const { fondo, texto: color } = tonos[tono];
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[estilos.sticker, { backgroundColor: fondo, transform: [{ rotate: `${giro}deg` }] }, estilo]}>
      {italica ? (
        // Estilo propio: heredar letterSpacing y mayúsculas de la etiqueta hace que Android mida mal la cursiva.
        <Texto variante="cuerpo" color={color} numberOfLines={1} estilo={estilos.italica}>{texto}</Texto>
      ) : (
        <Texto variante="etiqueta" color={color} numberOfLines={1}>{texto}</Texto>
      )}
    </View>
  );
}

// Destello de cuatro puntas (U+2726), dibujado como texto para mantener puntas afiladas.
export function Destello({ tamano = 18, color = colores.verdeProfundo, estilo }: {
  tamano?: number;
  color?: string;
  estilo?: StyleProp<ViewStyle>;
}) {
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={estilo}>
      <Text allowFontScaling={false} style={{ fontSize: tamano * 1.25, lineHeight: tamano * 1.4, color }}>{'✦'}</Text>
    </View>
  );
}

// Corazón relleno dibujado con vistas, para que el estado activo se vea igual en todas las plataformas.
export function CorazonRelleno({ tamano = 18, color = colores.petaloIntenso }: { tamano?: number; color?: string }) {
  const lado = tamano * 0.58;
  const piezas = { position: 'absolute' as const, width: lado, height: lado, backgroundColor: color };
  return (
    <View style={{ width: tamano, height: tamano }}>
      <View style={[piezas, { left: tamano * 0.21, top: tamano * 0.28, transform: [{ rotate: '45deg' }] }]} />
      <View style={[piezas, { left: tamano * 0.005, top: tamano * 0.075, borderRadius: lado / 2 }]} />
      <View style={[piezas, { left: tamano * 0.415, top: tamano * 0.075, borderRadius: lado / 2 }]} />
    </View>
  );
}

const estilos = StyleSheet.create({
  italica: { fontFamily: tipografias.tituloItalica, fontSize: 15, lineHeight: 20, paddingRight: 2 },
  sticker: {
    alignSelf: 'flex-start',
    paddingHorizontal: espacios.sm,
    paddingVertical: 7,
    borderRadius: radios.pildora,
    borderWidth: 2,
    borderColor: colores.blanco,
  },
});
