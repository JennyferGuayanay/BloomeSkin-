import { revalidateLogic, useForm } from '@tanstack/react-form';
import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, type TextInput, View } from 'react-native';

import { colores } from '@/compartido/diseno/colores';
import { espacios, objetivoTactil, radios } from '@/compartido/diseno/tokens';
import { Boton } from '@/compartido/presentacion/boton';
import { CampoTexto } from '@/compartido/presentacion/campo-texto';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { Icono } from '@/compartido/presentacion/icono';
import { Aviso } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias, useSesion } from '@/composicion/proveedores';
import { esquemaAcceso, mensajeError } from './esquemas';
import { MarcoAutenticacion } from './marco-autenticacion';

const cuentasDemo = [
  { etiqueta: 'Cliente', correo: 'cliente@demo.test' },
  { etiqueta: 'Vendedor', correo: 'vendedor@demo.test' },
] as const;

export function PantallaAcceso() {
  const { autenticacion, autenticacionPersistente } = useDependencias();
  const { guardarSesion } = useSesion();
  const [error, cambiarError] = useState('');
  const campoClave = useRef<TextInput>(null);

  const formulario = useForm({
    defaultValues: { correo: '', clave: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: esquemaAcceso },
    onSubmit: async ({ value }) => {
      cambiarError('');
      try {
        const sesion = await autenticacion.iniciarSesion({ correo: value.correo.trim().toLowerCase(), clave: value.clave });
        hapticos.exito();
        guardarSesion(sesion);
      } catch (causa) {
        hapticos.error();
        cambiarError(mensajeError(causa));
      }
    },
    onSubmitInvalid: () => hapticos.error(),
  });

  return (
    <MarcoAutenticacion
      tono="salvia"
      titulo="Hola de nuevo,"
      tituloItalica="te extrañábamos."
      bajada="Entra para seguir tu rutina, tus favoritos y tus conversaciones."
      sticker="bienvenida"
      pie={(
        <View style={estilos.pie}>
          <Texto variante="secundario" color={colores.textoSuave}>¿Primera vez en Bloomé?</Texto>
          <Link href="/registro" push asChild>
            <Pressable accessibilityRole="link" hitSlop={8} style={estilos.enlace}>
              <Texto variante="cuerpoEnfasis" estilo={estilos.subrayado}>Crea tu cuenta</Texto>
            </Pressable>
          </Link>
        </View>
      )}>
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
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => campoClave.current?.focus()}
            value={campo.state.value}
            onChangeText={campo.handleChange}
            onBlur={campo.handleBlur}
            error={campo.state.meta.errors[0]?.message}
          />
        )}
      </formulario.Field>
      <formulario.Field name="clave">
        {(campo) => (
          <CampoTexto
            ref={campoClave}
            etiqueta="Contraseña"
            icono="candado"
            placeholder="Tu contraseña"
            secreto
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => void formulario.handleSubmit()}
            value={campo.state.value}
            onChangeText={campo.handleChange}
            onBlur={campo.handleBlur}
            error={campo.state.meta.errors[0]?.message}
          />
        )}
      </formulario.Field>

      <Link href="/recuperacion" asChild>
        <Pressable accessibilityRole="link" style={estilos.olvido}>
          <Texto variante="secundario" estilo={estilos.subrayado}>¿Olvidaste tu contraseña?</Texto>
        </Pressable>
      </Link>

      {error !== '' && <Aviso mensaje={error} />}

      <formulario.Subscribe selector={(estado) => estado.isSubmitting}>
        {(enviando) => (
          <Boton etiqueta="Iniciar sesión" cargando={enviando} iconoFinal="adelante" alPresionar={() => void formulario.handleSubmit()} />
        )}
      </formulario.Subscribe>

      {!autenticacionPersistente && <View style={estilos.demo}>
        <View style={estilos.demoTitulo}>
          <Icono nombre="destellos" tamano={18} />
          <Texto variante="cuerpoEnfasis">Cuentas de demostración</Texto>
        </View>
        <Texto variante="secundario" color={colores.textoSuave}>Contraseña ficticia: bloomedemo</Texto>
        <View style={estilos.demoBotones}>
          {cuentasDemo.map((cuenta) => (
            <Boton
              key={cuenta.correo}
              etiqueta={cuenta.etiqueta}
              variante="contorno"
              compacto
              pista={`Completa el formulario con ${cuenta.correo}`}
              estilo={estilos.flex}
              alPresionar={() => {
                hapticos.seleccion();
                formulario.setFieldValue('correo', cuenta.correo);
                formulario.setFieldValue('clave', 'bloomedemo');
                cambiarError('');
              }}
            />
          ))}
        </View>
      </View>}
    </MarcoAutenticacion>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  pie: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: espacios.xs },
  enlace: { minHeight: objetivoTactil, justifyContent: 'center' },
  subrayado: { textDecorationLine: 'underline' },
  olvido: { alignSelf: 'flex-end', minHeight: objetivoTactil, justifyContent: 'center', marginTop: -espacios.sm },
  demo: { backgroundColor: colores.petalo, borderRadius: radios.lg, padding: espacios.lg, gap: espacios.xs },
  demoTitulo: { flexDirection: 'row', alignItems: 'center', gap: espacios.xs },
  demoBotones: { flexDirection: 'row', gap: espacios.sm, marginTop: espacios.xs },
});
