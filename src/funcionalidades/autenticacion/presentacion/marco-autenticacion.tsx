import { useIsFocused } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { espacios } from '@/compartido/diseno/tokens';
import { Destello, Flotante, Sticker } from '@/compartido/presentacion/decoracion';
import { useEntrada } from '@/compartido/presentacion/movimiento';
import { BarraSuperior, PantallaFormulario } from '@/compartido/presentacion/pantalla';
import { Texto } from '@/compartido/presentacion/texto';

type Tono = 'salvia' | 'petalo' | 'melocoton';
const fondos: Record<Tono, string> = { salvia: colores.salvia, petalo: colores.petalo, melocoton: colores.melocoton };

// Marco editorial compartido por acceso, registro y recuperación.
// Cada pantalla cambia el tono del arco y el sticker para distinguirse sin romper la consistencia.
export function MarcoAutenticacion({ tono, titulo, tituloItalica, bajada, sticker, decoracion, pie, children }: PropsWithChildren<{
  tono: Tono;
  titulo: string;
  tituloItalica: string;
  bajada: string;
  sticker: string;
  decoracion?: ReactNode;
  pie?: ReactNode;
}>) {
  const { top } = useSafeAreaInsets();
  const enFoco = useIsFocused();
  const entrada = useEntrada();

  return (
    <PantallaFormulario
      cabecera={(
        <View style={[estilos.cabecera, { paddingTop: top + espacios.xs }]}>
          <View style={[estilos.arco, { backgroundColor: fondos[tono] }]}>{decoracion}</View>
          <Flotante giro={-8} amplitud={4} activo={enFoco} estilo={[estilos.sticker, { top: top + 64 }]}>
            <Sticker texto={sticker} tono="crema" italica giro={0} />
          </Flotante>
          <Destello tamano={18} estilo={[estilos.destello, { top: top + 34 }]} />
          <BarraSuperior />
          <Animated.View entering={entrada(0)} style={estilos.titulos}>
            <Texto variante="portada">
              {titulo}{'\n'}
              <Texto variante="portada" color={colores.rosaProfundo} estilo={{ fontFamily: tipografias.tituloItalica }}>
                {tituloItalica}
              </Texto>
            </Texto>
            <Texto variante="cuerpo" color={colores.textoSuave}>{bajada}</Texto>
          </Animated.View>
        </View>
      )}>
      <Animated.View entering={entrada(1, 80)} style={estilos.formulario}>{children}</Animated.View>
      {pie && <Animated.View entering={entrada(2, 120)} style={estilos.pie}>{pie}</Animated.View>}
    </PantallaFormulario>
  );
}

const estilos = StyleSheet.create({
  cabecera: { paddingHorizontal: espacios.xl, paddingBottom: espacios.xl, gap: espacios.lg, overflow: 'hidden' },
  arco: {
    position: 'absolute',
    right: -40,
    top: -60,
    width: 220,
    height: 260,
    borderBottomLeftRadius: 130,
    borderBottomRightRadius: 130,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: espacios.lg,
  },
  sticker: { position: 'absolute', right: espacios.xl },
  destello: { position: 'absolute', right: 150 },
  titulos: { gap: espacios.sm, marginTop: espacios.xxl, maxWidth: 420 },
  formulario: { gap: espacios.lg },
  pie: { gap: espacios.sm, marginTop: 'auto', paddingTop: espacios.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colores.borde },
});

