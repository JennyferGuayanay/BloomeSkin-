import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInLeft,
  SlideInRight,
  SlideOutLeft,
  SlideOutRight,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { anchoMaximo, espacios, movimiento, radios } from '@/compartido/diseno/tokens';
import { AuraFloral } from '@/compartido/presentacion/aura-floral';
import { Boton } from '@/compartido/presentacion/boton';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { Destello, Flotante, Sticker } from '@/compartido/presentacion/decoracion';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { Icono } from '@/compartido/presentacion/icono';
import { useEntrada, useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { altoNavegacion } from '@/compartido/presentacion/navegacion-inferior';
import { FranjaEstado } from '@/compartido/presentacion/pantalla';
import { Aviso, Chip } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias, useSesion } from '@/composicion/proveedores';
import { etiquetasPiel } from '@/funcionalidades/catalogo/presentacion/apariencia-producto';
import { TarjetaProducto } from '@/funcionalidades/catalogo/presentacion/tarjeta-producto';
import type { RespuestaPiel } from '../aplicacion/evaluar-piel';
import type { TipoPiel } from '../dominio/tipo-piel';
import { descripcionesPiel, type OpcionPregunta, preguntasPiel } from './preguntas-piel';

type Fase = 'inicio' | 'preguntas' | 'resultado';

function Opcion({ opcion, elegida, alElegir, letra }: { opcion: OpcionPregunta; elegida: boolean; alElegir: () => void; letra: string }) {
  const presion = useEscalaPresion(0.98);
  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: elegida }}
        aria-checked={elegida}
        accessibilityLabel={opcion.texto}
        onPress={alElegir}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}>
        <Animated.View
          style={[
            estilos.opcion,
            {
              backgroundColor: elegida ? colores.verdeProfundo : colores.blanco,
              borderColor: elegida ? colores.verdeProfundo : colores.borde,
              transitionProperty: ['backgroundColor', 'borderColor'],
              transitionDuration: movimiento.cambioEstado,
              transitionTimingFunction: movimiento.salidaCss,
            },
          ]}>
          <View style={[estilos.letra, { backgroundColor: elegida ? colores.crema : colores.cremaProfunda }]}>
            {elegida ? <Icono nombre="check" tamano={16} /> : <Texto variante="pequeno">{letra}</Texto>}
          </View>
          <Texto variante="cuerpo" color={elegida ? colores.crema : colores.verdeProfundo} estilo={estilos.flex}>{opcion.texto}</Texto>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export function PantallaCuestionario() {
  const { evaluarPiel, perfiles, resultadosPiel } = useDependencias();
  const { sesion } = useSesion();
  const consultas = useQueryClient();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reducido = useReducedMotion();
  const entrada = useEntrada();
  const enFoco = useIsFocused();
  const [fase, cambiarFase] = useState<Fase>('inicio');
  const [indice, cambiarIndice] = useState(0);
  const [direccion, cambiarDireccion] = useState<1 | -1>(1);
  const [respuestas, cambiarRespuestas] = useState<Record<string, TipoPiel>>({});
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);
  const desplazamiento = useRef<ScrollView>(null);

  const evaluar = useMutation({
    mutationFn: (lista: readonly RespuestaPiel[]) => evaluarPiel(lista),
    onSuccess: () => hapticos.exito(),
    onError: () => hapticos.error(),
  });
  const guardarEnPerfil = useMutation({
    mutationFn: async (tipoPiel: TipoPiel) => {
      if (!sesion) throw new Error('Inicia sesión para guardar el resultado.');
      if (resultadosPiel) {
        await resultadosPiel.guardar(sesion.id, evaluar.data?.tipos ?? [tipoPiel], tipoPiel);
        return perfiles.obtener(sesion.id);
      }
      const actual = await perfiles.obtener(sesion.id);
      return perfiles.guardar(sesion.id, { ...actual, nombre: actual.nombre || 'Cliente', tipoPiel });
    },
    onSuccess: (perfil) => {
      hapticos.exito();
      consultas.setQueryData(clavesConsulta.perfil(perfil.usuarioId), perfil);
    },
  });

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const pregunta = preguntasPiel[indice];
  const total = preguntasPiel.length;
  const respondidas = Object.keys(respuestas).length;
  const anchoContenido = Math.min(width, anchoMaximo) - espacios.xl * 2;
  const anchoTarjeta = (anchoContenido - espacios.md) / 2;

  function irA(siguiente: number) {
    cambiarDireccion(siguiente > indice ? 1 : -1);
    cambiarIndice(siguiente);
  }

  function elegir(opcion: OpcionPregunta) {
    if (!pregunta) return;
    hapticos.seleccion();
    const siguientes = { ...respuestas, [pregunta.id]: opcion.tipo };
    cambiarRespuestas(siguientes);
    clearTimeout(temporizador.current);
    // Una pausa breve deja ver la selección antes de avanzar.
    temporizador.current = setTimeout(() => {
      if (indice < total - 1) {
        irA(indice + 1);
        return;
      }
      cambiarFase('resultado');
      desplazamiento.current?.scrollTo({ y: 0, animated: false });
      evaluar.mutate(Object.entries(siguientes).map(([preguntaId, tipo]) => ({ preguntaId, tipo })));
    }, 260);
  }

  function reiniciar() {
    cambiarRespuestas({});
    cambiarIndice(0);
    cambiarDireccion(1);
    evaluar.reset();
    guardarEnPerfil.reset();
    cambiarFase('preguntas');
  }

  const entradaPregunta = reducido ? FadeIn.duration(180) : (direccion === 1 ? SlideInRight : SlideInLeft).duration(320).easing(movimiento.salida);
  const salidaPregunta = reducido ? FadeOut.duration(120) : (direccion === 1 ? SlideOutLeft : SlideOutRight).duration(240).easing(movimiento.salida);
  const resultado = evaluar.data;
  const tipoPrincipal = resultado?.tipos[0];

  return (
    <View style={estilos.pantalla}>
    <ScrollView
      ref={desplazamiento}
      style={estilos.pantalla}
      contentContainerStyle={{ paddingTop: top + espacios.md, paddingBottom: altoNavegacion + espacios.xxl, flexGrow: 1 }}
      showsVerticalScrollIndicator={false}>
      <View style={estilos.contenido}>
        {fase === 'inicio' && (
          <Animated.View entering={entrada(0)} exiting={FadeOut.duration(160)} style={estilos.bloque}>
            <View style={estilos.portada}>
              <AuraFloral activo={enFoco} opacidad={0.8} />
              <Flotante activo={enFoco} giro={-6} estilo={estilos.stickerPortada}>
                <Sticker texto="5 preguntas · 2 min" tono="crema" />
              </Flotante>
              <Destello tamano={22} estilo={estilos.destelloPortada} />
              <Texto variante="etiqueta" color={colores.textoSuave}>Test de piel</Texto>
              <Texto variante="portada">
                Escucha lo que{'\n'}tu piel <Texto variante="portada" color={colores.rosaProfundo} estilo={estilos.italica}>te cuenta.</Texto>
              </Texto>
              <Texto variante="cuerpo" color={colores.textoSuave}>
                Responde cinco preguntas rápidas y te sugerimos productos del catálogo para empezar tu ritual.
              </Texto>
            </View>
            <View style={estilos.nota}>
              <Icono nombre="info" tamano={18} color={colores.textoSuave} />
              <Texto variante="secundario" color={colores.textoSuave} estilo={estilos.flex}>
                El resultado es orientativo y cosmético. No es un diagnóstico médico.
              </Texto>
            </View>
            <Boton etiqueta="Empezar el test" iconoFinal="adelante" alPresionar={() => { hapticos.seleccion(); cambiarFase('preguntas'); }} />
          </Animated.View>
        )}

        {fase === 'preguntas' && pregunta && (
          <View style={estilos.bloque}>
            <View style={estilos.progresoCabecera}>
              <Texto variante="etiqueta" color={colores.textoSuave}>Pregunta {indice + 1} de {total}</Texto>
              <Pressable accessibilityRole="button" hitSlop={10} onPress={() => cambiarFase('inicio')}>
                <Texto variante="pequeno" color={colores.textoSuave} estilo={estilos.subrayado}>Salir</Texto>
              </Pressable>
            </View>
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: total, now: respondidas }}
              style={estilos.pista}>
              <Animated.View
                style={[
                  estilos.relleno,
                  {
                    transform: [{ scaleX: Math.max(0.04, (indice + (respuestas[pregunta.id] ? 1 : 0)) / total) }],
                    transitionProperty: 'transform',
                    transitionDuration: 360,
                    transitionTimingFunction: movimiento.salidaCss,
                  },
                ]}
              />
            </View>
            <Animated.View key={pregunta.id} entering={entradaPregunta} exiting={salidaPregunta} style={estilos.bloque}>
              <Texto variante="titulo1">{pregunta.enunciado}</Texto>
              <Texto variante="secundario" color={colores.textoSuave}>{pregunta.ayuda}</Texto>
              <View accessibilityRole="radiogroup" style={estilos.opciones}>
                {pregunta.opciones.map((opcion, orden) => (
                  <Opcion
                    key={opcion.texto}
                    opcion={opcion}
                    letra={String.fromCharCode(65 + orden)}
                    elegida={respuestas[pregunta.id] === opcion.tipo}
                    alElegir={() => elegir(opcion)}
                  />
                ))}
              </View>
            </Animated.View>
            {indice > 0 && (
              <Boton etiqueta="Pregunta anterior" variante="fantasma" compacto icono="atras" alPresionar={() => irA(indice - 1)} estilo={estilos.anterior} />
            )}
          </View>
        )}

        {fase === 'resultado' && (
          <Animated.View entering={entrada(0)} style={estilos.bloque}>
            {evaluar.isPending && <Texto variante="titulo2">Leyendo tus respuestas…</Texto>}
            {evaluar.isError && <Aviso mensaje={evaluar.error.message} />}
            {resultado && tipoPrincipal && (
              <>
                <View style={estilos.resultado}>
                  <AuraFloral activo={enFoco} opacidad={0.55} manchas={[
                    { color: colores.salvia, x: 0.1, y: 0.2, radio: 0.5, fase: 0 },
                    { color: colores.petaloIntenso, x: 0.9, y: 0.9, radio: 0.5, fase: 2 },
                  ]} />
                  <Texto variante="etiqueta" color={colores.salvia}>Tu resultado orientativo</Texto>
                  <Texto variante="portada" color={colores.crema}>{descripcionesPiel[tipoPrincipal].titulo}</Texto>
                  {resultado.tipos.length > 1 && (
                    <Texto variante="secundario" color={colores.salviaClara}>
                      Tus respuestas empatan entre {resultado.tipos.map((tipo) => etiquetasPiel[tipo].toLowerCase()).join(' y ')}.
                    </Texto>
                  )}
                  <Texto variante="cuerpo" color={colores.crema}>{descripcionesPiel[tipoPrincipal].texto}</Texto>
                  <View style={estilos.fila}>
                    {resultado.tipos.map((tipo) => <Chip key={tipo} etiqueta={etiquetasPiel[tipo]} icono="gota" fondo={colores.crema} />)}
                  </View>
                </View>

                <View style={estilos.consejo}>
                  <Icono nombre="hoja" />
                  <View style={estilos.flex}>
                    <Texto variante="cuerpoEnfasis">Para empezar</Texto>
                    {resultado.tipos.map((tipo) => (
                      <Texto key={tipo} variante="secundario">{descripcionesPiel[tipo].consejo}</Texto>
                    ))}
                  </View>
                </View>

                <View style={estilos.nota}>
                  <Icono nombre="info" tamano={18} color={colores.textoSuave} />
                  <Texto variante="secundario" color={colores.textoSuave} estilo={estilos.flex}>
                    Orientación cosmética, no diagnóstico. Si notas irritación persistente, consulta a un profesional de la salud.
                  </Texto>
                </View>

                <View style={estilos.acciones}>
                  <Boton
                    etiqueta={guardarEnPerfil.isSuccess ? 'Guardado' : 'Guardar'}
                    icono={guardarEnPerfil.isSuccess ? 'check' : 'persona'}
                    pista="Guarda el tipo de piel en tu perfil"
                    variante="secundario"
                    compacto
                    cargando={guardarEnPerfil.isPending}
                    deshabilitado={guardarEnPerfil.isSuccess}
                    alPresionar={() => guardarEnPerfil.mutate(tipoPrincipal)}
                    estilo={estilos.flex}
                  />
                  <Boton etiqueta="Repetir" icono="reintentar" variante="contorno" compacto alPresionar={reiniciar} />
                </View>
                {guardarEnPerfil.isError && <Aviso mensaje={guardarEnPerfil.error.message} />}

                <Texto variante="titulo2" estilo={estilos.tituloRecomendaciones}>
                  Elegidos para <Texto variante="titulo2" color={colores.rosaProfundo} estilo={estilos.italica}>tu piel</Texto>
                </Texto>
                {resultado.recomendaciones.length === 0 ? (
                  <Texto variante="secundario" color={colores.textoSuave}>Por ahora no hay productos publicados para este resultado.</Texto>
                ) : (
                  <View style={estilos.rejilla}>
                    {resultado.recomendaciones.slice(0, 6).map((producto, orden) => (
                      <Animated.View key={producto.id} entering={entrada(Math.min(orden, 5), 200)}>
                        <TarjetaProducto producto={producto} ancho={anchoTarjeta} />
                      </Animated.View>
                    ))}
                  </View>
                )}
              </>
            )}
          </Animated.View>
        )}
      </View>
    </ScrollView>
      <FranjaEstado />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.crema },
  contenido: { flex: 1, width: '100%', maxWidth: anchoMaximo, alignSelf: 'center', paddingHorizontal: espacios.xl },
  flex: { flex: 1 },
  bloque: { gap: espacios.md },
  italica: { fontFamily: tipografias.tituloItalica },
  portada: {
    minHeight: 360,
    borderRadius: radios.xl,
    backgroundColor: colores.cremaProfunda,
    padding: espacios.xl,
    justifyContent: 'flex-end',
    gap: espacios.sm,
    overflow: 'hidden',
  },
  stickerPortada: { position: 'absolute', top: espacios.xl, right: espacios.lg },
  destelloPortada: { position: 'absolute', top: 92, left: espacios.xl },
  nota: { flexDirection: 'row', gap: espacios.xs, alignItems: 'flex-start' },
  progresoCabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subrayado: { textDecorationLine: 'underline' },
  pista: { height: 6, borderRadius: 3, backgroundColor: colores.borde, overflow: 'hidden' },
  relleno: { flex: 1, borderRadius: 3, backgroundColor: colores.verdeProfundo, transformOrigin: 'left' },
  opciones: { gap: espacios.sm, marginTop: espacios.xs },
  opcion: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.md,
    paddingHorizontal: espacios.md,
    paddingVertical: espacios.sm,
    borderRadius: radios.md,
    borderWidth: 1.5,
  },
  letra: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  anterior: { alignSelf: 'flex-start' },
  resultado: {
    borderRadius: radios.xl,
    backgroundColor: colores.verdeProfundo,
    padding: espacios.xl,
    gap: espacios.sm,
    overflow: 'hidden',
  },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.xs, marginTop: espacios.xs },
  consejo: { flexDirection: 'row', gap: espacios.md, padding: espacios.lg, borderRadius: radios.lg, backgroundColor: colores.salviaClara },
  acciones: { flexDirection: 'row', gap: espacios.sm },
  tituloRecomendaciones: { marginTop: espacios.md },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.md, rowGap: espacios.xl },
});
