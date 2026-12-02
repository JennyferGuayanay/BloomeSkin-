import { router } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/compartido/diseno/colores';
import { anchoMaximo, espacios } from '@/compartido/diseno/tokens';
import { BotonIcono } from './boton';
import { Texto } from './texto';

// Pantalla desplazable con áreas seguras y teclado. Centra el contenido en tabletas.
export function PantallaFormulario({ children, cabecera, fondo = colores.crema }: PropsWithChildren<{
  cabecera?: ReactNode;
  fondo?: string;
}>) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={[estilos.flex, { backgroundColor: fondo }]}>
      <ScrollView
        style={estilos.flex}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: bottom + espacios.xl }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}>
        {cabecera}
        <View style={[estilos.contenido, { paddingTop: cabecera ? 0 : top + espacios.md }]}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function BarraSuperior({ titulo, derecha, alVolver }: {
  titulo?: string;
  derecha?: ReactNode;
  alVolver?: () => void;
}) {
  const volver = alVolver ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={estilos.barra}>
      <BotonIcono icono="atras" etiqueta="Volver" alPresionar={volver} />
      {titulo ? <Texto variante="cuerpoEnfasis" numberOfLines={1}>{titulo}</Texto> : <View />}
      <View style={estilos.derecha}>{derecha}</View>
    </View>
  );
}

// Franja bajo la barra de estado para pantallas desplazables sin cabecera fija.
export function FranjaEstado() {
  const { top } = useSafeAreaInsets();
  return <View pointerEvents="none" style={[estilos.franja, { height: top }]} />;
}

// Pantalla de sección: barra con volver, contenido desplazable y pie fijo opcional (acciones o totales).
// `inferior` reserva espacio para la barra de pestañas cuando la pantalla vive dentro de ella.
export function PantallaSeccion({ titulo, derecha, pie, sinVolver = false, inferior = 0, children }: PropsWithChildren<{
  titulo?: string;
  derecha?: ReactNode;
  pie?: ReactNode;
  sinVolver?: boolean;
  inferior?: number;
}>) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={[estilos.flex, { backgroundColor: colores.crema }]}>
      <View style={[estilos.cabecera, { paddingTop: top + espacios.xs }]}>
        {sinVolver ? (
          <View style={estilos.barra}>
            {titulo ? <Texto variante="titulo2" numberOfLines={1} estilo={estilos.flex}>{titulo}</Texto> : <View />}
            {derecha}
          </View>
        ) : <BarraSuperior titulo={titulo} derecha={derecha} />}
      </View>
      {/* Los formularios de sección también deben quedar visibles sobre el teclado. */}
      <KeyboardAvoidingView behavior="padding" style={estilos.flex}>
        <ScrollView
          style={estilos.flex}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: (pie ? espacios.xl : bottom + espacios.xl) + inferior }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}>
          <View style={[estilos.contenido, { paddingTop: espacios.md }]}>{children}</View>
        </ScrollView>
        {pie && <View style={[estilos.pie, { paddingBottom: Math.max(bottom, espacios.md) }]}>{pie}</View>}
      </KeyboardAvoidingView>
    </View>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  franja: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colores.crema, opacity: 0.94 },
  cabecera: {
    width: '100%',
    maxWidth: anchoMaximo + espacios.xl * 2,
    alignSelf: 'center',
    paddingHorizontal: espacios.lg,
    paddingBottom: espacios.xs,
    minHeight: 56,
  },
  pie: {
    paddingTop: espacios.md,
    paddingHorizontal: espacios.lg,
    backgroundColor: colores.tarjeta,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colores.borde,
    gap: espacios.sm,
  },
  contenido: {
    flexGrow: 1,
    width: '100%',
    maxWidth: anchoMaximo,
    alignSelf: 'center',
    paddingHorizontal: espacios.xl,
    gap: espacios.lg,
  },
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacios.sm },
  derecha: { minWidth: 48, alignItems: 'flex-end' },
});
