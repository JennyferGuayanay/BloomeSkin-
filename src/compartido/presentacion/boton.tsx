import { ActivityIndicator, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, objetivoTactil, radios } from '@/compartido/diseno/tokens';
import { Degradado } from './degradado';
import { Icono, type NombreIcono } from './icono';
import { useEscalaPresion } from './movimiento';
import { Texto } from './texto';

type Variante = 'primario' | 'secundario' | 'suave' | 'contorno' | 'fantasma';

const apariencias: Record<Variante, { fondo: string; texto: string; borde?: string }> = {
  primario: { fondo: 'transparent', texto: colores.blanco },
  secundario: { fondo: colores.lavanda, texto: colores.morado },
  suave: { fondo: colores.petalo, texto: colores.morado },
  contorno: { fondo: colores.tarjeta, texto: colores.morado, borde: colores.morado },
  fantasma: { fondo: 'transparent', texto: colores.morado },
};

export function Boton({
  etiqueta,
  alPresionar,
  variante = 'primario',
  compacto = false,
  icono,
  iconoFinal,
  cargando = false,
  deshabilitado = false,
  pista,
  estilo,
}: {
  etiqueta: string;
  alPresionar: () => void;
  variante?: Variante;
  compacto?: boolean;
  icono?: NombreIcono;
  iconoFinal?: NombreIcono;
  cargando?: boolean;
  deshabilitado?: boolean;
  pista?: string;
  estilo?: StyleProp<ViewStyle>;
}) {
  const presion = useEscalaPresion();
  const apariencia = apariencias[variante];
  const inactivo = deshabilitado || cargando;

  return (
    <Animated.View style={[presion.estilo, estilo]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        accessibilityHint={pista}
        accessibilityState={{ disabled: inactivo, busy: cargando }}
        aria-disabled={inactivo}
        aria-busy={cargando}
        disabled={inactivo}
        onPress={alPresionar}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        pressRetentionOffset={16}
        style={[
          estilos.base,
          { backgroundColor: apariencia.fondo, minHeight: compacto ? objetivoTactil : 56 },
          variante === 'primario' && estilos.sombraPrimaria,
          apariencia.borde ? { borderWidth: 1.5, borderColor: apariencia.borde } : null,
          variante === 'fantasma' && { paddingHorizontal: espacios.xs },
          inactivo && !cargando && estilos.inactivo,
        ]}>
        {variante === 'primario' && <Degradado angulo={100} estilo={[StyleSheet.absoluteFill, estilos.relleno]} />}
        {cargando ? (
          <ActivityIndicator color={apariencia.texto} />
        ) : (
          <View style={estilos.contenido}>
            {icono && <Icono nombre={icono} tamano={20} color={apariencia.texto} />}
            <Texto variante="cuerpoEnfasis" color={apariencia.texto} numberOfLines={1}>{etiqueta}</Texto>
            {iconoFinal && <Icono nombre={iconoFinal} tamano={20} color={apariencia.texto} />}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

// Botón circular para acciones de barra: atrás, cerrar, favoritos.
export function BotonIcono({ icono, etiqueta, alPresionar, fondo = colores.blanco, color = colores.verdeProfundo, insignia }: {
  icono: NombreIcono;
  etiqueta: string;
  alPresionar: () => void;
  fondo?: string;
  color?: string;
  insignia?: number;
}) {
  const presion = useEscalaPresion(0.92);
  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={insignia ? `${etiqueta}, ${insignia} artículos` : etiqueta}
        onPress={alPresionar}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={[estilos.icono, { backgroundColor: fondo }]}>
        <Icono nombre={icono} color={color} />
        {!!insignia && (
          <View style={estilos.insignia}>
            <Texto variante="pequeno" color={colores.blanco} estilo={estilos.textoInsignia}>{insignia}</Texto>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  base: {
    borderRadius: radios.pildora,
    paddingHorizontal: espacios.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contenido: { flexDirection: 'row', alignItems: 'center', gap: espacios.xs },
  relleno: { borderRadius: radios.pildora },
  sombraPrimaria: {
    shadowColor: colores.morado,
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  inactivo: { opacity: 0.45 },
  icono: {
    width: objetivoTactil,
    height: objetivoTactil,
    borderRadius: radios.pildora,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insignia: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colores.morado,
    borderWidth: 1.5,
    borderColor: colores.crema,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoInsignia: { fontSize: 10, lineHeight: 12 },
});
