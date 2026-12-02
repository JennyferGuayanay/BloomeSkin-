import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, movimiento, objetivoTactil, radios } from '@/compartido/diseno/tokens';
import { hapticos } from './hapticos';
import { Icono, type NombreIcono } from './icono';
import { useEscalaPresion } from './movimiento';
import { Texto } from './texto';

// Chip seleccionable para filtros, categorías y opciones múltiples.
export function ChipOpcion({ etiqueta, icono, activo, alPresionar, multiple = false }: {
  etiqueta: string;
  icono?: NombreIcono;
  activo: boolean;
  alPresionar: () => void;
  multiple?: boolean;
}) {
  const presion = useEscalaPresion(0.95);
  const color = activo ? colores.blanco : colores.verdeProfundo;
  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole={multiple ? 'checkbox' : 'button'}
        accessibilityState={multiple ? { checked: activo } : { selected: activo }}
        aria-checked={multiple ? activo : undefined}
        aria-pressed={multiple ? undefined : activo}
        accessibilityLabel={etiqueta}
        onPress={() => {
          hapticos.seleccion();
          alPresionar();
        }}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}>
        <Animated.View
          style={[
            estilos.chip,
            { backgroundColor: activo ? colores.morado : colores.tarjeta, borderColor: activo ? colores.morado : colores.borde },
            { transitionProperty: ['backgroundColor', 'borderColor'], transitionDuration: movimiento.cambioEstado, transitionTimingFunction: movimiento.salidaCss },
          ]}>
          {activo && multiple ? <Icono nombre="check" tamano={16} color={color} /> : icono && <Icono nombre={icono} tamano={16} color={color} />}
          <Texto variante="cuerpoEnfasis" color={color} estilo={estilos.textoChip}>{etiqueta}</Texto>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

// Interruptor propio: la pastilla se desplaza con una transición CSS y el color acompaña el estado.
export function Interruptor({ activo, alCambiar, etiqueta, deshabilitado = false }: {
  activo: boolean;
  alCambiar: (siguiente: boolean) => void;
  etiqueta: string;
  deshabilitado?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={etiqueta}
      accessibilityState={{ checked: activo, disabled: deshabilitado }}
      aria-checked={activo}
      disabled={deshabilitado}
      hitSlop={8}
      onPress={() => {
        hapticos.ligero();
        alCambiar(!activo);
      }}
      style={[estilos.interruptorToque, deshabilitado && { opacity: 0.45 }]}>
      <Animated.View style={[estilos.pista, { backgroundColor: activo ? colores.morado : colores.borde }, { transitionProperty: ['backgroundColor', 'borderColor'], transitionDuration: movimiento.cambioEstado, transitionTimingFunction: movimiento.salidaCss }]}>
        <Animated.View
          style={[
            estilos.perilla,
            {
              transform: [{ translateX: activo ? 20 : 0 }],
              transitionProperty: 'transform',
              transitionDuration: movimiento.cambioEstado,
              transitionTimingFunction: movimiento.salidaCss,
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

function BotonPaso({ icono, etiqueta, alPresionar, deshabilitado }: {
  icono: NombreIcono;
  etiqueta: string;
  alPresionar: () => void;
  deshabilitado: boolean;
}) {
  const presion = useEscalaPresion(0.88);
  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        accessibilityState={{ disabled: deshabilitado }}
        disabled={deshabilitado}
        hitSlop={6}
        onPress={() => {
          hapticos.seleccion();
          alPresionar();
        }}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={[estilos.paso, deshabilitado && { opacity: 0.35 }]}>
        <Icono nombre={icono} tamano={18} color={colores.morado} />
      </Pressable>
    </Animated.View>
  );
}

export function SelectorCantidad({ cantidad, alCambiar, nombre, minimo = 1, maximo = 99, deshabilitado = false }: {
  cantidad: number;
  alCambiar: (cantidad: number) => void;
  nombre: string;
  minimo?: number;
  maximo?: number;
  deshabilitado?: boolean;
}) {
  return (
    <View style={estilos.selector} accessibilityLabel={`Cantidad de ${nombre}: ${cantidad}`}>
      <BotonPaso icono="menos" etiqueta={`Restar una unidad de ${nombre}`} deshabilitado={deshabilitado || cantidad <= minimo}
        alPresionar={() => alCambiar(cantidad - 1)} />
      <Texto variante="cuerpoEnfasis" estilo={estilos.cantidad} aria-live="polite">{cantidad}</Texto>
      <BotonPaso icono="mas" etiqueta={`Sumar una unidad de ${nombre}`} deshabilitado={deshabilitado || cantidad >= maximo}
        alPresionar={() => alCambiar(cantidad + 1)} />
    </View>
  );
}

const estilos = StyleSheet.create({
  chip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.xs,
    paddingHorizontal: espacios.md,
    borderRadius: radios.pildora,
    borderWidth: 1,
  },
  textoChip: { fontSize: 14 },
  interruptorToque: { minHeight: objetivoTactil, justifyContent: 'center' },
  pista: { width: 48, height: 28, borderRadius: 14, padding: 3 },
  perilla: { width: 22, height: 22, borderRadius: 11, backgroundColor: colores.blanco },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radios.pildora,
    backgroundColor: colores.cremaProfunda,
    padding: 3,
  },
  paso: { width: 38, height: 38, borderRadius: 19, backgroundColor: colores.blanco, alignItems: 'center', justifyContent: 'center' },
  cantidad: { minWidth: 32, textAlign: 'center' },
});
