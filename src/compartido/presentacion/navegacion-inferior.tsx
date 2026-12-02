import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import type { Tabs } from 'expo-router/js-tabs';

import { colores } from '@/compartido/diseno/colores';
import { espacios, movimiento, objetivoTactil, radios, sombras } from '@/compartido/diseno/tokens';
import { hapticos } from './hapticos';
import { Icono, type NombreIcono } from './icono';
import { Texto } from './texto';

export type PropsBarraPestanas = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export type ElementoNavegacion =
  | { tipo: 'pestana'; ruta: string; etiqueta: string; icono: NombreIcono }
  | { tipo: 'accion'; etiqueta: string; icono: NombreIcono; ejecutar: () => void; insignia?: number };

function Elemento({ etiqueta, icono, activo, alPresionar, insignia, accion = false }: {
  etiqueta: string;
  icono: NombreIcono;
  activo: boolean;
  alPresionar: () => void;
  insignia?: number;
  accion?: boolean;
}) {
  const color = activo ? colores.morado : colores.textoSuave;
  return (
    <Pressable
      accessibilityRole={accion ? 'button' : 'link'}
      aria-current={activo ? 'page' : undefined}
      accessibilityLabel={etiqueta}
      onPress={alPresionar}
      style={estilos.elemento}>
      <Animated.View
        style={[
          estilos.pastilla,
          {
            backgroundColor: activo ? colores.lavanda : 'rgba(238,223,243,0)',
            transitionProperty: 'backgroundColor',
            transitionDuration: movimiento.cambioEstado,
            transitionTimingFunction: movimiento.salidaCss,
          },
        ]}>
        <Icono nombre={icono} tamano={22} color={color} />
        {activo && <Texto variante="pequeno" color={color} numberOfLines={1}>{etiqueta}</Texto>}
        {!!insignia && <View style={estilos.punto} />}
      </Animated.View>
    </Pressable>
  );
}

// Barra inferior flotante. Las pestañas cambian sin desplazamiento; solo el fondo de la activa transiciona.
export function NavegacionInferior({ state, navigation, insets, elementos }: PropsBarraPestanas & {
  elementos: readonly ElementoNavegacion[];
}) {
  const rutaActiva = state.routes[state.index]?.name;

  return (
    <View pointerEvents="box-none" style={[estilos.contenedor, { paddingBottom: Math.max(insets.bottom, espacios.sm) }]}>
      <View role="navigation" accessibilityLabel="Navegación principal" style={[estilos.barra, sombras.flotante]}>
        {elementos.map((elemento) => {
          if (elemento.tipo === 'accion') {
            return (
              <Elemento
                key={elemento.etiqueta}
                etiqueta={elemento.etiqueta}
                icono={elemento.icono}
                activo={false}
                accion
                insignia={elemento.insignia}
                alPresionar={() => {
                  hapticos.seleccion();
                  elemento.ejecutar();
                }}
              />
            );
          }
          const ruta = state.routes.find((r) => r.name === elemento.ruta);
          const activo = rutaActiva === elemento.ruta;
          return (
            <Elemento
              key={elemento.ruta}
              etiqueta={elemento.etiqueta}
              icono={elemento.icono}
              activo={activo}
              alPresionar={() => {
                if (!ruta) return;
                const evento = navigation.emit({ type: 'tabPress', target: ruta.key, canPreventDefault: true });
                if (!activo && !evento.defaultPrevented) {
                  hapticos.seleccion();
                  navigation.navigate(ruta.name, ruta.params);
                }
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

export const altoNavegacion = 64 + espacios.sm * 2;

const estilos = StyleSheet.create({
  contenedor: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: espacios.lg },
  barra: {
    width: '100%',
    maxWidth: 480,
    height: 64,
    borderRadius: radios.pildora,
    backgroundColor: colores.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: espacios.xs,
  },
  elemento: { flexGrow: 1, minHeight: objetivoTactil, alignItems: 'center', justifyContent: 'center' },
  pastilla: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: espacios.sm,
    borderRadius: radios.pildora,
  },
  punto: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colores.moradoClaro,
  },
});
