import { useQuery } from '@tanstack/react-query';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { type ReactNode, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useReducedMotion,
  useScrollOffset,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { anchoMaximo, espacios, radios } from '@/compartido/diseno/tokens';
import { AuraFloral } from '@/compartido/presentacion/aura-floral';
import { Boton } from '@/compartido/presentacion/boton';
import { Degradado } from '@/compartido/presentacion/degradado';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { consumirPasoIntroduccion, guardarPasoIntroduccion } from '@/compartido/presentacion/paso-introduccion';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias } from '@/composicion/proveedores';
import { EscenaConsulta, EscenaPiel, EscenaTienda, type PropsEscena } from './escenas-introduccion';
import { limitarPagina, paginaDesdeDesplazamiento, paginaDesdeParametro } from './pagina-carrusel';
import { cercania, escalonado } from './progreso-pagina';

type Palabra = Readonly<{ texto: string; italica?: boolean }>;
type Paso = Readonly<{
  etiqueta: string;
  titulo: readonly Palabra[];
  descripcion: string;
  Escena: (props: PropsEscena) => ReactNode;
}>;

const pasos: readonly Paso[] = [
  {
    etiqueta: 'Skincare asiático e internacional',
    titulo: [{ texto: 'Florece' }, { texto: 'a' }, { texto: 'tu' }, { texto: 'propio', italica: true }, { texto: 'ritmo.', italica: true }],
    descripcion: 'Rituales coreanos, japoneses y de autor, elegidos con calma para tu piel.',
    Escena: EscenaTienda,
  },
  {
    etiqueta: 'Tu piel, tu ritual',
    titulo: [{ texto: 'Descubre' }, { texto: 'lo' }, { texto: 'que' }, { texto: 'tu' }, { texto: 'piel', italica: true }, { texto: 'pide.', italica: true }],
    descripcion: 'Responde un test breve y te mostramos productos según tu tipo de piel.',
    Escena: EscenaPiel,
  },
  {
    etiqueta: 'Asesoría real',
    titulo: [{ texto: 'Pregunta' }, { texto: 'antes', italica: true }, { texto: 'de', italica: true }, { texto: 'elegir.', italica: true }],
    descripcion: 'Escribe al vendedor desde cada producto y resuelve tus dudas en el chat.',
    Escena: EscenaConsulta,
  },
];

type PropsPagina = { desplazamiento: SharedValue<number>; indice: number; ancho: number; reducido: boolean };

function PalabraAnimada({ palabra, orden, desplazamiento, indice, ancho, reducido }: PropsPagina & { palabra: Palabra; orden: number }) {
  const estilo = useAnimatedStyle(() => {
    const p = escalonado(cercania(desplazamiento, indice, ancho), orden, 0.09);
    if (reducido) return { opacity: p };
    return { opacity: p, transform: [{ translateY: (1 - p) * 22 }, { rotate: `${(1 - p) * 4}deg` }] };
  });
  return (
    <Animated.View style={estilo}>
      <Texto
        variante="portada"
        accessible={false}
        estilo={palabra.italica && { fontFamily: tipografias.tituloItalica, color: colores.rosaProfundo }}>
        {palabra.texto}
      </Texto>
    </Animated.View>
  );
}

function TextosPagina({ paso, ...props }: PropsPagina & { paso: Paso }) {
  const estiloBloque = useAnimatedStyle(() => {
    const p = cercania(props.desplazamiento, props.indice, props.ancho);
    if (props.reducido) return { opacity: p };
    return { opacity: p, transform: [{ translateX: (props.desplazamiento.get() - props.indice * props.ancho) * -0.25 }] };
  });
  const estiloDescripcion = useAnimatedStyle(() => {
    const p = escalonado(cercania(props.desplazamiento, props.indice, props.ancho), 5, 0.1);
    return { opacity: p };
  });
  return (
    <Animated.View style={[estilos.textos, estiloBloque]}>
      <Texto variante="etiqueta" color={colores.textoSuave}>{paso.etiqueta}</Texto>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={paso.titulo.map((p) => p.texto).join(' ')}
        style={estilos.titulo}>
        {paso.titulo.map((palabra, orden) => (
          <PalabraAnimada key={`${palabra.texto}-${orden}`} palabra={palabra} orden={orden} {...props} />
        ))}
      </View>
      <Animated.View style={estiloDescripcion}>
        <Texto variante="cuerpo" color={colores.textoSuave}>{paso.descripcion}</Texto>
      </Animated.View>
    </Animated.View>
  );
}

// Segmento de progreso: el relleno escala en X según el desplazamiento.
function Segmento({ desplazamiento, indice, ancho }: Omit<PropsPagina, 'reducido'>) {
  const estilo = useAnimatedStyle(() => {
    const avance = ancho === 0 ? (indice === 0 ? 1 : 0) : desplazamiento.get() / ancho - indice + 1;
    return { transform: [{ scaleX: Math.min(1, Math.max(0, avance)) }] };
  });
  return (
    <View style={estilos.segmento}>
      <Animated.View style={[estilos.relleno, estilo]} />
    </View>
  );
}

export function Introduccion() {
  const { catalogo } = useDependencias();
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const reducido = useReducedMotion();
  const enFoco = useIsFocused();
  const [pagina, cambiarPagina] = useState(0);
  const paginaActual = useRef(0);
  const destino = useRef<number | null>(null);
  const anchoAnterior = useRef(0);
  const referencia = useAnimatedRef<Animated.ScrollView>();
  const desplazamiento = useScrollOffset(referencia);

  const productos = useQuery({ queryKey: clavesConsulta.catalogo, queryFn: catalogo.listar });
  const mapa = new Map((productos.data ?? []).map((producto) => [producto.id, producto]));
  const altoEscena = Math.max(240, Math.min(height * 0.4, 400));
  const ultima = pagina === pasos.length - 1;

  const seleccionarPagina = useCallback((siguiente: number) => {
    if (paginaActual.current === siguiente) return;
    paginaActual.current = siguiente;
    cambiarPagina(siguiente);
    hapticos.seleccion();
  }, []);

  const alDesplazarPagina = useCallback((siguiente: number) => {
    if (destino.current !== null) {
      if (siguiente === destino.current) destino.current = null;
      return;
    }
    seleccionarPagina(siguiente);
  }, [seleccionarPagina]);

  // La página se fija al cruzar la mitad, una sola vez por cambio.
  useAnimatedReaction(
    () => paginaDesdeDesplazamiento(desplazamiento.get(), width, pasos.length),
    (actual, previa) => {
      if (previa !== null && actual !== previa) scheduleOnRN(alDesplazarPagina, actual);
    },
  );

  const irA = useCallback((indice: number) => {
    const siguiente = limitarPagina(indice, pasos.length);
    if (siguiente === paginaActual.current) return;
    destino.current = siguiente;
    seleccionarPagina(siguiente);
    referencia.current?.scrollTo({ x: siguiente * width, animated: !reducido });
  }, [referencia, reducido, seleccionarPagina, width]);

  useLayoutEffect(() => {
    if (anchoAnterior.current === width) return;
    anchoAnterior.current = width;
    destino.current = null;
    const x = paginaActual.current * width;
    desplazamiento.set(x);
    referencia.current?.scrollTo({ x, animated: false });
  }, [desplazamiento, referencia, width]);

  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return;
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
      if (paginaActual.current === 0) return false;
      irA(paginaActual.current - 1);
      return true;
    });
    return () => suscripcion.remove();
  }, [irA]));

  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'web') return;
    const guardado = consumirPasoIntroduccion();
    if (guardado === undefined) return;
    const siguiente = paginaDesdeParametro(guardado, pasos.length);
    if (siguiente === paginaActual.current) return;
    const cuadro = requestAnimationFrame(() => {
      paginaActual.current = siguiente;
      cambiarPagina(siguiente);
      destino.current = null;
      const x = siguiente * width;
      desplazamiento.set(x);
      referencia.current?.scrollTo({ x, animated: false });
    });
    return () => cancelAnimationFrame(cuadro);
  }, [desplazamiento, referencia, width]));

  const propsComunes = { desplazamiento, ancho: width, reducido };

  function abrirFormulario(ruta: '/acceso' | '/registro') {
    guardarPasoIntroduccion(pagina + 1);
    router.push(ruta);
  }

  return (
    <View style={estilos.pantalla}>
      <Degradado colores={[colores.rosaPastel, colores.crema, colores.lavanda]} angulo={170} estilo={StyleSheet.absoluteFill} />
      <AuraFloral activo={enFoco} />
      <View style={[estilos.cabecera, { paddingTop: top + espacios.xs, height: top + espacios.xs + 56 }]}>
        <Animated.View entering={reducido ? FadeIn : FadeInDown.duration(520)} style={estilos.logo} accessible accessibilityRole="header" accessibilityLabel="Bloomé Skin">
          <Texto variante="titulo2" accessible={false} estilo={estilos.marca}>Bloomé</Texto>
          <Texto variante="etiqueta" accessible={false} color={colores.morado} estilo={estilos.marcaSub}>SKIN</Texto>
        </Animated.View>
        {!ultima && (
          <Animated.View entering={FadeIn} style={estilos.login}>
            <Boton etiqueta="Login" variante="fantasma" compacto pista="Salta la introducción e inicia sesión" alPresionar={() => abrirFormulario('/acceso')} />
          </Animated.View>
        )}
      </View>

      <Animated.ScrollView
        ref={referencia}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
        scrollEventThrottle={16}
        onScrollBeginDrag={() => { destino.current = null; }}
        onTouchStart={() => { destino.current = null; }}
        style={estilos.carrusel}>
        {pasos.map((paso, indice) => {
          const propsEscena: PropsEscena = { ...propsComunes, indice, alto: altoEscena, productos: mapa, activa: enFoco && indice === pagina };
          return (
            <View
              key={paso.etiqueta}
              accessibilityLabel={`Paso ${indice + 1} de ${pasos.length}`}
              accessibilityElementsHidden={indice !== pagina}
              importantForAccessibility={indice === pagina ? 'auto' : 'no-hide-descendants'}
              aria-hidden={indice !== pagina}
              style={[estilos.pagina, { width }]}>
              <paso.Escena {...propsEscena} />
              <TextosPagina paso={paso} indice={indice} {...propsComunes} />
            </View>
          );
        })}
      </Animated.ScrollView>

      <View style={[estilos.pie, { paddingBottom: bottom + espacios.md }]}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Progreso de la introducción"
          accessibilityValue={{ min: 1, max: pasos.length, now: pagina + 1, text: `Paso ${pagina + 1} de ${pasos.length}` }}
          aria-valuemin={1}
          aria-valuemax={pasos.length}
          aria-valuenow={pagina + 1}
          aria-valuetext={`Paso ${pagina + 1} de ${pasos.length}`}
          style={estilos.progreso}>
          {pasos.map((paso, indice) => (
            <Segmento key={paso.etiqueta} desplazamiento={desplazamiento} indice={indice} ancho={width} />
          ))}
        </View>
        {ultima ? (
          <Animated.View entering={FadeIn.duration(220)} style={estilos.acciones}>
            <Boton etiqueta="Crear mi cuenta" iconoFinal="adelante" alPresionar={() => abrirFormulario('/registro')} />
            <Boton etiqueta="Login" variante="contorno" alPresionar={() => abrirFormulario('/acceso')} />
            <Boton etiqueta="Anterior" variante="fantasma" compacto alPresionar={() => irA(pagina - 1)} />
          </Animated.View>
        ) : (
          <View style={[estilos.acciones, estilos.fila]}>
            {pagina > 0 && <Boton etiqueta="Anterior" variante="fantasma" alPresionar={() => irA(pagina - 1)} />}
            <Boton etiqueta="Continuar" iconoFinal="adelante" alPresionar={() => irA(pagina + 1)} estilo={estilos.flex} />
          </View>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.crema },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espacios.xl,
    zIndex: 2,
  },
  logo: { alignItems: 'center' },
  login: { position: 'absolute', right: espacios.md, bottom: 4 },
  marca: { fontSize: 26, lineHeight: 30, letterSpacing: 0.4 },
  marcaSub: { fontSize: 10, letterSpacing: 6, marginTop: -2 },
  carrusel: { flex: 1 },
  pagina: { flexGrow: 0, flexShrink: 0, justifyContent: 'space-between', paddingTop: espacios.xs },
  textos: {
    width: '100%',
    maxWidth: anchoMaximo,
    alignSelf: 'center',
    paddingHorizontal: espacios.xl,
    gap: espacios.sm,
    paddingTop: espacios.lg,
  },
  titulo: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10 },
  pie: { width: '100%', maxWidth: anchoMaximo, alignSelf: 'center', paddingHorizontal: espacios.xl, gap: espacios.md, paddingTop: espacios.sm },
  progreso: { flexDirection: 'row', gap: espacios.xs },
  segmento: { flex: 1, height: 4, borderRadius: radios.pildora, backgroundColor: colores.borde, overflow: 'hidden' },
  relleno: { flex: 1, backgroundColor: colores.morado, transformOrigin: 'left' },
  acciones: { gap: espacios.xs },
  fila: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
