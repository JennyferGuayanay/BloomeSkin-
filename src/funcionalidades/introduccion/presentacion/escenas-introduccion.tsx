import { Image } from 'expo-image';
import type { PropsWithChildren } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, radios, sombras } from '@/compartido/diseno/tokens';
import { Destello, Flotante, Sticker } from '@/compartido/presentacion/decoracion';
import { Icono } from '@/compartido/presentacion/icono';
import { Texto } from '@/compartido/presentacion/texto';
import type { Producto } from '@/funcionalidades/catalogo/dominio/producto';
import { imagenesInicio } from '@/funcionalidades/catalogo/presentacion/apariencia-producto';
import { IlustracionProducto } from '@/funcionalidades/catalogo/presentacion/ilustracion-producto';
import { cercania, escalonado } from './progreso-pagina';

export type PropsEscena = {
  desplazamiento: SharedValue<number>;
  indice: number;
  ancho: number;
  alto: number;
  productos: ReadonlyMap<string, Producto>;
  reducido: boolean;
  activa: boolean;
};

// Capa con profundidad: se desplaza a otra velocidad que la página al deslizar.
function Capa({ children, factor, desplazamiento, indice, ancho, reducido, estilo }: PropsWithChildren<{
  factor: number;
  estilo?: StyleProp<ViewStyle>;
}> & Omit<PropsEscena, 'alto' | 'productos'>) {
  const estiloAnimado = useAnimatedStyle(() => {
    if (reducido) return {};
    return { transform: [{ translateX: -(desplazamiento.get() - indice * ancho) * factor }] };
  });
  return <Animated.View style={[estilo, estiloAnimado]}>{children}</Animated.View>;
}

// Elemento que aparece de forma escalonada según la cercanía de su página.
function Aparicion({ children, orden, desplazamiento, indice, ancho, reducido, estilo }: PropsWithChildren<{
  orden: number;
  estilo?: StyleProp<ViewStyle>;
}> & Omit<PropsEscena, 'alto' | 'productos'>) {
  const estiloAnimado = useAnimatedStyle(() => {
    const p = escalonado(cercania(desplazamiento, indice, ancho), orden, 0.1);
    if (reducido) return { opacity: p };
    return { opacity: p, transform: [{ translateY: (1 - p) * 18 }, { scale: 0.94 + p * 0.06 }] };
  });
  return <Animated.View style={[estilo, estiloAnimado]}>{children}</Animated.View>;
}

function Envase({ productos, id, alto }: { productos: ReadonlyMap<string, Producto>; id: string; alto: number }) {
  const producto = productos.get(id);
  return producto ? <IlustracionProducto producto={producto} alto={alto} decorativa /> : <View style={{ height: alto }} />;
}

// Escena 1: la tienda. Halo de agua detrás de la fotografía grupal de productos, con profundidad al deslizar.
export function EscenaTienda(props: PropsEscena) {
  const { ancho, alto } = props;
  const anchoFoto = Math.min(ancho - espacios.xl * 2, 480);
  const altoFoto = Math.min(anchoFoto / 1.5, alto * 0.72);
  const diametroAgua = Math.min(alto * 0.98, ancho * 0.92);
  return (
    <View style={[estilos.escena, { width: ancho, height: alto }]}>
      <Capa {...props} factor={0.06} estilo={[estilos.agua, { width: diametroAgua, height: diametroAgua, borderRadius: diametroAgua / 2, top: 0 }]}>
        <Flotante activo={props.activa} amplitud={6} giro={4} duracion={5200}>
          <Image source={imagenesInicio.agua} contentFit="cover" style={{ width: diametroAgua, height: diametroAgua }} accessible={false} />
        </Flotante>
      </Capa>
      <Capa {...props} factor={0.2} estilo={[estilos.fotoGrupal, sombras.flotante, { width: anchoFoto, height: altoFoto, marginBottom: alto * 0.02 }]}>
        <Image
          source={imagenesInicio.productos}
          contentFit="cover"
          transition={400}
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Fotografía grupal de productos de skincare"
        />
      </Capa>
      <Capa {...props} factor={0.6} estilo={[estilos.absoluto, { left: ancho * 0.06, top: alto * 0.08 }]}>
        <Flotante activo={props.activa} giro={-10} amplitud={4}>
          <Sticker texto="K-beauty" tono="petalo" />
        </Flotante>
      </Capa>
      <Capa {...props} factor={0.7} estilo={[estilos.absoluto, { right: ancho * 0.05, top: alto * 0.2 }]}>
        <Flotante activo={props.activa} giro={9} amplitud={5} retraso={500}>
          <Sticker texto="glass skin" tono="profundo" italica />
        </Flotante>
      </Capa>
      <Destello tamano={22} color={colores.moradoClaro} estilo={[estilos.absoluto, { right: ancho * 0.2, top: alto * 0.04 }]} />
      <Destello tamano={12} color={colores.morado} estilo={[estilos.absoluto, { left: ancho * 0.14, top: alto * 0.34 }]} />
    </View>
  );
}

const tiposVisibles = [
  { etiqueta: 'Seca', x: 0.1, y: 0.16 },
  { etiqueta: 'Grasa', x: 0.66, y: 0.06 },
  { etiqueta: 'Mixta', x: 0.74, y: 0.58 },
  { etiqueta: 'Normal', x: 0.04, y: 0.66 },
  { etiqueta: 'Sensible', x: 0.36, y: 0.86 },
] as const;

// Escena 2: el tipo de piel. Círculo melocotón, órbita punteada y tipos de piel alrededor.
export function EscenaPiel(props: PropsEscena) {
  const { ancho, alto, productos } = props;
  const diametro = Math.min(ancho * 0.66, alto * 0.82);
  return (
    <View style={[estilos.escena, { width: ancho, height: alto }]}>
      <Capa {...props} factor={0.1} estilo={[estilos.orbita, { width: diametro * 1.3, height: diametro * 1.3, borderRadius: diametro }]} />
      <Capa {...props} factor={0.16} estilo={[estilos.circulo, { width: diametro, height: diametro, borderRadius: diametro / 2 }]}>
        <Flotante activo={props.activa} amplitud={6} duracion={3600}>
          <Envase productos={productos} id="producto-9" alto={diametro * 0.62} />
        </Flotante>
      </Capa>
      {tiposVisibles.map((tipo, orden) => (
        <Aparicion key={tipo.etiqueta} {...props} orden={orden + 1} estilo={[estilos.absoluto, { left: ancho * tipo.x, top: alto * tipo.y }]}>
          <Flotante activo={props.activa} amplitud={4} duracion={2800 + orden * 300} retraso={orden * 200} giro={orden % 2 === 0 ? -4 : 4}>
            <View style={[estilos.tipoPiel, sombras.suave]}>
              <Icono nombre="gota" tamano={14} />
              <Texto variante="pequeno">{tipo.etiqueta}</Texto>
            </View>
          </Flotante>
        </Aparicion>
      ))}
      <Capa {...props} factor={0.5} estilo={[estilos.absoluto, { right: ancho * 0.08, top: alto * 0.3 }]}>
        <Sticker texto="Test · 2 min" tono="profundo" giro={10} />
      </Capa>
      <Destello tamano={18} color={colores.rosaProfundo} estilo={[estilos.absoluto, { left: ancho * 0.3, top: alto * 0.02 }]} />
    </View>
  );
}

// Escena 3: la consulta. Tarjeta pétalo con producto y burbujas de chat que llegan en orden.
export function EscenaConsulta(props: PropsEscena) {
  const { ancho, alto, productos } = props;
  const anchoTarjeta = Math.min(ancho * 0.84, 380);
  return (
    <View style={[estilos.escena, { width: ancho, height: alto }]}>
      <Capa {...props} factor={0.1} estilo={[estilos.tarjeta, { width: anchoTarjeta, height: alto * 0.88 }]}>
        <View style={estilos.tarjetaProducto}>
          <Flotante activo={props.activa} amplitud={5} giro={-6}>
            <Envase productos={productos} id="producto-4" alto={alto * 0.5} />
          </Flotante>
        </View>
      </Capa>
      <View style={[estilos.burbujas, { width: anchoTarjeta * 0.66, right: (ancho - anchoTarjeta) / 2 + espacios.md, top: alto * 0.1 }]}>
        <Aparicion {...props} orden={1}>
          <View style={[estilos.burbuja, estilos.burbujaCliente, sombras.suave]}>
            <Texto variante="secundario">¿Sirve para piel sensible?</Texto>
          </View>
        </Aparicion>
        <Aparicion {...props} orden={3}>
          <View style={[estilos.burbuja, estilos.burbujaVendedor]}>
            <Texto variante="secundario" color={colores.blanco}>Sí. Tiene centella y no lleva fragancia 🌿</Texto>
          </View>
        </Aparicion>
        <Aparicion {...props} orden={5}>
          <View style={[estilos.burbuja, estilos.burbujaCliente, estilos.escribiendo, sombras.suave]}>
            {[0, 1, 2].map((punto) => <View key={punto} style={[estilos.punto, { opacity: 0.35 + punto * 0.25 }]} />)}
          </View>
        </Aparicion>
      </View>
      <Capa {...props} factor={0.55} estilo={[estilos.absoluto, { left: ancho * 0.06, top: alto * 0.04 }]}>
        <Sticker texto="respuesta real" tono="salvia" giro={-8} italica />
      </Capa>
      <Destello tamano={16} estilo={[estilos.absoluto, { left: ancho * 0.46, bottom: alto * 0.06 }]} />
    </View>
  );
}

const estilos = StyleSheet.create({
  escena: { alignItems: 'center', justifyContent: 'flex-end' },
  absoluto: { position: 'absolute' },
  agua: { position: 'absolute', alignSelf: 'center', overflow: 'hidden', opacity: 0.7, borderWidth: 6, borderColor: colores.tarjeta },
  fotoGrupal: { borderRadius: radios.xl, overflow: 'hidden', backgroundColor: colores.lavanda, borderWidth: 4, borderColor: colores.tarjeta },
  orbita: {
    position: 'absolute',
    alignSelf: 'center',
    top: '-8%',
    borderWidth: 1.5,
    borderColor: colores.morado,
    borderStyle: 'dashed',
    opacity: 0.25,
  },
  circulo: {
    position: 'absolute',
    alignSelf: 'center',
    top: '4%',
    backgroundColor: colores.melocoton,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: '10%',
  },
  tipoPiel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: espacios.sm,
    paddingVertical: espacios.xs,
    borderRadius: radios.pildora,
    backgroundColor: colores.blanco,
  },
  tarjeta: {
    borderRadius: radios.xl,
    backgroundColor: colores.petalo,
    transform: [{ rotate: '-2deg' }],
    justifyContent: 'flex-end',
  },
  tarjetaProducto: { position: 'absolute', left: espacios.lg, bottom: espacios.lg },
  burbujas: { position: 'absolute', gap: espacios.sm, alignItems: 'flex-end' },
  burbuja: { paddingHorizontal: espacios.md, paddingVertical: espacios.sm, borderRadius: radios.md, maxWidth: '100%' },
  burbujaCliente: { backgroundColor: colores.rosaPastel, borderBottomRightRadius: 6 },
  burbujaVendedor: { backgroundColor: colores.morado, borderBottomLeftRadius: 6, alignSelf: 'flex-start' },
  escribiendo: { flexDirection: 'row', gap: 5, alignItems: 'center', paddingVertical: espacios.md },
  punto: { width: 7, height: 7, borderRadius: 4, backgroundColor: colores.morado },
});
