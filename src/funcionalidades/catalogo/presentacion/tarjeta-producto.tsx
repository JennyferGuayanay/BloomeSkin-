import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, radios } from '@/compartido/diseno/tokens';
import { useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { Texto } from '@/compartido/presentacion/texto';
import type { Producto } from '../dominio/producto';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { categorias, etiquetasPiel } from './apariencia-producto';
import { BotonFavorito } from './boton-favorito';
import { IlustracionProducto } from './ilustracion-producto';

export function TarjetaProducto({ producto, ancho }: { producto: Producto; ancho: number }) {
  const presion = useEscalaPresion(0.97);
  const categoria = categorias[producto.categoria];
  const piel = producto.tiposPiel[0];
  const altoImagen = ancho * 1.08;

  return (
    <Animated.View style={[{ width: ancho }, presion.estilo]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${producto.nombre} de ${producto.marca}, ${formatearPrecio(producto.precioCentavos)}`}
        accessibilityHint="Abre el detalle del producto"
        onPress={() => router.push({ pathname: '/cliente/producto/[productoId]', params: { productoId: producto.id } })}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={estilos.tarjeta}>
        <View style={[estilos.imagen, { height: altoImagen, backgroundColor: categoria.fondo }]}>
          <View style={estilos.arco} />
          <IlustracionProducto producto={producto} alto={altoImagen * 0.74} />
          <View style={estilos.favorito}>
            <BotonFavorito productoId={producto.id} nombre={producto.nombre} tamano={36} />
          </View>
          <View style={estilos.paso}>
            <Texto variante="pequeno" color={colores.verdeProfundo} estilo={estilos.textoPaso}>{categoria.paso}</Texto>
          </View>
        </View>
        <View style={estilos.cuerpo}>
          <Texto variante="etiqueta" color={colores.textoSuave} numberOfLines={1} estilo={estilos.marca}>{producto.marca}</Texto>
          <Texto variante="cuerpoEnfasis" numberOfLines={2} estilo={estilos.nombre}>{producto.nombre}</Texto>
          <View style={estilos.pie}>
            <Texto variante="titulo3">{formatearPrecio(producto.precioCentavos)}</Texto>
            {piel && <Texto variante="pequeno" color={colores.textoSuave} numberOfLines={1}>{etiquetasPiel[piel].replace('Piel ', '')}</Texto>}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { gap: espacios.sm },
  imagen: {
    borderRadius: radios.lg,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: espacios.sm,
    overflow: 'hidden',
  },
  arco: {
    position: 'absolute',
    bottom: '-30%',
    width: '120%',
    aspectRatio: 1,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    opacity: 0.45,
  },
  favorito: { position: 'absolute', top: espacios.xs, right: espacios.xs },
  paso: {
    position: 'absolute',
    top: espacios.sm,
    left: espacios.sm,
    paddingHorizontal: espacios.xs,
    paddingVertical: 2,
    borderRadius: radios.pildora,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  textoPaso: { fontSize: 11 },
  cuerpo: { gap: 2, paddingHorizontal: espacios.xxs },
  marca: { fontSize: 10, letterSpacing: 1.2 },
  nombre: { fontSize: 15, lineHeight: 20, minHeight: 40 },
  pie: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: espacios.xs, marginTop: espacios.xxs },
});
