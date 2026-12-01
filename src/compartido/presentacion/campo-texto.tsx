import { type Ref, useState } from 'react';
import { Pressable, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { espacios, movimiento, objetivoTactil, radios } from '@/compartido/diseno/tokens';
import { Icono, type NombreIcono } from './icono';
import { Texto } from './texto';

type PropsCampo = Omit<TextInputProps, 'style' | 'secureTextEntry'> & {
  etiqueta: string;
  icono?: NombreIcono;
  error?: string;
  ayuda?: string;
  secreto?: boolean;
  ref?: Ref<TextInput>;
};

export function CampoTexto({ etiqueta, icono, error, ayuda, secreto = false, ref, onFocus, onBlur, ...resto }: PropsCampo) {
  const [enfocado, cambiarEnfoque] = useState(false);
  const [visible, cambiarVisible] = useState(false);
  const colorBorde = error ? colores.error : enfocado ? colores.verdeProfundo : colores.borde;

  return (
    <View style={estilos.contenedor}>
      <Texto variante="pequeno" color={colores.textoSuave}>{etiqueta}</Texto>
      <Animated.View
        style={[
          estilos.campo,
          {
            borderColor: colorBorde,
            backgroundColor: error ? colores.errorFondo : colores.blanco,
            transitionProperty: ['borderColor', 'backgroundColor'],
            transitionDuration: movimiento.cambioEstado,
            transitionTimingFunction: movimiento.salidaCss,
          },
        ]}>
        {icono && <Icono nombre={icono} tamano={20} color={error ? colores.error : colores.textoSuave} />}
        <TextInput
          ref={ref}
          accessibilityLabel={etiqueta}
          accessibilityHint={error ?? ayuda}
          placeholderTextColor={colores.textoTenue}
          selectionColor={colores.verdeProfundo}
          cursorColor={colores.verdeProfundo}
          secureTextEntry={secreto && !visible}
          style={estilos.entrada}
          onFocus={(evento) => {
            cambiarEnfoque(true);
            onFocus?.(evento);
          }}
          onBlur={(evento) => {
            cambiarEnfoque(false);
            onBlur?.(evento);
          }}
          {...resto}
        />
        {secreto && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            hitSlop={8}
            onPress={() => cambiarVisible((actual) => !actual)}
            style={estilos.alternar}>
            <Icono nombre={visible ? 'ojoCerrado' : 'ojo'} tamano={20} color={colores.textoSuave} />
          </Pressable>
        )}
      </Animated.View>
      {error ? (
        <Animated.View entering={FadeIn.duration(movimiento.cambioEstado)} style={estilos.mensaje}>
          <Icono nombre="alerta" tamano={16} color={colores.error} />
          <Texto variante="pequeno" color={colores.error} accessibilityLiveRegion="polite" estilo={estilos.textoMensaje}>
            {error}
          </Texto>
        </Animated.View>
      ) : ayuda ? (
        <Texto variante="pequeno" color={colores.textoSuave}>{ayuda}</Texto>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { gap: espacios.xs },
  campo: {
    minHeight: 56,
    borderWidth: 1.5,
    borderRadius: radios.md,
    paddingLeft: espacios.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.sm,
  },
  entrada: {
    flex: 1,
    minHeight: objetivoTactil,
    paddingRight: espacios.md,
    fontFamily: tipografias.texto,
    fontSize: 16,
    color: colores.verdeProfundo,
  },
  alternar: { width: objetivoTactil, height: objetivoTactil, alignItems: 'center', justifyContent: 'center' },
  mensaje: { flexDirection: 'row', alignItems: 'center', gap: espacios.xxs },
  textoMensaje: { flex: 1 },
});
