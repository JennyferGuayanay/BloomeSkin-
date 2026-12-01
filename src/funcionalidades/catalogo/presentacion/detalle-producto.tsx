import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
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
import { Destello, Flotante, Sticker } from '@/compartido/presentacion/decoracion';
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

export function DetalleProducto() {
  const { productoId } = useLocalSearchParams<{ productoId: string }>();
  const { catalogo, chat } = useDependencias();
  const { sesion } = useSesion();
  const carrito = useCarrito();
  const consultas = useQueryClient();
  const { top, bottom } = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const reducido = useReducedMotion();
  const enFoco = useIsFocused();
  const entrada = useEntrada();
  const [anadido, cambiarAnadido] = useState(false);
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
    mutationFn: () => carrito.agregar(productoId),
    onSuccess: () => {
      hapticos.exito();
      cambiarAnadido(true);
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
    return { opacity: interpolate(y, [0, altoHeroe * 0.7], [1, 0], 'clamp') };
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
        <Animated.View style={[estilos.heroe, { height: altoHeroe + top, backgroundColor: categoria.fondo }, estiloHeroe]}>
          <View style={[estilos.circulo, { width: width * 0.95 }]} />
          <Animated.View style={[estilos.envase, estiloEnvase]}>
            <Flotante amplitud={8} duracion={3600} activo={enFoco}>
              <IlustracionProducto producto={producto} alto={altoHeroe * 0.66} />
            </Flotante>
          </Animated.View>
          <Sticker texto={categoria.paso} tono="crema" giro={-8} estilo={[estilos.stickerPaso, { top: top + 84 }]} />
          {ficha.data && <Sticker texto={ficha.data.contenido} tono="profundo" giro={6} estilo={estilos.stickerContenido} />}
          <Destello tamano={20} estilo={[estilos.destelloA, { top: top + 140 }]} />
          <Destello tamano={12} color={colores.rosaProfundo} estilo={estilos.destelloB} />
        </Animated.View>

        {/* Ficha */}
        <View style={estilos.hoja}>
          <View style={estilos.contenido}>
            <Animated.View entering={entrada(0)} style={estilos.bloque}>
              <Texto variante="etiqueta" color={colores.textoSuave}>{producto.marca}</Texto>
              <Texto variante="titulo1">{producto.nombre}</Texto>
              <View style={estilos.precio}>
                <Texto variante="titulo2">{formatearPrecio(producto.precioCentavos)}</Texto>
                <Chip etiqueta={categoria.etiqueta} icono={categoria.icono} fondo={categoria.fondo} />
              </View>
            </Animated.View>

            <Animated.View entering={entrada(1)} style={estilos.bloque}>
              <Texto variante="etiqueta" color={colores.textoSuave}>Ideal para</Texto>
              <View style={estilos.fila}>
                {producto.tiposPiel.map((tipo) => (
                  <Chip key={tipo} etiqueta={etiquetasPiel[tipo]} icono="gota" fondo={colores.salviaClara} />
                ))}
              </View>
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
                <Animated.View entering={entrada(2)} style={estilos.bloque}>
                  <Texto variante="etiqueta" color={colores.textoSuave}>Sobre el producto</Texto>
                  <Texto variante="cuerpo">{ficha.data.descripcion}</Texto>
                </Animated.View>

                <Animated.View entering={entrada(3)} style={estilos.bloque}>
                  <Texto variante="etiqueta" color={colores.textoSuave}>Ingredientes clave</Texto>
                  <View style={estilos.ingredientes}>
                    {ficha.data.ingredientes.map((ingrediente, indice) => (
                      <Animated.View key={ingrediente} entering={entrada(indice, 260)} style={estilos.ingrediente}>
                        <View style={estilos.ingredienteIcono}>
                          <Icono nombre="hoja" tamano={16} />
                        </View>
                        <Texto variante="secundario" estilo={estilos.flex}>{ingrediente}</Texto>
                      </Animated.View>
                    ))}
                  </View>
                </Animated.View>

                <Animated.View entering={entrada(4)} style={estilos.modoUso}>
                  <Texto variante="titulo3">Cómo usarlo</Texto>
                  <Texto variante="secundario">{ficha.data.modoUso}</Texto>
                </Animated.View>
              </>
            )}

            <Animated.View entering={entrada(5)} style={estilos.consulta}>
              <View style={estilos.consultaIcono}>
                <Icono nombre="tienda" />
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
              <BotonIcono icono="bolsa" etiqueta="Carrito" insignia={carrito.totalArticulos} alPresionar={() => router.push('/cliente/compras')} />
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
          etiqueta={anadido ? `Añadido${enCarrito > 1 ? ` (${enCarrito})` : ''}` : `Añadir · ${formatearPrecio(producto.precioCentavos)}`}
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
  heroe: { alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  circulo: { position: 'absolute', bottom: '-18%', aspectRatio: 1, borderRadius: 9999, backgroundColor: '#FFFFFF', opacity: 0.5 },
  envase: { paddingBottom: espacios.xxxl + espacios.md },
  stickerPaso: { position: 'absolute', left: espacios.xl },
  stickerContenido: { position: 'absolute', right: espacios.xl, bottom: espacios.xxxl * 2 },
  destelloA: { position: 'absolute', right: '22%' },
  destelloB: { position: 'absolute', left: '18%', bottom: '30%' },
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
  ingredientes: { gap: espacios.xs },
  ingrediente: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.sm,
    paddingVertical: espacios.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colores.borde,
  },
  ingredienteIcono: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colores.salviaClara,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modoUso: { backgroundColor: colores.petalo, borderRadius: radios.lg, padding: espacios.lg, gap: espacios.xs },
  consulta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.md,
    padding: espacios.lg,
    borderRadius: radios.lg,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.blanco,
  },
  consultaIcono: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colores.melocoton,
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
    backgroundColor: colores.crema,
    borderTopLeftRadius: radios.lg,
    borderTopRightRadius: radios.lg,
  },
});

