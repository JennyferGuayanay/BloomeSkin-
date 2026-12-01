import { revalidateLogic, useForm } from '@tanstack/react-form';
import { router, useIsFocused } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, radios } from '@/compartido/diseno/tokens';
import { AnimacionFlor } from '@/compartido/presentacion/animacion-flor';
import { Boton } from '@/compartido/presentacion/boton';
import { CampoTexto } from '@/compartido/presentacion/campo-texto';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { Aviso } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias } from '@/composicion/proveedores';
import { esquemaRecuperacion, mensajeError } from './esquemas';
import { MarcoAutenticacion } from './marco-autenticacion';

export function PantallaRecuperacion() {
  const { autenticacion, autenticacionPersistente } = useDependencias();
  const enFoco = useIsFocused();
  const [error, cambiarError] = useState('');
  const [enviadoA, cambiarEnviadoA] = useState<string | null>(null);

  const formulario = useForm({
    defaultValues: { correo: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: esquemaRecuperacion },
    onSubmit: async ({ value }) => {
      cambiarError('');
      const correo = value.correo.trim().toLowerCase();
      try {
        await autenticacion.solicitarRecuperacion(correo);
        hapticos.exito();
        cambiarEnviadoA(correo);
      } catch (causa) {
        hapticos.error();
        cambiarError(mensajeError(causa));
      }
    },
    onSubmitInvalid: () => hapticos.error(),
  });

  return (
    <MarcoAutenticacion
      tono="melocoton"
      titulo="Respira,"
      tituloItalica="lo recuperamos."
      bajada="Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva."
      sticker="sin estrés">
      {enviadoA ? (
        <Animated.View entering={FadeIn.duration(260)} style={estilos.exito} accessibilityLiveRegion="polite">
          <AnimacionFlor tamano={132} activo={enFoco} />
          <Texto variante="titulo2" estilo={estilos.centrado}>Revisa tu bandeja</Texto>
          <Texto variante="cuerpo" color={colores.textoSuave} estilo={estilos.centrado}>
            Si {enviadoA} tiene una cuenta, recibirá las instrucciones en unos minutos.
          </Texto>
          {!autenticacionPersistente && <Aviso tono="info" mensaje="Prototipo: la solicitud es simulada y no se envía ningún correo." />}
          <View style={estilos.acciones}>
            <Boton etiqueta="Volver al acceso" alPresionar={() => (router.canGoBack() ? router.back() : router.replace('/acceso'))} />
            <Boton etiqueta="Usar otro correo" variante="fantasma" compacto alPresionar={() => cambiarEnviadoA(null)} />
          </View>
        </Animated.View>
      ) : (
        <>
          <formulario.Field name="correo">
            {(campo) => (
              <CampoTexto
                etiqueta="Correo electrónico"
                icono="correo"
                placeholder="tu@correo.com"
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="send"
                onSubmitEditing={() => void formulario.handleSubmit()}
                value={campo.state.value}
                onChangeText={campo.handleChange}
                onBlur={campo.handleBlur}
                error={campo.state.meta.errors[0]?.message}
              />
            )}
          </formulario.Field>
          {error !== '' && <Aviso mensaje={error} />}
          <formulario.Subscribe selector={(estado) => estado.isSubmitting}>
            {(enviando) => (
              <Boton etiqueta="Enviar enlace" icono="correo" cargando={enviando} alPresionar={() => void formulario.handleSubmit()} />
            )}
          </formulario.Subscribe>
          <Boton
            etiqueta="Volver al acceso"
            variante="fantasma"
            compacto
            alPresionar={() => (router.canGoBack() ? router.back() : router.replace('/acceso'))}
          />
        </>
      )}
    </MarcoAutenticacion>
  );
}

const estilos = StyleSheet.create({
  exito: {
    alignItems: 'center',
    gap: espacios.sm,
    padding: espacios.xl,
    borderRadius: radios.xl,
    backgroundColor: colores.blanco,
  },
  centrado: { textAlign: 'center' },
  acciones: { alignSelf: 'stretch', gap: espacios.xs, marginTop: espacios.sm },
});
