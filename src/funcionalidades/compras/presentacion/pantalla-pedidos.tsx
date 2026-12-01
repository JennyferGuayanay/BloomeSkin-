import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, radios } from '@/compartido/diseno/tokens';
import { Boton, BotonIcono } from '@/compartido/presentacion/boton';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { Icono } from '@/compartido/presentacion/icono';
import { useEntrada, useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { altoNavegacion } from '@/compartido/presentacion/navegacion-inferior';
import { PantallaSeccion } from '@/compartido/presentacion/pantalla';
import { Chip, EstadoError, EstadoVacio, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias } from '@/composicion/proveedores';
import { categorias } from '@/funcionalidades/catalogo/presentacion/apariencia-producto';
import { IlustracionProducto } from '@/funcionalidades/catalogo/presentacion/ilustracion-producto';
import type { Pedido } from '../aplicacion/repositorio-pedidos';
import { useCarrito } from './carrito';
import { numeroPedido, usePedidos } from './pedidos-cliente';

function TarjetaPedido({ pedido }: { pedido: Pedido }) {
  const { catalogo } = useDependencias();
  const productos = useQuery({ queryKey: clavesConsulta.catalogo, queryFn: catalogo.listar });
  const presion = useEscalaPresion(0.98);
  const articulos = pedido.lineas.reduce((total, { cantidad }) => total + cantidad, 0);
  const vistas = pedido.lineas.slice(0, 3);
  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Pedido número ${numeroPedido(pedido.id)}, ${articulos} artículos, ${formatearPrecio(pedido.totalCentavos)}`}
        onPress={() => router.push({ pathname: '/cliente/pedido/[pedidoId]', params: { pedidoId: pedido.id } })}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={estilos.tarjeta}>
        <View style={estilos.cabecera}>
          <View style={estilos.icono}><Icono nombre="recibo" /></View>
          <View style={estilos.flex}>
            <Texto variante="titulo3">Pedido Nº {numeroPedido(pedido.id)}</Texto>
            <Texto variante="pequeno" color={colores.textoSuave}>{articulos} {articulos === 1 ? 'artículo' : 'artículos'}</Texto>
          </View>
          <Chip etiqueta="Simulado" icono="info" fondo={colores.melocoton} />
        </View>
        <View style={estilos.pie}>
          <View style={estilos.miniaturas}>
            {vistas.map((linea, indice) => {
              const producto = productos.data?.find(({ id }) => id === linea.productoId);
              return (
                <View
                  key={linea.productoId}
                  style={[estilos.miniatura, { marginLeft: indice ? -14 : 0, backgroundColor: producto ? categorias[producto.categoria].fondo : colores.cremaProfunda }]}>
                  {producto ? <IlustracionProducto producto={producto} alto={44} /> : <Texto variante="pequeno">{linea.nombre.charAt(0)}</Texto>}
                </View>
              );
            })}
            {pedido.lineas.length > 3 && <Texto variante="pequeno" color={colores.textoSuave}>+{pedido.lineas.length - 3}</Texto>}
          </View>
          <Texto variante="titulo2">{formatearPrecio(pedido.totalCentavos)}</Texto>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function PantallaPedidos() {
  const pedidos = usePedidos();
  const { totalArticulos } = useCarrito();
  const entrada = useEntrada();
  // Los identificadores crecen con cada pedido; el más reciente va primero.
  const lista = [...(pedidos.data ?? [])].reverse();

  return (
    <PantallaSeccion
      titulo="Mis pedidos"
      sinVolver
      inferior={altoNavegacion}
      derecha={<BotonIcono icono="bolsa" etiqueta="Carrito" insignia={totalArticulos} alPresionar={() => router.push('/cliente/carrito')} />}>
      {pedidos.isPending && [0, 1].map((i) => <Esqueleto key={i} alto={150} radio={radios.lg} />)}
      {pedidos.isError && <EstadoError mensaje="No pudimos cargar tus pedidos." reintentar={() => void pedidos.refetch()} />}
      {pedidos.isSuccess && lista.length === 0 && (
        <EstadoVacio
          titulo="Aún no tienes pedidos"
          mensaje="Cuando confirmes tu carrito, el pedido simulado aparecerá aquí con su detalle."
          icono="recibo"
          accion={<Boton etiqueta="Ir al carrito" variante="contorno" compacto alPresionar={() => router.push('/cliente/carrito')} />}
        />
      )}
      {lista.map((pedido, indice) => (
        <Animated.View key={pedido.id} entering={entrada(Math.min(indice, 5))}>
          <TarjetaPedido pedido={pedido} />
        </Animated.View>
      ))}
    </PantallaSeccion>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  tarjeta: { padding: espacios.lg, borderRadius: radios.lg, backgroundColor: colores.blanco, gap: espacios.md },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm },
  icono: { width: 44, height: 44, borderRadius: 22, backgroundColor: colores.salviaClara, alignItems: 'center', justifyContent: 'center' },
  pie: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  miniaturas: { flexDirection: 'row', alignItems: 'center', gap: espacios.xs },
  miniatura: {
    width: 48,
    height: 56,
    borderRadius: radios.sm,
    borderWidth: 2,
    borderColor: colores.blanco,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
});
