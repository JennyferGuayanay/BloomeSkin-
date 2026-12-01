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

const estilos = StyleSheet.create({
  flex: { flex: 1 },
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
