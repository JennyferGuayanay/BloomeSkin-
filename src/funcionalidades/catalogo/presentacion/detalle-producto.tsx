import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { type PropsWithChildren, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  interpolate,
  useAnimatedRef,
  useAnimatedStyle,
  useReducedMotion,
  useScrollOffset,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/compartido/diseno/colores';
import { anchoMaximo, espacios, radios, sombras } from '@/compartido/diseno/tokens';
import { Boton, BotonIcono } from '@/compartido/presentacion/boton';
import { SelectorCantidad } from '@/compartido/presentacion/controles-formulario';
import { Destello, Sticker } from '@/compartido/presentacion/decoracion';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { Icono } from '@/compartido/presentacion/icono';
import { useEntrada } from '@/compartido/presentacion/movimiento';
import { BarraSuperior } from '@/compartido/presentacion/pantalla';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { Chip, EstadoError, EstadoVacio, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias, useSesion } from '@/composicion/proveedores';
import { useCarrito } from '@/funcionalidades/compras/presentacion/carrito';
import { categorias, etiquetasPiel } from './apariencia-producto';
import { BotonFavorito } from './boton-favorito';
import { IlustracionProducto } from './ilustracion-producto';

// Sección desplegable de la ficha. El contenido entra con opacidad, sin animar la altura.
function Seccion({ titulo, icono, abiertaInicial = false, children }: PropsWithChildren<{
  titulo: string;
  icono: Parameters<typeof Icono>[0]['nombre'];
  abiertaInicial?: boolean;
}>) {
  const [abierta, cambiarAbierta] = useState(abiertaInicial);
  return (
    <View style={estilos.seccion}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        aria-expanded={abierta}
        accessibilityLabel={titulo}
        onPress={() => {
          hapticos.seleccion();
          cambiarAbierta((valor) => !valor);
        }}
        style={estilos.seccionCabecera}>
        <View style={estilos.seccionIcono}>
          <Icono nombre={icono} tamano={18} color={colores.morado} />
        </View>
        <Texto variante="cuerpoEnfasis" estilo={estilos.flex}>{titulo}</Texto>
        <Icono nombre={abierta ? 'menos' : 'mas'} tamano={20} color={colores.morado} />
      </Pressable>
      {abierta && (
        <Animated.View entering={FadeIn.duration(220)} style={estilos.seccionCuerpo}>
          {children}
        </Animated.View>
      )}
    </View>
  );
}

export function DetalleProducto() {
  const { productoId } = useLocalSearchParams<{ productoId: string }>();
  const { catalogo, chat } = useDependencias();
  const { sesion } = useSesion();
  const carrito = useCarrito();
  const consultas = useQueryClient();
  const { top, bottom } = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const reducido = useReducedMotion();
  const entrada = useEntrada();
  const [anadido, cambiarAnadido] = useState(false);
  const [cantidad, cambiarCantidad] = useState(1);
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);

  const clienteId = sesion?.rol === 'cliente' ? sesion.id : '';
  const productos = useQuery({ queryKey: clavesConsulta.catalogo, queryFn: catalogo.listar });
  const producto = productos.data?.find((p) => p.id === productoId);
  const ficha = useQuery({
    queryKey: clavesConsulta.ficha(productoId),
    queryFn: () => catalogo.obtenerFicha(productoId),
    enabled: !!producto,
  });

  const consultar = useMutation({
    mutationFn: () => chat.iniciarConsulta(clienteId, productoId),
    onSuccess: ({ id }) => {
      hapticos.ligero();
      void consultas.invalidateQueries({ queryKey: clavesConsulta.conversaciones(clienteId) });
      router.push({ pathname: '/chat/[conversacionId]', params: { conversacionId: id } });
    },
    onError: () => hapticos.error(),
  });

  const agregar = useMutation({
    mutationFn: async () => {
      const previa = carrito.cantidadDe(productoId);
      await carrito.agregar(productoId);
      if (cantidad > 1) await carrito.cambiarCantidad(productoId, previa + cantidad);
    },
    onSuccess: () => {
      hapticos.exito();
      cambiarAnadido(true);
      cambiarCantidad(1);
      clearTimeout(temporizador.current);
      temporizador.current = setTimeout(() => cambiarAnadido(false), 1800);
    },
    onError: () => hapticos.error(),
  });

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const referencia = useAnimatedRef<Animated.ScrollView>();
  const desplazamiento = useScrollOffset(referencia);
  const altoHeroe = Math.min(height * 0.5, 460);

  // Parallax del héroe y escala al tirar hacia abajo. Se omite con movimiento reducido.
  const estiloHeroe = useAnimatedStyle(() => {
    if (reducido) return {};
    const y = desplazamiento.get();
    return {
      transform: [
        { translateY: interpolate(y, [-200, 0, altoHeroe], [-100, 0, altoHeroe * 0.45]) },
        { scale: interpolate(y, [-200, 0], [1.25, 1], 'clamp') },
      ],
    };
  });
  const estiloEnvase = useAnimatedStyle(() => {
    if (reducido) return {};
    const y = desplazamiento.get();
    return { opacity: interpolate(y, [0, altoHeroe * 0.8], [1, 0.2], 'clamp') };
  });

  // Fondo de la barra superior: aparece cuando la ficha llega a los botones flotantes.
  const estiloFondoBarra = useAnimatedStyle(() => ({
    opacity: interpolate(desplazamiento.get(), [altoHeroe - 140, altoHeroe - 60], [0, 1], 'clamp'),
  }));

  if (productos.isPending) {
    return (
      <View style={[estilos.pantalla, { paddingTop: top + espacios.sm, paddingHorizontal: espacios.xl, gap: espacios.lg }]}>
        <BarraSuperior />
        <Esqueleto alto={altoHeroe * 0.8} radio={radios.xl} />
        <Esqueleto alto={14} ancho="40%" />
        <Esqueleto alto={32} ancho="80%" />
        <Esqueleto alto={80} />
      </View>
    );
  }

  if (productos.isError || !producto) {
    return (
      <View style={[estilos.pantalla, { paddingTop: top + espacios.sm, paddingHorizontal: espacios.xl, gap: espacios.xl }]}>
        <BarraSuperior />
        {productos.isError ? (
          <EstadoError mensaje="No pudimos cargar este producto." reintentar={() => void productos.refetch()} />
        ) : (
          <EstadoVacio titulo="Producto no disponible" mensaje="Puede que ya no esté publicado en la tienda." icono="bolsa" />
        )}
      </View>
    );
  }

  const categoria = categorias[producto.categoria];
  const enCarrito = carrito.cantidadDe(producto.id);

  return (
    <View style={estilos.pantalla}>
      <Animated.ScrollView
        ref={referencia}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottom + 120 }}>
        {/* Imagen protagonista */}
        <Animated.View style={[estilos.heroe, { height: altoHeroe + top }, estiloHeroe]}>
          <Animated.View style={[StyleSheet.absoluteFill, estiloEnvase]}>
            <IlustracionProducto producto={producto} alto={altoHeroe + top} ancho={Math.min(width, 900)} cubrir />
          </Animated.View>
          {ficha.data && <Sticker texto={ficha.data.contenido} tono="profundo" giro={6} estilo={estilos.stickerContenido} />}
          <Destello tamano={16} color={colores.moradoClaro} estilo={[estilos.destelloA, { top: top + 96 }]} />
        </Animated.View>

        {/* Ficha */}
        <View style={estilos.hoja}>
          <View style={estilos.contenido}>
            <Animated.View entering={entrada(0)} style={estilos.bloque}>
              <Texto variante="etiqueta" color={colores.textoSuave}>{producto.marca}</Texto>
              <Texto variante="titulo1">{producto.nombre}</Texto>
              <View style={estilos.precio}>
                <Texto variante="titulo2" color={colores.morado}>{formatearPrecio(producto.precioCentavos)}</Texto>
                <Chip etiqueta={categoria.etiqueta} icono={categoria.icono} fondo={colores.lavanda} color={colores.morado} />
              </View>
              {ficha.data && <Texto variante="cuerpo" color={colores.textoSuave} estilo={estilos.descripcion}>{ficha.data.descripcion}</Texto>}
            </Animated.View>

            {ficha.isPending && (
              <View style={estilos.bloque}>
                <Esqueleto alto={14} />
                <Esqueleto alto={14} ancho="92%" />
                <Esqueleto alto={14} ancho="70%" />
              </View>
            )}
            {ficha.isError && (
              <EstadoError mensaje="No pudimos cargar la descripción." reintentar={() => void ficha.refetch()} />
            )}
            {ficha.data && (
              <>
                <Animated.View entering={entrada(2)} style={estilos.secciones}>
                  <Seccion titulo="Beneficios" icono="destellos" abiertaInicial>
                    <Texto variante="secundario" color={colores.textoSuave}>
                      {categoria.etiqueta} · {categoria.paso} de tu rutina · {ficha.data.contenido}
                    </Texto>
                    <View style={estilos.fila}>
                      {producto.tiposPiel.map((tipo) => (
                        <Chip key={tipo} etiqueta={etiquetasPiel[tipo]} icono="gota" fondo={colores.petalo} color={colores.morado} />
                      ))}
                    </View>
                  </Seccion>
                  <Seccion titulo="Ingredientes" icono="hoja">
                    {ficha.data.ingredientes.map((ingrediente) => (
                      <View key={ingrediente} style={estilos.ingrediente}>
                        <View style={estilos.vineta} />
                        <Texto variante="secundario" estilo={estilos.flex}>{ingrediente}</Texto>
                      </View>
                    ))}
                  </Seccion>
                  <Seccion titulo="Modo de uso" icono="gota">
                    <Texto variante="secundario" color={colores.textoSuave}>{ficha.data.modoUso}</Texto>
                  </Seccion>
                </Animated.View>

                <Animated.View entering={entrada(3)} style={estilos.cantidadFila}>
                  <Texto variante="cuerpoEnfasis">Cantidad</Texto>
                  <SelectorCantidad cantidad={cantidad} alCambiar={cambiarCantidad} nombre={producto.nombre} maximo={20} />
                </Animated.View>
              </>
            )}

            <Animated.View entering={entrada(5)} style={estilos.consulta}>
              <View style={estilos.consultaIcono}>
                <Icono nombre="tienda" color={colores.morado} />
              </View>
              <View style={estilos.flex}>
                <Texto variante="cuerpoEnfasis">¿Dudas sobre tu tipo de piel?</Texto>
                <Texto variante="secundario" color={colores.textoSuave}>Pregúntale al vendedor antes de elegir.</Texto>
              </View>
            </Animated.View>
            {(consultar.isError || agregar.isError) && (
              <Animated.View entering={FadeIn}>
                <Texto variante="pequeno" color={colores.error} accessibilityLiveRegion="polite" aria-live="polite">
                  {(agregar.error ?? consultar.error)?.message ?? 'No pudimos completar la acción. Inténtalo otra vez.'}
                </Texto>
              </Animated.View>
            )}
          </View>
        </View>
      </Animated.ScrollView>

      {/* Barra superior flotante */}
      <Animated.View
        pointerEvents="none"
        style={[estilos.fondoBarra, { height: top + espacios.xs + 56 + espacios.xs }, estiloFondoBarra]}
      />
      <View style={[estilos.barra, { top: top + espacios.xs }]} pointerEvents="box-none">
        <BarraSuperior
          derecha={(
            <View style={estilos.fila}>
              <BotonFavorito productoId={producto.id} nombre={producto.nombre} tamano={48} />
              <BotonIcono icono="bolsa" etiqueta="Carrito" insignia={carrito.totalArticulos} alPresionar={() => router.push('/cliente/carrito')} />
            </View>
          )}
        />
      </View>

      {/* Acciones */}
      <View style={[estilos.acciones, sombras.flotante, { paddingBottom: Math.max(bottom, espacios.md) }]}>
        <Boton
          etiqueta="Consultar"
          variante="secundario"
          icono="chat"
          pista="Abre un chat con el vendedor sobre este producto"
          cargando={consultar.isPending}
          deshabilitado={!clienteId}
          alPresionar={() => clienteId && consultar.mutate()}
        />
        <Boton
          etiqueta={anadido ? `Añadido${enCarrito > 1 ? ` (${enCarrito})` : ''}` : `Agregar al carrito · ${formatearPrecio(producto.precioCentavos * cantidad)}`}
          icono={anadido ? 'check' : 'bolsa'}
          variante="primario"
          cargando={agregar.isPending}
          deshabilitado={!clienteId}
          alPresionar={() => agregar.mutate()}
          estilo={estilos.flex}
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.crema },
  flex: { flex: 1 },
  heroe: { alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden', backgroundColor: colores.blanco },
  stickerContenido: { position: 'absolute', right: espacios.xl, bottom: espacios.xxxl * 2 },
  destelloA: { position: 'absolute', right: '18%' },
  descripcion: { marginTop: espacios.xs },
  secciones: { gap: espacios.sm },
  seccion: { borderRadius: radios.lg, backgroundColor: colores.tarjeta, borderWidth: 1, borderColor: colores.borde, overflow: 'hidden' },
  seccionCabecera: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: espacios.sm, paddingHorizontal: espacios.md },
  seccionIcono: { width: 34, height: 34, borderRadius: 17, backgroundColor: colores.lavanda, alignItems: 'center', justifyContent: 'center' },
  seccionCuerpo: { paddingHorizontal: espacios.md, paddingBottom: espacios.md, gap: espacios.sm },
  vineta: { width: 6, height: 6, borderRadius: 3, backgroundColor: colores.moradoClaro },
  cantidadFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hoja: {
    marginTop: -radios.xl,
    borderTopLeftRadius: radios.xl,
    borderTopRightRadius: radios.xl,
    backgroundColor: colores.crema,
    paddingTop: espacios.xl,
  },
  contenido: { width: '100%', maxWidth: anchoMaximo, alignSelf: 'center', paddingHorizontal: espacios.xl, gap: espacios.xl },
  bloque: { gap: espacios.xs },
  precio: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: espacios.xxs },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.xs, alignItems: 'center' },
  ingrediente: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm },
  consulta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.md,
    padding: espacios.lg,
    borderRadius: radios.lg,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.tarjeta,
  },
  consultaIcono: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colores.lavanda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barra: { position: 'absolute', left: espacios.lg, right: espacios.lg },
  fondoBarra: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: colores.crema,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colores.borde,
  },
  acciones: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: espacios.sm,
    paddingTop: espacios.md,
    paddingHorizontal: espacios.lg,
    backgroundColor: colores.tarjeta,
    borderTopLeftRadius: radios.lg,
    borderTopRightRadius: radios.lg,
  },
});

