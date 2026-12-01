import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn, useReducedMotion } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, movimiento, radios, sombras } from '@/compartido/diseno/tokens';
import { Boton } from './boton';
import { Icono, type NombreIcono } from './icono';
import { Texto } from './texto';

// Confirmación modal para acciones con consecuencias (publicar, ocultar, quitar).
export function DialogoConfirmacion({
  visible, titulo, mensaje, confirmar, cancelar = 'Cancelar', icono = 'info', destructivo = false,
  alConfirmar, alCerrar, cargando = false, contenido,
}: {
  visible: boolean;
  titulo: string;
  mensaje: string;
  confirmar: string;
  cancelar?: string;
  icono?: NombreIcono;
  destructivo?: boolean;
  alConfirmar: () => void;
  alCerrar: () => void;
  cargando?: boolean;
  contenido?: ReactNode;
}) {
  const reducido = useReducedMotion();
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={alCerrar}>
      <View style={estilos.fondo}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar diálogo" style={StyleSheet.absoluteFill} onPress={alCerrar} />
        <Animated.View
          entering={reducido ? FadeIn.duration(160) : ZoomIn.duration(220).easing(movimiento.salida).withInitialValues({ transform: [{ scale: 0.94 }] })}
          accessibilityViewIsModal
          aria-modal
          role="alertdialog"
          style={[estilos.tarjeta, sombras.flotante]}>
          <View style={[estilos.icono, { backgroundColor: destructivo ? colores.errorFondo : colores.salviaClara }]}>
            <Icono nombre={icono} color={destructivo ? colores.error : colores.verdeProfundo} />
          </View>
          <Texto variante="titulo3" estilo={estilos.centrado}>{titulo}</Texto>
          <Texto variante="secundario" color={colores.textoSuave} estilo={estilos.centrado}>{mensaje}</Texto>
          {contenido}
          <View style={estilos.acciones}>
            <Boton etiqueta={cancelar} variante="fantasma" compacto alPresionar={alCerrar} estilo={estilos.flex} deshabilitado={cargando} />
            <Boton etiqueta={confirmar} compacto alPresionar={alConfirmar} estilo={estilos.flex} cargando={cargando} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(34,52,43,0.42)', alignItems: 'center', justifyContent: 'center', padding: espacios.xl },
  tarjeta: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colores.crema,
    borderRadius: radios.xl,
    padding: espacios.xl,
    gap: espacios.sm,
    alignItems: 'center',
  },
  icono: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  centrado: { textAlign: 'center' },
  acciones: { flexDirection: 'row', gap: espacios.sm, alignSelf: 'stretch', marginTop: espacios.sm },
  flex: { flex: 1 },
});
