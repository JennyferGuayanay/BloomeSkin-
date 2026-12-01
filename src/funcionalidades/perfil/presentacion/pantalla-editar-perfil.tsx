import { revalidateLogic, useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';

import { colores } from '@/compartido/diseno/colores';
import { espacios } from '@/compartido/diseno/tokens';
import { Avatar } from '@/compartido/presentacion/avatar';
import { Boton } from '@/compartido/presentacion/boton';
import { CampoTexto } from '@/compartido/presentacion/campo-texto';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { ChipOpcion } from '@/compartido/presentacion/controles-formulario';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { PantallaSeccion } from '@/compartido/presentacion/pantalla';
import { Aviso, EstadoError, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias } from '@/composicion/proveedores';
import { etiquetasPiel } from '@/funcionalidades/catalogo/presentacion/apariencia-producto';
import { tiposPiel, type TipoPiel } from '@/funcionalidades/cuestionario/dominio/tipo-piel';
import { limitesPerfil, type Perfil } from '../dominio/perfil';
import { usePerfil } from './usar-perfil';

const esquema = z.object({
  nombre: z.string().trim().min(1, 'Escribe tu nombre.').max(limitesPerfil.nombre, `Máximo ${limitesPerfil.nombre} caracteres.`),
  telefono: z.string().trim().refine((valor) => !valor || /^\+?[\d\s-]{7,20}$/.test(valor), 'Usa solo números, espacios o guiones.'),
  biografia: z.string().trim().max(limitesPerfil.biografia, `Máximo ${limitesPerfil.biografia} caracteres.`),
});

function Formulario({ perfil, esCliente }: { perfil: Perfil; esCliente: boolean }) {
  const { perfiles, multimedia, chat } = useDependencias();
  const consultas = useQueryClient();
  const [tipoPiel, cambiarTipoPiel] = useState<TipoPiel | null>(perfil.tipoPiel);
  const [error, cambiarError] = useState('');
  const foto = useMutation({
    async mutationFn() {
      const imagen = await chat.selectorImagenes.elegirImagen();
      if (imagen && multimedia) await multimedia.guardarAvatar(perfil.usuarioId, imagen);
    },
    onSuccess: () => consultas.invalidateQueries({ queryKey: clavesConsulta.perfil(perfil.usuarioId) }),
    onError: (causa) => cambiarError(causa instanceof Error ? causa.message : 'No se pudo guardar la foto.'),
  });
  const formulario = useForm({
    defaultValues: { nombre: perfil.nombre, telefono: perfil.telefono, biografia: perfil.biografia },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: esquema },
    onSubmit: async ({ value }) => {
      cambiarError('');
      try {
        const guardado = await perfiles.guardar(perfil.usuarioId, { ...perfil, ...value, tipoPiel });
        consultas.setQueryData(clavesConsulta.perfil(guardado.usuarioId), guardado);
        // Los nombres se muestran en las conversaciones de la otra persona.
        void consultas.invalidateQueries({ queryKey: ['conversaciones'] });
        hapticos.exito();
        router.back();
      } catch (causa) {
        hapticos.error();
        cambiarError(causa instanceof Error ? causa.message : 'No se pudo guardar el perfil.');
      }
    },
    onSubmitInvalid: () => hapticos.error(),
  });

  return (
    <PantallaSeccion
      titulo="Editar perfil"
      pie={(
        <formulario.Subscribe selector={(estado) => estado.isSubmitting}>
          {(enviando) => <Boton etiqueta="Guardar cambios" icono="check" cargando={enviando} alPresionar={() => void formulario.handleSubmit()} />}
        </formulario.Subscribe>
      )}>
      <formulario.Subscribe selector={(estado) => estado.values.nombre}>
        {(nombre) => (
          <View style={estilos.cabecera}>
            <Avatar nombre={nombre || '·'} tamano={64} foto={perfil.avatarUri} />
            {multimedia
              ? <Boton etiqueta="Cambiar foto" compacto variante="contorno" cargando={foto.isPending} alPresionar={() => foto.mutate()} />
              : <Texto variante="secundario" color={colores.textoSuave} estilo={estilos.flex}>Usamos tu inicial en la demostración.</Texto>}
          </View>
        )}
      </formulario.Subscribe>

      <formulario.Field name="nombre">
        {(campo) => (
          <CampoTexto
            etiqueta={esCliente ? 'Nombre visible' : 'Nombre de la tienda'}
            icono="persona"
            placeholder={esCliente ? 'Cómo quieres que te llamen' : 'Nombre que verán tus clientes'}
            value={campo.state.value}
            onChangeText={campo.handleChange}
            onBlur={campo.handleBlur}
            maxLength={limitesPerfil.nombre}
            error={campo.state.meta.errors[0]?.message}
          />
        )}
      </formulario.Field>
      <formulario.Field name="telefono">
        {(campo) => (
          <CampoTexto
            etiqueta="Teléfono (opcional)"
            icono="info"
            placeholder="+593 99 000 0000"
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            value={campo.state.value}
            onChangeText={campo.handleChange}
            onBlur={campo.handleBlur}
            maxLength={limitesPerfil.telefono}
            error={campo.state.meta.errors[0]?.message}
          />
        )}
      </formulario.Field>
      <formulario.Field name="biografia">
        {(campo) => (
          <CampoTexto
            etiqueta={esCliente ? 'Sobre tu rutina (opcional)' : 'Descripción de la tienda'}
            icono="editar"
            placeholder={esCliente ? 'Ej.: busco hidratar sin brillo' : 'Qué ofreces y cómo atiendes'}
            multiline
            value={campo.state.value}
            onChangeText={campo.handleChange}
            onBlur={campo.handleBlur}
            maxLength={limitesPerfil.biografia}
            ayuda={`${campo.state.value.length}/${limitesPerfil.biografia}`}
            error={campo.state.meta.errors[0]?.message}
          />
        )}
      </formulario.Field>

      {esCliente && (
        <View style={estilos.grupo}>
          <Texto variante="pequeno" color={colores.textoSuave}>Tipo de piel (orientativo)</Texto>
          <View style={estilos.chips}>
            {tiposPiel.map((tipo) => (
              <ChipOpcion
                key={tipo}
                etiqueta={etiquetasPiel[tipo].replace('Piel ', '')}
                activo={tipoPiel === tipo}
                alPresionar={() => cambiarTipoPiel(tipoPiel === tipo ? null : tipo)}
              />
            ))}
          </View>
        </View>
      )}

      {error !== '' && <Aviso mensaje={error} />}
    </PantallaSeccion>
  );
}

export function PantallaEditarPerfil() {
  const { consulta, perfil, sesion } = usePerfil();
  if (consulta.isError) {
    return <PantallaSeccion titulo="Editar perfil"><EstadoError mensaje="No pudimos cargar tu perfil." reintentar={() => void consulta.refetch()} /></PantallaSeccion>;
  }
  if (!perfil || !sesion) {
    return <PantallaSeccion titulo="Editar perfil"><Esqueleto alto={56} /><Esqueleto alto={56} /><Esqueleto alto={96} /></PantallaSeccion>;
  }
  return <Formulario perfil={perfil} esCliente={sesion.rol === 'cliente'} />;
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: espacios.md },
  grupo: { gap: espacios.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.xs },
});
