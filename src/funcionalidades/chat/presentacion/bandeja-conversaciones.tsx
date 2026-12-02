import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { anchoMaximo, espacios, objetivoTactil, radios } from '@/compartido/diseno/tokens';
import { AnimacionFlor } from '@/compartido/presentacion/animacion-flor';
import { Avatar } from '@/compartido/presentacion/avatar';
import { Boton } from '@/compartido/presentacion/boton';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { formatearMomento } from '@/compartido/presentacion/formatear-fecha';
import { Icono } from '@/compartido/presentacion/icono';
import { useEntrada, useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { BarraSuperior } from '@/compartido/presentacion/pantalla';
import { Aviso, EstadoError, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias, useSesion } from '@/composicion/proveedores';
import { categorias } from '@/funcionalidades/catalogo/presentacion/apariencia-producto';
import { IlustracionProducto } from '@/funcionalidades/catalogo/presentacion/ilustracion-producto';
import type { ResumenConversacion } from '../aplicacion/resumir-conversaciones';
import { AvisoConexion } from './componentes-chat';
import { useConexion } from './usar-conexion';

function vistaPrevia(resumen: ResumenConversacion, participanteId: string) {
  const ultimo = resumen.ultimoMensaje;
  if (!ultimo) return 'Sin mensajes todavía';
  const prefijo = ultimo.autorId === participanteId ? 'Tú: ' : '';
  return ultimo.contenido.tipo === 'texto' ? `${prefijo}${ultimo.contenido.texto}` : `${prefijo}📷 Imagen`;
}

function asunto({ conversacion, producto }: ResumenConversacion) {
  return conversacion.productoId === null ? 'Conversación general' : (producto?.nombre ?? 'Producto retirado');
}

function FilaConversacion({ resumen, participanteId }: { resumen: ResumenConversacion; participanteId: string }) {
  const presion = useEscalaPresion(0.98);
  const { producto, contraparte, ultimoMensaje, noLeidos } = resumen;
  const conNoLeidos = noLeidos > 0;
  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${contraparte.nombre}. ${asunto(resumen)}. ${vistaPrevia(resumen, participanteId)}${conNoLeidos ? `. ${noLeidos} sin leer` : ''}`}
        onPress={() => router.push({ pathname: '/chat/[conversacionId]', params: { conversacionId: resumen.conversacion.id } })}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={[estilos.fila, conNoLeidos && estilos.filaNoLeida]}>
        {/* Fotografía del producto con la inicial de la otra persona superpuesta. */}
        <View>
          <View style={[estilos.foto, producto ? { backgroundColor: categorias[producto.categoria].fondo } : estilos.fotoSinProducto]}>
            {producto ? <IlustracionProducto producto={producto} alto={58} /> : <Icono nombre="chat" color={colores.textoSuave} />}
          </View>
          <View style={estilos.avatar}><Avatar nombre={contraparte.nombre} tamano={28} /></View>
        </View>
        <View style={estilos.flex}>
          <View style={estilos.filaCabecera}>
            <Texto variante="cuerpoEnfasis" numberOfLines={1} estilo={estilos.flex}>{contraparte.nombre}</Texto>
            {ultimoMensaje && (
              <Texto variante="pequeno" color={conNoLeidos ? colores.rosaProfundo : colores.textoSuave}>
                {formatearMomento(ultimoMensaje.creadoEn)}
              </Texto>
            )}
          </View>
          <Texto variante="pequeno" color={colores.textoSuave} numberOfLines={1}>{asunto(resumen)}</Texto>
          <View style={estilos.filaCabecera}>
            <Texto
              variante="secundario"
              color={conNoLeidos ? colores.verdeProfundo : colores.textoSuave}
              numberOfLines={1}
              estilo={[estilos.flex, conNoLeidos && { fontFamily: tipografias.enfasis }]}>
              {vistaPrevia(resumen, participanteId)}
            </Texto>
            {conNoLeidos && (
              <View style={estilos.insignia}>
                <Texto variante="pequeno" color={colores.crema} estilo={estilos.insigniaTexto}>{noLeidos > 9 ? '9+' : noLeidos}</Texto>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function BandejaConversaciones() {
  const { chat } = useDependencias();
  const { sesion } = useSesion();
  const consultas = useQueryClient();
  const conectado = useConexion();
  const entrada = useEntrada();
  const { top, bottom } = useSafeAreaInsets();
  const [busqueda, cambiarBusqueda] = useState('');
  const participanteId = sesion?.id ?? '';
  const esCliente = sesion?.rol === 'cliente';
  const clave = clavesConsulta.resumenes(participanteId);
  const resumenes = useQuery({ queryKey: clave, queryFn: () => chat.resumenes.listar(participanteId), enabled: !!participanteId });
  const iniciarGeneral = useMutation({
    mutationFn: () => chat.iniciarConversacionGeneral(participanteId),
    onSuccess: ({ id }) => {
      void consultas.invalidateQueries({ queryKey: clave });
      router.push({ pathname: '/chat/[conversacionId]', params: { conversacionId: id } });
    },
  });

  useFocusEffect(useCallback(() => {
    void resumenes.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []));

  // Mensajes nuevos en cualquier conversación actualizan la bandeja en vivo.
  const ids = (resumenes.data ?? []).map(({ conversacion }) => conversacion.id).join(',');
  useEffect(() => {
    if (chat.observarBandeja || !ids || !participanteId) return;
    const cancelaciones = ids.split(',').map((id) =>
      chat.observarMensajes(id, participanteId, () => void consultas.invalidateQueries({ queryKey: clave })));
    return () => cancelaciones.forEach((cancelar) => cancelar());
    // clave se deriva de participanteId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat, consultas, ids, participanteId]);

  const termino = busqueda.trim().toLocaleLowerCase('es');
  const lista = (resumenes.data ?? []).filter((resumen) =>
    !termino || `${resumen.contraparte.nombre} ${asunto(resumen)}`.toLocaleLowerCase('es').includes(termino));
  const sinLeer = (resumenes.data ?? []).reduce((total, { noLeidos }) => total + noLeidos, 0);

  return (
    <View style={[estilos.pantalla, { paddingTop: top + espacios.xs }]}>
      <View style={estilos.contenido}>
        <BarraSuperior />
        <Animated.View entering={entrada(0)} style={estilos.titulo}>
          <Texto variante="etiqueta" color={colores.textoSuave}>{esCliente ? 'Tus consultas' : 'Bandeja del vendedor'}</Texto>
          <Texto variante="titulo1">
            Conversaciones{sinLeer > 0 ? <Texto variante="titulo1" color={colores.rosaProfundo} estilo={{ fontFamily: tipografias.tituloItalica }}> · {sinLeer} {sinLeer === 1 ? 'nueva' : 'nuevas'}</Texto> : null}
          </Texto>
        </Animated.View>
      </View>
      {!conectado && <AvisoConexion />}
      <ScrollView
        contentContainerStyle={[estilos.contenido, estilos.lista, { paddingBottom: bottom + espacios.xl }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={resumenes.isRefetching} onRefresh={() => void resumenes.refetch()} tintColor={colores.verdeProfundo} colors={[colores.verdeProfundo]} />}>
        {esCliente && (
          <Boton etiqueta="Iniciar conversación general" iconoFinal="chat" cargando={iniciarGeneral.isPending}
            deshabilitado={!conectado} alPresionar={() => iniciarGeneral.mutate()} />
        )}
        {iniciarGeneral.isError && <Aviso mensaje={iniciarGeneral.error.message || 'No se pudo iniciar la conversación.'} />}
        {(resumenes.data?.length ?? 0) > 3 && (
          <View style={estilos.busqueda}>
            <Icono nombre="buscar" tamano={20} color={colores.textoSuave} />
            <TextInput
              accessibilityLabel="Buscar conversaciones"
              placeholder="Buscar por persona o producto"
              placeholderTextColor={colores.textoTenue}
              value={busqueda}
              onChangeText={cambiarBusqueda}
              style={estilos.entrada}
              cursorColor={colores.verdeProfundo}
            />
          </View>
        )}
        {resumenes.isPending && [0, 1, 2].map((i) => <Esqueleto key={i} alto={84} radio={radios.lg} />)}
        {resumenes.isError && <EstadoError mensaje="No pudimos cargar tus conversaciones." reintentar={() => void resumenes.refetch()} />}
        {resumenes.isSuccess && resumenes.data.length === 0 && (
          <Animated.View entering={entrada(1)} style={estilos.vacio}>
            <AnimacionFlor tamano={140} />
            <Texto variante="titulo2" estilo={estilos.centrado}>{esCliente ? 'Aún no consultas a nadie' : 'Tu bandeja está en calma'}</Texto>
            <Texto variante="cuerpo" color={colores.textoSuave} estilo={estilos.centrado}>
              {esCliente
                ? 'Inicia una conversación general o abre un producto para consultarlo con el vendedor.'
                : 'Las conversaciones generales y las consultas por producto aparecerán aquí.'}
            </Texto>
            {esCliente && <Boton etiqueta="Explorar productos" iconoFinal="adelante" alPresionar={() => router.navigate('/cliente')} />}
          </Animated.View>
        )}
        {resumenes.isSuccess && resumenes.data.length > 0 && lista.length === 0 && (
          <Texto variante="secundario" color={colores.textoSuave} estilo={estilos.centrado}>Sin coincidencias para «{busqueda}».</Texto>
        )}
        {lista.map((resumen, indice) => (
          <Animated.View key={resumen.conversacion.id} entering={entrada(Math.min(indice, 6), 60)}>
            <FilaConversacion resumen={resumen} participanteId={participanteId} />
          </Animated.View>
        ))}
        {chat.simulacion && <View style={estilos.nota}>
          <Icono nombre="info" tamano={16} color={colores.textoSuave} />
          <Texto variante="pequeno" color={colores.textoSuave} estilo={estilos.flex}>
            Chat simulado en memoria: los mensajes duran mientras la app siga abierta. El estado de la red sí es real.
          </Texto>
        </View>}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.crema },
  flex: { flex: 1 },
  centrado: { textAlign: 'center' },
  contenido: { width: '100%', maxWidth: anchoMaximo, alignSelf: 'center', paddingHorizontal: espacios.lg },
  titulo: { gap: 2, marginTop: espacios.sm, marginBottom: espacios.md, paddingHorizontal: espacios.xs },
  lista: { gap: espacios.sm, flexGrow: 1 },
  busqueda: {
    minHeight: 48,
    borderRadius: radios.pildora,
    backgroundColor: colores.blanco,
    borderWidth: 1,
    borderColor: colores.borde,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: espacios.md,
    gap: espacios.xs,
  },
  entrada: { flex: 1, minHeight: objetivoTactil, fontFamily: tipografias.texto, fontSize: 15, color: colores.verdeProfundo },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.md, padding: espacios.sm, borderRadius: radios.lg, backgroundColor: colores.blanco },
  filaNoLeida: { backgroundColor: '#FFF4F7', borderWidth: 1, borderColor: colores.petalo },
  foto: { width: 60, height: 68, borderRadius: radios.md, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  fotoSinProducto: { backgroundColor: colores.cremaProfunda, justifyContent: 'center' },
  avatar: { position: 'absolute', right: -6, bottom: -6, borderRadius: 16, borderWidth: 2, borderColor: colores.blanco },
  filaCabecera: { flexDirection: 'row', alignItems: 'center', gap: espacios.xs },
  insignia: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: colores.rosaProfundo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insigniaTexto: { fontSize: 11, lineHeight: 14 },
  vacio: { alignItems: 'center', gap: espacios.sm, paddingVertical: espacios.xl },
  nota: { flexDirection: 'row', gap: espacios.xs, alignItems: 'flex-start', marginTop: espacios.md },
});
