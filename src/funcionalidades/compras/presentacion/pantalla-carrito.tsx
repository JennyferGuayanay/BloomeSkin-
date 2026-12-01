import { useMutation, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeOutLeft } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, radios } from '@/compartido/diseno/tokens';
import { AnimacionFlor } from '@/compartido/presentacion/animacion-flor';
import { Boton } from '@/compartido/presentacion/boton';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { SelectorCantidad } from '@/compartido/presentacion/controles-formulario';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { Icono } from '@/compartido/presentacion/icono';
import { useEntrada } from '@/compartido/presentacion/movimiento';
import { PantallaSeccion } from '@/compartido/presentacion/pantalla';
import { Aviso, EstadoError, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias } from '@/composicion/proveedores';
import { categorias } from '@/funcionalidades/catalogo/presentacion/apariencia-producto';
import { IlustracionProducto } from '@/funcionalidades/catalogo/presentacion/ilustracion-producto';
import type { Producto } from '@/funcionalidades/catalogo/dominio/producto';
import type { LineaCotizada } from '../dominio/carrito';
import { useCarrito } from './carrito';

type Cambio = Readonly<{ productoId: string; cantidad: number }>;

function LineaCarritoVista({ linea, producto, ocupado, alCambiar }: {
  linea: LineaCotizada;
  producto: Producto | undefined;
  ocupado: boolean;
  alCambiar: (cantidad: number) => void;
}) {
  return (
    <View style={[estilos.linea, !linea.disponible && estilos.lineaNoDisponible]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver ${linea.nombre}`}
        disabled={!producto}
        onPress={() => producto && router.push({ pathname: '/cliente/producto/[productoId]', params: { productoId: producto.id } })}
        style={[estilos.miniatura, { backgroundColor: producto ? categorias[producto.categoria].fondo : colores.cremaProfunda }]}>
        {producto ? <IlustracionProducto producto={producto} alto={80} /> : <Icono nombre="bolsa" color={colores.textoSuave} />}
      </Pressable>
      <View style={estilos.lineaCuerpo}>
        <View style={estilos.lineaCabecera}>
          <Texto variante="cuerpoEnfasis" numberOfLines={2} estilo={estilos.flex}>{linea.nombre}</Texto>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Quitar ${linea.nombre} del carrito`}
            hitSlop={10}
            disabled={ocupado}
            onPress={() => alCambiar(0)}>
            <Icono nombre="cerrar" tamano={20} color={colores.textoSuave} />
          </Pressable>
        </View>
        {linea.disponible ? (
          <>
            <Texto variante="pequeno" color={colores.textoSuave}>{formatearPrecio(linea.precioCentavos)} c/u</Texto>
            <View style={estilos.lineaPie}>
              <SelectorCantidad cantidad={linea.cantidad} nombre={linea.nombre} deshabilitado={ocupado} alCambiar={alCambiar} />
              <Texto variante="titulo3">{formatearPrecio(linea.subtotalCentavos)}</Texto>
            </View>
          </>
        ) : (
          <View style={estilos.noDisponible}>
            <Icono nombre="alerta" tamano={16} color={colores.error} />
            <Texto variante="pequeno" color={colores.error} estilo={estilos.flex}>Ya no está disponible. Quítalo para confirmar.</Texto>
          </View>
        )}
      </View>
    </View>
  );
}

export function PantallaCarrito() {
  const { catalogo } = useDependencias();
  const carrito = useCarrito();
  const entrada = useEntrada();
  const productos = useQuery({ queryKey: clavesConsulta.catalogo, queryFn: catalogo.listar });
  const editar = useMutation({
    mutationFn: ({ productoId, cantidad }: Cambio) => cantidad === 0 ? carrito.quitar(productoId) : carrito.cambiarCantidad(productoId, cantidad),
    onError: hapticos.error,
  });
  const confirmar = useMutation({
    mutationFn: carrito.confirmar,
    onSuccess: (pedido) => router.replace({ pathname: '/cliente/pedido-confirmado', params: { pedidoId: pedido.id } }),
    onError: hapticos.error,
  });

  const resumen = carrito.consulta.data;
  const ocupado = editar.isPending || confirmar.isPending;
  const error = editar.error ?? confirmar.error;
  const indice = new Map((productos.data ?? []).map((producto) => [producto.id, producto]));
  const vacio = carrito.consulta.isSuccess && carrito.lineas.length === 0;

  return (
    <PantallaSeccion
      titulo="Tu carrito"
      pie={resumen && carrito.lineas.length > 0 ? (
        <>
          <View style={estilos.total}>
            <View>
              <Texto variante="pequeno" color={colores.textoSuave}>Total · {resumen.totalArticulos} {resumen.totalArticulos === 1 ? 'artículo' : 'artículos'}</Texto>
              <Texto variante="titulo2">{formatearPrecio(resumen.totalCentavos)}</Texto>
            </View>
            <Boton
              etiqueta="Confirmar pedido"
              iconoFinal="adelante"
              cargando={confirmar.isPending}
              deshabilitado={!resumen.puedeConfirmar || editar.isPending}
              pista="Crea un pedido simulado sin cobro"
              alPresionar={() => {
                editar.reset();
                confirmar.mutate();
              }}
              estilo={estilos.flex}
            />
          </View>
        </>
      ) : undefined}>
      {carrito.consulta.isPending && [0, 1].map((i) => <Esqueleto key={i} alto={128} radio={radios.lg} />)}
      {carrito.consulta.isError && <EstadoError mensaje="No pudimos cargar tu carrito." reintentar={() => void carrito.consulta.refetch()} />}

      {vacio && (
        <Animated.View entering={entrada(0)} style={estilos.vacio}>
          <AnimacionFlor tamano={150} />
          <Texto variante="titulo2" estilo={estilos.centrado}>Tu carrito respira tranquilo</Texto>
          <Texto variante="cuerpo" color={colores.textoSuave} estilo={estilos.centrado}>
            Añade productos desde su ficha. Aquí verás cantidades, subtotales y el total.
          </Texto>
          <Boton etiqueta="Explorar el catálogo" iconoFinal="adelante" alPresionar={() => router.navigate('/cliente')} />
        </Animated.View>
      )}

      {carrito.lineas.map((linea, orden) => (
        <Animated.View key={linea.productoId} entering={entrada(Math.min(orden, 5))} exiting={FadeOutLeft.duration(220)}>
          <LineaCarritoVista
            linea={linea}
            producto={indice.get(linea.productoId)}
            ocupado={ocupado}
            alCambiar={(cantidad) => {
              confirmar.reset();
              editar.mutate({ productoId: linea.productoId, cantidad });
            }}
          />
        </Animated.View>
      ))}

      {error && <Aviso mensaje={error.message} />}
      {resumen && !resumen.puedeConfirmar && carrito.lineas.length > 0 && (
        <Aviso tono="info" mensaje="Hay productos que ya no están disponibles. Quítalos para poder confirmar." />
      )}

      {resumen && carrito.lineas.length > 0 && (
        <Animated.View entering={entrada(carrito.lineas.length)} style={estilos.resumen}>
          <View style={estilos.filaResumen}>
            <Texto variante="secundario" color={colores.textoSuave}>Subtotal</Texto>
            <Texto variante="cuerpoEnfasis">{formatearPrecio(resumen.totalCentavos)}</Texto>
          </View>
          <View style={estilos.filaResumen}>
            <Texto variante="secundario" color={colores.textoSuave}>Envío</Texto>
            <Texto variante="secundario">No aplica en el prototipo</Texto>
          </View>
          <View style={estilos.separador} />
          <View style={estilos.filaResumen}>
            <Texto variante="cuerpoEnfasis">Total</Texto>
            <Texto variante="titulo3">{formatearPrecio(resumen.totalCentavos)}</Texto>
          </View>
          <View style={estilos.nota}>
            <Icono nombre="info" tamano={16} color={colores.textoSuave} />
            <Texto variante="pequeno" color={colores.textoSuave} estilo={estilos.flex}>
              Pedido simulado: no hay pasarela de pago ni se realiza ningún cobro.
            </Texto>
          </View>
        </Animated.View>
      )}
    </PantallaSeccion>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  linea: { flexDirection: 'row', gap: espacios.md, padding: espacios.sm, borderRadius: radios.lg, backgroundColor: colores.blanco },
  lineaNoDisponible: { borderWidth: 1, borderColor: colores.errorFondo, backgroundColor: '#FFFBFA' },
  miniatura: { width: 88, height: 108, borderRadius: radios.md, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  lineaCuerpo: { flex: 1, gap: espacios.xxs, paddingVertical: espacios.xxs },
  lineaCabecera: { flexDirection: 'row', gap: espacios.xs, alignItems: 'flex-start' },
  lineaPie: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' },
  noDisponible: { flexDirection: 'row', alignItems: 'center', gap: espacios.xxs, marginTop: 'auto' },
  resumen: { gap: espacios.sm, padding: espacios.lg, borderRadius: radios.lg, backgroundColor: colores.petalo },
  filaResumen: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  separador: { height: StyleSheet.hairlineWidth, backgroundColor: colores.verdeProfundo, opacity: 0.25 },
  nota: { flexDirection: 'row', gap: espacios.xs, alignItems: 'flex-start', marginTop: espacios.xxs },
  total: { flexDirection: 'row', alignItems: 'center', gap: espacios.md },
  vacio: { alignItems: 'center', gap: espacios.sm, paddingVertical: espacios.xl },
  centrado: { textAlign: 'center' },
});
