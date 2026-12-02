import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { movimiento, objetivoTactil } from '@/compartido/diseno/tokens';
import { CorazonRelleno } from '@/compartido/presentacion/decoracion';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { Icono } from '@/compartido/presentacion/icono';
import { useFavoritos } from './favoritos';

// Favorito con pulso de escala y un anillo que se expande al marcar.
export function BotonFavorito({ productoId, nombre, tamano = 40 }: { productoId: string; nombre: string; tamano?: number }) {
  const { activo, alternar, ocupado, error } = useFavoritos(productoId);
  const escala = useSharedValue(1);
  // El anillo descansa expandido y transparente; al marcar parte de 0.
  const anillo = useSharedValue(1);

  const estiloCorazon = useAnimatedStyle(() => ({ transform: [{ scale: escala.get() }] }));
  const estiloAnillo = useAnimatedStyle(() => ({
    opacity: 1 - anillo.get(),
    transform: [{ scale: 0.6 + anillo.get() * 0.9 }],
  }));

  async function presionar() {
    const agregado = !activo;
    try {
      await alternar(agregado);
    } catch {
      hapticos.error();
      return;
    }
    hapticos.ligero();
    escala.set(withSequence(
      withTiming(agregado ? 1.28 : 0.82, { duration: 120, easing: movimiento.salida, reduceMotion: ReduceMotion.System }),
      withSpring(1, { ...movimiento.resorte, reduceMotion: ReduceMotion.System }),
    ));
    if (agregado) {
      anillo.set(0);
      anillo.set(withTiming(1, { duration: 480, easing: movimiento.salida, reduceMotion: ReduceMotion.System }));
    }
  }

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={`Guardar ${nombre} en favoritos`}
      accessibilityState={{ checked: activo, disabled: ocupado }}
      aria-checked={activo}
      aria-disabled={ocupado}
      accessibilityHint={error ? 'No se pudo cambiar el favorito. Inténtalo de nuevo.' : undefined}
      disabled={ocupado}
      hitSlop={(objetivoTactil - tamano) / 2}
      onPress={() => void presionar()}
      style={[estilos.boton, { width: tamano, height: tamano, borderRadius: tamano / 2 }]}>
      <Animated.View
        pointerEvents="none"
        style={[estilos.anillo, { width: tamano, height: tamano, borderRadius: tamano / 2 }, estiloAnillo]}
      />
      <Animated.View style={estiloCorazon}>
        {activo ? <CorazonRelleno tamano={tamano * 0.46} color={colores.rosaProfundo} /> : <Icono nombre="corazon" tamano={tamano * 0.5} color={colores.morado} />}
      </Animated.View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: { backgroundColor: colores.blanco, alignItems: 'center', justifyContent: 'center' },
  anillo: { position: 'absolute', borderWidth: 2, borderColor: colores.rosaProfundo },
});
