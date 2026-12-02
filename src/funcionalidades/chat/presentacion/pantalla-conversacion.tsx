import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { espacios, movimiento, objetivoTactil, radios } from '@/compartido/diseno/tokens';
import { AnimacionFlor } from '@/compartido/presentacion/animacion-flor';
import { Avatar } from '@/compartido/presentacion/avatar';
import { BotonIcono } from '@/compartido/presentacion/boton';
import { formatearDia } from '@/compartido/presentacion/formatear-fecha';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { Icono } from '@/compartido/presentacion/icono';
import { useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { BarraSuperior } from '@/compartido/presentacion/pantalla';
import { EstadoError, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias } from '@/composicion/proveedores';
import {
  AvisoConexion,
  Burbuja,
  IndicadorEscribiendo,
  PanelSimulacion,
  PreviaImagen,
  TarjetaProductoChat,
  VisorImagen,
} from './componentes-chat';
import { useConexion } from './usar-conexion';
import { type MensajeVista, useConversacion } from './usar-conversacion';

type Elemento =
  | Readonly<{ tipo: 'dia'; id: string; texto: string }>
  | Readonly<{ tipo: 'mensaje'; id: string; vista: MensajeVista }>;

const preguntasRapidas = [
  { etiqueta: 'Precio', texto: '¿El precio publicado es el precio final?' },
  { etiqueta: 'Disponibilidad', texto: '¿Tienes este producto disponible?' },
  { etiqueta: 'Ingredientes', texto: '¿Qué ingredientes destacan en este producto?' },
  { etiqueta: 'Modo de uso', texto: '¿Cómo y en qué momento de la rutina se usa?' },
] as const;

const emojis = ['🌿', '✨', '💧', '🌸', '🧴', '☀️', '😊', '🙏', '💚', '👍'] as const;

// Historial en orden inverso con separadores de día, para la lista invertida.
function construirElementos(vista: readonly MensajeVista[]): Elemento[] {
  const elementos: Elemento[] = [];
  let diaActual = '';
  for (const item of vista) {
    const dia = formatearDia(item.mensaje.creadoEn);
    if (dia !== diaActual) {
      diaActual = dia;
      elementos.push({ tipo: 'dia', id: `dia-${item.mensaje.id}`, texto: dia });
    }
    elementos.push({ tipo: 'mensaje', id: item.mensaje.id, vista: item });
  }
  return elementos.reverse();
}

function BotonEnviar({ activo, alPresionar }: { activo: boolean; alPresionar: () => void }) {
  const presion = useEscalaPresion(0.9);
  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Enviar mensaje"
        accessibilityState={{ disabled: !activo }}
        disabled={!activo}
        onPress={alPresionar}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}>
        <Animated.View
          style={[
            estilos.enviar,
            {
              backgroundColor: activo ? colores.verdeProfundo : colores.borde,
              transitionProperty: 'backgroundColor',
              transitionDuration: movimiento.cambioEstado,
            },
          ]}>
          <Icono nombre="enviar" tamano={22} color={colores.crema} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export function PantallaConversacion() {
  const { conversacionId } = useLocalSearchParams<{ conversacionId: string }>();
  const { chat } = useDependencias();
  const conectado = useConexion();
  const conversacion = useConversacion(conversacionId);
  const { top, bottom } = useSafeAreaInsets();
  const [texto, cambiarTexto] = useState('');
  const [emojiAbierto, cambiarEmojiAbierto] = useState(false);
  const [imagenElegida, cambiarImagenElegida] = useState<{ uri: string; ancho: number; alto: number } | null>(null);
  const [imagenVisible, cambiarImagenVisible] = useState<string | null>(null);
  const [panelAbierto, cambiarPanelAbierto] = useState(false);
  const [tecladoVisible, cambiarTecladoVisible] = useState(false);
  const [errorSelector, cambiarErrorSelector] = useState('');
  const lista = useRef<FlatList<Elemento>>(null);
  // Solo los mensajes que llegan después de abrir la conversación se animan.
  const [abiertaEn] = useState(() => new Date().toISOString());

  const { resumen, mensajes, vista } = conversacion;

  useEffect(() => {
    const mostrar = Keyboard.addListener('keyboardDidShow', () => cambiarTecladoVisible(true));
    const ocultar = Keyboard.addListener('keyboardDidHide', () => cambiarTecladoVisible(false));
    return () => {
      mostrar.remove();
      ocultar.remove();
    };
  }, []);

  const datos = resumen.data;
  const esCliente = datos ? datos.conversacion.clienteId === conversacion.participanteId : true;
  const nombre = datos?.contraparte.nombre ?? '';
  const esGeneral = datos?.conversacion.productoId === null;
  const elementos = construirElementos(vista);
  const estadoOtro = conversacion.contraparteEscribiendo ? 'Escribiendo…' : conversacion.contraparteConectada ? 'En línea' : 'Desconectado';

  function enviarTexto(valor: string) {
    const limpio = valor.trim();
    if (!limpio) return;
    conversacion.enviar({ tipo: 'texto', texto: limpio });
    cambiarTexto('');
    lista.current?.scrollToOffset({ offset: 0, animated: true });
  }

  async function elegirImagen() {
    cambiarErrorSelector('');
    try {
      const imagen = await chat.selectorImagenes.elegirImagen();
      if (imagen) cambiarImagenElegida(imagen);
    } catch {
      hapticos.error();
      cambiarErrorSelector('No pudimos abrir tus fotos.');
    }
  }

  function enviarImagen() {
    if (!imagenElegida) return;
    conversacion.enviar({ tipo: 'imagen', referencia: '', descripcion: 'Imagen enviada desde la galería' }, imagenElegida);
    cambiarImagenElegida(null);
    lista.current?.scrollToOffset({ offset: 0, animated: true });
  }

  return (
    <View style={[estilos.pantalla, { paddingTop: top + espacios.xs }]}>
      <View style={estilos.cabecera}>
        <BarraSuperior
          derecha={chat.simulacion ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir panel de simulación del chat"
              onPress={() => cambiarPanelAbierto(true)}
              style={estilos.simulado}>
              <Icono nombre="info" tamano={14} />
              <Texto variante="pequeno">Simulado</Texto>
            </Pressable>
          ) : undefined}
        />
        <View style={estilos.identidad}>
          {datos ? <Avatar nombre={nombre} tamano={44} conectado={conversacion.contraparteConectada} /> : <Esqueleto alto={44} ancho={44} radio={22} />}
          <View style={estilos.flex}>
            <Texto variante="titulo3" numberOfLines={1}>{nombre || ' '}</Texto>
            <Texto
              variante="pequeno"
              color={conversacion.contraparteEscribiendo ? colores.rosaProfundo : colores.textoSuave}
              accessibilityLiveRegion="polite">
              {datos ? `${esCliente ? 'Vendedor' : 'Cliente'} · ${estadoOtro}` : ' '}
            </Texto>
          </View>
        </View>
        {datos && !esGeneral && <TarjetaProductoChat producto={datos.producto} esCliente={esCliente} />}
      </View>

      {!conectado && <AvisoConexion />}

      <KeyboardAvoidingView behavior="padding" style={estilos.flex}>
        {mensajes.isPending ? (
          <View style={estilos.cargando}>
            <Esqueleto alto={44} ancho="62%" radio={radios.md} />
            <Esqueleto alto={44} ancho="48%" radio={radios.md} estilo={{ alignSelf: 'flex-end' }} />
            <Esqueleto alto={64} ancho="70%" radio={radios.md} />
          </View>
        ) : mensajes.isError ? (
          <View style={estilos.cargando}>
            <EstadoError mensaje="No pudimos abrir esta conversación." reintentar={() => void mensajes.refetch()} />
          </View>
        ) : elementos.length === 0 && !conversacion.contraparteEscribiendo ? (
          // Fuera de la lista invertida: Android voltearía el estado vacío.
          <View style={estilos.vacio}>
            <AnimacionFlor tamano={120} />
            <Texto variante="titulo3" estilo={estilos.centrado}>
              {esCliente ? 'Pregunta lo que necesites' : 'Aún no hay mensajes'}
            </Texto>
            <Texto variante="secundario" color={colores.textoSuave} estilo={estilos.centrado}>
              {esCliente
                ? (esGeneral ? 'Escribe tu consulta al vendedor.' : 'Elige una pregunta rápida o escribe la tuya.')
                : 'Cuando el cliente escriba, verás su consulta aquí.'}
            </Texto>
          </View>
        ) : (
          <FlatList
            ref={lista}
            inverted
            data={elementos}
            keyExtractor={(elemento) => elemento.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            contentContainerStyle={estilos.historial}
            ListHeaderComponent={conversacion.contraparteEscribiendo ? <IndicadorEscribiendo nombre={nombre} /> : null}
            renderItem={({ item }) => item.tipo === 'dia' ? (
              <View style={estilos.dia}><Texto variante="pequeno" color={colores.textoSuave}>{item.texto}</Texto></View>
            ) : (
              <Burbuja
                vista={item.vista}
                nueva={item.vista.mensaje.creadoEn > abiertaEn}
                resolverImagen={chat.adjuntos.resolverImagen}
                alVerImagen={cambiarImagenVisible}
                alReintentar={() => conversacion.reintentar(item.id)}
                alDescartar={() => conversacion.descartar(item.id)}
              />
            )}
          />
        )}

        {esCliente && datos && !esGeneral && texto === '' && mensajes.isSuccess && (
          <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.rapidas}>
              {preguntasRapidas.map((pregunta) => (
                <Pressable
                  key={pregunta.etiqueta}
                  accessibilityRole="button"
                  accessibilityLabel={`Enviar pregunta rápida: ${pregunta.texto}`}
                  onPress={() => enviarTexto(pregunta.texto)}
                  style={estilos.rapida}>
                  <Texto variante="pequeno">{pregunta.etiqueta}</Texto>
                </Pressable>
              ))}
            </ScrollView>
          </Animated.View>
        )}

        {emojiAbierto && (
          <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} style={estilos.emojis}>
            {emojis.map((emoji) => (
              <Pressable
                key={emoji}
                accessibilityRole="button"
                accessibilityLabel={`Insertar ${emoji}`}
                onPress={() => {
                  hapticos.seleccion();
                  cambiarTexto((actual) => `${actual}${emoji}`);
                }}
                style={estilos.emoji}>
                <Texto variante="titulo3" allowFontScaling={false}>{emoji}</Texto>
              </Pressable>
            ))}
          </Animated.View>
        )}

        {errorSelector !== '' && <Texto variante="pequeno" color={colores.error} estilo={estilos.errorSelector}>{errorSelector}</Texto>}
        {!!conversacion.errorCola && <Texto variante="pequeno" color={colores.error} estilo={estilos.errorSelector} accessibilityLiveRegion="polite">{conversacion.errorCola}</Texto>}

        <View style={[estilos.redactor, { paddingBottom: tecladoVisible ? espacios.sm : bottom + espacios.sm }]}>
          <BotonIcono icono="imagen" etiqueta="Elegir una imagen" fondo={colores.cremaProfunda} alPresionar={() => void elegirImagen()} />
          <View style={estilos.campo}>
            <TextInput
              accessibilityLabel="Escribe un mensaje"
              placeholder="Escribe un mensaje"
              placeholderTextColor={colores.textoTenue}
              value={texto}
              onChangeText={(valor) => {
                cambiarTexto(valor);
                conversacion.anunciarEscritura(valor.trim().length > 0);
              }}
              multiline
              maxLength={1000}
              editable={mensajes.isSuccess}
              style={estilos.entrada}
              cursorColor={colores.verdeProfundo}
              selectionColor={colores.verdeProfundo}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={emojiAbierto ? 'Ocultar emojis' : 'Mostrar emojis'}
              accessibilityState={{ expanded: emojiAbierto }}
              hitSlop={8}
              onPress={() => cambiarEmojiAbierto((actual) => !actual)}
              style={estilos.botonEmoji}>
              <Icono nombre="emoji" tamano={22} color={emojiAbierto ? colores.rosaProfundo : colores.textoSuave} />
            </Pressable>
          </View>
          <BotonEnviar activo={texto.trim().length > 0 && mensajes.isSuccess} alPresionar={() => enviarTexto(texto)} />
        </View>
      </KeyboardAvoidingView>

      <PreviaImagen uri={imagenElegida?.uri ?? null} alEnviar={enviarImagen} alCancelar={() => cambiarImagenElegida(null)} />
      <VisorImagen uri={imagenVisible} alCerrar={() => cambiarImagenVisible(null)} />
      {chat.simulacion && datos && (
        <PanelSimulacion
          visible={panelAbierto}
          alCerrar={() => cambiarPanelAbierto(false)}
          simulacion={chat.simulacion}
          conversacionId={conversacionId}
          contraparteId={datos.contraparte.id}
          contraparteNombre={nombre}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.crema },
  flex: { flex: 1 },
  centrado: { textAlign: 'center' },
  cabecera: {
    paddingHorizontal: espacios.lg,
    paddingBottom: espacios.sm,
    gap: espacios.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colores.borde,
  },
  identidad: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm, marginTop: -espacios.xs },
  simulado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 36,
    paddingHorizontal: espacios.sm,
    borderRadius: radios.pildora,
    backgroundColor: colores.melocoton,
  },
  cargando: { flex: 1, padding: espacios.lg, gap: espacios.md, justifyContent: 'flex-end' },
  historial: { flexGrow: 1, paddingHorizontal: espacios.lg, paddingVertical: espacios.md },
  vacio: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: espacios.xs, padding: espacios.xl },
  dia: {
    alignSelf: 'center',
    marginVertical: espacios.sm,
    paddingHorizontal: espacios.sm,
    paddingVertical: 3,
    borderRadius: radios.pildora,
    backgroundColor: colores.cremaProfunda,
  },
  rapidas: { gap: espacios.xs, paddingHorizontal: espacios.lg, paddingBottom: espacios.xs },
  rapida: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: espacios.md,
    borderRadius: radios.pildora,
    backgroundColor: colores.petalo,
  },
  emojis: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 2, paddingHorizontal: espacios.md },
  emoji: { width: objetivoTactil, height: objetivoTactil, alignItems: 'center', justifyContent: 'center' },
  errorSelector: { paddingHorizontal: espacios.lg },
  redactor: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: espacios.xs,
    paddingHorizontal: espacios.md,
    paddingTop: espacios.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colores.borde,
    backgroundColor: colores.crema,
  },
  campo: {
    flex: 1,
    minHeight: objetivoTactil,
    maxHeight: 132,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 24,
    backgroundColor: colores.blanco,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingLeft: espacios.md,
  },
  entrada: {
    flex: 1,
    minHeight: 46,
    maxHeight: 128,
    paddingTop: 12,
    paddingBottom: 12,
    fontFamily: tipografias.texto,
    fontSize: 16,
    color: colores.verdeProfundo,
  },
  botonEmoji: { width: 44, height: 46, alignItems: 'center', justifyContent: 'center' },
  enviar: { width: objetivoTactil, height: objetivoTactil, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
