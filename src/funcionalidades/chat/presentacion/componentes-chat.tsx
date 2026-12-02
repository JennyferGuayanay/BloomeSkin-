import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, SlideInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/compartido/diseno/colores';
import { espacios, movimiento, radios, sombras } from '@/compartido/diseno/tokens';
import { Boton, BotonIcono } from '@/compartido/presentacion/boton';
import { Degradado } from '@/compartido/presentacion/degradado';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { Interruptor } from '@/compartido/presentacion/controles-formulario';
import { formatearHora } from '@/compartido/presentacion/formatear-fecha';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { Icono, type NombreIcono } from '@/compartido/presentacion/icono';
import { Texto } from '@/compartido/presentacion/texto';
import { useSesion } from '@/composicion/proveedores';
import type { Producto } from '@/funcionalidades/catalogo/dominio/producto';
import { IlustracionProducto } from '@/funcionalidades/catalogo/presentacion/ilustracion-producto';
import type { SimulacionChat } from '../aplicacion/simulacion-chat';
import type { EstadoEntrega, MensajeVista } from './usar-conversacion';

const estadoEntrega: Record<EstadoEntrega, { icono: NombreIcono; etiqueta: string }> = {
  pendiente: { icono: 'reloj', etiqueta: 'Enviando' },
  enviado: { icono: 'check', etiqueta: 'Enviado' },
  leido: { icono: 'leido', etiqueta: 'Leído' },
  error: { icono: 'alerta', etiqueta: 'No enviado' },
};

export function Burbuja({ vista, nueva, resolverImagen, alVerImagen, alReintentar, alDescartar }: {
  vista: MensajeVista;
  nueva: boolean;
  resolverImagen: (referencia: string) => string | Promise<string>;
  alVerImagen: (uri: string) => void;
  alReintentar: () => void;
  alDescartar: () => void;
}) {
  const reducido = useReducedMotion();
  const { mensaje, propio, estado } = vista;
  const { contenido } = mensaje;
  const fondo = propio ? colores.morado : colores.rosaPastel;
  const tinta = propio ? colores.blanco : colores.verdeProfundo;
  const { sesion } = useSesion();
  const referencia = contenido.tipo === 'imagen' ? contenido.referencia : '';
  const firma = useQuery({
    queryKey: clavesConsulta.imagenChat(sesion?.id ?? '', referencia),
    queryFn: async () => resolverImagen(referencia),
    enabled: !!sesion && !!referencia && !vista.imagenLocal,
    staleTime: 4 * 60_000,
    refetchInterval: 5 * 60_000,
  });
  const uri = vista.imagenLocal?.uri ?? firma.data;
  const relacion = vista.imagenLocal && vista.imagenLocal.alto ? vista.imagenLocal.ancho / vista.imagenLocal.alto : 4 / 5;
  const entrada = !nueva ? undefined : reducido
    ? FadeIn.duration(160)
    : FadeInDown.duration(260).easing(movimiento.salida);
  const { icono, etiqueta } = estadoEntrega[estado];
  const soloEmoji = contenido.tipo === 'texto' && /^\p{Extended_Pictographic}{1,3}$/u.test(contenido.texto.replace(/\s/g, ''));
  // Metadatos sobre fondo claro (imagen o emoji suelto) necesitan colores con más contraste.
  const fondoClaro = soloEmoji || contenido.tipo === 'imagen';

  return (
    <Animated.View entering={entrada} style={[estilos.filaBurbuja, propio ? estilos.derecha : estilos.izquierda]}>
      <View
        accessible
        accessibilityLabel={`${propio ? 'Tú' : 'Mensaje recibido'}: ${contenido.tipo === 'texto' ? contenido.texto : 'imagen'}. ${formatearHora(mensaje.creadoEn)}${propio ? `. ${etiqueta}` : ''}`}
        style={[
          estilos.burbuja,
          { backgroundColor: soloEmoji ? 'transparent' : fondo },
          propio ? estilos.colaPropia : estilos.colaAjena,
          contenido.tipo === 'imagen' && estilos.burbujaImagen,
          estado === 'error' && estilos.burbujaError,
          propio && estilos.recorte,
        ]}>
        {propio && !soloEmoji && contenido.tipo === 'texto' && <Degradado angulo={135} estilo={StyleSheet.absoluteFill} />}
        {contenido.tipo === 'texto' ? (
          <Texto variante="cuerpo" color={soloEmoji ? colores.verdeProfundo : tinta} estilo={soloEmoji && estilos.emoji} selectable>
            {contenido.texto}
          </Texto>
        ) : (
          <Pressable accessibilityRole="imagebutton" accessibilityLabel={firma.isError ? 'Reintentar descarga de imagen' : 'Ver imagen'}
            onPress={() => uri ? alVerImagen(uri) : void firma.refetch()}>
            <Image source={uri ? { uri } : undefined} cachePolicy="memory" style={[estilos.imagen, { aspectRatio: Math.min(Math.max(relacion, 0.6), 1.6) }]} contentFit="cover" transition={160} />
            {firma.isError && <Texto variante="pequeno">Imagen no disponible. Toca para reintentar.</Texto>}
            {estado === 'pendiente' && (
              <View style={estilos.subiendo}>
                <Texto variante="pequeno" color={colores.crema}>Subiendo…</Texto>
              </View>
            )}
          </Pressable>
        )}
        <View style={[estilos.meta, contenido.tipo === 'imagen' && estilos.metaImagen]}>
          <Texto variante="pequeno" color={fondoClaro || !propio ? colores.textoSuave : colores.salviaClara}
            estilo={estilos.hora}>
            {formatearHora(mensaje.creadoEn)}
          </Texto>
          {propio && (
            <Icono
              nombre={icono}
              tamano={14}
              color={estado === 'error' ? colores.error : estado === 'leido' ? (fondoClaro ? colores.morado : colores.blanco) : fondoClaro ? colores.textoSuave : colores.salviaClara}
            />
          )}
        </View>
      </View>
      {estado === 'error' && (
        <Animated.View entering={FadeIn} style={estilos.error}>
          <Texto variante="pequeno" color={colores.error}>{vista.error ?? 'No se pudo enviar.'}</Texto>
          <View style={estilos.errorAcciones}>
            <Pressable accessibilityRole="button" accessibilityLabel="Reintentar envío" hitSlop={8} onPress={alReintentar} style={estilos.reintentar}>
              <Icono nombre="reintentar" tamano={16} color={colores.crema} />
              <Texto variante="pequeno" color={colores.crema}>Reintentar</Texto>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Descartar mensaje" hitSlop={8} onPress={alDescartar}>
              <Texto variante="pequeno" color={colores.textoSuave} estilo={estilos.subrayado}>Descartar</Texto>
            </Pressable>
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

// Tres puntos con una animación CSS escalonada. Con movimiento reducido quedan fijos.
export function IndicadorEscribiendo({ nombre }: { nombre: string }) {
  const reducido = useReducedMotion();
  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      exiting={FadeOut.duration(150)}
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${nombre} está escribiendo`}
      style={[estilos.filaBurbuja, estilos.izquierda]}>
      <View style={[estilos.burbuja, estilos.colaAjena, estilos.escribiendo, sombras.suave]}>
        {[0, 1, 2].map((punto) => (
          <Animated.View
            key={punto}
            style={[
              estilos.punto,
              !reducido && {
                animationName: { '0%': { opacity: 0.3, transform: [{ translateY: 0 }] }, '40%': { opacity: 1, transform: [{ translateY: -4 }] }, '80%': { opacity: 0.3, transform: [{ translateY: 0 }] } },
                animationDuration: 1100,
                animationDelay: punto * 160,
                animationIterationCount: 'infinite',
                animationTimingFunction: 'ease-in-out',
              },
            ]}
          />
        ))}
      </View>
    </Animated.View>
  );
}

export function AvisoConexion() {
  return (
    <Animated.View entering={FadeInDown.duration(220)} exiting={FadeOut.duration(200)} accessibilityRole="alert" style={estilos.conexion}>
      <Icono nombre="sinConexion" tamano={18} color={colores.crema} />
      <Texto variante="pequeno" color={colores.crema} estilo={estilos.flex}>
        Sin conexión a Internet. Los mensajes quedarán con error y podrás reintentarlos.
      </Texto>
    </Animated.View>
  );
}

export function TarjetaProductoChat({ producto, esCliente }: { producto: Producto | null; esCliente: boolean }) {
  if (!producto) {
    return (
      <View style={estilos.producto}>
        <Texto variante="secundario" color={colores.textoSuave}>El producto de esta consulta ya no existe en el catálogo.</Texto>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Producto consultado: ${producto.nombre}, ${formatearPrecio(producto.precioCentavos)}`}
      disabled={esCliente && !producto.activo}
      onPress={() => router.push(esCliente
        ? { pathname: '/cliente/producto/[productoId]', params: { productoId: producto.id } }
        : { pathname: '/vendedor/producto/[productoId]', params: { productoId: producto.id } })}
      style={estilos.producto}>
      <View style={estilos.productoFoto}>
        <IlustracionProducto producto={producto} alto={64} ancho={56} cubrir />
      </View>
      <View style={estilos.flex}>
        <Texto variante="pequeno" color={colores.textoSuave} numberOfLines={1}>{producto.marca}</Texto>
        <Texto variante="cuerpoEnfasis" numberOfLines={1}>{producto.nombre}</Texto>
        <Texto variante="secundario" color={colores.morado}>{formatearPrecio(producto.precioCentavos)}{producto.activo ? '' : ' · no publicado'}</Texto>
      </View>
      <Icono nombre="adelante" tamano={18} color={colores.textoSuave} />
    </Pressable>
  );
}

export function VisorImagen({ uri, alCerrar }: { uri: string | null; alCerrar: () => void }) {
  const { top } = useSafeAreaInsets();
  return (
    <Modal visible={!!uri} transparent animationType="fade" statusBarTranslucent onRequestClose={alCerrar}>
      <View style={estilos.visor}>
        {uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" accessibilityLabel="Imagen enviada en el chat" />}
        <View style={[estilos.visorCerrar, { top: top + espacios.sm }]}>
          <BotonIcono icono="cerrar" etiqueta="Cerrar imagen" alPresionar={alCerrar} />
        </View>
      </View>
    </Modal>
  );
}

// Vista previa antes de enviar una imagen elegida en la galería.
export function PreviaImagen({ uri, alEnviar, alCancelar }: { uri: string | null; alEnviar: () => void; alCancelar: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const reducido = useReducedMotion();
  return (
    <Modal visible={!!uri} transparent animationType="fade" statusBarTranslucent onRequestClose={alCancelar}>
      <View style={estilos.fondoHoja}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancelar" style={StyleSheet.absoluteFill} onPress={alCancelar} />
        <Animated.View entering={reducido ? FadeIn : SlideInDown.duration(280).easing(movimiento.salida)} style={[estilos.hoja, { paddingBottom: bottom + espacios.md }]}>
          <View style={estilos.asa} />
          <Texto variante="titulo3">Enviar imagen</Texto>
          {uri && <Image source={{ uri }} style={estilos.previa} contentFit="cover" accessibilityLabel="Vista previa de la imagen" />}
          <Texto variante="pequeno" color={colores.textoSuave}>
            Simulación: la imagen no se sube a un servidor; solo se muestra en esta ejecución del dispositivo.
          </Texto>
          <View style={estilos.fila}>
            <Boton etiqueta="Cancelar" variante="fantasma" compacto alPresionar={alCancelar} estilo={estilos.flex} />
            <Boton etiqueta="Enviar" icono="enviar" compacto alPresionar={alEnviar} estilo={estilos.flex} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

// Controles del prototipo para ver, en un solo dispositivo, lo que haría la otra persona.
export function PanelSimulacion({ visible, alCerrar, simulacion, conversacionId, contraparteId, contraparteNombre }: {
  visible: boolean;
  alCerrar: () => void;
  simulacion: SimulacionChat;
  conversacionId: string;
  contraparteId: string;
  contraparteNombre: string;
}) {
  const { bottom } = useSafeAreaInsets();
  const [conectado, cambiarConectado] = useState(false);
  const [escribiendo, cambiarEscribiendo] = useState(false);
  const [fallo, cambiarFallo] = useState(simulacion.falloEnvioActivo());

  function aplicar(siguienteConectado: boolean, siguienteEscribiendo: boolean) {
    cambiarConectado(siguienteConectado);
    cambiarEscribiendo(siguienteConectado && siguienteEscribiendo);
    simulacion.simularContraparte(conversacionId, contraparteId, { conectado: siguienteConectado, escribiendo: siguienteEscribiendo });
  }

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={alCerrar}>
      <View style={estilos.fondoHoja}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar panel" style={StyleSheet.absoluteFill} onPress={alCerrar} />
        <Animated.View entering={SlideInDown.duration(280).easing(movimiento.salida)} style={[estilos.hoja, { paddingBottom: bottom + espacios.md }]}>
          <View style={estilos.asa} />
          <View style={estilos.fila}>
            <View style={estilos.insignia}><Texto variante="etiqueta">Simulación</Texto></View>
            <Texto variante="titulo3" estilo={estilos.flex}>Panel del prototipo</Texto>
          </View>
          <Texto variante="secundario" color={colores.textoSuave}>
            Estos controles no existen en producción. Con Supabase Realtime, la presencia y la escritura llegarán desde el dispositivo de {contraparteNombre}.
          </Texto>
          <View style={estilos.opcion}>
            <Texto variante="cuerpo" estilo={estilos.flex}>{contraparteNombre} conectado</Texto>
            <Interruptor activo={conectado} etiqueta="Simular conexión de la otra persona" alCambiar={(valor) => aplicar(valor, escribiendo)} />
          </View>
          <View style={estilos.opcion}>
            <Texto variante="cuerpo" estilo={estilos.flex}>{contraparteNombre} escribiendo</Texto>
            <Interruptor activo={escribiendo} deshabilitado={!conectado} etiqueta="Simular escritura de la otra persona" alCambiar={(valor) => aplicar(conectado, valor)} />
          </View>
          <View style={estilos.opcion}>
            <View style={estilos.flex}>
              <Texto variante="cuerpo">Forzar fallo de envío</Texto>
              <Texto variante="pequeno" color={colores.textoSuave}>Para revisar el estado de error y el reintento.</Texto>
            </View>
            <Interruptor
              activo={fallo}
              etiqueta="Forzar fallo de envío"
              alCambiar={(valor) => {
                cambiarFallo(valor);
                simulacion.cambiarFalloEnvio(valor);
              }}
            />
          </View>
          <Texto variante="pequeno" color={colores.textoSuave}>
            Sin conexión real del dispositivo (modo avión), el envío también falla.
          </Texto>
          <Boton etiqueta="Listo" compacto alPresionar={alCerrar} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm },
  filaBurbuja: { maxWidth: '82%', gap: espacios.xxs, marginVertical: 3 },
  derecha: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  izquierda: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  burbuja: { borderRadius: radios.md, paddingHorizontal: espacios.md, paddingTop: espacios.xs + 2, paddingBottom: espacios.xs },
  colaPropia: { borderBottomRightRadius: 6 },
  colaAjena: { borderBottomLeftRadius: 6 },
  recorte: { overflow: 'hidden' },
  burbujaImagen: { padding: 4, backgroundColor: colores.blanco },
  burbujaError: { opacity: 0.75 },
  emoji: { fontSize: 40, lineHeight: 48 },
  imagen: { width: 220, borderRadius: radios.sm + 2, backgroundColor: colores.cremaProfunda },
  subiendo: {
    position: 'absolute',
    left: espacios.xs,
    bottom: espacios.xs,
    paddingHorizontal: espacios.xs,
    paddingVertical: 2,
    borderRadius: radios.pildora,
    backgroundColor: 'rgba(41,19,51,0.7)',
  },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 2 },
  metaImagen: { paddingHorizontal: espacios.xs, paddingBottom: 2 },
  hora: { fontSize: 11, lineHeight: 14 },
  error: { alignItems: 'flex-end', gap: 4 },
  errorAcciones: { flexDirection: 'row', alignItems: 'center', gap: espacios.md },
  reintentar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 32,
    paddingHorizontal: espacios.sm,
    borderRadius: radios.pildora,
    backgroundColor: colores.error,
  },
  subrayado: { textDecorationLine: 'underline' },
  escribiendo: { flexDirection: 'row', gap: 5, paddingVertical: espacios.md, backgroundColor: colores.rosaPastel },
  punto: { width: 7, height: 7, borderRadius: 4, backgroundColor: colores.morado, opacity: 0.6 },
  conexion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.xs,
    marginHorizontal: espacios.lg,
    marginBottom: espacios.xs,
    paddingHorizontal: espacios.md,
    paddingVertical: espacios.sm,
    borderRadius: radios.md,
    backgroundColor: colores.error,
  },
  producto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.sm,
    padding: espacios.xs,
    paddingRight: espacios.md,
    borderRadius: radios.lg,
    backgroundColor: colores.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  productoFoto: { width: 56, height: 64, borderRadius: radios.sm, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colores.blanco },
  visor: { flex: 1, backgroundColor: colores.verdeNoche },
  visorCerrar: { position: 'absolute', right: espacios.lg },
  fondoHoja: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(41,19,51,0.42)' },
  hoja: {
    backgroundColor: colores.crema,
    borderTopLeftRadius: radios.xl,
    borderTopRightRadius: radios.xl,
    padding: espacios.xl,
    paddingTop: espacios.sm,
    gap: espacios.md,
  },
  asa: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colores.borde },
  previa: { width: '100%', aspectRatio: 1, borderRadius: radios.lg, backgroundColor: colores.cremaProfunda },
  insignia: { paddingHorizontal: espacios.xs, paddingVertical: 4, borderRadius: radios.pildora, backgroundColor: colores.lavanda },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: espacios.md },
});
