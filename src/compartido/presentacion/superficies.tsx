import { useIsFocused } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, radios, sombras } from '@/compartido/diseno/tokens';
import { Boton } from './boton';
import { Icono, type NombreIcono } from './icono';
import { Texto } from './texto';

export function Tarjeta({ children, fondo = colores.tarjeta, elevada = false, estilo }: PropsWithChildren<{
  fondo?: string;
  elevada?: boolean;
  estilo?: StyleProp<ViewStyle>;
}>) {
  return <View style={[estilos.tarjeta, { backgroundColor: fondo }, elevada && sombras.suave, estilo]}>{children}</View>;
}

// Encabezado editorial: antetítulo en versalitas, título serif y bajada opcional.
export function Encabezado({ antetitulo, titulo, bajada, accion, grande = false }: {
  antetitulo?: string;
  titulo: string;
  bajada?: string;
  accion?: ReactNode;
  grande?: boolean;
}) {
  return (
    <View style={estilos.encabezado}>
      <View style={estilos.encabezadoTextos}>
        {antetitulo && <Texto variante="etiqueta" color={colores.textoSuave}>{antetitulo}</Texto>}
        <Texto variante={grande ? 'titulo1' : 'titulo2'}>{titulo}</Texto>
        {bajada && <Texto variante="secundario" color={colores.textoSuave}>{bajada}</Texto>}
      </View>
      {accion}
    </View>
  );
}

export function Chip({ etiqueta, icono, fondo = colores.salviaClara, color = colores.verdeProfundo }: {
  etiqueta: string;
  icono?: NombreIcono;
  fondo?: string;
  color?: string;
}) {
  return (
    <View style={[estilos.chip, { backgroundColor: fondo }]}>
      {icono && <Icono nombre={icono} tamano={14} color={color} />}
      <Texto variante="pequeno" color={color}>{etiqueta}</Texto>
    </View>
  );
}

// Bloque de carga con pulso suave. Con movimiento reducido queda estático.
export function Esqueleto({ ancho, alto, radio = radios.sm, estilo }: {
  ancho?: ViewStyle['width'];
  alto: number;
  radio?: number;
  estilo?: StyleProp<ViewStyle>;
}) {
  const reducido = useReducedMotion();
  const enFoco = useIsFocused();
  return (
    <Animated.View
      importantForAccessibility="no-hide-descendants"
      style={[
        { width: ancho ?? '100%', height: alto, borderRadius: radio, backgroundColor: colores.cremaProfunda },
        enFoco && !reducido && {
          animationName: { from: { opacity: 0.55 }, to: { opacity: 1 } },
          animationDuration: 900,
          animationIterationCount: 'infinite',
          animationDirection: 'alternate',
          animationTimingFunction: 'ease-in-out',
        },
        estilo,
      ]}
    />
  );
}

export function EstadoError({ mensaje, reintentar }: { mensaje: string; reintentar?: () => void }) {
  return (
    <View accessibilityRole="alert" style={[estilos.estado, { backgroundColor: colores.errorFondo }]}>
      <View style={[estilos.estadoIcono, { backgroundColor: colores.blanco }]}>
        <Icono nombre="alerta" color={colores.error} />
      </View>
      <Texto variante="titulo3">Algo no salió como esperábamos</Texto>
      <Texto variante="secundario" color={colores.textoSuave} estilo={estilos.centrado}>{mensaje}</Texto>
      {reintentar && <Boton etiqueta="Intentar de nuevo" variante="contorno" compacto alPresionar={reintentar} />}
    </View>
  );
}

export function EstadoVacio({ titulo, mensaje, icono = 'hoja', accion }: {
  titulo: string;
  mensaje: string;
  icono?: NombreIcono;
  accion?: ReactNode;
}) {
  return (
    <View style={[estilos.estado, { backgroundColor: colores.salviaClara }]}>
      <View style={[estilos.estadoIcono, { backgroundColor: colores.crema }]}>
        <Icono nombre={icono} />
      </View>
      <Texto variante="titulo3">{titulo}</Texto>
      <Texto variante="secundario" color={colores.textoSuave} estilo={estilos.centrado}>{mensaje}</Texto>
      {accion}
    </View>
  );
}

// Aviso en línea para resultados de formularios. Se anuncia a lectores de pantalla.
export function Aviso({ mensaje, tono = 'error' }: { mensaje: string; tono?: 'error' | 'exito' | 'info' }) {
  const apariencia = {
    error: { fondo: colores.errorFondo, color: colores.error, icono: 'alerta' as const },
    exito: { fondo: colores.salviaClara, color: colores.exito, icono: 'check' as const },
    info: { fondo: colores.petalo, color: colores.verdeProfundo, icono: 'destellos' as const },
  }[tono];
  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      accessibilityRole={tono === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
      style={[estilos.aviso, { backgroundColor: apariencia.fondo }]}>
      <Icono nombre={apariencia.icono} tamano={18} color={apariencia.color} />
      <Texto variante="secundario" color={apariencia.color} estilo={estilos.flex}>{mensaje}</Texto>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  aviso: { flexDirection: 'row', alignItems: 'flex-start', gap: espacios.xs, padding: espacios.md, borderRadius: radios.md },
  flex: { flex: 1 },
  tarjeta: { borderRadius: radios.lg, padding: espacios.lg },
  encabezado: { flexDirection: 'row', alignItems: 'flex-end', gap: espacios.md },
  encabezadoTextos: { flex: 1, gap: espacios.xxs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.xxs,
    borderRadius: radios.pildora,
    paddingHorizontal: espacios.sm,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  estado: { borderRadius: radios.lg, padding: espacios.xl, alignItems: 'center', gap: espacios.sm },
  estadoIcono: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  centrado: { textAlign: 'center' },
});
