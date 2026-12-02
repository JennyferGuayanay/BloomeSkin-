import { revalidateLogic, useForm } from '@tanstack/react-form';
import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, type TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, movimiento, objetivoTactil, radios } from '@/compartido/diseno/tokens';
import { Boton } from '@/compartido/presentacion/boton';
import { CampoTexto } from '@/compartido/presentacion/campo-texto';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { Icono } from '@/compartido/presentacion/icono';
import { Aviso } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias, useSesion } from '@/composicion/proveedores';
import { limitesPerfil } from '@/funcionalidades/perfil/dominio/perfil';
import { esquemaRegistro, fortalezaClave, mensajeError } from './esquemas';
import { MarcoAutenticacion } from './marco-autenticacion';

const nivelesFortaleza = [
  { etiqueta: 'Mínimo ocho caracteres', color: colores.borde },
  { etiqueta: 'Básica', color: colores.melocotonIntenso },
  { etiqueta: 'Buena', color: colores.salvia },
  { etiqueta: 'Fuerte', color: colores.verdeProfundo },
] as const;

function MedidorClave({ clave }: { clave: string }) {
  const nivel = fortalezaClave(clave);
  const { etiqueta, color } = nivelesFortaleza[nivel];
  return (
    <View
      accessible
      accessibilityLabel={`Seguridad de la contraseña: ${etiqueta}`}
      style={estilos.medidor}>
      <View style={estilos.barras}>
        {[1, 2, 3].map((tramo) => (
          <Animated.View
            key={tramo}
            style={[
              estilos.barra,
              {
                backgroundColor: nivel >= tramo ? color : colores.borde,
                transitionProperty: 'backgroundColor',
                transitionDuration: movimiento.cambioEstado,
                transitionTimingFunction: movimiento.salidaCss,
              },
            ]}
          />
        ))}
      </View>
      <Texto variante="pequeno" color={colores.textoSuave}>{etiqueta}</Texto>
    </View>
  );
}

// Registro público exclusivo para clientes. Las cuentas de vendedor se aprovisionan aparte.
export function PantallaRegistro() {
  const { autenticacion } = useDependencias();
  const { guardarSesion } = useSesion();
  const [error, cambiarError] = useState('');
  const [confirmarCorreo, cambiarConfirmarCorreo] = useState(false);
  const campoCorreo = useRef<TextInput>(null);
  const campoClave = useRef<TextInput>(null);
  const campoConfirmacion = useRef<TextInput>(null);

  const formulario = useForm({
    defaultValues: { nombre: '', correo: '', clave: '', confirmacion: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: esquemaRegistro },
    onSubmit: async ({ value }) => {
      cambiarError('');
      cambiarConfirmarCorreo(false);
      try {
        const sesion = await autenticacion.registrarCliente({
          nombre: value.nombre.trim(), correo: value.correo.trim().toLowerCase(), clave: value.clave,
        });
        hapticos.exito();
        if (sesion) guardarSesion(sesion);
        else cambiarConfirmarCorreo(true);
      } catch (causa) {
        hapticos.error();
        cambiarError(mensajeError(causa));
      }
    },
    onSubmitInvalid: () => hapticos.error(),
  });

  return (
    <MarcoAutenticacion
      tono="petalo"
      titulo="Tu ritual"
      tituloItalica="empieza aquí."
      bajada="Crea tu cuenta de cliente para guardar favoritos, hacer tu test de piel y consultar a vendedores."
      sticker="nueva en Bloomé"
      pie={(
        <View style={estilos.pie}>
          <Texto variante="secundario" color={colores.textoSuave}>¿Ya tienes cuenta?</Texto>
          <Link href="/acceso" dismissTo asChild>
            <Pressable accessibilityRole="link" hitSlop={8} style={estilos.enlace}>
              <Texto variante="cuerpoEnfasis" estilo={estilos.subrayado}>Inicia sesión</Texto>
            </Pressable>
          </Link>
        </View>
      )}>
      <View style={estilos.rol}>
        <Icono nombre="persona" tamano={18} />
        <Texto variante="secundario" estilo={estilos.flex}>Registro de clientes. Si vendes en Bloomé, usa la cuenta que te asignamos.</Texto>
      </View>

      <formulario.Field name="nombre">
        {(campo) => (
          <CampoTexto
            etiqueta="Nombre visible"
            icono="persona"
            placeholder="Cómo quieres que te llamen"
            autoComplete="name"
            textContentType="name"
            maxLength={limitesPerfil.nombre}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => campoCorreo.current?.focus()}
            value={campo.state.value}
            onChangeText={campo.handleChange}
            onBlur={campo.handleBlur}
            error={campo.state.meta.errors[0]?.message}
          />
        )}
      </formulario.Field>
      <formulario.Field name="correo">
        {(campo) => (
          <CampoTexto
            ref={campoCorreo}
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
          <View style={estilos.grupo}>
            <CampoTexto
              ref={campoClave}
              etiqueta="Contraseña"
              icono="candado"
              placeholder="Mínimo ocho caracteres"
              secreto
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => campoConfirmacion.current?.focus()}
              value={campo.state.value}
              onChangeText={campo.handleChange}
              onBlur={campo.handleBlur}
              error={campo.state.meta.errors[0]?.message}
            />
            <MedidorClave clave={campo.state.value} />
          </View>
        )}
      </formulario.Field>
      <formulario.Field name="confirmacion">
        {(campo) => (
          <CampoTexto
            ref={campoConfirmacion}
            etiqueta="Confirma tu contraseña"
            icono="candado"
            placeholder="Repite la contraseña"
            secreto
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={() => void formulario.handleSubmit()}
            value={campo.state.value}
            onChangeText={campo.handleChange}
            onBlur={campo.handleBlur}
            error={campo.state.meta.errors[0]?.message}
          />
        )}
      </formulario.Field>

      {error !== '' && <Aviso mensaje={error} />}
      {confirmarCorreo && <Aviso tono="exito" mensaje="Revisa tu correo y confirma la cuenta en este dispositivo." />}

      <formulario.Subscribe selector={(estado) => estado.isSubmitting}>
        {(enviando) => (
          <Boton etiqueta="Crear mi cuenta" cargando={enviando} iconoFinal="adelante" alPresionar={() => void formulario.handleSubmit()} />
        )}
      </formulario.Subscribe>
    </MarcoAutenticacion>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  grupo: { gap: espacios.xs },
  rol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.sm,
    padding: espacios.md,
    borderRadius: radios.md,
    backgroundColor: colores.salviaClara,
  },
  medidor: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm },
  barras: { flex: 1, flexDirection: 'row', gap: espacios.xxs },
  barra: { flex: 1, height: 4, borderRadius: 2 },
  pie: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: espacios.xs },
  enlace: { minHeight: objetivoTactil, justifyContent: 'center' },
  subrayado: { textDecorationLine: 'underline' },
});
