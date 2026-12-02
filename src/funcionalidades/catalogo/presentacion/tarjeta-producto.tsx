import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, radios, sombras } from '@/compartido/diseno/tokens';
import { useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { Texto } from '@/compartido/presentacion/texto';
import type { Producto } from '../dominio/producto';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { BotonFavorito } from './boton-favorito';
import { IlustracionProducto } from './ilustracion-producto';

export function TarjetaProducto({ producto, ancho }: { producto: Producto; ancho: number }) {
  const presion = useEscalaPresion(0.97);
  const altoImagen = ancho * 1.12;

  return (
    <Animated.View style={[{ width: ancho }, presion.estilo]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${producto.nombre} de ${producto.marca}, ${formatearPrecio(producto.precioCentavos)}`}
        accessibilityHint="Abre el detalle del producto"
        onPress={() => router.push({ pathname: '/cliente/producto/[productoId]', params: { productoId: producto.id } })}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={[estilos.tarjeta, sombras.suave]}>
        <View style={[estilos.imagen, { height: altoImagen }]}>
          <IlustracionProducto producto={producto} alto={altoImagen} ancho={ancho} cubrir />
          <View style={estilos.favorito}>
            <BotonFavorito productoId={producto.id} nombre={producto.nombre} tamano={34} />
          </View>
        </View>
        <View style={estilos.cuerpo}>
          <Texto variante="etiqueta" color={colores.textoSuave} numberOfLines={1} estilo={estilos.marca}>{producto.marca}</Texto>
          <Texto variante="cuerpoEnfasis" numberOfLines={2} estilo={estilos.nombre}>{producto.nombre}</Texto>
          <Texto variante="cuerpoEnfasis" color={colores.morado} estilo={estilos.precio}>{formatearPrecio(producto.precioCentavos)}</Texto>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { borderRadius: radios.lg, backgroundColor: colores.tarjeta },
  imagen: {
    borderTopLeftRadius: radios.lg,
    borderTopRightRadius: radios.lg,
    backgroundColor: colores.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  favorito: { position: 'absolute', top: espacios.xs, right: espacios.xs },
  cuerpo: { gap: 2, paddingHorizontal: espacios.sm, paddingTop: espacios.sm, paddingBottom: espacios.md },
  marca: { fontSize: 10, letterSpacing: 1.2 },
  nombre: { fontSize: 14, lineHeight: 19, minHeight: 38 },
  precio: { fontSize: 16, marginTop: espacios.xxs },
});
