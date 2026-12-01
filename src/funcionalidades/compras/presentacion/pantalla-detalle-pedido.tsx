import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, radios } from '@/compartido/diseno/tokens';
import { Boton } from '@/compartido/presentacion/boton';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { Icono } from '@/compartido/presentacion/icono';
import { useEntrada } from '@/compartido/presentacion/movimiento';
import { PantallaSeccion } from '@/compartido/presentacion/pantalla';
import { Aviso, Chip, EstadoError, EstadoVacio, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias } from '@/composicion/proveedores';
import { categorias } from '@/funcionalidades/catalogo/presentacion/apariencia-producto';
import { IlustracionProducto } from '@/funcionalidades/catalogo/presentacion/ilustracion-producto';
import { useCarrito } from './carrito';
import { numeroPedido, usePedidos } from './pedidos-cliente';

export function PantallaDetallePedido() {
  const { pedidoId } = useLocalSearchParams<{ pedidoId: string }>();
  const { catalogo } = useDependencias();
  const pedidos = usePedidos();
  const carrito = useCarrito();
  const entrada = useEntrada();
  const productos = useQuery({ queryKey: clavesConsulta.catalogo, queryFn: catalogo.listar });
  const pedido = pedidos.data?.find(({ id }) => id === pedidoId);

  // Vuelve a añadir cada línea; las que ya no estén publicadas se informan sin detener el resto.
  const repetir = useMutation({
    mutationFn: async () => {
      if (!pedido) return 0;
      let omitidos = 0;
      for (const linea of pedido.lineas) {
        try {
          await carrito.cambiarCantidad(linea.productoId, carrito.cantidadDe(linea.productoId) + linea.cantidad);
        } catch {
          omitidos += 1;
        }
      }
      return omitidos;
    },
    onSuccess: (omitidos) => (omitidos ? hapticos.error() : hapticos.exito()),
  });

  if (pedidos.isPending) {
    return <PantallaSeccion titulo="Pedido"><Esqueleto alto={220} radio={radios.lg} /></PantallaSeccion>;
  }
  if (pedidos.isError) {
    return <PantallaSeccion titulo="Pedido"><EstadoError mensaje="No pudimos cargar el pedido." reintentar={() => void pedidos.refetch()} /></PantallaSeccion>;
  }
  if (!pedido) {
    return <PantallaSeccion titulo="Pedido"><EstadoVacio titulo="Pedido no encontrado" mensaje="Puede que pertenezca a otra cuenta." icono="recibo" /></PantallaSeccion>;
  }

  const articulos = pedido.lineas.reduce((total, { cantidad }) => total + cantidad, 0);

  return (
    <PantallaSeccion
      titulo={`Pedido Nº ${numeroPedido(pedido.id)}`}
      pie={(
        <Boton
          etiqueta={repetir.isSuccess ? 'Añadido al carrito' : 'Volver a comprar'}
          icono={repetir.isSuccess ? 'check' : 'bolsa'}
          cargando={repetir.isPending}
          alPresionar={() => (repetir.isSuccess ? router.push('/cliente/carrito') : repetir.mutate())}
        />
      )}>
      <Animated.View entering={entrada(0)} style={estilos.portada}>
        <Chip etiqueta="Estado: simulado" icono="info" fondo={colores.melocoton} />
        <Texto variante="portada">{formatearPrecio(pedido.totalCentavos)}</Texto>
        <Texto variante="secundario" color={colores.textoSuave}>
          {articulos} {articulos === 1 ? 'artículo' : 'artículos'} · precios guardados al confirmar
        </Texto>
      </Animated.View>

      <Animated.View entering={entrada(1)} style={estilos.lista}>
        {pedido.lineas.map((linea, indice) => {
          const producto = productos.data?.find(({ id }) => id === linea.productoId);
          return (
            <View key={linea.productoId} style={[estilos.linea, indice > 0 && estilos.separada]}>
              <View style={[estilos.miniatura, { backgroundColor: producto ? categorias[producto.categoria].fondo : colores.cremaProfunda }]}>
                {producto ? <IlustracionProducto producto={producto} alto={56} /> : <Icono nombre="bolsa" color={colores.textoSuave} />}
              </View>
              <View style={estilos.flex}>
                <Texto variante="cuerpoEnfasis" numberOfLines={2}>{linea.nombre}</Texto>
                <Texto variante="pequeno" color={colores.textoSuave}>{linea.cantidad} × {formatearPrecio(linea.precioCentavos)}</Texto>
              </View>
              <Texto variante="cuerpoEnfasis">{formatearPrecio(linea.subtotalCentavos)}</Texto>
            </View>
          );
        })}
        <View style={[estilos.linea, estilos.separada]}>
          <Texto variante="cuerpoEnfasis" estilo={estilos.flex}>Total</Texto>
          <Texto variante="titulo3">{formatearPrecio(pedido.totalCentavos)}</Texto>
        </View>
      </Animated.View>

      {repetir.data ? (
        <Aviso tono="info" mensaje={`${repetir.data === 1 ? 'Un producto ya no está disponible' : `${repetir.data} productos ya no están disponibles`} y no se añadió.`} />
      ) : null}

      <Animated.View entering={entrada(2)} style={estilos.nota}>
        <Icono nombre="info" tamano={18} color={colores.textoSuave} />
        <Texto variante="secundario" color={colores.textoSuave} estilo={estilos.flex}>
          Este pedido es una simulación académica. No se realizó ningún cobro ni envío. El historial no registra fechas en esta fase.
        </Texto>
      </Animated.View>
    </PantallaSeccion>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  portada: { gap: espacios.xs, alignItems: 'flex-start' },
  lista: { borderRadius: radios.lg, backgroundColor: colores.blanco, paddingHorizontal: espacios.md },
  linea: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm, paddingVertical: espacios.md },
  separada: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colores.borde },
  miniatura: { width: 52, height: 60, borderRadius: radios.sm, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  nota: { flexDirection: 'row', gap: espacios.xs, alignItems: 'flex-start' },
});
