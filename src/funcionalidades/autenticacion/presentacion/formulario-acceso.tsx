import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { z } from 'zod';

import { Accion, Enlace, PantallaProvisional, Texto } from '@/compartido/presentacion/controles';
import { useDependencias, useSesion } from '@/composicion/proveedores';

type Modo = 'acceso' | 'registro' | 'recuperacion';
const titulos = { acceso: 'Iniciar sesión', registro: 'Crear cuenta de cliente', recuperacion: 'Recuperar contraseña' };
const correoValido = z.email('Escribe un correo válido.');
const claveValida = z.string().min(8, 'Usa al menos ocho caracteres.');

export function FormularioAcceso({ modo }: { modo: Modo }) {
  const { autenticacion } = useDependencias();
  const { guardarSesion } = useSesion();
  const [aviso, cambiarAviso] = useState('');
  const formulario = useForm({
    defaultValues: { correo: '', clave: '' },
    validators: {
      onSubmit: z.object({
        correo: z.string().trim().pipe(correoValido),
        clave: modo === 'recuperacion' ? z.string() : claveValida,
      }),
    },
    onSubmit: async ({ value }) => {
      cambiarAviso('');
      const correo = value.correo.trim().toLowerCase();
      try {
        if (modo === 'recuperacion') {
          await autenticacion.solicitarRecuperacion(correo);
          cambiarAviso('Solicitud simulada. En esta fase no se envía un correo.');
          return;
        }
        const credenciales = { correo, clave: value.clave };
        guardarSesion(await (modo === 'registro'
          ? autenticacion.registrarCliente(credenciales)
          : autenticacion.iniciarSesion(credenciales)));
      } catch (error) {
        cambiarAviso(error instanceof Error ? error.message : 'No se pudo completar la solicitud.');
      }
    },
  });

  return (
    <PantallaProvisional titulo={titulos[modo]}>
      {modo === 'acceso' && <Texto>Demo: cliente@demo.test o vendedor@demo.test. Contraseña: bloomedemo.</Texto>}
      <formulario.Field name="correo">
        {(campo) => (
          <View className="gap-1">
            <Texto>Correo</Texto>
            <TextInput
              accessibilityLabel="Correo"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              className="min-h-12 rounded-lg border border-salvia px-3 font-texto text-verde-profundo"
              value={campo.state.value}
              onChangeText={campo.handleChange}
              onBlur={campo.handleBlur}
            />
            {campo.state.meta.errors.map((error, indice) => <Texto key={indice}>{error?.message}</Texto>)}
          </View>
        )}
      </formulario.Field>
      {modo !== 'recuperacion' && (
        <formulario.Field name="clave">
          {(campo) => (
            <View className="gap-1">
              <Texto>Contraseña</Texto>
              <TextInput
                accessibilityLabel="Contraseña"
                autoComplete={modo === 'registro' ? 'new-password' : 'current-password'}
                secureTextEntry
                className="min-h-12 rounded-lg border border-salvia px-3 font-texto text-verde-profundo"
                value={campo.state.value}
                onChangeText={campo.handleChange}
                onBlur={campo.handleBlur}
              />
              {campo.state.meta.errors.map((error, indice) => <Texto key={indice}>{error?.message}</Texto>)}
            </View>
          )}
        </formulario.Field>
      )}
      {aviso !== '' && <Text accessibilityLiveRegion="polite" className="font-texto text-verde-profundo">{aviso}</Text>}
      <formulario.Subscribe selector={(estado) => estado.isSubmitting}>
        {(enviando) => <Accion etiqueta={titulos[modo]} ejecutar={() => void formulario.handleSubmit()} deshabilitada={enviando} />}
      </formulario.Subscribe>
      {modo === 'acceso' ? (
        <>
          <Enlace ruta="/registro" etiqueta="Crear cuenta de cliente" />
          <Enlace ruta="/recuperacion" etiqueta="Olvidé mi contraseña" />
        </>
      ) : <Enlace ruta="/acceso" etiqueta="Volver al acceso" />}
    </PantallaProvisional>
  );
}
