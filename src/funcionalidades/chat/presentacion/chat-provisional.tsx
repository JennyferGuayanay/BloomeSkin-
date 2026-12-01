import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { TextInput } from 'react-native';

import { Accion, Enlace, PantallaProvisional, Texto } from '@/compartido/presentacion/controles';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { useDependencias, useSesion } from '@/composicion/proveedores';

export function ConversacionesProvisionales() {
  const { chat } = useDependencias();
  const { sesion } = useSesion();
  const participanteId = sesion?.id ?? '';
  const conversaciones = useQuery({
    queryKey: clavesConsulta.conversaciones(participanteId),
    queryFn: () => chat.listarConversaciones(participanteId),
    enabled: !!participanteId,
  });

  return (
    <PantallaProvisional titulo="Conversaciones">
      {sesion && <Enlace ruta={sesion.rol === 'cliente' ? '/cliente' : '/vendedor'} etiqueta="Volver al catálogo" />}
      {conversaciones.isError && <Texto>No se pudieron cargar las conversaciones.</Texto>}
      {conversaciones.data?.length === 0 && <Texto>Aún no tienes conversaciones.</Texto>}
      {conversaciones.data?.map(({ id, productoId }) => (
        <Enlace key={id} ruta={{ pathname: '/chat/[conversacionId]', params: { conversacionId: id } }}
          etiqueta={`Consulta sobre ${productoId}`} />
      ))}
    </PantallaProvisional>
  );
}

export function ChatProvisional() {
  const { conversacionId } = useLocalSearchParams<{ conversacionId: string }>();
  const { chat } = useDependencias();
  const { sesion } = useSesion();
  const consultas = useQueryClient();
  const [texto, cambiarTexto] = useState('');
  const participanteId = sesion?.id ?? '';
  const mensajes = useQuery({
    queryKey: clavesConsulta.mensajes(conversacionId, participanteId),
    queryFn: () => chat.listarMensajes(conversacionId, participanteId),
    enabled: !!participanteId,
  });
  const enviar = useMutation({
    mutationFn: (contenido: string) => chat.enviarMensaje({
      id: `${participanteId}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      conversacionId,
      autorId: participanteId,
      creadoEn: new Date().toISOString(),
      contenido: { tipo: 'texto', texto: contenido },
    }),
    onSuccess: () => cambiarTexto(''),
  });
  const acceso = mensajes.isSuccess;
  useEffect(() => {
    if (!acceso) return;
    return chat.observarMensajes(conversacionId, participanteId, () => {
      void consultas.invalidateQueries({ queryKey: clavesConsulta.mensajes(conversacionId, participanteId) });
    });
  }, [acceso, chat, consultas, conversacionId, participanteId]);

  return (
    <PantallaProvisional titulo="Consulta del producto">
      {mensajes.isPending && <Texto>Cargando conversación…</Texto>}
      {mensajes.isError && <Texto>Conversación no disponible.</Texto>}
      {mensajes.data?.map(({ id, autorId, contenido }) => (
        <Texto key={id}>{autorId === participanteId ? 'Tú' : 'Participante'}: {contenido.tipo === 'texto' ? contenido.texto : 'Imagen'}</Texto>
      ))}
      {acceso && <>
        <TextInput accessibilityLabel="Mensaje" placeholder="Escribe un mensaje" value={texto} onChangeText={cambiarTexto}
          className="min-h-12 rounded-lg border border-salvia px-3 font-texto text-verde-profundo"
          editable={!enviar.isPending} />
        <Accion etiqueta="Enviar" deshabilitada={!texto.trim() || enviar.isPending} ejecutar={() => enviar.mutate(texto.trim())} />
        {enviar.isError && <Texto>No se pudo enviar el mensaje.</Texto>}
      </>}
    </PantallaProvisional>
  );
}
