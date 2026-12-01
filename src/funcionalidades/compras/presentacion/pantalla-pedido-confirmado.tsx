import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { anchoMaximo, espacios, radios } from '@/compartido/diseno/tokens';
import { AnimacionFlor } from '@/compartido/presentacion/animacion-flor';
import { Boton } from '@/compartido/presentacion/boton';
import { CelebracionPetalos } from '@/compartido/presentacion/celebracion-petalos';
import { Sticker } from '@/compartido/presentacion/decoracion';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { useEntrada } from '@/compartido/presentacion/movimiento';
import { Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { numeroPedido, usePedidos } from './pedidos-cliente';

// Momento de celebración (poco frecuente): pétalos Skia, flor Lottie y háptico de éxito.
export function PantallaPedidoConfirmado() {
  const { pedidoId } = useLocalSearchParams<{ pedidoId: string }>();
  const pedidos = usePedidos();
  const { top, bottom } = useSafeAreaInsets();
  const entrada = useEntrada();
  const pedido = pedidos.data?.find(({ id }) => id === pedidoId);
  const articulos = pedido?.lineas.reduce((total, { cantidad }) => total + cantidad, 0) ?? 0;

  useEffect(() => {
    hapticos.exito();
  }, []);

  return (
    <View style={[estilos.pantalla, { paddingTop: top + espacios.xl, paddingBottom: bottom + espacios.lg }]}>
      <CelebracionPetalos />
      <View style={estilos.contenido}>
        <Animated.View entering={entrada(0)} style={estilos.flor}>
          <AnimacionFlor tamano={170} />
          <Sticker texto="pedido simulado" tono="salvia" italica giro={-6} estilo={estilos.sticker} />
        </Animated.View>
        <Animated.View entering={entrada(1, 120)} style={estilos.textos}>
          <Texto variante="portada" estilo={estilos.centrado}>
            ¡Listo!{'\n'}
            <Texto variante="portada" color={colores.rosaProfundo} estilo={{ fontFamily: tipografias.tituloItalica }}>Tu ritual va en camino.</Texto>
          </Texto>
          <Texto variante="cuerpo" color={colores.textoSuave} estilo={estilos.centrado}>
            Registramos tu pedido en el historial. Es una simulación: no hubo cobro ni envío real.
          </Texto>
        </Animated.View>

        <Animated.View entering={entrada(2, 160)} style={estilos.resumen}>
          {pedido ? (
            <>
              <View style={estilos.fila}>
                <Texto variante="secundario" color={colores.textoSuave}>Pedido</Texto>
                <Texto variante="cuerpoEnfasis">Nº {numeroPedido(pedido.id)}</Texto>
              </View>
              <View style={estilos.fila}>
                <Texto variante="secundario" color={colores.textoSuave}>Artículos</Texto>
                <Texto variante="cuerpoEnfasis">{articulos}</Texto>
              </View>
              <View style={estilos.fila}>
                <Texto variante="secundario" color={colores.textoSuave}>Total</Texto>
                <Texto variante="titulo3">{formatearPrecio(pedido.totalCentavos)}</Texto>
              </View>
            </>
          ) : pedidos.isPending ? (
            <Esqueleto alto={84} />
          ) : (
            <Texto variante="secundario" color={colores.textoSuave}>Encontrarás el resumen en tu historial de pedidos.</Texto>
          )}
        </Animated.View>
      </View>

      <Animated.View entering={entrada(3, 200)} style={estilos.acciones}>
        {pedido && (
          <Boton
            etiqueta="Ver detalle del pedido"
            iconoFinal="adelante"
            alPresionar={() => router.replace({ pathname: '/cliente/pedido/[pedidoId]', params: { pedidoId: pedido.id } })}
          />
        )}
        <Boton etiqueta="Seguir explorando" variante="contorno" alPresionar={() => router.dismissTo('/cliente')} />
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.crema, paddingHorizontal: espacios.xl },
  contenido: { flex: 1, width: '100%', maxWidth: anchoMaximo, alignSelf: 'center', justifyContent: 'center', gap: espacios.xl },
  flor: { alignItems: 'center' },
  sticker: { position: 'absolute', right: '14%', bottom: 10 },
  textos: { gap: espacios.sm },
  centrado: { textAlign: 'center' },
  resumen: { gap: espacios.sm, padding: espacios.lg, borderRadius: radios.lg, backgroundColor: colores.blanco },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  acciones: { width: '100%', maxWidth: anchoMaximo, alignSelf: 'center', gap: espacios.xs },
});
